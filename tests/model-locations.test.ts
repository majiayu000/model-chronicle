import { expect, it } from "vitest";
import { makeModel } from "./fixture";
import { modelLocationErrors } from "../scripts/model-locations";

const model = makeModel({ id: "m-1", vendor: "anthropic" });
const errors = (file: string) => modelLocationErrors([{ file, model }]);

it("accepts both native separators for the same model", () => {
  expect(errors("data/models/anthropic/m-1.yaml")).toEqual([]);
  expect(errors("data\\models\\anthropic\\m-1.yaml")).toEqual([]);
});

it("still reports the original path and each mismatch", () => {
  for (const file of ["data/models/openai/m-2.yaml", "data\\models\\openai\\m-2.yaml"]) {
    expect(errors(file)).toEqual([
      file + ': 文件名与 id "m-1" 不一致',
      file + ': 目录与 vendor "anthropic" 不一致',
    ]);
  }
});

it("does not split a literal backslash inside a POSIX directory name", () => {
  expect(errors("data/models/wrong\\anthropic/m-1.yaml")).toHaveLength(1);
});
