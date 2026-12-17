import { expect, it } from "vitest";
import { coverage, reviewReasons } from "../src/lib/coverage";
import { makeModel } from "./fixture";

it("aggregates coverage in one model traversal without changing reported fields", () => {
  const published = makeModel({
    verified_at: "2025-11-01",
    dates: { retired: "2027-01" },
    specs: { max_output: 100, knowledge_cutoff: "2024-01", pricing: { input_per_mtok: 0, output_per_mtok: 0 } },
    arch: { type: "dense", source: "https://example.com/a" },
    benchmarks: [{
      name: "MMLU", score: 88, reported_by: "vendor", source: "https://example.com/a", comparison_group: "mmlu",
      evaluation: { benchmark_version: "1", tools: false, reasoning_effort: "standard", harness: "official" },
    }],
    price_history: ["2024-01-01", "2024-02-01"].map(observed_at => ({
      observed_at, input_per_mtok: 0, output_per_mtok: 0, source: "https://example.com/a",
    })),
  });
  const announced = makeModel({ verified_at: "2025-11-02", dates: { ga: null, announced: "2024-01" } });
  // Jan 31 is 91 days after Nov 1 and 90 days after Nov 2.
  const today = "2026-01-31";
  const rows = [published, announced];
  let visits = 0;
  const measured = new Proxy(rows, {
    get(target, key, receiver) {
      if (key === "0" || key === "1") visits += 1;
      return Reflect.get(target, key, receiver);
    },
  });
  expect(coverage(measured, today)).toEqual({
    total: 2, ga: 1, pricing: 1, benchmark: 1, evaluation: 1, comparable: 1,
    architecture: 1, lifecycle: 1, priceHistory: 1, knowledgeCutoff: 1, maxOutput: 1, stale: 1,
  });
  expect(reviewReasons(published, today)).toEqual(["stale"]);
  expect(reviewReasons(announced, today)).toEqual(["ga", "pricing", "benchmark", "architecture"]);
  expect(visits).toBe(rows.length);
});
