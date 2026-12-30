import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync, copyFileSync } from "node:fs";
import { join } from "node:path";
import { modelLocationErrors } from "./model-locations.ts";
import { parse } from "yaml";
import { validateModels } from "../src/lib/validate.ts";
import { coverage, reviewReasons } from "../src/lib/coverage.ts";
import { modelsCsv, sortModels } from "../src/lib/export.ts";
import { englishCatalog } from "./english-catalog";
import { datasetDate, writeDatasetManifest } from "./dataset-manifest.ts";

const ROOT = join(import.meta.dirname, "..");
const MODELS_DIR = join(ROOT, "data/models");
const OUT_DIR = join(ROOT, "src/generated");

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
const data = sortModels(models.map((m) => m.model));
const summary = JSON.stringify(coverage(data, today), null, 2);
const reviewQueue = data.map(m => ({
  id: m.id, verified_at: m.verified_at, reasons: reviewReasons(m, today), sources: m.sources,
})).filter(m => m.reasons.length);
reviewQueue.sort((a, b) => Number(b.reasons.includes("stale")) - Number(a.reasons.includes("stale")) || Number(b.reasons.includes("ga")) - Number(a.reasons.includes("ga")) || b.reasons.length - a.reasons.length || a.id.localeCompare(b.id));
const queueJson = JSON.stringify(reviewQueue, null, 2);

const english = englishCatalog(data);
for (const en of [false, true]) {
  const dir = join(ROOT, en ? "public/en/dataset" : "public/dataset");
  // Both arrays are in ID order. Only records with translated names need a second label.
  const records = (en ? english : data).map((m, i) => {
    const other = (en ? data : english)[i].name;
    return m.name === other ? m : { ...m, alternate_name: other };
  });
  const catalog = JSON.stringify(records);
  mkdirSync(dir, { recursive: true });
  copyFileSync(join(ROOT, "data/LICENSE.md"), join(dir, "LICENSE.md"));
  writeFileSync(join(OUT_DIR, en ? "models.en.json" : "models.json"), catalog);
  writeFileSync(join(dir, "models.json"), catalog);
  writeFileSync(join(dir, "models.csv"), modelsCsv(records));
  writeFileSync(join(dir, "coverage.json"), summary);
  writeFileSync(join(dir, "review-queue.json"), queueJson);
  writeDatasetManifest(ROOT, dir, today, records.length);
}
console.log(`已编译 ${models.length} 个模型的中英文数据`);
