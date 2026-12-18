import { modelSchema, type Model } from "./schema";
import { releaseDate } from "./intervals";

export interface ValidationResult {
  models: { file: string; model: Model }[];
  errors: string[];
}

/** Compare the shared precision of two validated ISO dates.
 * If either is month-only, dates within the same month could overlap.
 */
function definitelyAfter(a: string, b: string): boolean {
  const precision = Math.min(a.length, b.length);
  return a.slice(0, precision) > b.slice(0, precision);
}

/** schema 校验 + 跨文件一致性校验（id 唯一、predecessor 存在且同线、时间先后） */
export function validateModels(raw: { file: string; data: unknown }[]): ValidationResult {
  const errors: string[] = [];
  const models: { file: string; model: Model }[] = [];

  for (const { file, data } of raw) {
    const r = modelSchema.safeParse(data);
    if (r.success) {
      models.push({ file, model: r.data });
    } else {
      for (const issue of r.error.issues) errors.push(`${file}: ${issue.path.join(".")} ${issue.message}`);
    }
  }

  const byId = new Map<string, Model>();
  const fileById = new Map<string, string>();
  for (const { file, model } of models) {
    if (byId.has(model.id)) errors.push(`${file}: id "${model.id}" 重复`);
    byId.set(model.id, model);
    fileById.set(model.id, file);
  }

  const claimed = new Map<string, string>();
  const comparisonGroups = new Map<string, string>();
  for (const { file, model } of models) {
    const d = model.dates;
    const lifecycle = ["announced", "ga", "deprecated", "retired"] as const;
    // Even if an intermediate event is unknown or only known to a month,
    // the dates on either side still have to admit a chronological order.
    for (const [i, first] of lifecycle.entries()) {
      const a = d[first];
      if (!a) continue;
      for (const second of lifecycle.slice(i + 1)) {
        const b = d[second];
        if (b && definitelyAfter(a, b)) errors.push(`${file}: ${first} 晚于 ${second}`);
      }
    }
    for (const benchmark of model.benchmarks) {
      if (!model.sources.includes(benchmark.source)) errors.push(`${file}: 基准 ${benchmark.name} 的来源未列在 sources 中`);
      if (benchmark.comparison_group && benchmark.evaluation) {
        const key = `${benchmark.name}/${benchmark.comparison_group}`;
        const settings = JSON.stringify(benchmark.evaluation);
        const previous = comparisonGroups.get(key);
        if (previous && previous !== settings) errors.push(`${file}: 基准 ${benchmark.name} 的 comparison_group 评测条件不一致`);
        comparisonGroups.set(key, settings);
      }
    }
    if (model.predecessor === null) continue;
    const prev = byId.get(model.predecessor);
    if (!prev) {
      errors.push(`${file}: predecessor "${model.predecessor}" 不存在`);
      continue;
    }
    if (prev.vendor !== model.vendor || prev.family !== model.family || prev.tier !== model.tier) {
      errors.push(`${file}: predecessor "${prev.id}" 不在同一 vendor/family/tier`);
    }
    if (definitelyAfter(releaseDate(prev), releaseDate(model))) {
      errors.push(`${file}: predecessor "${prev.id}" 发布晚于本模型`);
    }
    const other = claimed.get(prev.id);
    if (other) errors.push(`${file}: "${prev.id}" 已被 "${other}" 声明为前代，一条线不能分叉`);
    claimed.set(prev.id, model.id);
  }

  // Tied release dates can pass the chronological check even in a cycle.
  // Walk each predecessor chain once; the current path distinguishes a cycle
  // from reaching a chain already checked, without recursive stack growth.
  const checked = new Set<string>();
  for (const id of byId.keys()) {
    if (checked.has(id)) continue;
    const path = new Map<string, number>();
    let current: string | null = id;
    while (current !== null && !checked.has(current)) {
      const entry = byId.get(current);
      if (!entry) break; // The missing predecessor is already reported above.
      const start = path.get(current);
      if (start !== undefined) {
        const cycle = [...path.keys()].slice(start).concat(current).join(" → ");
        errors.push(`${fileById.get(current)}: predecessor 形成环：${cycle}`);
        break;
      }
      path.set(current, path.size);
      current = entry.predecessor;
    }
    for (const visited of path.keys()) checked.add(visited);
  }

  return { models, errors };
}
