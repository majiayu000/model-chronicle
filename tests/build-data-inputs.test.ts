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
    writeFileSync(join(root, "data/en.json"), JSON.stringify({ highlights: {}, terms: {} }));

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

it("serializes each edition once and gives both JSON destinations identical bytes", () => {
  const root = mkdtempSync(join(tmpdir(), "chronicle-data-serialization-"));
  try {
    const source = join(import.meta.dirname, "..");
    for (const dir of ["scripts", "src/lib"]) {
      mkdirSync(join(root, dir), { recursive: true });
      cpSync(join(source, dir), join(root, dir), { recursive: true });
    }
    symlinkSync(join(source, "node_modules"), join(root, "node_modules"), "junction");
    const vendor = join(root, "data/models/anthropic");
    mkdirSync(vendor, { recursive: true });
    const records = ["zeta-fixture", "alpha-fixture"].map((id) => makeModel({ id }));
    for (const record of records) {
      writeFileSync(join(vendor, record.id + ".yaml"), stringify(record));
    }
    writeFileSync(join(root, "data/LICENSE.md"), "test fixture");
    writeFileSync(join(root, "data/en.json"), JSON.stringify({ highlights: {}, terms: {} }));

    // Observe only serialization of the complete model array in the actual builder.
    writeFileSync(join(root, "observe.ts"), `
      const stringify = JSON.stringify;
      let calls = 0;
      JSON.stringify = (value, ...args) => {
        if (Array.isArray(value) && value[0]?.specs && value[0].id === "alpha-fixture" && value[1]?.id === "zeta-fixture") calls++;
        return Reflect.apply(stringify, JSON, [value, ...args]);
      };
      process.once("exit", () => console.log("fixture catalog serializations:", calls));
    `);

    const run = spawnSync("bun", ["--preload", "./observe.ts", "scripts/build-data.ts"], { cwd: root, encoding: "utf8" });
    expect(run.status, run.stderr).toBe(0);
    const generated = readFileSync(join(root, "src/generated/models.json"), "utf8");
    expect(generated).toBe(readFileSync(join(root, "public/dataset/models.json"), "utf8"));
    expect(JSON.parse(generated)).toEqual([records[1], records[0]]);
    const english = readFileSync(join(root, "src/generated/models.en.json"), "utf8");
    expect(english).toBe(readFileSync(join(root, "public/en/dataset/models.json"), "utf8"));
    expect(run.stdout).toContain("fixture catalog serializations: 2");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
