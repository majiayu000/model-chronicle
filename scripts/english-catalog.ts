import { readFileSync } from "node:fs";
import type { Model } from "../src/lib/schema";

interface Copy {
  highlights: Record<string, string[]>;
  terms: Record<string, string>;
}

// The two editions share the same model records. Only editorial text changes.
// Keep the original comparison key in links even when its displayed name changes.
export function englishCatalog(models: Model[]): Model[] {
  const { highlights, terms }: Copy = JSON.parse(readFileSync(new URL("../data/en.json", import.meta.url), "utf8"));
  const text = (s: string) => terms[s] ?? s;
  return models.map(model => ({
    ...model,
    name: text(model.name),
    highlights: highlights[model.id] ?? model.highlights.map(note => "Chinese original · " + note),
    benchmarks: model.benchmarks.map(b => {
      const ev = b.evaluation;
      const group = b.comparison_group;
      return {
        ...b,
        ...(group && text(group) !== group && { comparison_key: group, comparison_group: text(group) }),
        ...(b.model_snapshot && { model_snapshot: text(b.model_snapshot) }),
        ...(ev && { evaluation: {
          ...ev,
          ...(ev.benchmark_version && { benchmark_version: text(ev.benchmark_version) }),
          ...(ev.reasoning_effort && { reasoning_effort: text(ev.reasoning_effort) }),
          ...(ev.harness && { harness: text(ev.harness) }),
        } }),
      };
    }),
    price_history: model.price_history?.map(p => p.note ? { ...p, note: text(p.note) } : p),
  }));
}
