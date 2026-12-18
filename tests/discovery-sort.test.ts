import { mkdtempSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "vitest";
import { buildDiscovery } from "../scripts/build-discovery";
import { makeModel } from "./fixture";

test("discovery sorts the full catalog only once without changing finder ordering", () => {
  const dir = mkdtempSync(join(tmpdir(), "chronicle-discovery-"));
  try {
    const out = join(dir, "model");
    mkdirSync(out);
    let fullCopies = 0;
    const models = Array.from({ length: 9 }, (_, i) => makeModel({
      id: `m-${i}`,
      dates: { ga: i < 2 ? "2024-01-02" : "2024-01-01" },
    }));
    Object.defineProperty(models, "slice", {
      value: (...args: [number?, number?]) => {
        if (args.length === 0) fullCopies++;
        return Array.prototype.slice.apply(models, args);
      },
    });
    buildDiscovery(models, out, (_title, _description, _canonical, body) => body);
    const finder = readFileSync(join(out, "finder.html"), "utf8");
    expect([...finder.matchAll(/data-model-id="([^"]+)"/g)].map(m => m[1])).toEqual(
      models.map(m => m.id),
    );
    expect(fullCopies).toBe(2); // one chronological sort and one separate review-date sort
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("discovery groups vendor pages from the ordered catalog without repeated catalog scans", () => {
  const dir = mkdtempSync(join(tmpdir(), "chronicle-vendors-"));
  try {
    const out = join(dir, "model");
    mkdirSync(out);
    const models = [
      makeModel({ id: "old", dates: { ga: "2024-01-01" } }),
      makeModel({ id: "other", vendor: "openai", dates: { ga: "2024-01-02" } }),
      makeModel({ id: "same-z", dates: { ga: "2024-01-03" } }),
      makeModel({ id: "same-a", dates: { ga: "2024-01-03" } }),
    ];
    let searches = 0;
    Object.defineProperty(models, "some", {
      value: (...args: Parameters<typeof models.some>) => {
        searches++;
        return Array.prototype.some.apply(models, args);
      },
    });
    buildDiscovery(models, out, (_title, _description, _canonical, body) => body);
    const ids = (vendor: string) => [...readFileSync(join(out, `vendor-${vendor}.html`), "utf8")
      .matchAll(/data-model-id="([^"]+)"/g)].map(m => m[1]);
    expect(ids("anthropic")).toEqual(["same-a", "same-z", "old"]);
    expect(ids("openai")).toEqual(["other"]);
    expect(searches).toBe(0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
