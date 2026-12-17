import type { Model } from "./schema";

export type ReviewReason = "ga" | "pricing" | "benchmark" | "comparison" | "architecture" | "stale";

const isStale = (verifiedAt: string, todayMs: number) =>
  (todayMs - Date.parse(verifiedAt)) / 86_400_000 > 90;

export function reviewReasons(model: Model, today: string): ReviewReason[] {
  const reasons: ReviewReason[] = [];
  if (!model.dates.ga) reasons.push("ga");
  if (model.specs.pricing.input_per_mtok === null || model.specs.pricing.output_per_mtok === null) reasons.push("pricing");
  if (!model.benchmarks.length) reasons.push("benchmark");
  else if (!model.benchmarks.some((b) => b.comparison_group && b.evaluation)) reasons.push("comparison");
  if (!model.arch) reasons.push("architecture");
  if (isStale(model.verified_at, Date.parse(today))) reasons.push("stale");
  return reasons;
}

export function coverage(models: Model[], today: string) {
  const result = {
    total: models.length, ga: 0, pricing: 0, benchmark: 0, evaluation: 0,
    comparable: 0, architecture: 0, lifecycle: 0, priceHistory: 0,
    knowledgeCutoff: 0, maxOutput: 0, stale: 0,
  };
  const todayMs = Date.parse(today);
  models.forEach((m) => {
    if (m.dates.ga) result.ga++;
    if (m.specs.pricing.input_per_mtok !== null && m.specs.pricing.output_per_mtok !== null) result.pricing++;
    if (m.benchmarks.length) result.benchmark++;
    let evaluated = false;
    for (const benchmark of m.benchmarks) {
      if (!benchmark.evaluation) continue;
      evaluated = true;
      if (benchmark.comparison_group) {
        result.comparable++;
        break;
      }
    }
    if (evaluated) result.evaluation++;
    if (m.arch) result.architecture++;
    if (m.dates.deprecated || m.dates.retired) result.lifecycle++;
    if ((m.price_history?.length ?? 0) > 1) result.priceHistory++;
    if (m.specs.knowledge_cutoff !== null) result.knowledgeCutoff++;
    if (m.specs.max_output !== null) result.maxOutput++;
    if (isStale(m.verified_at, todayMs)) result.stale++;
  });
  return result;
}
