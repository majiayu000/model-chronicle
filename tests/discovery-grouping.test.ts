import { createHash } from "node:crypto";
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "vitest";
import { buildDiscovery } from "../scripts/build-discovery";
import { makeModel } from "./fixture";

test.each([false, true])("vendor and family pages reuse the chronological grouping (%s)", en => {
  const vendors = ["anthropic", "openai", "google", "meta"] as const;
  const root = mkdtempSync(join(tmpdir(), "chronicle-grouping-"));
  try {
      let vendorReads = 0, familyReads = 0;
      const models = Array.from({ length: 192 }, (_, i) => {
        const vendor = vendors[i % 4];
        const family = "line-" + (Math.floor(i / 4) % 8);
        const model = makeModel({
          id: "m-" + String(i).padStart(3, "0"), name: "Model " + i,
          vendor, family, dates: { ga: "2024-01-" + String(i % 7 + 1).padStart(2, "0") },
        });
        Object.defineProperties(model, {
          vendor: { get: () => { vendorReads++; return vendor; } },
          family: { get: () => { familyReads++; return family; } },
        });
        return model;
      }).reverse();
      const dir = join(root, en ? "en" : "zh"), out = join(dir, "model");
      mkdirSync(out, { recursive: true });
      const urls = buildDiscovery(models, out, (title, description, canonical, body) =>
        [title, description, canonical, body].join("\n"), "2026-12-30", en);
      const digest = createHash("sha256");
      for (const file of [...readdirSync(out).map(f => "model/" + f), "releases.xml", "updates.xml"].sort()) {
        digest.update(file).update("\0").update(readFileSync(join(dir, file)));
      }
      digest.update(JSON.stringify(urls));
      console.log("grouping", en, vendorReads, familyReads, digest.digest("hex"));
      const page = readFileSync(join(out, "family-anthropic-line-0.html"), "utf8");
      expect([...page.matchAll(/data-model-id="([^"]+)"/g)].map(m => m[1])).toEqual(
        models.filter(m => m.vendor === "anthropic" && m.family === "line-0")
          .sort((a, b) => b.dates.ga!.localeCompare(a.dates.ga!) || a.id.localeCompare(b.id))
          .map(m => m.id),
      );
      expect(vendorReads).toBeLessThan(models.length * 12);
      expect(familyReads).toBeLessThan(models.length * 4);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
