import { describe, expect, it } from "vitest";
import { validateModels } from "../src/lib/validate";
import { makeModel } from "./fixture";

describe("嵌套字段校验", () => {
  const model = makeModel();
  const benchmark = { name: "MMLU", score: 0, reported_by: "vendor", source: model.sources[0] };

  it.each([
    ["dates", "retire", { ...model, dates: { ...model.dates, retire: "2024-05-20" } }],
    ["specs", "max_outputs", { ...model, specs: { ...model.specs, max_outputs: 4096 } }],
    ["specs.pricing", "input_per_token", {
      ...model, specs: { ...model.specs, pricing: { ...model.specs.pricing, input_per_token: 3 } },
    }],
    ["benchmarks.0", "evaluaton", { ...model, benchmarks: [{ ...benchmark, evaluaton: { tools: false } }] }],
  ] as const)("拒绝 %s 中会被静默丢弃的 %s", (path, key, data) => {
    const result = validateModels([{ file: "sample.yaml", data }]);
    expect(result.errors.join()).toContain(`sample.yaml: ${path} `);
    expect(result.errors.join()).toContain(key);
    expect(result.models).toEqual([]);
  });

  it("保留合法的零值和部分已知的评测条件", () => {
    const data = { ...model, benchmarks: [{ ...benchmark, evaluation: { tools: false } }] };
    const result = validateModels([{ file: "sample.yaml", data }]);
    expect(result.errors).toEqual([]);
    expect(result.models[0].model).toEqual(data);
  });
});
