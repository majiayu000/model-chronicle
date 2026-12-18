import { expect, test } from "vitest";
import { validateModels } from "../src/lib/validate";
import { makeModel } from "./fixture";

test.each([
  ["0099-03", "0099-02", true],
  ["0099-02", "0099-02", false],
  ["2024-02", "2024-02-01", false],
  ["2024-02-29", "2024-02", false],
  ["2025-02-28", "2025-02", false],
  ["2024-02-29", "2024-02-29", false],
  ["2024-03", "2024-02-29", true],
  ["2025-03-01", "2025-02", true],
  ["2024-02-29", "2024-02-28", true],
])("validates a predecessor dated %s against a successor dated %s", (earlier, later, reversed) => {
  const catalog = [
    { file: "previous.yaml", data: makeModel({ id: "fixture-prev", dates: { ga: earlier } }) },
    { file: "next.yaml", data: makeModel({
      id: "fixture-next",
      predecessor: "fixture-prev",
      dates: { announced: later.startsWith("0099-") ? null : "2024-01-01", ga: later },
    }) },
  ];
  const { errors } = validateModels(catalog);
  expect(errors).toEqual(reversed ? ['next.yaml: predecessor "fixture-prev" 发布晚于本模型'] : []);
});
