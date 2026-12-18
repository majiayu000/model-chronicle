import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { stringify } from "yaml";
import { makeModel } from "./fixture";

it("compiles catalog files without treating a .yaml-suffixed directory as a model", () => {
  const root = mkdtempSync(join(tmpdir(), "chronicle-data-input-"));
  try {
    const source = join(import.meta.dirname, "..");
    mkdirSync(join(root, "scripts"), { recursive: true });
    cpSync(join(source, "scripts"), join(root, "scripts"), { recursive: true });
    cpSync(join(source, "src/lib"), join(root, "src/lib"), { recursive: true });
    symlinkSync(join(source, "node_modules"), join(root, "node_modules"), "junction");
    const vendor = join(root, "data/models/anthropic");
    mkdirSync(join(vendor, "notes.yaml"), { recursive: true });
    writeFileSync(join(vendor, "notes.yaml", "ignored.yaml"), "invalid model data");
    const record = makeModel();
    writeFileSync(join(vendor, record.id + ".yaml"), stringify(record));
    writeFileSync(join(root, "data/LICENSE.md"), "test fixture");

    const run = spawnSync("bun", ["scripts/build-data.ts"], { cwd: root, encoding: "utf8" });
    expect(run.status, run.stderr).toBe(0);
    const output = join(root, "src/generated/models.json");
    expect(JSON.parse(readFileSync(output, "utf8"))).toEqual([record]);

    // A malformed real model is still a hard error.
    writeFileSync(join(vendor, "broken.yaml"), "invalid model data");
    const invalidRun = spawnSync("bun", ["scripts/build-data.ts"], { cwd: root, encoding: "utf8" });
    expect(invalidRun.status).toBe(1);
    expect(invalidRun.stderr).toContain("broken.yaml");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
