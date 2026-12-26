import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import type { Model } from "../src/lib/schema";

const models = JSON.parse(readFileSync(new URL("../public/dataset/models.json", import.meta.url), "utf8")) as Model[];
const pdfSource = "https://platform.claude.com/docs/en/build-with-claude/pdf-support";

test.each(["4-5", "5-5"])("Haiku %s publishes sourced first-party API PDF input", (version) => {
  const id = `claude-haiku-${version}`;
  const model = models.find((item) => item.id === id)!;
  const page = readFileSync(new URL(`../public/model/${id}.html`, import.meta.url), "utf8");
  const overview = `https://platform.claude.com/docs/en/models/haiku-${version}/overview`;
  expect(model.specs.modalities_in).toContain("pdf");
  expect(model.specs.modalities_out).toEqual(["text"]);
  for (const source of [pdfSource, overview]) {
    expect(model.sources).toContain(source);
    expect(page).toContain(`href="${source}"`);
  }
  expect(page).toContain(`输入模态</dt><dd>${model.specs.modalities_in.join(" / ")}`);
});
test("existing positive and retired model controls remain separate", () => {
  expect(models.find((item) => item.id === "claude-opus-4-6")!.specs.modalities_in).toContain("pdf");
  expect(models.find((item) => item.id === "gemini-3-pro")!.specs.modalities_in).toContain("pdf");
  expect(models.find((item) => item.id === "claude-3-5-haiku")!.specs.modalities_in).not.toContain("pdf");
});
