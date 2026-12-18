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
