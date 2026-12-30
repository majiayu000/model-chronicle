import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { makeModel } from "./fixture";

describe("API lifecycle display", () => {
  it("honors sourced retirement even without GA and does not retire a future shutdown early", () => {
    const template = parse(readFileSync(new URL("../data/models/google/gemini-2-0-pro.yaml", import.meta.url), "utf8"));
    const records = [
      { ...template, id: "retired-preview", name: "Retired preview", dates: { ...template.dates, ga: null, deprecated: "2025-11-04", retired: "2025-12-09" } },
      { ...template, id: "future-shutdown", name: "Future shutdown", dates: { ...template.dates, ga: "2025-02-05", deprecated: "2026-04-22", retired: "2026-10-23" } },
      { ...template, id: "unverified", name: "Unverified", dates: { ...template.dates, deprecated: null, retired: null } },
    ];
    const window = { __CHRONICLE_MODELS__: records };
    const context = createContext({ window });
    runInContext(readFileSync(new URL("../public/graph-v2/chronicle.js", import.meta.url), "utf8"), context);
    window.MC.today = "2026-09-27";
    runInContext(readFileSync(new URL("../public/graph-v2/chronicle-ext.js", import.meta.url), "utf8"), context);
    const result = window.MC.ext({ view: "life", vendors: ["google"], tiers: ["flagship"], caps: [] }, () => {}).li;
    expect(Object.fromEntries(result.rows.map(r => [r.name, r.stLabel]))).toEqual({
      "Retired preview": "已下线", "Future shutdown": "弃用中", Unverified: "状态未核实",
    });
    expect(result.upcoming.map(r => r.name)).toEqual(["Future shutdown"]);
  });
});

it("does not infer exact lifecycle days from month-only source dates", () => {
  const template = parse(readFileSync(new URL("../data/models/google/gemini-2-0-pro.yaml", import.meta.url), "utf8"));
  const model = (id, name, ga, deprecated, retired) => ({
    ...template,
    id,
    name,
    dates: { ...template.dates, ga, deprecated, retired },
  });
  const records = [
    model("current-month", "Current month", "2025-02-05", "2026-04-22", "2026-09"),
    model("future-month", "Future month", "2025-02-05", null, "2026-10"),
    model("deprecated-month", "Deprecated month", "2025-02-05", "2026-09", null),
    model("retired-month", "Retired month", "2025-02-05", null, "2026-08"),
    model("release-month", "Release month", "2026-07", null, "2026-08-08"),
    model("fully-dated", "Fully dated", "2026-08-01", "2026-08-04", "2026-08-11"),
    model("upcoming-day", "Upcoming day", "2025-02-05", null, "2026-09-30"),
  ];
  const calculate = (today) => {
    const window = { __CHRONICLE_MODELS__: records };
    const context = createContext({ window });
    runInContext(readFileSync(new URL("../public/graph-v2/chronicle.js", import.meta.url), "utf8"), context);
    window.MC.today = today;
    runInContext(readFileSync(new URL("../public/graph-v2/chronicle-ext.js", import.meta.url), "utf8"), context);
    return window.MC.ext({ view: "life", vendors: ["google"], tiers: ["flagship"], caps: [] }, () => {}).li;
  };
  const result = calculate("2026-09-27");
  const rows = Object.fromEntries(result.rows.map(r => [r.name, r]));
  expect.soft(rows["Current month"]).toMatchObject({ stLabel: "弃用中", hasSched: false });
  expect.soft(rows["Deprecated month"]).toMatchObject({ stLabel: "状态未核实", hasDep: false });
  expect.soft(rows["Retired month"].stLabel).toBe("已下线");
  expect.soft(rows["Upcoming day"].hasSched).toBe(true);
  expect.soft(Object.fromEntries(result.upcoming.map(r => [r.name, r.left]))).toEqual({
    "Current month": "仅知月份", "Upcoming day": "3 天", "Future month": "仅知月份",
  });
  expect.soft(result.served).toBe("10 天");

  const states = (date) => Object.fromEntries(calculate(date).rows.map(r => [r.name, r.stLabel]));
  expect.soft(states("2026-09-29")["Upcoming day"]).toBe("状态未核实");
  expect.soft(states("2026-09-30")["Upcoming day"]).toBe("已下线");
  expect.soft(states("2026-09-30")["Current month"]).toBe("弃用中");
  expect.soft(states("2026-10-01")["Current month"]).toBe("已下线");
  expect.soft(states("2026-10-01")["Deprecated month"]).toBe("弃用中");
});

it("separates official notes from historical succession and extends the chart into next year", () => {
  const template = parse(readFileSync(new URL("../data/models/google/gemini-2-0-pro.yaml", import.meta.url), "utf8"));
  const window = { __CHRONICLE_MODELS__: [
    { ...template, id:"first", predecessor:null, dates:{announced:"2026-01-01",ga:null,deprecated:"2026-09-01",retired:"2027-04-01"}, highlights:["Please use a different series."] },
    { ...template, id:"second", predecessor:"first", dates:{announced:"2026-06-01",ga:null,deprecated:null,retired:null} },
  ] };
  const context = createContext({window});
  for (const file of ["chronicle", "chronicle-ext"]) {
    runInContext(readFileSync(new URL("../public/graph-v2/" + file + ".js", import.meta.url), "utf8"),context);
    window.MC.today = "2026-12-29";
  }
  const { li } = window.MC.ext({view:"life",vendors:["google"],tiers:[template.tier],caps:[],lifeMode:"deprecated"},()=>{});
  expect(li.upcoming[0]).toMatchObject({notes:["Please use a different series."],sources:template.sources});
  expect(li.upcoming[0]).not.toHaveProperty("goNext");
  expect(li.rows[0].vendorCount).toBe(1);
  expect(li.rows[0].schedAt).toBeGreaterThan(li.todayPct);
  expect(li.rows[0].schedAt).toBeLessThan(100);
});

it("preserves an unknown global retirement date and distinguishes one day from month precision in English", () => {
  const window = { __CHRONICLE_MODELS__: [
    makeModel({ id: "channels", name: "Channels", review: { zh: "各渠道日期不同", en: "Channels differ." } }),
    makeModel({ id: "tomorrow", name: "Tomorrow", dates: { retired: "2026-12-31" } }),
    makeModel({ id: "next-month", name: "Next month", dates: { retired: "2027-01" } }),
    makeModel({ id: "retired", name: "Retired", dates: { ga: "2026-12-01", retired: "2026-12-03" } }),
  ] };
  const context = createContext({ window, document: { documentElement: { lang: "en" } } });
  for (const file of ["chronicle", "chronicle-ext"]) {
    runInContext(readFileSync(new URL("../public/graph-v2/" + file + ".js", import.meta.url), "utf8"), context);
    window.MC.today = "2026-12-30";
  }
  const { li } = window.MC.ext({ view: "life", vendors: ["anthropic"], tiers: ["mid"], caps: [] }, () => {});
  expect(li.rows.find(r => r.name === "Channels")).toMatchObject({ stLabel: "Status unverified", hasSched: false });
  expect(li.upcoming.map(r => [r.name, r.left])).toEqual([["Tomorrow", "1 day"], ["Next month", "Month only"]]);
  expect(li.served).toBe("2 days");
  expect(JSON.stringify(li)).not.toMatch(/\p{Script=Han}/u);
});
