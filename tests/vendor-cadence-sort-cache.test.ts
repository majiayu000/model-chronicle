import { expect, it, vi } from "vitest";
import { gapBetween, toTime, vendorCadence } from "../src/lib/intervals";
import { makeModel } from "./fixture";

it("parses each distinct release date only once for sorting", () => {
  const dates = Array.from({ length: 112 }, (_, i) => {
    const n = i * 37 % 112;
    return `2024-${String(Math.floor(n / 28) + 1).padStart(2, "0")}-${String(n % 28 + 1).padStart(2, "0")}`;
  });
  // Duplicate dates and month/day timestamp ties preserve input ordering.
  dates.push("2024-02", "2024-02-15", "2024-01-01");
  const unique = [...new Set(dates)];
  const chronological = unique.slice().sort((a, b) => toTime(a) - toTime(b));
  const expected = chronological.slice(1).map((d, i) => gapBetween(chronological[i], d));
  const models = dates.map((ga, i) => makeModel({ id: `model-${i}`, dates: { ga } }));
  const spy = vi.spyOn(Date, "parse");
  try {
    expect(vendorCadence(models)).toEqual(expected);
    // Sorting gets one parse per distinct date; gapBetween can perform at most two per gap.
    console.log(`Date.parse calls: ${spy.mock.calls.length}`);
    expect(spy.mock.calls.length).toBeLessThanOrEqual(unique.length + 2 * (unique.length - 1));
  } finally {
    spy.mockRestore();
  }
});

it("returns no gaps for empty or same-day release groups", () => {
  expect(vendorCadence([])).toEqual([]);
  expect(vendorCadence([makeModel({ dates: { ga: "2024-06-01" } }), makeModel({ dates: { ga: "2024-06-01" } })])).toEqual([]);
});
