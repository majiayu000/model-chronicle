import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { expect, it } from "vitest";

async function estimate(price, tokens = 1) {
  const model = {
    id: "sample",
    name: "Sample",
    dates: { ga: "2025-01-01" },
    sources: [],
    specs: { pricing: { input_per_mtok: price, output_per_mtok: 2 } },
  };
  const select = () => ({
    replaceChildren(first) {
      this.value = first.value;
    },
  });
  const fields = {
    model: select(),
    price: select(),
    input: { valueAsNumber: tokens },
    output: { valueAsNumber: 0 },
    requests: { valueAsNumber: 1 },
  };
  const nodes = {
    calculator: {
      elements: { namedItem: (name) => fields[name] },
      addEventListener() {},
      checkValidity: () => true,
    },
    estimate: {},
    "price-basis": { replaceChildren() {} },
    "catalog-labels": { textContent: "{}" },
  };
  const context = createContext({
    window: {},
    URL,
    URLSearchParams,
    FormData: class extends URLSearchParams {
      constructor() {
        super();
      }
    },
    location: { search: "", pathname: "/calculator.html" },
    history: { replaceState() {} },
    Option: class {
      constructor(_label, value) {
        this.value = value;
      }
    },
    fetch: async () => ({ ok: true, json: () => [model] }),
    document: {
      baseURI: "https://example.invalid/",
      querySelector: (selector) =>
        selector === "script[data-dataset]"
          ? { dataset: { dataset: "models.json" } }
          : null,
      getElementById: (id) => nodes[id],
      createTextNode: (text) => text,
    },
  });
  for (const file of ["catalog-tools.js", "catalog-page.js"]) {
    const path = new URL("../public/graph-v2/" + file, import.meta.url);
    await runInContext(readFileSync(path, "utf8"), context);
  }
  return nodes.estimate.textContent;
}

it("distinguishes sub-microdollar estimates from zero and one microdollar", async () => {
  expect(await estimate(0.05)).toBe("$0.00000005 USD");
  expect(await estimate(0.075)).toBe("$0.000000075 USD");
  expect(await estimate(0.75)).toBe("$0.00000075 USD");
});

it("keeps zero and normal usage formatting", async () => {
  expect(await estimate(0.05, 0)).toBe("$0.00 USD");
  expect(await estimate(1)).toBe("$0.000001 USD");
  expect(await estimate(2, 1_000_000)).toBe("$2.00 USD");
});
