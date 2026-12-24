import { describe, expect, it } from "vitest";
import { validateModels } from "../src/lib/validate";
import { makeModel } from "./fixture";

describe("日期校验诊断", () => {
  it("日期格式有误时继续收集其他文件的错误", () => {
    const result = validateModels([
      { file: "first.yaml", data: makeModel({ dates: { announced: "2026-02-XX" } }) },
      { file: "second.yaml", data: makeModel({ verified_at: "2026-05-05Z" }) },
      { file: "third.yaml", data: makeModel({ verified_at: "2025-02-29" }) },
    ]);
    expect(result.errors).toHaveLength(3);
    expect(result.errors[0]).toMatch(/^first\.yaml: dates\.announced /);
    expect(result.errors[1]).toMatch(/^second\.yaml: verified_at /);
    expect(result.errors[2]).toMatch(/^third\.yaml: verified_at 日期不存在/);
    expect(result.models).toEqual([]);
  });

  it("让无效 Date 对象走字段校验，而不是抛出异常", () => {
    const data = makeModel();
    const result = validateModels([{
      file: "broken.yaml",
      data: { ...data, specs: { ...data.specs, knowledge_cutoff: new Date(NaN) }, verified_at: new Date(NaN) },
    }]);
    expect(result.errors).toEqual(expect.arrayContaining([
      expect.stringMatching(/^broken\.yaml: specs\.knowledge_cutoff /),
      expect.stringMatching(/^broken\.yaml: verified_at /),
    ]));
  });

  it("拒绝不存在的知识截止月份，但保留合法月份和未知值", () => {
    const invalid = ["2025-00", "2025-13"].map((knowledge_cutoff, i) => ({
      file: `invalid-${i}.yaml`, data: makeModel({ id: `invalid-${i}`, specs: { knowledge_cutoff } }),
    }));
    const valid = ["2025-01", "2025-12", null].map((knowledge_cutoff, i) => ({
      file: `valid-${i}.yaml`, data: makeModel({ id: `valid-${i}`, specs: { knowledge_cutoff } }),
    }));
    const result = validateModels([...invalid, ...valid]);
    expect(result.errors).toHaveLength(2);
    expect(result.errors[0]).toMatch(/^invalid-0\.yaml: specs\.knowledge_cutoff /);
    expect(result.errors[1]).toMatch(/^invalid-1\.yaml: specs\.knowledge_cutoff /);
    expect(result.models.map(({ model }) => model.specs.knowledge_cutoff)).toEqual(["2025-01", "2025-12", null]);
  });

  it("保留月份、有效闰日和合法 Date 对象的精度", () => {
    const data = makeModel({ dates: { ga: "2024-02" } });
    const result = validateModels([{
      file: "valid.yaml",
      data: { ...data, specs: { ...data.specs, knowledge_cutoff: new Date("2023-12-31") }, verified_at: new Date("2024-02-29") },
    }]);
    expect(result.errors).toEqual([]);
    expect(result.models[0].model).toMatchObject({
      dates: { ga: "2024-02" },
      specs: { knowledge_cutoff: "2023-12" },
      verified_at: "2024-02-29",
    });
  });
});
