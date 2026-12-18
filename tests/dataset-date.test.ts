import { expect, it, vi } from "vitest";
import { datasetDate } from "../scripts/dataset-manifest";

it("defaults to UTC and accepts an exact review day", () => {
  vi.stubEnv("DATASET_AS_OF", undefined);
  vi.useFakeTimers();
  try {
    vi.setSystemTime(new Date("2026-12-25T05:00:00+08:00"));
    expect(datasetDate()).toBe("2026-12-24");
    expect(datasetDate("2024-02-29")).toBe("2024-02-29");
  } finally {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  }
});

it("rejects dates that would silently roll over or lose precision", () => {
  for (const input of ["", "2025-02-29", "2026-01-32", "2026-13-01", "2026-12", "2026-12-01T12:00Z"]) {
    expect(() => datasetDate(input)).toThrow(/DATASET_AS_OF/);
  }
});
