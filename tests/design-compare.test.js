import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";

function load(extra = []) {
  const records = ["anthropic/claude-opus-4", "anthropic/claude-sonnet-4", "openai/gpt-5-mini", "openai/gpt-5-nano", "openai/gpt-4o", ...extra]
    .map(id => parse(readFileSync(new URL("../data/models/" + id + ".yaml", import.meta.url), "utf8")));
  const window = { __CHRONICLE_MODELS__: records, scrollTo() {} };
  const context = createContext({ window, URL, URLSearchParams });
  for (const name of ["catalog-tools.js", "chronicle.js", "chronicle-route.js", "chronicle-ext2.js"]) {
    runInContext(readFileSync(new URL("../public/graph-v2/" + name, import.meta.url), "utf8"), context);
  }
  return window.MC;
}

const event = { preventDefault() {}, stopPropagation() {} };

describe("design model comparison", () => {
  it("keeps different token limits visible even when they round to the same label", () => {
    const mc = load(["amazon/amazon-nova-2-lite", "openai/gpt-4-1", "baidu/ernie-5-5-flash-preview", "google/gemini-4-argon"]);
    const cmp = ["amazon-nova-2-lite", "gpt-4-1", "ernie-5-5-flash-preview", "gemini-4-argon"];
    for (const diffOnly of [true, false]) {
      const { specs, heads } = mc.ext2({ view: "compare", cmp, diffOnly }, () => {}).cp;
      expect(mc.route.parse(heads[1].href)).toMatchObject({ view: "detail", id: cmp[1], diffOnly, cmp });
      const context = specs.find(row => row.label === "上下文窗口");
      expect(context?.cells.map(c => c.v)).toEqual(["1,000,000", "1,047,576", "1,048,576", "1,048,576"]);
      expect(context.cells.map(c => c.best)).toEqual([false, false, true, true]);
      const output = specs.find(row => row.label === "最大输出");
      expect(output.cells.map(c => c.v)).toEqual(["65,536", "32,768", "1,000,000", "1,048,576"]);
      expect(output.cells.map(c => c.best)).toEqual([false, false, false, true]);
    }
  });

  it("still hides equal or all-missing limits and keeps unambiguous units compact", () => {
    const mc = load();
    const rows = cmp => mc.ext2({ view: "compare", cmp, diffOnly: true }, () => {}).cp.specs;
    const sameContext = rows(["claude-opus-4", "claude-sonnet-4"]);
    expect(sameContext.find(r => r.label === "最大输出").cells.map(c => c.v)).toEqual(["32K", "64K"]);
    mc.byId["claude-opus-4"].specs.max_output = null;
    mc.byId["claude-sonnet-4"].specs.max_output = null;
    const same = rows(["claude-opus-4", "claude-sonnet-4"]);
    expect(same.some(r => ["上下文窗口", "最大输出"].includes(r.label))).toBe(false);
    const mixed = rows(["claude-opus-4", "gpt-5-mini"]);
    expect(mixed.find(r => r.label === "上下文窗口").cells.map(c => c.v)).toEqual(["200K", "400K"]);
    expect(mixed.find(r => r.label === "最大输出").cells.map(c => c.v)).toEqual(["—", "128K"]);
  });

  it("shows unverified scores without claiming a benchmark winner", () => {
    const mc = load();
    const result = mc.ext2({ view: "compare", cmp: ["gpt-5-mini", "gpt-5-nano"] }, () => {});
    const row = result.cp.bench.find(row => row.label === "SWE-bench Verified");
    expect(row.cells.map(cell => cell.v)).toEqual([71, 54.7]);
    expect(row.cells.some(cell => cell.best)).toBe(false);
    expect(result.cp.heads.map(head => head.wins)).toEqual([0, 0]);
  });

  it("ranks only the verified comparison group when mixed with other scores", () => {
    const mc = load();
    const result = mc.ext2({ view: "compare", cmp: ["claude-opus-4", "claude-sonnet-4", "gpt-5-mini"] }, () => {});
    const row = result.cp.bench.find(row => row.label === "SWE-bench Verified");
    expect(row.cells.map(cell => cell.best)).toEqual([false, true, false]);
    expect(result.cp.heads.map(head => head.wins)).toEqual([0, 1, 0]);
  });

  it("preserves an empty selection and skips unknown model IDs", () => {
    const mc = load();
    expect(mc.ext2({ view: "compare", cmp: [] }, () => {}).cp.empty).toBe(true);
    expect(mc.ext2({ view: "compare", cmp: ["missing"] }, () => {}).cp.n).toBe(0);
  });

  it("prevents a fifth model or duplicate from being added through search", () => {
    const mc = load();
    const changes = [];
    const result = mc.ext2({ view: "compare", cmp: ["claude-opus-4", "claude-sonnet-4", "gpt-5-mini", "gpt-5-nano"] }, change => changes.push(change));
    expect(result.cp.full).toBe(true);
    for (const hit of result.pal.hits) hit.add(event);
    expect(changes).toEqual([]);
  });
});
