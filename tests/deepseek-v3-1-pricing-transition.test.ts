import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "vitest";
import type { Model } from "../src/lib/schema";

const json = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
const model = (json("../public/dataset/models.json") as Model[]).find((item) => item.id === "deepseek-v3-1")!;
const page = readFileSync(new URL("../public/model/deepseek-v3-1.html", import.meta.url), "utf8");
const launchSource = "https://api-docs.deepseek.com/news/news250821/";

test("DeepSeek-V3.1's model page distinguishes its release from the API pricing transition", () => {
  const highlight = "V3.1 于 2025-08-21 发布，API 当时沿用原价格政策；2025-09-05 16:00 UTC 起执行新版价格，同时取消夜间优惠。";
  assert.ok(model.highlights.includes(highlight), "missing pricing transition in the exported model");
  assert.ok(page.includes("<h2>这一代的关键变化</h2><ul><li>" + highlight + "</li>"), "missing visible transition highlight");
  assert.ok(model.sources.includes(launchSource));
  assert.ok(page.includes('href="' + launchSource + '"'));
});

test("the pricing-transition note does not become a launch rate or a dated observation", () => {
  assert.equal(model.dates.announced, "2025-08-21");
  assert.equal(model.dates.ga, "2025-08-21");
  assert.deepEqual(model.specs.pricing, { input_per_mtok: null, output_per_mtok: null });
  assert.equal(model.price_history, undefined);
  assert.ok(page.includes("<dt>发布时标准 API 价格</dt><dd>未核实</dd>"));
  assert.ok(!page.includes("<h2>有来源的价格观测</h2>"));
});
