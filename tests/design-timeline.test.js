import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { describe, expect, it } from "vitest";
import { catalogDocument } from "./fixture";

const catalog = JSON.parse(readFileSync(new URL("../src/generated/models.json", import.meta.url), "utf8"));
const base = catalog.find(m => m.id === "gpt-4o");
function model(id, date, overrides = {}) {
  return { ...structuredClone(base), id, name: id, generation: id, predecessor: null,
    dates: { announced: date, ga: date, deprecated: null, retired: null }, ...overrides };
}
function load(records = catalog, initialStorage) {
  const saved = new Map();
  const storage = initialStorage || { getItem: key => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value) };
  const window = { __CHRONICLE_MODELS__: records, scrollTo() {}, localStorage: storage,
    location: { hash: "#/timeline" }, addEventListener() {}, removeEventListener() {} };
  window.history = { pushState: (_a, _b, hash) => window.location.hash = hash, replaceState: (_a, _b, hash) => window.location.hash = hash };
  const focused = [];
  const context = createContext({ window, URL, URLSearchParams, document: { ...catalogDocument(), querySelector: selector => ({ focus(options) { focused.push({ selector, options }); } }) },
    React: { Component: class {}, createElement(tag, props, ...children) { return { tag, props, children }; } },
    DCLogic: class { setState(p, callback) { this.state = { ...this.state, ...p }; callback?.(); } } });
  for (const name of ["chronicle.js", "catalog-tools.js", "chronicle-timeline.js", "chronicle-visibility.js", "chronicle-route.js", "chronicle-forecast.js", "chronicle-vm.js", "chronicle-inspect.js", "chronicle-ext.js", "chronicle-ext2.js"]) {
    runInContext(readFileSync(new URL(`../public/graph-v2/${name}`, import.meta.url), "utf8"), context);
    window.MC.today = "2026-09-30";
  }
  runInContext(readFileSync(new URL("../src/design/application.js", import.meta.url), "utf8") + "\nwindow.App = Component;", context);
  const mc = window.MC, changes = [];
  const view = (state = {}) => mc.vm({ ...mc.initState(), ...state }, p => changes.push(p));
  function app(state = {}) {
    const result = new window.App(); result.props = {};
    result.state = { ...mc.initState(), ready: true, ...state };
    return result;
  }
  return { mc, window, view, app, render: state => app(state).renderVals(), changes, storage, focused };
}
const liveIds = v => v.tl.rows.filter(r => r.isLine).flatMap(r => r.versions.flatMap(v => v.models.map(m => m.id)));

it("charts documented spec totals including sub-billion models and keeps partial architectures in the table", () => {
  const records = [
    model("small", "2025-02-03", { specs: { ...base.specs, params_b: 0.128 }, arch: { type: "dense", attn: "GQA", heads: 8 } }),
    model("sparse", "2025-06-01", { specs: { ...base.specs, params_b: 35 }, arch: { type: "moe" } }),
    model("partial", "2025-07-01", { specs: { ...base.specs, params_b: null }, arch: { type: "moe", layers: 22 } }),
    model("unknown", "2025-08-01", { arch: null }),
  ];
  const { view, mc } = load(records);
  const { arch } = view({ view: "arch" });
  expect(arch).toMatchObject({ denseCount: 1, moeCount: 2, closedCount: 1, plotted: 2, known: 3 });
  expect(arch.table[0]).toMatchObject({ name: "partial", layers: 22 });
  expect(arch.points.every(p => p.top >= 0 && p.top <= 100)).toBe(true);
  expect(arch.points[1]).toMatchObject({ moe: true, hasActive: false, activeTop: null });
  expect(mc.archDiagram(mc.byId.small).attnDetail).not.toContain("undefined");
});

describe("series and version timeline", () => {
  it("keeps all three Fable and Mythos generations visible under the vision filter", () => {
    const { mc, view } = load();
    mc.today = "2026-11-25";
    const rows = view({ vendors: ["anthropic"], caps: ["vision"] }).tl.rows;
    for (const family of ["Fable", "Mythos"]) {
      const row = rows.find(entry => entry.family === family);
      expect(row.versions.map(version => version.label)).toEqual(family === "Mythos" ? ["Preview", "5", "5.1", "5.2"] : ["5", "5.1", "5.2"]);
      expect(row.links).toHaveLength(family === "Mythos" ? 3 : 2);
    }
  });

  it("uses one GPT series with ordered version nodes and places Pro/mini/nano inside their version", () => {
    const { view } = load();
    const rows = view({ vendors: ["openai"] }).tl.rows.filter(r => r.isLine);
    expect(rows.filter(r => r.family === "GPT")).toHaveLength(1);
    const gpt = rows.find(r => r.family === "GPT");
    expect(gpt.versions.map(v => v.label)).toEqual(["5.1", "5.2", "5.3", "5.4", "5.5", "5.6", "6", "6.1"]);
    expect(gpt.versions.find(v => v.label === "5.4").models.map(m => m.id).sort()).toEqual(["gpt-5-4", "gpt-5-4-mini", "gpt-5-4-nano", "gpt-5-4-pro"]);
    expect(gpt.versions.find(v => v.label === "6").models).toHaveLength(3);
    expect(gpt.n).toBe(21);
    expect(gpt.links.length).toBeGreaterThan(0);
    expect(gpt).not.toHaveProperty("segs");
    expect(gpt).not.toHaveProperty("pending");
  });
  it("keeps GPT, o and gpt-oss separate and includes every catalog record exactly once", () => {
    const { mc, view } = load();
    expect(mc.timeline.catalog.filter(r => r.vendor === "openai").map(r => r.family).sort()).toEqual(["Codex", "GPT", "GPT Instruct", "gpt-oss", "o 系列"].sort());
    const original = catalog.map(m => m.id).sort();
    expect(mc.timeline.catalog.flatMap(r => r.versions.flatMap(v => v.models.map(m => m.id))).sort()).toEqual(original);
    expect(liveIds(view({ window: "all" })).sort()).toEqual(original);
    mc.today = new Date(Math.max(...mc.models.map(m => m.t))).toISOString().slice(0, 10);
    const recent = view();
    const ids = recent.tl.rows.flatMap(r => r.isLine ? [...r.versions.flatMap(v => v.models.map(m => m.id)), ...r.history.map(m => m.id)] : r.archivedRows.flatMap(a => a.models.map(m => m.id)));
    expect(ids.sort()).toEqual(original);
  });
  it("preserves distinct GPT-4, GPT-4 Turbo and GPT-4o versions and groups mini variants correctly", () => {
    const gpt = load().mc.timeline.catalog.find(r => r.family === "GPT");
    expect(gpt.versions.map(v => v.version)).toEqual(expect.arrayContaining(["4", "4 Turbo", "4o", "4.1"]));
    expect(gpt.versions.find(v => v.version === "4.1").models).toHaveLength(3);
    expect(gpt.versions.find(v => v.version === "4o").models).toHaveLength(2);
  });
  it("keeps sequential same-version revisions in separate nodes without inferring new edges", () => {
    const { mc } = load([model("original", "2025-01-01", { generation: "4" }), model("revision", "2026-01-01", { generation: "4", predecessor: "original" })]);
    const versions = mc.timeline.catalog[0].versions;
    expect(versions).toHaveLength(2);
    expect(new Set(versions.map(v => v.id)).size).toBe(2);
    expect(versions.map(v => v.models.map(m => m.id))).toEqual([["original"], ["revision"]]);
    expect(mc.byId.revision.predecessor).toBe("original");
  });
  it("places all five Gemma 4 models in one node within the Gemma series", () => {
    const { view } = load();
    const row = view({ vendors: ["google"] }).tl.rows.find(r => r.family === "Gemma");
    const v = row.versions.find(v => v.label === "4");
    expect(v.models).toHaveLength(5);
    expect(v.dateRange).toBe("2026-04-02 — 2026-06-03");
    const small = view({ vendors: ["google"], tiers: ["small"] }).tl.rows.find(r => r.family === "Gemma").versions.find(v => v.label === "4");
    expect(small.models.map(m => m.id).sort()).toEqual(["gemma-4-e2b", "gemma-4-e4b"]);
  });
  it("keeps every marker on one baseline and only alternates close labels", () => {
    const { view, window } = load(); window.innerWidth = 390;
    const versions = view({ vendors: ["openai"] }).tl.rows.find(r => r.family === "GPT").versions;
    expect(new Set(versions.map(v => v.top)).size).toBe(1);
    for (const a of versions) for (const b of versions) if (a !== b && a.labelLane === b.labelLane) {
      const leftA = a.px + a.hideLeft, rightA = a.px + a.labelLeft + a.labelWidth;
      const leftB = b.px + b.hideLeft, rightB = b.px + b.labelLeft + b.labelWidth;
      expect(rightA + 8 <= leftB || rightB + 8 <= leftA).toBe(true);
    }
    expect(versions.find(v => v.label === "5.3").px).toBeLessThan(versions.find(v => v.label === "5.4").px);
    const a = versions.find(v => v.label === "5.3"), b = versions.find(v => v.label === "5.4");
    expect(a.px + a.hitLeft + a.hitWidth).toBeLessThanOrEqual(b.px + b.hitLeft);
    for (const v of versions) expect(v.hitLeft + v.glyphLeft + 7).toBe(0);
  });
});

describe("forecast tracks on the homepage", () => {
  it("adds separate forecast tracks while keeping real versions, counts and exports unchanged", () => {
    const { view, mc } = load();
    mc.today = "2026-10-12";
    const result = view();
    const predictions = result.tl.rows.filter(r => r.isLine).flatMap(r => r.forecasts);
    expect(predictions.length).toBeGreaterThan(0);
    expect(result.tl.forecastCount).toBe(predictions.length);
    expect(predictions.every(f => mc.byId[f.id] && f.count >= 3 && !f.overdue)).toBe(true);
    const expected = mc.models.filter(m => mc.timeline.inWindow(m, result.range));
    expect(liveIds(result).sort()).toEqual(expected.map(m => m.id).sort());
    expect(result.exportModels.map(m => m.id).sort()).toEqual(expected.map(m => m.id).sort());
    expect(result.shown).toBe(expected.length);
    expect(result.tl.years.some(y => y.y === 2027)).toBe(true);
    expect(result.tl.futureWidth).toBeGreaterThan(0);
    for (const f of predictions) {
      expect(f.left).toBeGreaterThanOrEqual(result.tl.todayPx);
      expect(f.left + f.rangeWidth).toBeLessThan(result.tl.width);
      expect(f.left + f.labelLeft).toBeGreaterThanOrEqual(8);
      expect(f.left + f.labelLeft + 260).toBeLessThanOrEqual(result.tl.width);
    }
  });

  it("separates multiple GPT forecasts vertically and anchors dashed paths to actual source versions", () => {
    const { render, mc } = load();
    mc.today = "2026-10-12";
    const row = render({ vendors: ["openai"] }).tl.rows.find(r => r.family === "GPT");
    expect(row.forecasts.map(f => f.id).sort()).toEqual(["gpt-6-astra", "gpt-6-1-sol", "gpt-6-luna"].sort());
    expect(new Set(row.forecasts.map(f => f.top)).size).toBe(3);
    for (const f of row.forecasts) {
      const source = row.versions.find(v => v.models.some(m => m.id === f.id));
      expect(f.connector).toBe(`M${source.px},${source.top + 12} V${f.top} H${f.left}`);
      expect(f.top).toBeGreaterThan(source.top);
      expect(f.top + 50).toBeLessThan(row.height);
    }
    expect(row.linksEl.children.filter(c => c.props?.className === "prediction-connector")).toHaveLength(3);
    expect(row.linksEl.children.filter(c => c.tag === "g")).toHaveLength(row.links.length);
  });

  it("hides a prediction with its source without moving surviving version nodes or losing historical samples", () => {
    const { view, mc } = load();
    mc.today = "2026-10-12";
    const state = { vendors: ["openai"] };
    const before = view(state), after = view({ ...state, hiddenModels: ["gpt-6-luna", "gpt-5-4"] });
    const original = before.tl.rows.find(r => r.family === "GPT"), row = after.tl.rows.find(r => r.family === "GPT");
    expect(after.tl.width).toBe(before.tl.width);
    expect(row.forecasts.map(f => f.id)).not.toContain("gpt-6-luna");
    for (const f of row.forecasts) expect(f.samples).toEqual(original.forecasts.find(p => p.id === f.id).samples);
    expect(row.versions.find(v => v.label === "6").px).toBe(original.versions.find(v => v.label === "6").px);
    expect(view({ ...state, hiddenModels: mc.models.map(m => m.id) }).tl.forecastCount).toBe(0);
  });

  it("previews the forecast on focus, dismisses it and opens its calculation view", () => {
    const { view, changes, mc } = load();
    mc.today = "2026-10-12";
    const forecast = view().tl.rows.find(r => r.family === "Opus").forecasts[0];
    forecast.enter({ currentTarget: { getBoundingClientRect: () => ({ left: 300, top: 200, bottom: 260 }) } });
    expect(view(changes.at(-1)).hover).toMatchObject({ forecast: { id: "claude-opus-5-5", target: "2026-11-21" }, position: "top" });
    expect(view(changes.at(-1)).hover.m).toBeUndefined();
    forecast.leave(); expect(view(changes.at(-1)).hover).toBeNull();
    forecast.go({ preventDefault() {} }); expect(changes.at(-1)).toEqual({ view: "forecast", id: forecast.id, hover: null });
    expect(mc.route.parse(forecast.href)).toMatchObject({ view: "forecast", id: forecast.id });
  });

  it("opens the right forecast and keeps the filter on both ends of each observation", () => {
    const { view, changes, mc } = load();
    mc.today = "2026-10-12";
    const tl = view({ vendors: ["openai"], cmp: ["gpt-4o", "gpt-4o-mini"] }).tl;
    const link = tl.rows.flatMap(r => r.forecasts || [])[0];
    const selected = mc.route.parse(link.href);
    expect(selected).toMatchObject({ view: "forecast", id: link.id, vendors: ["openai"] });
    const card = view(selected).fc.available.find(row => row.id === link.id);
    const pair = card.samples.at(-1);
    for (const [href, open, id] of [[card.href, card.open, card.id], [pair.href, pair.open, pair.toId], [pair.fromHref, pair.openFrom, pair.fromId]]) {
      expect(mc.route.parse(href)).toMatchObject({view: "detail", id, vendors: ["openai"], cmp: ["gpt-4o", "gpt-4o-mini"]});
      open({ preventDefault() {} });
      expect(changes.at(-1)).toEqual({ view: "detail", id, hover: null });
    }
    expect(mc.route.parse(tl.forecastHref)).toMatchObject({ view: "forecast", id: null, vendors: ["openai"] });
    expect(mc.route.parse("#/forecast/unknown-model")).toMatchObject({ view: "forecast", id: null });
  });

  it("keeps the parent forecast and reading position when following a historical sample", () => {
    const { view, changes, mc, window } = load();
    mc.today = "2026-10-12";
    const card = view({ view: "forecast", vendors: ["openai"] }).fc.available[0];
    const sample = card.samples[0];
    window.history.replaceState = state => { window.history.state = state; };
    const node = { id: "forecast-" + card.id, getBoundingClientRect: () => ({top:-155}), querySelector: () => ({open:true}) };
    const currentTarget = { href:sample.fromHref, closest:() => node };
    sample.openFrom({ currentTarget, ctrlKey:true });
    expect(window.history.state).toBeUndefined();
    sample.openFrom({ currentTarget, preventDefault() {} });
    expect(window.history.state.forecast).toEqual({ id:node.id, top:-155, open:true });
    expect(changes.at(-1)).toMatchObject({ view:"detail", id:sample.fromId });
  });

  it("explains expired cycles without drawing predictions in the past", () => {
    const records = [model("first", "2026-01-01"), model("second", "2026-01-11", { predecessor: "first" }),
      model("third", "2026-01-21", { predecessor: "second" }), model("fourth", "2026-01-31", { predecessor: "third" }),
      model("separate", "2026-06-01")];
    const { view } = load(records);
    const result = view();
    expect(result.tl).toMatchObject({ hasForecasts: false, forecastCount: 0, hasFutureForecasts: false });
    const rows = result.tl.rows.filter(r => r.isLine);
    expect(rows.flatMap(r => r.forecasts)).toEqual([]);
    expect(rows.flatMap(r => r.forecastNotes)).toMatchObject([
      { id: "fourth", overdue: true, reason: "历史周期已过，暂无法推测未来日期", target: "2026-02-10" },
      { id: "separate", count: 0, reason: "仅有 0 个有效周期，至少需要 3 个" },
    ]);
    expect(liveIds(result)).toHaveLength(5);
  });

  it("shows why DeepSeek has no future estimate without combining Pro and Flash histories", () => {
    const { view, mc } = load();
    mc.today = "2026-10-12";
    const result = view({ vendors: ["deepseek"] });
    const row = result.tl.rows.find(r => r.key === "series-deepseek-deepseek-v");
    expect(row.forecasts).toEqual([]);
    expect(row.forecastNotes).toMatchObject([
      { id: "deepseek-v4-pro", overdue: true, reason: "历史周期已过，暂无法推测未来日期" },
      { id: "deepseek-v4-1-flash", count: 2, reason: "仅有 2 个有效周期，至少需要 3 个" },
      { id: "deepseek-v4-flash-base", count: 0, samples: [] },
      { id: "deepseek-v4-pro-base", count: 0, samples: [] },
    ]);
    expect(result.tl).toMatchObject({ forecastCount: 0, hasFutureForecasts: false });
    expect(result.shown).toBe(8);
    const hidden = view({ vendors: ["deepseek"], hiddenModels: ["deepseek-v4-pro", "deepseek-v4-1-flash", "deepseek-v4-flash-base", "deepseek-v4-pro-base"] });
    expect(hidden.tl.rows.filter(r => r.isLine).flatMap(r => r.forecasts)).toEqual([]);
    expect(hidden.tl.rows.filter(r => r.isLine).flatMap(r => r.forecastNotes)).toEqual([]);
    const flagship = view({ vendors: ["deepseek"], tiers: ["flagship"] });
    expect(flagship.tl.rows.filter(r => r.isLine).flatMap(r => r.forecastNotes).map(f => f.id)).toEqual(["deepseek-v4-pro", "deepseek-v4-pro-base"]);
    const all = view({ vendors: ["deepseek"], window: "all" });
    expect(all.tl.rows.find(r => r.key === "series-deepseek-deepseek-r").forecastNotes).toMatchObject([{ id: "deepseek-r1-0528", count: 1 }, { id: "deepseek-r1-lite-preview", count: 0 }]);
  });

  it("draws only the remaining window when the median date has passed", () => {
    // Consecutive intervals of 30, 40 and 92 days give an exact 40-day median and 66-day Q3.
    const { view, mc } = load([
      model("first", "2026-03-01"),
      model("second", "2026-03-31", { predecessor: "first" }),
      model("third", "2026-05-10", { predecessor: "second" }),
      model("fourth", "2026-08-10", { predecessor: "third" }),
    ]);
    mc.today = "2026-10-12";
    const result = view();
    const f = result.tl.rows.find(r => r.isLine).forecasts.find(f => f.id === "fourth");
    expect(f).toMatchObject({ hasFutureTarget: false, target: "2026-09-19", displayWindow: "2026-10-12 — 2026-10-15", labelTag: "推测剩余窗口" });
    expect(f.left).toBe(result.tl.todayPx);
    expect(f.action).toContain("参考日已过，不给出单日推测");
    expect(f.action).toContain("非厂商预告");
  });

  it("keeps the time scale but removes forecast labels when the last visible source is hidden", () => {
    const { view, mc } = load();
    mc.today = "2026-12-27";
    const before = view();
    const ids = before.tl.rows.filter(r => r.isLine).flatMap(r => r.forecasts.map(f => f.id));
    expect(ids.length).toBeGreaterThan(0);
    const after = view({ hiddenModels: ids });
    expect(after.tl).toMatchObject({ width: before.tl.width, todayPx: before.tl.todayPx, forecastCount: 0, hasFutureForecasts: false });
    expect(after.tl.years[1].px - after.tl.years[0].px).toBeGreaterThan(75);
    expect(after.heatModels.map(m => m.id)).toEqual(mc.models.filter(m => !ids.includes(m.id) && m.date <= mc.today).map(m => m.id));
    expect(after.statsModels).toEqual(after.exportModels);
  });
});

describe("recorded successor connections", () => {
  it("keeps the entire Opus chain horizontal without staggering 4.8", () => {
    const { render } = load();
    const row = render({ vendors: ["anthropic"] }).tl.rows.find(r => r.family === "Opus");
    expect(row.versions.map(v => v.top)).toEqual(Array(6).fill(48));
    const paths = row.linksEl.children.filter(c => c.tag === "g").map(g => g.children.find(c => c?.props?.className === "series-link").props.d);
    expect(paths).toHaveLength(5);
    expect(paths.every(d => /^M[\d.]+,48 H[\d.]+$/.test(d))).toBe(true);
  });
  it("restores the real GPT paths, including branches that skip a version", () => {
    const { view, mc } = load();
    const row = view({ vendors: ["openai"] }).tl.rows.find(r => r.family === "GPT");
    const pairs = row.links.flatMap(link => link.pairs);
    expect(pairs.map(pair => [pair.from, pair.to])).toEqual(expect.arrayContaining([
      ["gpt-5-1", "gpt-5-2"], ["gpt-5-2", "gpt-5-4"],
      ["gpt-5-3-instant", "gpt-5-5-instant"], ["gpt-5-4-mini", "gpt-5-6-luna"],
      ["gpt-5-6-sol", "gpt-6-astra"],
      ["gpt-6-sol", "gpt-6-1-sol"],
    ]));
    for (const pair of pairs) expect(mc.byId[pair.to].predecessor).toBe(pair.from);
    const first = row.links.find(link => link.source.label === "5.1" && link.target.label === "5.2");
    expect(first.gap).toBeNull();
    expect(first.pairs.map(pair=>[pair.from,pair.gap])).toEqual(expect.arrayContaining([
      ["gpt-5-1", "29 天"], ["gpt-5-1-instant", "29 天"], ["gpt-5-1-pro", "22 天"],
    ]));
    const last = row.links.find(link => link.source.label === "5.6" && link.target.label === "6");
    expect(last.pairs).toHaveLength(3);
    expect(last.title).toContain("GPT-5.6 Sol → GPT-6 Astra");
    expect(last.gap).toBeNull();
  });

  it("does not bridge hidden, filtered or out-of-window intermediate models", () => {
    const records = [model("first", "2025-10-01"),
      model("middle", "2026-01-01", { predecessor: "first", specs: { ...base.specs, modalities_in: ["text"] } }),
      model("last", "2026-05-01", { predecessor: "middle" })];
    const { view } = load(records);
    expect(view().tl.rows[0].links).toHaveLength(2);
    expect(view({ hiddenModels: ["middle"] }).tl.rows[0].links).toEqual([]);
    expect(view({ caps: ["vision"] }).tl.rows[0].links).toEqual([]);
    const { view: recent } = load([model("old", "2024-01-01"), model("new", "2026-01-01", { predecessor: "old" })]);
    expect(recent().tl.rows[0].links).toEqual([]);
    expect(recent({ window: "all" }).tl.rows[0].links).toHaveLength(1);
  });

  it("retains only supported model pairs when some specifications of a version are hidden", () => {
    const { view } = load();
    const row = view({ vendors: ["openai"], hiddenModels: ["gpt-6-astra"] }).tl.rows.find(r => r.family === "GPT");
    const last = row.links.find(link => link.target.label === "6");
    expect(last.pairs).toHaveLength(2);
    expect(last.pairs.some(pair => pair.to === "gpt-6-astra")).toBe(false);
    expect(view({ vendors: ["google"] }).tl.rows.find(r => r.family === "Gemma").links).toEqual([]);
  });

  it("renders horizontal successor lines and uses arcs only for real skip-version branches", () => {
    const { render } = load();
    const row = render({ vendors: ["openai"] }).tl.rows.find(r => r.family === "GPT");
    expect(row.linksEl.tag).toBe("svg");
    const groups = row.linksEl.children.filter(child => child.tag === "g");
    expect(groups).toHaveLength(row.links.length);
    expect(row.links.every(link => link.source.top === link.target.top)).toBe(true);
    for (const group of groups) {
      const path = group.children.find(child => child?.props?.className === "series-link");
      expect(path.props.d).toMatch(/^M[\d., -]+ [HQ][\d., -]+$/);
      expect(path.props.d).not.toMatch(/NaN|undefined|\{\{/);
      const hit = group.children.find(child => child.props?.className === "series-link-hit");
      expect(hit.props["aria-label"]).toContain("→");
      expect(hit.props.onMouseMove).toBeTypeOf("function");
      expect(group.children.some(child => child?.tag === "title")).toBe(false);
    }
  });
});

describe("original model glyphs", () => {
  it("restores Dense circles, MoE diamonds, unknown outlines and reasoning rings from recorded fields", () => {
    const { view } = load([
      model("dense", "2026-01-01", { arch: { type: "dense", source: base.sources[0] } }),
      model("moe", "2026-02-01", { arch: { type: "moe", source: base.sources[0] }, reasoning: true }),
      model("unknown", "2026-03-01", { arch: null, reasoning: true }),
      model("preview", "2026-04-01", { dates: { announced: "2026-04-01", ga: null, deprecated: null, retired: null } }),
    ]);
    const versions = view().tl.rows[0].versions;
    expect(versions[0]).toMatchObject({ dense: true, moe: false, unknown: false });
    expect(versions[1]).toMatchObject({ dense: false, moe: true, reasoning: true });
    expect(versions[2]).toMatchObject({ unknown: true, reasoning: true });
    expect(versions[1].ring).not.toBe("none");
    expect(versions[3].announcedOnly).toBe(true);
  });
  it("opens single models directly and reserves expansion for actual multiple-model versions", () => {
    const { view, changes } = load();
    const opus = view({ vendors: ["anthropic"] }).tl.rows.find(r => r.family === "Opus").versions.find(v => v.label === "4.8");
    expect(opus.multiple).toBe(false);
    opus.toggle({ preventDefault() {} });
    expect(changes.at(-1)).toMatchObject({ view: "detail", id: "claude-opus-4-8" });
    expect(view({ vendors: ["anthropic"], variants: [opus.key] }).tl.rows.find(r => r.family === "Opus").versions.find(v => v.key === opus.key).expanded).toBe(false);
    const gpt = view({ vendors: ["openai"] }).tl.rows.find(r => r.family === "GPT").versions.find(v => v.label === "6");
    expect(gpt.multiple).toBe(true); gpt.toggle();
    expect(changes.at(-1)).toMatchObject({ variants: [gpt.key] });
  });
  it("expands version members as connected tree nodes inside the axis and collapses their space", () => {
    const { view, render } = load();
    const before = view({ vendors: ["openai"] }).tl.rows.find(r => r.family === "GPT");
    const version = before.versions.find(v => v.label === "6");
    const state = { vendors: ["openai"], variants: [version.key] };
    const row = render(state).tl.rows.find(r => r.family === "GPT");
    const expanded = row.versions.find(v => v.key === version.key);
    expect(expanded.models.map(m => m.id).sort()).toEqual(["gpt-6-astra", "gpt-6-luna", "gpt-6-sol"]);
    expect(row.height).toBeGreaterThan(before.height);
    expect(expanded.px).toBe(version.px);
    expect(new Set(expanded.models.map(m => m.treeTop)).size).toBe(3);
    expect(expanded.models.every(m => m.treeTop + 44 <= row.height)).toBe(true);
    expect(row.linksEl.children.flatMap(c => c.children || []).filter(c => c?.props?.className === "model-branch").map(c => c.props.d)).toEqual(expanded.models.map(m => m.branchPath));
    const hidden = render({ ...state, hiddenModels: ["gpt-6-astra"] }).tl.rows.find(r => r.family === "GPT");
    expect(hidden.versions.find(v => v.key === version.key).models.map(m => m.id)).not.toContain("gpt-6-astra");
    expect(hidden.height).toBeLessThan(row.height);
    expect(view({ ...state, variants: [] }).tl.rows.find(r => r.family === "GPT").height).toBe(before.height);
  });
  it("does not present a mixed-architecture version as a verified MoE or Dense model", () => {
    const { view } = load([
      model("one", "2026-01-01", { generation: "1", arch: { type: "dense", source: base.sources[0] } }),
      model("two", "2026-01-01", { generation: "1", arch: { type: "moe", source: base.sources[0] } }),
    ]);
    expect(view().tl.rows[0].versions[0]).toMatchObject({ multiple: true, unknown: true, moe: false, dense: false });
  });
});

describe("window, archive and vendor controls", () => {
  it("uses inclusive calendar-year boundaries and clamps leap day", () => {
    const { mc } = load([]), range = mc.timeline.windowRange("recent", "2026-09-28");
    expect(range.startDate).toBe("2025-09-28");
    for (const [date, included] of [["2025-09-27", false], ["2025-09-28", true], ["2026-09-28", true], ["2026-09-29", false], ["2025-09", true], ["2025-08", false]]) expect(mc.timeline.inWindow({ date }, range), date).toBe(included);
    expect(mc.timeline.windowRange("recent", "2024-02-29").startDate).toBe("2023-02-28");
  });
  it("expands earlier history without moving current nodes or changing counts", () => {
    const { view, changes } = load([model("old", "2024-01-01"), model("new", "2026-01-01", { predecessor: "old" })]);
    const row = view().tl.rows[0];
    expect(row.history.map(m => m.id)).toEqual(["old"]);
    row.toggleHistory();
    const after = view(changes.at(-1));
    expect(after.tl.rows[0].historyOpen).toBe(true);
    expect(after.shown).toBe(1);
    expect(after.tl.rows[0].versions[0].px).toBe(row.versions[0].px);
  });
  it("retains archives for old-only vendors and handles completely empty filters", () => {
    const { view, changes } = load([model("old", "2024-01-01")]);
    const v = view(); expect(v.empty).toBe(true); expect(v.tl.rowCount).toBe(0);
    v.tl.rows[0].toggleArchive();
    expect(view(changes.at(-1)).tl.rows[0].archiveOpen).toBe(true);
    expect(view({ vendors: [] }).tl.rows).toEqual([]);
  });
  it("keeps month-only records on the visible axis and adapts default zoom", () => {
    const { view, window, changes, mc } = load([model("month", "2025-09")]);
    window.innerWidth = 390;
    expect(view().tl.rows[0].versions[0].px).toBeGreaterThanOrEqual(0);
    expect(view().tl.pxPerYear).toBe(220);
    view().tl.onZoom({ target: { value: "840" } });
    expect(view(mc.route.parse(mc.route.serialize({ ...mc.initState(), ...changes.at(-1) }))).tl.pxPerYear).toBe(840);
  });
  it("keeps cards and coverage within the timeline window while counting complete calendar years in the heatmap", () => {
    const { mc, render } = load();
    const v = render({ vendors: ["anthropic"] });
    const recent = mc.models.filter(m => m.vendor === "anthropic" && mc.timeline.inWindow(m, v.range)).length;
    expect(v).toMatchObject({ heroTotal: recent, coverageTotal: recent, vendorCount: 1, shown: recent });
    expect(v.heatTotal).toBeGreaterThan(v.heroTotal);
    expect(v.heat.flatMap(r => r.cells).reduce((n, cell) => n + Number(cell.tip.match(/ · (\d+)$/)?.[1] || 0), 0)).toBe(v.heatTotal);
    expect(render({ vendors: [] })).toMatchObject({ heroTotal: 0, coverageTotal: 0, heatTotal: 0 });
  });
  it("shows all earlier years regardless of the timeline window and distinguishes hidden and future models", () => {
    const { render, mc } = load([
      model("older", "2024-12-10"),
      model("september", "2025-09-29"),
      model("recent", "2026-09-20"),
    ]);
    mc.today = "2026-10-01";
    const v = render();
    expect(v.heroTotal).toBe(1);
    expect(v.heatTotal).toBe(3);
    expect(v.heat.map(r => r.y)).toEqual([2024, 2025, 2026]);
    expect(v.heat[0].cells[11].tip).toBe("2024-12 · 1");
    expect(v.heat[1].cells[8].tip).toBe("2025-09 · 1");
    expect(v.heat[1].cells[8].bg).not.toBe("transparent");
    expect(v.heat[2].cells[9].tip).toBe("2026-10 · 0");
    expect(v.heat[2].cells[10].tip).toBe("2026-11 · 尚未到来");
    expect(render({ hiddenModels: ["september"] }).heatTotal).toBe(2);
    expect(render({ window: "all" }).heat).toEqual(v.heat);
  });
  it("distinguishes release frequency above three models and retains the scale after filtering", () => {
    const records = [4, 10, 19].flatMap((count, i) =>
      Array.from({ length: count }, (_, j) => model(`month-${i}-${j}`, `2026-0${i + 1}-15`)),
    );
    const { render } = load(records);
    const cells = render().heat.find(r => r.y === 2026).cells;
    expect(new Set(cells.slice(0, 3).map(c => c.bg)).size).toBe(3);
    expect(cells[0].bg).not.toBe(cells[3].bg);
    const reduced = render({ hiddenModels: records.filter(m => m.dates.ga.startsWith("2026-03")).slice(0, 15).map(m => m.id) });
    expect(reduced.heat.find(r => r.y === 2026).cells[2].bg).toBe(cells[0].bg);
  });
  it("supports single-vendor focus, existing multiselect and restoring all vendors", () => {
    const { view, changes, mc, render } = load();
    view().vendorFocus.change({ target: { value: "google" } });
    expect(changes.at(-1)).toEqual({ vendors: ["google"], hover: null });
    const focused = view(changes.at(-1)); expect(focused.vendorFocus.value).toBe("google");
    focused.vendorChips.find(c => c.label === "OpenAI").toggle();
    expect(view(changes.at(-1)).vendorFocus.custom).toBe(true);
    view({ vendors: [] }).vendorFocus.reset(); expect(changes.at(-1).vendors).toEqual(mc.VENDORS);
    view().tl.rows.find(r => r.vendorLabel === "OpenAI").focusVendor(); expect(changes.at(-1).vendors).toEqual(["openai"]);
    const { vendorSelect, tl } = render({ vendors: ["google"] });
    const visible = tl.rows.filter(r => r.isLine).reduce((count, row) => count + row.n, 0);
    expect(visible).toBeGreaterThan(0);
    expect(vendorSelect.children.find(c => c?.props.value === "google").children).toEqual([`Google (${visible})`]);
  });
});

describe("personal model visibility", () => {
  it("hides an individual model, preserves version position and supports undo", () => {
    const { view, changes, app } = load();
    const before = view({ vendors: ["openai"] }), version = before.tl.rows.find(r => r.family === "GPT").versions.find(v => v.label === "6");
    version.models.find(m => m.id === "gpt-6-astra").hide();
    const state = changes.at(-1), instance = app({ vendors: ["openai"], ...state }), after = instance.renderVals();
    expect(state.hiddenModels).toEqual(["gpt-6-astra"]);
    expect(after.heroTotal).toBe(before.shown - 1); expect(after.visibility).toMatchObject({ count: 1, eligible: before.shown, inScope: 1 });
    expect(after.tl.rows.find(r => r.family === "GPT").versions.find(v => v.label === "6")).toMatchObject({ px: version.px, n: 2, eligible: 3 });
    after.visibility.undo(); expect(instance.state.hiddenModels).toEqual([]);
  });
  it("hides whole versions and undo restores only newly hidden IDs", () => {
    const { view, changes } = load();
    const state = { vendors: ["openai"], hiddenModels: ["gpt-6-luna"] };
    view(state).tl.rows.find(r => r.family === "GPT").versions.find(v => v.label === "6").hide();
    const patch = changes.at(-1);
    expect(patch.hiddenModels).toEqual(["gpt-6-astra", "gpt-6-luna", "gpt-6-sol"]);
    expect(view({ ...state, ...patch }).tl.rows.find(r => r.family === "GPT").versions.some(v => v.label === "6")).toBe(false);
    view({ ...state, ...patch }).visibility.undo(); expect(changes.at(-1).hiddenModels).toEqual(["gpt-6-luna"]);
  });
  it("hides an entire series including older filtered models and recovers from all-hidden state", () => {
    const { view, changes, mc } = load();
    view({ vendors: ["openai"] }).tl.rows.find(r => r.family === "GPT").hide();
    const patch = changes.at(-1), ids = mc.timeline.catalog.find(r => r.family === "GPT").models.map(m => m.id).sort();
    expect(patch.hiddenModels).toEqual(ids);
    const remaining = view({ vendors: ["openai"], ...patch });
    expect(remaining.tl.rows.filter(r => r.isLine).map(r => r.family)).toEqual(["Codex"]);
    expect(liveIds(remaining).every(id => mc.byId[id].family === "codex")).toBe(true);
    const allHidden = { hiddenModels: catalog.map(m => m.id) };
    expect(view(allHidden).tl.rows).toEqual([]);
    view(allHidden).visibility.restoreAll(); expect(changes.at(-1).hiddenModels).toEqual([]);
  });
  it("leaves other views, direct detail, model IDs and predecessor data untouched", () => {
    const { view, render, mc } = load(); const hiddenModels = catalog.map(m => m.id);
    expect(view({ view: "trends", hiddenModels }).shown).toBe(catalog.length);
    expect(render({ view: "detail", id: "gpt-6-astra", hiddenModels }).d.m.id).toBe("gpt-6-astra");
    expect(mc.models.map(m => [m.id, m.predecessor]).sort()).toEqual(catalog.map(m => [m.id, m.predecessor]).sort());
  });
  it("persists the preference, survives route changes and never includes hidden IDs in shared links", () => {
    const { app, storage, mc } = load();
    const first = app(); first.componentDidMount();
    first.update({ hiddenModels: ["gpt-6-luna"], hideUndo: ["gpt-6-luna"], hideNotice: "hidden" });
    expect(mc.visibility.load(storage).ids).toEqual(["gpt-6-luna"]);
    expect(mc.route.serialize(first.state)).not.toContain("gpt-6-luna");
    first._route(); expect(first.state.hiddenModels).toEqual(["gpt-6-luna"]);
    const refreshed = app(); refreshed.componentDidMount();
    expect(refreshed.state.hiddenModels).toEqual(["gpt-6-luna"]);
  });
  it("rejects stale/malformed IDs and handles denied or corrupted storage without losing session controls", () => {
    const { mc } = load();
    expect(mc.visibility.normalize(["gpt-6-luna", "missing", "__proto__", 1, null, "gpt-6-luna"])).toEqual(["gpt-6-luna"]);
    expect(mc.visibility.load({ getItem: () => "bad json" })).toEqual({ ids: [], persistent: false });
    expect(mc.visibility.load({ getItem: () => '{"version":1,"ids":["gpt-6-luna","unknown"]}' }).ids).toEqual(["gpt-6-luna"]);
    const broken = { getItem() { throw new Error("denied"); }, setItem() { throw new Error("denied"); } };
    const { app } = load(catalog, broken); const instance = app(); instance.componentDidMount();
    instance.update({ hiddenModels: ["gpt-6-luna"] });
    expect(instance.state).toMatchObject({ hiddenModels: ["gpt-6-luna"], hiddenPersistent: false });
  });
});

describe("shared display state", () => {
  it("keeps a repeated filter narrow after opening and sharing a timeline link", () => {
    const { mc, view } = load([
      model("selected", "2025-04-10", { tier: "mid" }),
      model("other", "2025-04-11", { tier: "small" }),
    ]);
    const vendors = Array(mc.VENDORS.length).fill("openai").join(",");
    const state = mc.route.parse(`#/timeline?window=all&vendors=${vendors}&tiers=mid,mid,mid`);
    const shared = mc.route.parse(mc.route.serialize(state));
    expect(liveIds(view(state))).toEqual(["selected"]);
    expect(liveIds(view(shared))).toEqual(["selected"]);
    expect(view(state).vendorFocus.value).toBe("openai");
  });
  it("preserves first choices, explicit empties and absent filters in shared routes", () => {
    const { mc } = load([model("sample", "2025-04-10")]);
    const state = mc.route.parse("#/timeline?vendors=meta,unknown,openai,meta&tiers=&caps=vision,code,vision");
    expect(state).toMatchObject({ vendors: ["meta", "openai"], tiers: [], caps: ["vision", "code"] });
    expect(mc.route.parse(mc.route.serialize(state))).toMatchObject(state);
    expect(mc.route.parse("#/timeline")).not.toHaveProperty("vendors");
    expect(mc.route.parse("#/timeline?vendors=")).toHaveProperty("vendors", []);
  });
  it("round-trips versions, history and vendors while ignoring unknown entries", () => {
    const { mc } = load(), version = mc.timeline.catalog.find(r => r.family === "GPT").versions.find(v => v.label === "6");
    const state = { ...mc.initState(), vendors: ["openai"], variants: [version.id], history: ["series-openai-gpt"], view: "detail", id: "gpt-6-astra" };
    expect(mc.route.parse(mc.route.serialize(state))).toMatchObject({ variants: [version.id], history: ["series-openai-gpt"], vendors: ["openai"], id: "gpt-6-astra" });
    expect(mc.route.parse("#/timeline?variants=missing&history=missing")).toMatchObject({ variants: [], history: [] });
  });
  it("migrates existing version-group and lineage-root links", () => {
    const { mc } = load();
    const result = mc.route.parse("#/timeline?variants=variants-google%252Fgemma%252F4&history=claude-3-opus");
    expect(result.variants).toEqual(["version-google%2Fgemma%2F4"]);
    expect(result.history).toEqual(["series-anthropic-opus"]);
  });
});

 describe("hidden model recovery panel", () => {
  it("can reopen persisted hidden models, restore one and return focus without scrolling", () => {
    const { app, storage, mc, focused } = load();
    mc.visibility.save(storage, ["claude-opus-4-8"]);
    const instance = app(); instance.componentDidMount();
    instance.renderVals().visibility.toggleManager();
    expect(instance.state.hiddenManager).toBe(true);
    expect(focused.at(-1)).toEqual({ selector: "[data-hidden-close]", options: { preventScroll: true } });
    const row = instance.renderVals().visibility.rows.find(r => r.name === "Claude Opus 4.8");
    row.restore();
    expect(liveIds(instance.renderVals())).toContain("claude-opus-4-8");
    expect(mc.visibility.load(storage).ids).toEqual([]);
    instance._key({ key: "Escape" });
    expect(instance.state.hiddenManager).toBe(false);
    expect(focused.at(-1).options.preventScroll).toBe(true);
  });
});

describe("timeline hover previews", () => {
  it("immediately previews successor dates and days, following the timeline cursor after scrolling", () => {
    const { view, changes, window } = load([
      model("first", "2026-01-01"),
      model("second", "2026-01-11", { predecessor: "first" }),
    ]);
    window.innerWidth = 1440;
    const vm = view(), link = vm.tl.rows[0].links[0];
    const svgLeft = -100;
    const currentTarget = {
      getBoundingClientRect: () => ({ left: svgLeft + link.source.px, top: 200, width: link.target.px - link.source.px, height: 0 }),
      ownerSVGElement: { getBoundingClientRect: () => ({ left: svgLeft, width: vm.tl.width }) },
    };
    link.enter({ currentTarget, clientX: svgLeft + (link.source.px + link.target.px) / 2, clientY: 200 });
    expect(view(changes.at(-1)).hover).toMatchObject({ line: true, date: "2026-01-06", pairs: [{ fromName: "first", toName: "second", interval: "相隔 10 天" }] });
    link.enter({ currentTarget, clientX: svgLeft + link.target.px, clientY: 200 });
    expect(view(changes.at(-1)).hover.date).toBe("2026-01-11");
    link.enter({ currentTarget });
    expect(view(changes.at(-1)).hover.date).toBe("2026-01-06");
    link.leave();
    expect(view(changes.at(-1)).hover).toBeNull();
  });
  it("labels announcement dates without inventing a release interval", () => {
    const { view, changes } = load([
      model("first", "2026-01-01"),
      model("second", "2026-01-11", { predecessor: "first", dates: { announced: "2026-01-11", ga: null } }),
    ]);
    const vm = view(), link = vm.tl.rows[0].links[0];
    link.enter({ currentTarget: {
      getBoundingClientRect: () => ({ left: link.source.px, top: 200, width: link.target.px - link.source.px, height: 0 }),
      ownerSVGElement: { getBoundingClientRect: () => ({ left: 0, width: vm.tl.width }) },
    } });
    expect(view(changes.at(-1)).hover.pairs[0]).toMatchObject({ toDate: "2026-01-11 · 仅有宣布日期", interval: "日期口径不同，未计算间隔" });
  });
  const target = (left = 200, top = 200) => ({ currentTarget: {
    getBoundingClientRect: () => ({ left, top, bottom: top + 24 }),
  } });
  it("previews a single model with recorded specs and benchmarks, then clears on leave", () => {
    const { view, changes, mc } = load();
    const version = view().tl.rows.find(r => r.family === "Haiku").versions[0];
    version.enter(target());
    const preview = view(changes.at(-1)).hover;
    expect(preview.m.id).toBe("claude-haiku-4-5");
    expect(preview.m.ctxLabel).toBe(mc.byId[preview.m.id].ctxLabel);
    expect(preview.bench).toEqual(mc.byId[preview.m.id].benchmarks.slice(0, 3));
    expect(preview.group).toBe(false);
    version.leave();
    expect(view(changes.at(-1)).hover).toBeNull();
  });
  it("previews only visible version members and gives each expanded model its own details", () => {
    const { view, changes } = load();
    const state = { vendors: ["openai"], hiddenModels: ["gpt-5-4-pro"] };
    const version = view(state).tl.rows.find(r => r.family === "GPT").versions.find(v => v.label === "5.4");
    version.enter(target());
    const preview = view({ ...state, ...changes.at(-1) }).hover;
    expect(preview.group).toBe(true);
    expect(preview.m).toBeNull();
    expect(preview.models.map(m => m.id).sort()).toEqual(["gpt-5-4", "gpt-5-4-mini", "gpt-5-4-nano"]);
    const mini = version.models.find(m => m.id === "gpt-5-4-mini");
    mini.enter(target());
    expect(view({ ...state, ...changes.at(-1) }).hover.m.id).toBe(mini.id);
    mini.open();
    expect(changes.at(-1)).toEqual({ view: "detail", id: mini.id, hover: null });
  });
  it("keeps the card inside the viewport at the right and bottom edges", () => {
    const { view, changes, window } = load();
    window.innerWidth = 390; window.innerHeight = 700;
    const version = view().tl.rows.find(r => r.family === "Haiku").versions[0];
    version.enter(target(370, 650));
    expect(view(changes.at(-1)).hover).toMatchObject({ x: 62, y: 62, position: "bottom" });
    version.enter(target(-20, 50));
    expect(view(changes.at(-1)).hover).toMatchObject({ x: 8, y: 86, position: "top" });
  });
  it("dismisses previews on scrolling, Escape and filter changes", () => {
    const { app } = load();
    const instance = app(); instance.componentDidMount();
    const enter = () => instance.renderVals().tl.rows.find(r => r.family === "Haiku").versions[0].enter(target());
    enter(); expect(instance.state.hover).not.toBeNull();
    instance._scroll(); expect(instance.state.hover).toBeNull();
    enter(); instance._key({ key: "Escape" }); expect(instance.state.hover).toBeNull();
    enter(); instance.renderVals().vendorChips[0].toggle(); expect(instance.state.hover).toBeNull();
  });
});

describe("history restores omitted route fields", () => {
  it("restores the default comparison after navigating back from an explicit empty selection", () => {
    const { mc, app, window } = load();
    const instance = app();
    window.location.hash = "#/compare";
    instance.componentDidMount();
    const defaults = mc.ext2(instance.state, () => {}).cp.heads.map(h => h.name);
    expect(defaults.length).toBeGreaterThan(0);
    instance.update({ cmp: [] });
    expect(mc.ext2(instance.state, () => {}).cp.empty).toBe(true);
    window.location.hash = "#/compare";
    instance._route();
    expect(mc.ext2(instance.state, () => {}).cp.heads.map(h => h.name)).toEqual(defaults);
  });

  it("clears lifecycle and benchmark groups omitted by an incoming hash", () => {
    const { mc, app, window } = load();
    const instance = app();
    instance.componentDidMount();
    instance.update({ lifeMode: "retired", groups: { "SWE-bench Verified": "previous group" } });
    window.location.hash = "#/life";
    instance._route();
    expect(instance.state.lifeMode).toBe("all");
    expect(instance.state.groups).toEqual({});
    expect(mc.route.serialize(instance.state)).not.toMatch(/(?:life|groups)=/);
  });
});

describe("release list and calendar", () => {
  const records = [
    model("old", "2026-08-31"),
    model("first", "2026-09-01"),
    model("only-month", "2026-09"),
    model("preview", "2026-09-23", { dates: { ga: null, announced: "2026-09-23" } }),
    model("today", "2026-09-30"),
    model("future", "2026-10-01"),
  ];

  it("shows a closed 30-day window and never fabricates a day for an imprecise date", () => {
    const { render } = load(records);
    const rows = render().news.rows;
    expect(rows.map(r => r.id)).toEqual(["today", "preview", "first"]);
    expect(rows[1].kind).toEqual("宣布");
    expect(render({ hiddenModels: ["preview"] }).news.count).toBe(2);
    expect(render({ vendors: [] }).news.empty).toBe(true);
    expect(render({ month: "2026-09" }).news.rows.at(-1)).toMatchObject({ id: "only-month", date: "仅知月份" });
  });

  it("restores selected months from links without changing the timeline window", () => {
    const { app, mc } = load(records);
    const instance = app();
    const before = instance.renderVals();
    before.pickMonth({ currentTarget: { dataset: { month: "2026-08" } } });
    const after = instance.renderVals();
    expect(after.news.rows.map(r => r.id)).toEqual(["old"]);
    expect(after.tl.rangeLabel).toEqual(before.tl.rangeLabel);
    expect(mc.route.parse(after.news.rows[0].href)).toMatchObject({ view: "detail", id: "old", month: "2026-08" });
    expect(mc.route.parse("#/timeline?month=2026-10").month).toBeUndefined();
    after.news.toggle();
    expect(instance.renderVals().news.title).toBe("近 30 天发布");
  });
});

it("uses the requested run when a vendor and an independent group report the same benchmark", () => {
  const benchmark = "MMLU-Pro";
  const evaluation = {benchmark_version:"test",tools:false,reasoning_effort:"off",harness:"one"};
  const runs = (vendor,other) => [
    {name:benchmark,score:vendor,reported_by:"vendor"},
    {name:benchmark,score:other,reported_by:"third_party",comparison_group:"external",model_snapshot:"tested-"+other,source:"https://example.org/"+other,evaluation},
  ];
  const first = model("first", "2025-01-01", { benchmarks:runs(97,40),open_weights:false });
  const second = model("second", "2025-02-01", { benchmarks:runs(12,80),predecessor:"first",open_weights:true });
  const { mc, render } = load([first,second]);
  const common = {bench:benchmark,groups:{[benchmark]:"external"}};
  expect(mc.bench(mc.byId.first,benchmark,"external")).toEqual(40);
  expect(mc.bench(mc.byId.first,benchmark,"unmatched")).toBeNull();
  expect(render({...common,view:"trends"}).trend).toMatchObject({count:4,comparableCount:2,bestAll:80,bestClosed:40,leader:"second"});
  const isolated = render({ ...common, view:"trends", groupOnly:true }).trend;
  expect(isolated.points.map(p => p.score)).toEqual([40,80]);
  expect(isolated.runs.map(p => p.score)).toEqual([80,40]);
  expect(isolated.runs[0].report).toContain("test · external · 实测版本 tested-80");
  expect(isolated.points[0].tip).toContain("tested-40");
  expect(isolated.points.filter(p => p.label).map(p => p.name)).toEqual(["second"]);
  expect(render({ ...common, view:"trends" }).trend.runs).toHaveLength(4);
  const alone = render({ ...common, view:"trends", groupOnly:true, tiers:[], vendors:[] }).trend;
  expect(alone.groupOnly).toBe(false);
  expect(mc.route.parse(mc.route.serialize({...common,view:"trends",groupOnly:true})).groupOnly).toBe(true);
  expect(render({...common,view:"catchup"}).cu.rows[0]).toMatchObject({score:40,openScore:80,lag:31});
  const compared = render({...common,view:"compare",cmp:["first","second"]}).cp.bench[0];
  expect(compared.cells[0]).toMatchObject({ snapshot: "tested-40", source: "https://example.org/40" });
  expect(compared.cells.map(c=>[c.v,c.best])).toEqual([[40,false],[80,true]]);
  const detail = render({...common,view:"detail",id:"second"}).d;
  expect(detail.benchRows.map(r=>r.prevScore)).toEqual([null,40]);
  expect(render({...common,view:"cost"}).co.points.map(r=>r.tip)).toEqual([expect.stringContaining(" · 40 · "),expect.stringContaining(" · 80 · ")]);
});
