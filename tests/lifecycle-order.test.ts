import assert from "node:assert/strict";
import { test } from "vitest";
import { validateModels } from "../src/lib/validate";
import type { Model } from "../src/lib/schema";
import { makeModel } from "./fixture";

const check = (dates: Partial<Model["dates"]>) =>
  validateModels([{ file: "demo.yaml", data: makeModel({ dates }) }]).errors;

test("does not admit API shutdown before known availability or announcement", () => {
  const gaOnly = check({ ga: "2026-05-28", deprecated: null, retired: "2026-05-27" });
  const previewOnly = check({ announced: "2026-05-28", ga: null, deprecated: "2026-05-27" });
  assert.match(gaOnly.join("\n"), /demo\.yaml: ga 晚于 retired/);
  assert.match(previewOnly.join("\n"), /demo\.yaml: announced 晚于 deprecated/);
});

test("a partial intermediate month cannot conceal a definite reversal", () => {
  assert.match(check({
    announced: "2026-05-28", ga: "2026-05", deprecated: "2026-05-12",
  }).join("\n"), /announced 晚于 deprecated/);
});

test("allows genuine preview retirement, equal days and uncertain overlapping months", () => {
  assert.deepEqual(check({ announced: "2026-05-20", ga: null, retired: "2026-05-21" }), []);
  assert.deepEqual(check({ ga: "2026-05-20", retired: "2026-05-20" }), []);
  assert.deepEqual(check({ ga: "2026-05", retired: "2026-05-01" }), []);
  assert.deepEqual(check({
    announced: "2026-05-28", ga: "2026-05", deprecated: "2026-05", retired: "2026-05-29",
  }), []);
});
