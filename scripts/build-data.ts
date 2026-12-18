import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync, copyFileSync } from "node:fs";
import { join } from "node:path";
import { modelLocationErrors } from "./model-locations.ts";
import { parse } from "yaml";
import { validateModels } from "../src/lib/validate.ts";
import { coverage, reviewReasons } from "../src/lib/coverage.ts";
import { modelsCsv, sortModels } from "../src/lib/export.ts";
import { datasetDate, writeDatasetManifest } from "./dataset-manifest.ts";

const ROOT = join(import.meta.dirname, "..");
const MODELS_DIR = join(ROOT, "data/models");
const OUT_DIR = join(ROOT, "src/generated");
const DATASET_DIR = join(ROOT, "public/dataset");

function loadRaw(): { file: string; data: unknown }[] {
  if (!existsSync(MODELS_DIR)) throw new Error(`缺少数据目录 ${MODELS_DIR}`);
  return readdirSync(MODELS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0)
    .flatMap((d) =>
      readdirSync(join(MODELS_DIR, d.name), { withFileTypes: true })
        .filter((entry) => !entry.isDirectory() && entry.name.endsWith(".yaml"))
        .map((entry) => entry.name)
        .sort()
        .map((f) => {
          const file = join("data/models", d.name, f);
          return { file, data: parse(readFileSync(join(ROOT, file), "utf8")) };
        }),
    );
}

const today = datasetDate();
const raw = loadRaw();
const { models, errors } = validateModels(raw);

errors.push(...modelLocationErrors(models));

if (errors.length > 0) {
  console.error(`数据校验失败（${errors.length} 处）：`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

mkdirSync(OUT_DIR, { recursive: true });
mkdirSync(DATASET_DIR, { recursive: true });
copyFileSync(join(ROOT, "data/LICENSE.md"), join(DATASET_DIR, "LICENSE.md"));
const data = sortModels(models.map((m) => m.model));
const catalogJson = JSON.stringify(data, null, 2);
writeFileSync(join(OUT_DIR, "models.json"), catalogJson);
writeFileSync(join(DATASET_DIR, "models.json"), catalogJson);
writeFileSync(join(DATASET_DIR, "models.csv"), modelsCsv(data));
writeFileSync(join(DATASET_DIR, "coverage.json"), JSON.stringify(coverage(data, today), null, 2));
const reviewQueue = data.map((m) => ({ id: m.id, verified_at: m.verified_at, reasons: reviewReasons(m, today), sources: m.sources })).filter((m) => m.reasons.length);
reviewQueue.sort((a, b) => Number(b.reasons.includes("stale")) - Number(a.reasons.includes("stale")) || Number(b.reasons.includes("ga")) - Number(a.reasons.includes("ga")) || b.reasons.length - a.reasons.length || a.id.localeCompare(b.id));
writeFileSync(join(DATASET_DIR, "review-queue.json"), JSON.stringify(reviewQueue, null, 2));
writeDatasetManifest(ROOT, DATASET_DIR, today, data.length);
console.log(`已编译 ${models.length} 个模型 → src/generated/models.json`);
