import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { coverage, reviewReasons } from "../src/lib/coverage";
import type { Model } from "../src/lib/schema";

const dir = join(import.meta.dirname, "../public/dataset");
const read = (name: string) => readFileSync(join(dir, name));
const rows: Model[] = JSON.parse(read("models.json").toString());

it("records the exact published bytes and row count", () => {
  const manifest = JSON.parse(read("manifest.json").toString());
  expect(manifest.row_count).toBe(rows.length);
  expect(manifest.license).toBe("LICENSE.md");
  if (manifest.source_commit !== null) expect(manifest.source_commit).toMatch(/^[a-f0-9]{40}$/);
  const files = ["models.json", "models.csv", "coverage.json", "review-queue.json", "LICENSE.md"];
  expect(manifest.sha256).toEqual(Object.fromEntries(files.map(name => [
    name, createHash("sha256").update(read(name)).digest("hex"),
  ])));
});

it("records the actual UTC cutoff of both date-sensitive exports", () => {
  const { as_of } = JSON.parse(read("manifest.json").toString());
  expect(as_of).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  expect(JSON.parse(read("coverage.json").toString())).toEqual(coverage(rows, as_of));
  const queue: { id: string; reasons: string[] }[] = JSON.parse(read("review-queue.json").toString());
  const byId = new Map(queue.map(entry => [entry.id, entry.reasons]));
  for (const row of rows) expect(byId.get(row.id) ?? []).toEqual(reviewReasons(row, as_of));
});
