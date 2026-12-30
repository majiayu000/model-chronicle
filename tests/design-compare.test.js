import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { makeModel } from "./fixture";

function load(extra = []) {
  const records = ["anthropic/claude-opus-4", "anthropic/claude-sonnet-4", "openai/gpt-5-mini", "openai/gpt-5-nano", "openai/gpt-4o", ...extra]
    .map(id => parse(readFileSync(new URL("../data/models/" + id + ".yaml", import.meta.url), "utf8")));
  return runtime(records);
}

function runtime(records, lang) {
  const window = { __CHRONICLE_MODELS__: records, scrollTo() {} };
  const labels = readFileSync(new URL(lang === "en" ? "../src/generated/languages.en.json" : "../src/generated/languages.json", import.meta.url), "utf8");
  const document = { documentElement: { lang }, getElementById: id => id === "language-names" ? { textContent: labels } : null };
  const context = createContext({ window, URL, URLSearchParams, document });
  for (const name of ["catalog-tools.js", "chronicle.js", "chronicle-route.js", "chronicle-ext2.js", "chronicle-inspect.js", "chronicle-ext.js"]) {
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

  it("compares language sets independently of source order without mutating records", () => {
    const source = "https://example.com/list";
    const models = [["ko", "en"], ["en", "ko"], ["en"]].map((codes, i) =>
      makeModel({ id: "lang-" + i, languages: { codes, source } }));
    models[0].specs.modalities_in = ["text", "image"];
    models[1].specs.modalities_in = ["image", "text"];
    models[2].specs.modalities_in = ["text"];
    for (const lang of ["zh-CN", "en"]) {
      const mc = runtime(models, lang);
      const compare = second => mc.ext2({ view: "compare", cmp: ["lang-0", second], diffOnly: true }, () => {}).cp;
      const labels = lang === "en" ? ["Documented languages", "Input modalities"] : ["已列明的语言", "输入模态"];
      for (const label of labels) {
        expect(compare("lang-1").specs.some(r => r.label === label)).toBe(false);
        expect(compare("lang-2").specs.some(r => r.label === label)).toBe(true);
      }
    }
    expect(models[0].languages.codes).toEqual(["ko", "en"]);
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
    const result = mc.ext2({ view: "compare", pal: true, cmp: ["claude-opus-4", "claude-sonnet-4", "gpt-5-mini", "gpt-5-nano"] }, change => changes.push(change));
    expect(result.cp.full).toBe(true);
    for (const hit of result.pal.hits) hit.add(event);
    expect(changes).toEqual([]);
  });
});

describe("localized evidence and model status", () => {
  const source = "https://example.org/languages";
  const review = { zh: "渠道日期不同", en: "Dates vary by channel." };
  const records = [
    makeModel({
      id: "unknown", name: "Unknown", vendor: "iflytek", open_weights: null, review,
      languages: { codes: ["zh", "en"], source }, specs: { modalities_in: [], modalities_out: [] },
    }),
    makeModel({ id: "closed", name: "Closed", open_weights: false, reasoning: false }),
    makeModel({ id: "open", name: "Open", open_weights: true, reasoning: true }),
  ];

  it.each([
    [undefined, "权重", "推理", "输入模态", "已列明的语言", "核实说明", "未核实", "中文、英语", review.zh, "来源"],
    ["en", "Weights", "Reasoning", "Input modalities", "Documented languages", "Review note", "Unverified", "Chinese, English", review.en, "Source"],
  ])("agrees on evidence in comparison and detail with language %s", (lang, weights, reasoning, input, languages, note, unknown, names, reviewText, sourceLabel) => {
    const mc = runtime(records, lang);
    const cmp = records.map(m => m.id);
    const { cp } = mc.ext2({ view: "compare", cmp }, () => {});
    const cells = label => cp.specs.find(r => r.label === label).cells;
    const { d } = mc.inspect({ view: "detail", id: "unknown" }, () => {}, mc.models, () => {}, {});
    const detail = label => d.specRows.find(r => r.label === label);
    expect(mc.byId.unknown.reasoning).toBeUndefined();
    expect(mc.byId.unknown.open_weights).toBeNull();
    for (const label of [weights, reasoning, input]) {
      expect(cells(label)[0].v).toBe(unknown);
      expect(detail(label).value).toBe(unknown);
    }
    expect(cells(weights).map(c => c.v)).toEqual(lang ? [unknown, "Closed weights", "Open weights"] : [unknown, "闭源", "开放权重"]);
    expect(cells(reasoning).map(c => c.v)).toEqual(lang ? [unknown, "Not supported", "Supported"] : [unknown, "不支持", "支持"]);
    expect(cells(languages)[0]).toMatchObject({ v: names, source, sourceLabel });
    expect(cells(languages)[1]).toMatchObject({ v: unknown, source: undefined });
    expect(detail(languages)).toMatchObject({ value: names, source, sourceLabel });
    expect(d.sources.map(s => s.url)).toContain(source);
    expect(cells(note).map(c => c.v)).toEqual([reviewText, "—", "—"]);
    expect(detail(note).value).toBe(reviewText);
    expect(mc.byId.unknown.vendorLabel).toBe(lang ? "iFLYTEK Spark" : "讯飞星火");
    const search = mc.ext2({ view: "compare", pal: true, cmp, q: lang ? "讯飞星火" : "iFLYTEK Spark" }, () => {}).pal;
    expect(search.hits.map(h => h.name)).toEqual(["Unknown"]);
    if (lang) expect(JSON.stringify([cp.specs, d.specRows, d.facts, d.life, search.hits])).not.toMatch(/\p{Script=Han}/u);
  });

  it("excludes unknown weight access from both sides of the catch-up comparison", () => {
    const models = records.map((m, i) => ({
      ...m, dates: { ...m.dates, ga: `2026-01-0${i + 1}` },
      benchmarks: [{
        name: "MMLU", comparison_group: "Same setup", score: [99, 70, 80][i],
        reported_by: "vendor", evaluation: { benchmark_version: "MMLU", tools: false },
      }],
    }));
    const mc = runtime(models, "en");
    const state = { ...mc.initState(), bench: "MMLU" };
    const { trend } = mc.inspect({ ...state, view: "trends" }, () => {}, mc.models, () => {}, {});
    expect(trend).toMatchObject({ bestAll: 99, bestClosed: 70, bestOpen: 80 });
    expect(trend.points[0].protocol).toContain("Weight access unverified");
    expect(trend.runs.find(r => r.name === "Unknown").access).toBe("Unverified");
    const { cu } = mc.ext({ ...state, view: "catchup" }, () => {});
    expect(cu.rows.map(r => [r.name, r.openName, r.lagLabel])).toEqual([["Closed", "Open", "1 day"]]);
    const { co } = mc.ext({ ...state, view: "cost" }, () => {});
    expect(co.empty).toBe(true);
    expect(JSON.stringify([cu, co, trend])).not.toMatch(/\p{Script=Han}/u);
    const onlyOpenAndUnknown = runtime([models[0], models[2]], "en");
    expect(onlyOpenAndUnknown.ext({ ...state, view: "catchup" }, () => {}).cu).toMatchObject({ rows: [], insufficient: true });
  });

  it("localizes architecture details and preserves approximate intervals", () => {
    const mc = runtime([makeModel({ arch: { type: "moe", total: 64, active: 8, attn: "GQA", heads: 8, kv: 2, experts: 16, topk: 2, shared: 1, vision: "early" } })], "en");
    const diag = mc.archDiagram(mc.models[0]);
    expect(diag.attnDetail).toBe("8 Q heads / 2 KV heads");
    expect(diag.expertsLabel).toContain("2 active per token");
    expect(mc.archDiagram({ arch: { type: "dense", attn: "GQA", heads: 4, kv: 1 } }).attnDetail).toBe("4 Q heads / 1 KV head");
    expect(JSON.stringify(diag)).not.toMatch(/\p{Script=Han}/u);
    expect(mc.fmtGap("2025-12", "2026-01-05")).toBe("About 1 month");
    expect(mc.fmtGap("2026-03-01", "2026-03-03")).toBe("2 days");
  });
});
