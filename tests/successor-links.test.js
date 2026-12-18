import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { expect, it } from "vitest";
import { makeModel } from "./fixture";

function load(records) {
  const window = { __CHRONICLE_MODELS__: records };
  runInContext(readFileSync(new URL("../public/graph-v2/chronicle.js", import.meta.url), "utf8"), createContext({ window }));
  return window.MC;
}

it("links equal-date generations even if input order puts the successor first", () => {
  const { byId } = load([
    makeModel({ id: "last", predecessor: "middle" }),
    makeModel({ id: "separate" }),
    makeModel({ id: "middle", predecessor: "first" }),
    makeModel({ id: "first" }),
  ]);
  expect(byId.first.prev).toBeNull();
  expect(byId.first.next).toBe(byId.middle);
  expect(byId.middle.prev).toBe(byId.first);
  expect(byId.middle.next).toBe(byId.last);
  expect(byId.last.prev).toBe(byId.middle);
  expect(byId.last.next).toBeNull();
  expect(byId.separate.next).toBeNull();
});

it("does not scan every record for each model without a successor", () => {
  const records = Array.from({ length: 128 }, (_, i) => makeModel({ id: `item-${i}` }));
  let reads = 0;
  // Observe the derived records, not wall time or lookups on the raw input.
  records.map = (project) => Array.from(records, (item, i) => new Proxy(project(item, i, records), {
    get(target, key) {
      if (key === "predecessor") reads++;
      return target[key];
    },
  }));
  const { models } = load(records);
  expect(models.every(m => m.prev === null && m.next === null)).toBe(true);
  expect(reads).toBeLessThanOrEqual(8 * records.length);
});
