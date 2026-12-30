import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { describe, expect, it } from "vitest";
import { generationTable, vendorName } from "../scripts/build-discovery";
import { catalogDocument, makeModel } from "./fixture";

const records = JSON.parse(readFileSync(new URL("../src/generated/models.json", import.meta.url), "utf8"));
function load(lang, models = records) {
  const window = { __CHRONICLE_MODELS__: models, scrollTo() {} };
  const context = createContext({ window, URL, URLSearchParams, document: catalogDocument() });
  if (lang) context.document = { documentElement: { lang } };
  for (const file of ["catalog-tools.js", "chronicle.js", "chronicle-vm.js", "chronicle-route.js", "chronicle-ext.js", "chronicle-ext2.js"]) runInContext(readFileSync(new URL(`../public/graph-v2/${file}`, import.meta.url), "utf8"), context);
  return { mc: window.MC, tools: window.MCCatalog, context };
}

it("pages the time axis without narrowing exports or losing late shared rows", () => {
  const { mc, context } = load();
  mc.today = "2026-09-30";
  context.DCLogic = class {};
  context.React = { Component: class {}, createElement() {} };
  for (const file of ["chronicle-timeline.js", "chronicle-visibility.js", "chronicle-forecast.js", "chronicle-inspect.js"])
    runInContext(readFileSync(new URL(`../public/graph-v2/${file}`, import.meta.url), "utf8"), context);
  runInContext(readFileSync(new URL("../src/design/application.js", import.meta.url), "utf8") + "\nwindow.App = Component;", context);
  const render = (state = {}, app = new context.window.App()) => {
    app.props = {};
    app.state = { ...mc.initState(), ready: true, ...state };
    return app.renderVals();
  };
  const full = mc.vm(mc.initState(), () => {}), first = render();
  expect(first.tl.rows.length).toBeLessThan(full.tl.rows.length);
  expect(first.tl.moreRows).toBeTruthy();
  expect(first.exportModels.map(m => m.id)).toEqual(full.exportModels.map(m => m.id));
  expect(first.shown).toBe(full.shown);
  const late = full.tl.rows.findLast(r => r.hasHistory);
  const archived = full.tl.rows.findLast(r => r.archive);
  const grouped = full.tl.rows.flatMap(r => r.versions || []).findLast(v => v.n > 1);
  for (const [field, id, expanded] of [
    ["history", late.key, r => r.historyOpen],
    ["archives", archived.key.slice("archive-".length), r => r.archiveOpen],
    ["variants", grouped.key, r => r.versions?.some(v => v.expanded)],
  ]) {
    const hash = mc.route.serialize({ ...mc.initState(), [field]: [id] });
    const app = new context.window.App();
    const page = render(mc.route.parse(hash), app);
    expect(page.tl.rows.some(expanded)).toBe(true);
    const collapsed = render({}, app);
    expect(collapsed.tl.rows.map(r => r.key)).toEqual(page.tl.rows.map(r => r.key));
  }
});

describe("catalog search and tools", () => {
  it("reveals the initialized interface and removes the loading indicator only when ready", () => {
    const loading = { removed: false, remove() { this.removed = true; } };
    const documentElement = { dataset: {} };
    const window = {};
    const context = createContext({
      window,
      document: { documentElement, querySelector: () => null, getElementById: id => id === "site-loading" ? loading : null },
      DCLogic: class {},
    });
    runInContext(readFileSync(new URL("../src/design/application.js", import.meta.url), "utf8") + "\nwindow.App = Component;", context);
    const app = new window.App();
    app.componentDidUpdate();
    expect(loading.removed).toBe(false);
    expect(documentElement.dataset.appReady).toBeUndefined();
    app.state.ready = true;
    app.componentDidUpdate();
    expect(loading.removed).toBe(true);
    expect(documentElement.dataset.appReady).toBe("true");
  });
  it("normalizes spelling, prioritizes exact models, and exposes all results", () => {
    const { mc } = load();
    const search = (q, extra = {}) => mc.ext2({ ...mc.initState(), pal: true, q, ...extra }, () => {}).pal;
    expect(search("gpt 4o").hits[0].name).toBe("GPT-4o");
    expect(search("Jais-Family-13B-Chat").hits[0].name).toBe("Jais-Family-13B-Chat");
    expect(search("Jais-Family-1.3B-Chat").hits[0].name).toBe("Jais-Family-1.3B-Chat");
    expect(search("千问").count).toBe(records.filter(m => m.vendor === "qwen").length);
    expect(search("千问").hits).toHaveLength(8);
    expect(search("千问").hasMore).toBe(true);
    expect(search("千问", { searchAll: true }).hits).toHaveLength(search("千问").count);
  });
  it("preserves a full translated model query and comparison group across editions", () => {
    const english = JSON.parse(readFileSync(new URL("../src/generated/models.en.json", import.meta.url), "utf8"));
    const { tools } = load();
    for (const list of [records, english]) {
      for (const query of ["讯飞星火 X2 Flash", "iFLYTEK Spark X2 Flash"]) {
        expect(tools.search(list, query).map(m => m.id)).toEqual(["spark-x2-flash"]);
      }
    }
    const item = english.flatMap(m => m.benchmarks).find(b => b.comparison_key);
    const { mc } = load("en", english);
    const key = { [item.name]: item.comparison_key };
    const state = mc.route.parse("#/trends?" + new URLSearchParams({ groups: JSON.stringify(key) }));
    expect(state.groups[item.name]).toBe(item.comparison_group);
    expect(JSON.parse(new URLSearchParams(mc.route.serialize(state).split("?")[1]).get("groups"))).toEqual(key);
  });

  it("respects the language the vendor actually names", () => {
    const { tools } = load();
    const sample = records.filter(m => ["llama-4-scout", "tiny-aya-global", "aya-101"].includes(m.id));
    expect(tools.filter(sample, { language: "tl" }).map(m => m.id)).toEqual(["llama-4-scout", "tiny-aya-global"]);
    expect(tools.filter(sample, { language: "fil" }).map(m => m.id)).toEqual(["aya-101"]);
  });

  it("keeps disputed fields out of hard filters while retaining verified neighboring facts", () => {
    const { tools } = load();
    const matches = (id, options) => tools.filter(records.filter(m => m.id === id), options).length;
    expect(matches("seed-1-8", { output: "80000" })).toBe(0);
    expect(matches("hunyuan-a13b", { output: "32000" })).toBe(0);
    expect(matches("hunyuan-a13b", { context: "262144" })).toBe(1);
    expect(matches("gpt-5-3-instant", { reasoning: "1" })).toBe(0);
    expect(matches("gpt-5-3-instant", { modality: "pdf" })).toBe(1);
    expect(matches("gpt-5-5-instant", { modality: "pdf" })).toBe(0);
    expect(matches("gpt-5-5-instant", { modality: "image" })).toBe(1);
    expect(matches("llama-3-3-8b", { open: "1" })).toBe(0);
    expect(matches("spark-x2-flash", { exclude: "1" })).toBe(1);
  });

  it("finds canonical vendor IDs alongside translated labels in the finder and palette", () => {
    const { tools, mc } = load();
    const labels = { zhipu: "Z.ai / 智谱", moonshot: "Kimi / 月之暗面" };
    const search = q => mc.ext2({ ...mc.initState(), pal: true, q, searchAll: true }, () => {}).pal.hits;
    for (const [vendor, queries] of [["zhipu", ["Zhi Pu", "智谱", "Z.ai"]], ["moonshot", ["moonshot", "Kimi"]]]) {
      const expected = records.filter(m => m.vendor === vendor);
      expect(expected.length).toBeGreaterThan(0);
      for (const q of queries) {
        expect(tools.search(records, q, labels).map(m => m.id)).toEqual(expect.arrayContaining(expected.map(m => m.id)));
        expect(search(q).map(hit => hit.name)).toEqual(expect.arrayContaining(expected.map(m => m.name)));
      }
    }
    expect(search("glm 5.3")[0].name).toBe("GLM-5.3");
  });

  it("opens the keyboard-selected search result and ignores composition Enter", () => {
    const { mc } = load();
    let state = { ...mc.initState(), pal: true, q: "gpt 4o" };
    const set = patch => { state = { ...state, ...patch }; };
    mc.ext2(state, set).pal.onKey({ key: "ArrowDown", preventDefault() {} });
    expect(state.searchIndex).toBe(1);
    mc.ext2(state, set).pal.onKey({ key: "Enter", isComposing: true });
    expect(state.view).toBe("timeline");
    mc.ext2(state, set).pal.onKey({ key: "Enter", preventDefault() {} });
    expect(state.id).toBe("gpt-4o-mini");
  });
  it("round-trips thresholds and difference-only comparison", () => {
    const { mc } = load();
    const state = { ...mc.initState(), view: "cost", bench: "SWE-bench Verified", thr: { "SWE-bench Verified": 85 }, diffOnly: true };
    const restored = { ...mc.initState(), ...mc.route.parse(mc.route.serialize(state)) };
    expect(mc.ext(restored, () => {}).co.thr).toBe(85);
    expect(restored.diffOnly).toBe(true);
    expect(mc.route.parse("#/cost?bench=SWE-bench+Verified&threshold=1000").thr).toBeUndefined();
  });
  it("does not equate missing open-weight evidence with failure to catch up", () => {
    const { mc } = load();
    const result = mc.ext({ ...mc.initState(), view: "catchup", bench: "SWE-bench Verified" }, () => {}).cu;
    expect(result.insufficient).toBe(true);
    expect(result.rows).toEqual([]);
    expect(result.pendingDays).toBe("—");
    expect(result.pendingSub).toContain("资料不足");
  });
  it("defaults to a usable verified comparison and can omit identical rows", () => {
    const { mc } = load();
    const full = mc.ext2({ ...mc.initState(), view: "compare" }, () => {}).cp;
    expect(full.hasBench).toBe(true);
    expect(full.heads.length).toBeGreaterThanOrEqual(2);
    const diff = mc.ext2({ ...mc.initState(), view: "compare", diffOnly: true }, () => {}).cp;
    expect(diff.specs.length).toBeLessThan(full.specs.length);
    expect(diff.specs.every(r => new Set(r.cells.map(c => c.v)).size > 1)).toBe(true);
  });
  it("keeps unknown specifications out of positive filters and preserves month precision", () => {
    const { tools } = load();
    const model = structuredClone(records[0]);
    model.specs.context_window = null;
    expect(tools.filter([model], { context: 1 })).toEqual([]);
    model.dates.ga = "2026-09";
    expect(tools.filter([model], { from: "2026-09-25", to: "2026-10-01" })).toHaveLength(1);
    expect(tools.filter([model], { from: "2026-10-01" })).toEqual([]);
  });
  it("filters PDF inputs without including models that only output PDF", () => {
    const { tools } = load();
    const supports = structuredClone(records[0]);
    supports.specs.modalities_in = ["text", "pdf"];
    const outputOnly = structuredClone(records[1]);
    outputOnly.specs.modalities_in = ["text"];
    outputOnly.specs.modalities_out = ["pdf"];
    const unknown = structuredClone(records[2]);
    unknown.specs.modalities_in = [];
    expect(tools.filter([supports, outputOnly, unknown], { modality: "pdf" })).toEqual([supports]);
    const actualPdf = records.filter(model => model.specs.modalities_in.includes("pdf"));
    expect(actualPdf.length).toBeGreaterThan(0);
    expect(tools.filter(records, { modality: "pdf" })).toEqual(actualPdf);
  });

  it("filters only vendor-listed languages independently of the interface and other criteria", () => {
    const chinese = makeModel({
      id: "chinese", open_weights: true,
      languages: { codes: ["en", "zh"], source: "https://example.com/languages" },
    });
    const english = makeModel({
      id: "english", open_weights: null, languages: { codes: ["en"], source: "https://example.com/en" },
    });
    const unknown = makeModel({ name: "English and Chinese", highlights: ["Supports multilingual prompts"] });
    const models = [unknown, chinese, english];
    for (const lang of ["zh-CN", "en"]) {
      const { tools } = load(lang);
      expect(tools.filter(models, { language: "" })).toEqual(models);
      expect(tools.filter(models, { language: "zh" })).toEqual([chinese]);
      expect(tools.filter(models, { language: "en" })).toEqual([chinese, english]);
      expect(tools.filter(models, { language: "en", open: "1" })).toEqual([chinese]);
      expect(tools.filter(models, { language: "ja" })).toEqual([]);
      expect(tools.filter(models, { language: "en", modality: "audio" })).toEqual([]);
    }
  });

  it("keeps unknown evidence distinct from false across generation tables and exports", () => {
    const reviewed = makeModel({
      open_weights: null, specs: { modalities_in: [], modalities_out: [] },
      languages: { codes: ["zh", "de"], source: "https://example.com/languages" },
      review: { zh: "仅有公告", en: "Announcement <only>" },
    });
    const en = generationTable([reviewed], true);
    expect(en).toContain("Chinese, German");
    expect(en).toContain("Announcement &lt;only&gt;");
    expect(en).not.toMatch(/[\p{Script=Han}]/u);
    for (const label of ["Open weights", "Reasoning", "Input types", "Output types"]) {
      expect(en).toContain(`${label}</th><td>Unverified</td>`);
    }
    expect(generationTable([reviewed])).toContain("仅有公告");
    expect(generationTable([makeModel()])).toContain("开放权重</th><td>否</td>");
    expect(vendorName("qwen", true)).toContain("Qwen");
    expect(vendorName("qwen")).toContain("通义千问");
    const csv = load("en").tools.csv([reviewed]);
    expect(csv).toContain('"languages","language_source","review"');
    expect(csv).toContain('"zh | de","https://example.com/languages","Announcement <only>"');
    expect(csv).not.toContain('"false"');
    expect(load().tools.csv([reviewed])).toContain("仅有公告");
  });

  it("combines inclusive output, launch price, reasoning and existing filters without using historical prices", () => {
    const { tools } = load();
    const priced = makeModel({
      reasoning: true, open_weights: true,
      specs: {
        max_output: 8192, context_window: 128000, modalities_in: ["image"],
        pricing: { input_per_mtok: 0.075, output_per_mtok: 1.25 },
      },
      price_history: [{ observed_at: "2025-02-01", input_per_mtok: 0, output_per_mtok: 0, source: "https://example.com/a" }],
    });
    const filters = { context: "128000", output: "8192", inputPrice: "0.075", outputPrice: "1.25", reasoning: "1", open: "1", modality: "image" };
    expect(tools.filter([priced], filters)).toEqual([priced]);
    for (const diff of [{ inputPrice: 0 }, { outputPrice: "1.249" }, { output: 8193 }, { context: 128001 }]) {
      expect(tools.filter([priced], { ...filters, ...diff })).toEqual([]);
    }
    for (const reasoning of [undefined, false]) {
      expect(tools.filter([{ ...priced, reasoning }], filters)).toEqual([]);
    }
    const unknown = makeModel({ price_history: priced.price_history });
    for (const key of ["output", "context", "inputPrice", "outputPrice"]) {
      expect(tools.filter([unknown], { [key]: 0 })).toEqual([]);
      expect(tools.filter([unknown], { [key]: "" })).toEqual([unknown]);
    }
    const free = makeModel({ specs: { pricing: { input_per_mtok: 0, output_per_mtok: 0 } } });
    expect(tools.filter([free, unknown], { inputPrice: "0", outputPrice: "0" })).toEqual([free]);
  });

  it("excludes confirmed lifecycle dates only once reached, retaining undated and pending models", () => {
    const { tools } = load();
    const unknown = makeModel(), pending = makeModel({ dates: { retired: "2026-09-15" } });
    const thisMonth = makeModel({ dates: { deprecated: "2026-09" } });
    const models = [
      unknown, pending, thisMonth, makeModel({ dates: { deprecated: "2026-09-14" } }),
      makeModel({ dates: { retired: "2026-08" } }), makeModel({ dates: { retired: "2026-09-01" } }),
    ];
    expect(tools.filter(models, {}, "2026-09-14")).toEqual(models);
    expect(tools.filter(models, { exclude: "1" }, "2026-09-14")).toEqual([unknown, pending, thisMonth]);
    expect(tools.filter(models, { exclude: "1" }, "2026-10-01")).toEqual([unknown]);
  });

  it("sorts verified values first, preserving ties, source order and CSV row order", () => {
    const { tools } = load();
    const unknown = makeModel({ id: "unknown", dates: { ga: "2026-01-01" } });
    const first = makeModel({ id: "first", specs: { max_output: 2048, context_window: 100000, pricing: { input_per_mtok: 1, output_per_mtok: 5 } } });
    const second = makeModel({ id: "second", specs: { max_output: 8192, context_window: 50000, pricing: { input_per_mtok: 2, output_per_mtok: 0 } } });
    const models = [unknown, first, second];
    for (const sort of ["context", "inputPrice", "oldest"]) {
      expect(tools.filter(models, { sort })).toEqual([first, second, unknown]);
    }
    for (const sort of ["output", "outputPrice"]) {
      expect(tools.filter(models, { sort })).toEqual([second, first, unknown]);
    }
    expect(tools.filter(models, { sort: "newest" })).toEqual([unknown, first, second]);
    expect(models).toEqual([unknown, first, second]);
    const [head, ...rows] = tools.csv(tools.filter(models, { sort: "outputPrice" })).split("\r\n");
    expect(head).toContain('"modalities_in","open_weights","reasoning","deprecated","retired"');
    expect(rows.map(row => row.split('"')[1])).toEqual(["second", "first", "unknown"]);
    expect(rows[2]).toMatch(/"false","","","","text","","",""$/);
  });

  it("calculates explicit usage without inventing missing prices", () => {
    const { tools } = load();
    const price = { input_per_mtok: 2, output_per_mtok: 10 };
    expect(tools.estimate(price, 3000, 1000, 1000)).toBe(16);
    expect(tools.estimate({ ...price, input_per_mtok: null }, 3000, 1000, 1000)).toBeNull();
    expect(tools.estimate(price, -1, 1000, 1000)).toBeNull();
    expect(tools.estimate(price, Infinity, 1000, 1000)).toBeNull();
  });
  it("exports just selected models and preserves missing fields and safe spreadsheet text", () => {
    const { tools } = load();
    const model = structuredClone(records[0]);
    model.name = '=HYPERLINK("x")';
    model.specs.context_window = null;
    const csv = tools.csv([model]);
    expect(csv.split("\r\n")).toHaveLength(2);
    expect(csv).toContain("'=HYPERLINK");
    expect(csv).toContain('""');
    expect(csv).toContain(model.verified_at);
  });
});

it("combines output modality with input and publication filters", () => {
  const { tools } = load();
  const audio = structuredClone(records[0]);
  audio.specs.modalities_in = ["text","audio"];
  audio.specs.modalities_out = ["text","audio"];
  const text = structuredClone(audio);
  text.specs.modalities_out = ["text"];
  expect(tools.filter([audio,text], {modality:"audio",produces:"audio"})).toEqual([audio]);
});

it("keeps launch pricing separate from individually dated estimates", () => {
  const { tools } = load();
  const history = [
    { observed_at: "2025-01-01", input_per_mtok: 1, output_per_mtok: 4, source: "https://example.com/a" },
    { observed_at: "2025-02-02", input_per_mtok: 0.5, output_per_mtok: 2, source: "https://example.com/b" },
  ];
  const model = makeModel({ specs: { pricing: { input_per_mtok: 2, output_per_mtok: 8 } }, price_history: history });
  const prices = tools.priceOptions(model);
  expect(prices.map(p => p.key)).toEqual(["launch", "2025-01-01", "2025-02-02"]);
  expect(prices.at(-1).sources).toEqual([history[1].source]);
  expect(prices.map(p => tools.estimate(p, 3000, 1000, 1000))).toEqual([14, 7, 3.5]);
  const partial = makeModel({ specs: { pricing: { input_per_mtok: 0, output_per_mtok: null } }, price_history: history });
  expect(tools.priceOptions(partial).map(p => p.key)).toEqual(["2025-01-01", "2025-02-02"]);
  expect(tools.priceOptions({ ...partial, price_history: [] })).toEqual([]);
});

it("preserves the comparison order when opening the usage calculator", () => {
  const { mc } = load();
  const selected = mc.models.slice(0, 4).map(m => m.id).reverse();
  const link = cmp => mc.ext2({ ...mc.initState(), view: "compare", cmp }, () => {}).cp.priceHref;
  expect(link(selected)).toBe("./model/calculator.html?cmp=" + selected.join(","));
  expect(link(selected.slice(0, 1))).toBeNull();
  expect(link([])).toBeNull();
});
