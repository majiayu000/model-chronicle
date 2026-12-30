import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { describe, expect, it } from "vitest";
import { makeModel } from "./fixture";

const base = makeModel();
const day = n => new Date(Date.UTC(2026, 0, 1 + n)).toISOString().slice(0, 10);
function chain(gaps, overrides = {}) {
  let offset = 0;
  return [0, ...gaps].map((gap, i) => {
    offset += gap;
    return { ...structuredClone(base), id: `m-${i}`, name: `Model ${i}`, predecessor: i ? `m-${i - 1}` : null,
      dates: { announced: day(offset), ga: day(offset), deprecated: null, retired: null }, ...overrides };
  });
}
function load(records, today = "2026-10-12", lang) {
  const window = { __CHRONICLE_MODELS__: records };
  const context = createContext({ window, URL, URLSearchParams, document: lang && { documentElement: { lang } } });
  for (const file of ["chronicle.js", "chronicle-forecast.js", "chronicle-route.js"]) {
    runInContext(readFileSync(new URL(`../public/graph-v2/${file}`, import.meta.url), "utf8"), context);
  }
  window.MC.today = today;
  const state = { vendors: window.MC.VENDORS, tiers: window.MC.TIERS, caps: [] };
  return { mc: window.MC, view: patch => window.MC.forecast({ ...state, ...patch }) };
}

describe("release forecasts", () => {
  it("localizes the forecast window, the passed reference day and the expired estimate", () => {
    const { view, mc } = load(chain([10, 30, 50]), day(95), "en");
    expect(view().available[0]).toMatchObject({ status: "Before the estimated window", target: day(120) });
    mc.today = day(121);
    expect(view().available[0]).toMatchObject({
      status: "Within the estimated window", remainingWindow: `${day(121)} — ${day(130)}`,
      note: expect.stringContaining("1 day ago"),
    });
    mc.today = day(131);
    expect(view().overdue[0]).toMatchObject({ status: "Window passed", remainingWindow: null });
    expect(JSON.stringify(view())).not.toMatch(/\p{Script=Han}/u);
  });

  it("does not forecast a successor for a standalone record with channel-specific retirement dates", () => {
    const review = { zh: "各渠道下线日期不同", en: "Retirement dates vary by channel." };
    const { view } = load(chain([], { review }), day(60), "en");
    expect(view()).toMatchObject({ available: [], overdue: [], ended: 0 });
    expect(view().insufficient[0]).toMatchObject({ count: 0, reason: expect.stringContaining("No usable intervals") });
    const datedChain = load(chain([10, 30, 50], { review }), day(95), "en");
    expect(datedChain.view().available).toHaveLength(1);
  });

  it("projects the last five direct announcement intervals with median and interquartile range", () => {
    const records = chain([90, 10, 20, 30, 40, 50]);
    // GA delays must not change the announcement cadence.
    records.at(-1).dates.ga = day(250);
    const { view } = load(records, day(245));
    const row = view().available[0];
    expect(row).toMatchObject({ id: "m-6", count: 5, median: 30, target: day(270), start: day(260), end: day(280), elapsed: 5, earlier: 1, excluded: 0 });
    expect(row.samples.map(p => p.days)).toEqual([10, 20, 30, 40, 50]);
    expect(row.rangeLeft).toBeLessThanOrEqual(row.targetLeft);
    expect(row.rangeLeft + row.rangeWidth).toBeGreaterThanOrEqual(row.targetLeft);
  });

  it("keeps the true median and rounds only the projected days, with outward quartiles", () => {
    const { view } = load(chain([10, 21, 32, 45]), day(110));
    // Sorted gaps give Q1 = 18.25, median = 26.5, Q3 = 35.25.
    const row = view().available[0];
    expect(row).toMatchObject({ median: 26.5, target: day(135), start: day(126), end: day(144) });
    expect(row.samples[0]).toMatchObject({ fromId: "m-0", toId: "m-1" });
  });

  it("requires three usable intervals and never substitutes GA for missing announcement dates", () => {
    expect(load(chain([20, 30])).view().insufficient[0]).toMatchObject({ count: 2 });
    const records = chain([10, 10, 10, 10, 10]);
    records[2].dates.announced = null;
    const row = load(records, day(55)).view().available[0];
    expect(row).toMatchObject({ count: 3, excluded: 2, median: 10 });
    expect(row.samples.map(p => p.to)).toEqual(["Model 1", "Model 4", "Model 5"]);
    records.at(-1).dates.announced = null;
    expect(load(records).view().insufficient[0].reason).toContain("宣布日期");
  });

  it("excludes month precision and same-day revisions without bridging gaps", () => {
    const records = chain([20, 0, 30, 40, 50, 60]);
    records[3].dates.announced = "2026-02";
    const result = load(records).view();
    expect(result.overdue[0]).toMatchObject({ count: 3, excluded: 3 });
    expect(result.overdue[0].samples.map(p => p.days)).toEqual([20, 50, 60]);
    records.at(-1).dates.announced = "2026-07";
    expect(load(records).view().insufficient).toHaveLength(1);
  });

  it("keeps historical dates as evidence and exposes only the remaining future window", () => {
    const records = chain([10, 30, 50]);
    const { view, mc } = load(records, day(125));
    const active = view().available[0];
    expect(active).toMatchObject({ status: "处于推测窗口", hasFutureTarget: false, remainingWindow: `${day(125)} — ${day(130)}`, target: day(120), start: day(110), end: day(130) });
    expect(active.rangeLeft).toBe(active.todayLeft);
    mc.today = day(130);
    expect(view().available[0].remainingWindow).toBe(day(130));
    mc.today = day(131);
    const result = view();
    expect(result.available).toEqual([]);
    expect(result.overdue[0]).toMatchObject({ status: "窗口已过", remainingWindow: null, reason: "历史周期已过，暂无法推测未来日期", target: day(120), start: day(110), end: day(130) });
  });

  it("uses only records known by the as-of day and suppresses ended chains when their date arrives", () => {
    const records = chain([10, 20, 30, 40]);
    const { view, mc } = load(records, day(65));
    expect(view().available[0].id).toBe("m-3");
    mc.byId["m-3"].dates.retired = day(66);
    expect(view().available).toHaveLength(1);
    mc.today = day(66);
    expect(view()).toMatchObject({ ended: 1, count: 0 });
  });

  it("filters the true head while keeping its complete history, independently of local hiding", () => {
    const records = chain([10, 20, 30]);
    for (const m of records) m.specs.modalities_in = ["text", "image"];
    records[0].specs.modalities_in = ["text"];
    const { view } = load(records, day(65));
    expect(view({ caps: ["vision"], hiddenModels: ["m-2"] }).available[0].count).toBe(3);
    records.at(-1).specs.modalities_in = ["text"];
    expect(load(records, day(65)).view({ caps: ["vision"] }).count).toBe(0);
    expect(view({ vendors: [] })).toMatchObject({ count: 0, noAvailable: true });
    expect(view({ tiers: ["small"] }).count).toBe(0);
  });

  it.each(["retired", "deprecated"])("matches the lifecycle view through the last day of a month-only %s date", field => {
    const records = chain([10, 20, 30]);
    records.at(-1).dates[field] = "2026-03";
    const { view, mc } = load(records, "2026-03-15");
    expect(view().available).toHaveLength(1);
    mc.today = "2026-03-31";
    expect(view().ended).toBe(0);
    mc.today = "2026-04-01";
    expect(view()).toMatchObject({ ended: 1, count: 0 });
  });

  it("keeps all branches of a shared predecessor and never promotes a filtered-out parent", () => {
    const records = chain([10, 20, 30]);
    const fork = { ...records.at(-1), id: "fork", dates: { ...records.at(-1).dates, announced: day(61), ga: day(61) } };
    const { view } = load([...records, fork], day(65));
    expect(view().available.map(f => f.id).sort()).toEqual(["fork", "m-3"]);
    expect(view().count).toBe(2);
    expect(view({ vendors: [] })).toMatchObject({ count: 0, ended: 0, hasOverdue: false, hasInsufficient: false });
  });

  it("keeps separate predecessor chains separate and never invents a next model or changes the catalog", () => {
    const records = chain([10, 20, 30]);
    const separate = chain([5, 5]).map((m, i) => ({ ...m, id: `other-${i}`, predecessor: i ? `other-${i - 1}` : null }));
    const { view, mc } = load([...records, ...separate], day(65));
    const snapshot = () => JSON.stringify(mc.models, (key, value) => ["prev", "next"].includes(key) ? undefined : value);
    const before = snapshot();
    const result = view();
    expect(result.available).toHaveLength(1);
    expect(result.insufficient).toHaveLength(1);
    expect(result.available[0].count).toBe(3);
    expect(snapshot()).toBe(before);
    expect(mc.route.parse(mc.route.serialize({ view: "forecast", vendors: ["anthropic"] }))).toMatchObject({ view: "forecast", vendors: ["anthropic"] });
  });

  it("handles a perfectly regular cycle without inventing uncertainty or invalid geometry", () => {
    const row = load(chain([30, 30, 30]), day(95)).view().available[0];
    expect(row).toMatchObject({ target: day(120), start: day(120), end: day(120), rangeWidth: 0 });
    expect(Number.isFinite(row.todayLeft)).toBe(true);
  });
});
