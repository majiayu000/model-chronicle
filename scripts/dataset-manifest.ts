import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export function catalogPath(en = false) {
  const manifest = JSON.parse(readFileSync(new URL(en ? "../public/en/dataset/manifest.json" : "../public/dataset/manifest.json", import.meta.url), "utf8"));
  return `dataset/models.json?v=${manifest.sha256["models.json"].slice(0, 16)}`;
}

export function datasetDate(value = process.env.DATASET_AS_OF): string {
  if (value === undefined) return new Date().toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(Date.parse(value))
      || new Date(value).toISOString().slice(0, 10) !== value) {
    throw new Error("DATASET_AS_OF 必须是有效的 YYYY-MM-DD 日期");
  }
  return value;
}

// An archive or modified checkout must not claim to reproduce a clean revision.
function sourceCommit(root: string): string | null {
  if (!existsSync(join(root, ".git"))) return null;
  const git = (...args: string[]) => execFileSync("git", args, {
    cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"],
  }).trim();
  try {
    if (git("--no-optional-locks", "status", "--porcelain", "--untracked-files=normal")) return null;
    const sha = git("rev-parse", "--verify", "HEAD");
    return /^[0-9a-f]{40}$/.test(sha) ? sha : null;
  } catch {
    return null;
  }
}

export function writeDatasetManifest(root: string, dir: string, asOf: string, rows: number) {
  const files = ["models.json", "models.csv", "coverage.json", "review-queue.json", "LICENSE.md"];
  const sha256 = Object.fromEntries(files.map(name => [
    name, createHash("sha256").update(readFileSync(join(dir, name))).digest("hex"),
  ]));
  const manifest = { source_commit: sourceCommit(root), as_of: asOf, row_count: rows, license: "LICENSE.md", sha256 };
  writeFileSync(join(dir, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
}
