import { describe, expect, it } from "vitest";
import { validateModels } from "../src/lib/validate";
import { makeModel } from "./fixture";

const row = (id: string, predecessor: string | null = null, ga = "2024-01") =>
  ({ file: id + ".yaml", data: makeModel({ id, predecessor, dates: { ga } }) });

describe("predecessor chains", () => {
  it("rejects a model naming itself as predecessor", () => {
    expect(validateModels([row("self", "self")]).errors).toEqual([
      expect.stringContaining("self → self"),
    ]);
  });

  it("reports each cycle once, following the predecessor direction", () => {
    const rows = [row("a", "b"), row("b", "c"), row("c", "a"), row("x", "y"), row("y", "x")];
    expect(validateModels(rows).errors).toEqual([
      expect.stringContaining("a → b → c → a"),
      expect.stringContaining("x → y → x"),
    ]);
  });

  it("accepts same-date acyclic chains in any file order, including isolated models", () => {
    const rows = [row("c", "b"), row("d"), row("b", "a"), row("a")];
    expect(validateModels(rows).errors).toEqual([]);
    expect(validateModels([...rows].reverse()).errors).toEqual([]);
  });
});
