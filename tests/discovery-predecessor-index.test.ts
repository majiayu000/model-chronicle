import { createHash } from "node:crypto";
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test, vi } from "vitest";
import { buildDiscovery } from "../scripts/build-discovery";
import { makeModel } from "./fixture";

test("discovery resolves predecessor links without repeatedly scanning the catalog", () => {
  const dir = mkdtempSync(join(tmpdir(), "chronicle-predecessor-"));
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 18, 12));
  try {
    const out = join(dir, "model");
    mkdirSync(out);
    const id = (i: number) => "model-" + String(i).padStart(4, "0");
    const models = Array.from({ length: 512 }, (_, i) => makeModel({
      id: id(i), name: "Model " + i,
      predecessor: i ? id(i - 1) : null,
      highlights: ["Synthetic release notes"],
      specs: { context_window: 4096 },
    }));
    let probes = 0;
    Object.defineProperty(models, "find", {
      value(predicate: (m: (typeof models)[number], i: number, a: typeof models) => boolean) {
        return Array.prototype.find.call(models, (m, i, a) => { probes++; return predicate(m, i, a); });
      },
    });
    buildDiscovery(models, out, (_title, _description, _canonical, body) => body);
    const family = readFileSync(join(out, "family-anthropic-claude.html"), "utf8");
    for (let i = 1; i < models.length; i++) {
      expect(family).toContain(`<a href="./${id(i - 1)}.html">Model ${i - 1}</a> → <a href="./${id(i)}.html">Model ${i}</a>`);
    }
    const digest = createHash("sha256");
    for (const f of [...readdirSync(out).map(f => "model/" + f), "releases.xml", "updates.xml"].sort()) {
      digest.update(f).update("\0").update(readFileSync(join(dir, f)));
    }
    const sha = digest.digest("hex");
    console.log("predecessor find probes", probes, "generated SHA256", sha);
    expect(probes).toBe(0);
  } finally {
    vi.useRealTimers();
    rmSync(dir, { recursive: true, force: true });
  }
});

test("discovery retains the first source record if an ID is repeated", () => {
  const dir = mkdtempSync(join(tmpdir(), "chronicle-first-predecessor-"));
  try {
    const out = join(dir, "model");
    mkdirSync(out);
    const models = [
      makeModel({ id: "first", name: "First name" }),
      makeModel({ id: "first", name: "Later name" }),
      makeModel({ id: "next", name: "Next", predecessor: "first" }),
    ];
    buildDiscovery(models, out, (_title, _description, _canonical, body) => body);
    const family = readFileSync(join(out, "family-anthropic-claude.html"), "utf8");
    expect(family).toContain('<a href="./first.html">First name</a> → <a href="./next.html">Next</a>');
    expect(family).not.toContain('<a href="./first.html">Later name</a> → <a href="./next.html">Next</a>');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
