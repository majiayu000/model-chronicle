import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import type { Model } from "../src/lib/schema";

const models = JSON.parse(readFileSync(new URL("../public/dataset/models.json", import.meta.url), "utf8")) as Model[];
const pdfSource = "https://platform.claude.com/docs/en/build-with-claude/pdf-support";
const statusSource = "https://platform.claude.com/docs/en/about-claude/model-deprecations";

test.each(["claude-sonnet-4-6", "claude-opus-4-6"])("%s publishes sourced first-party PDF input support", (id) => {
  const model = models.find((item) => item.id === id)!;
  const page = readFileSync(new URL(`../public/model/${id}.html`, import.meta.url), "utf8");
  expect(model.specs.modalities_in).toContain("pdf");
  expect(model.specs.modalities_out).not.toContain("pdf");
  for (const source of [pdfSource, statusSource]) {
    expect(model.sources).toContain(source);
    expect(page).toContain(`href="${source}"`);
  }
  expect(page).toContain(`输入模态</dt><dd>${model.specs.modalities_in.join(" / ")}`);
});

test("the existing Gemini PDF input remains a separate positive control", () => {
  expect(models.find((item) => item.id === "gemini-3-pro")!.specs.modalities_in).toContain("pdf");
});
