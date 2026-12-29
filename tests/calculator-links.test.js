import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { test } from "vitest";

const script = (name) =>
  readFileSync(new URL("../public/graph-v2/" + name, import.meta.url), "utf8");

const dated = {
  observed_at: "2025-02-01",
  input_per_mtok: 1,
  output_per_mtok: 2,
  source: "https://example.invalid/dated",
};
const models = [
  {
    id: "priced",
    name: "Priced model",
    dates: { ga: "2025-01-01" },
    specs: { pricing: { input_per_mtok: 2, output_per_mtok: 4 } },
    sources: ["https://example.invalid/launch"],
    price_history: [dated],
  },
  {
    id: "unpriced",
    name: "Unpriced model",
    dates: { ga: "2025-01-01" },
    specs: { pricing: { input_per_mtok: null, output_per_mtok: null } },
  },
  {
    id: "history-only",
    name: "Recorded later",
    dates: { ga: "2025-01-01" },
    specs: { pricing: { input_per_mtok: null, output_per_mtok: null } },
    price_history: [dated],
  },
];

class Select {
  disabled = true;
  options = [];
  value = "";
  replaceChildren(...options) {
    this.options = options;
    this.value = options[0]?.value ?? "";
  }
  prepend(option) {
    this.options.unshift(option);
  }
}

async function open(search) {
  const fields = { model: new Select(), price: new Select() };
  for (const [name, value] of Object.entries({
    input: 1000000,
    output: 0,
    requests: 1,
  })) {
    fields[name] = {
      value: String(value),
      get valueAsNumber() {
        return Number(this.value);
      },
    };
  }
  const listeners = {};
  const updates = [];
  const output = { textContent: "" };
  const basis = {
    replaceChildren(...nodes) {
      this.nodes = nodes;
    },
    append(node) {
      this.nodes.push(node);
    },
  };
  const ir = {
    calculator: {
      elements: { namedItem: (name) => fields[name] },
      addEventListener: (event, listener) => {
        listeners[event] = listener;
      },
      checkValidity: () => true,
    },
    estimate: output,
    "price-basis": basis,
    "catalog-labels": { textContent: "{}" },
  };
  const context = createContext({
    window: {},
    URL,
    URLSearchParams,
    location: { search, pathname: "/model/calculator.html" },
    history: {
      replaceState: (_data, _title, url) => {
        updates.push(url);
      },
    },
    document: {
      querySelector: (selector) =>
        selector === "script[data-dataset]"
          ? { dataset: { dataset: "../dataset/models.json" } }
          : null,
      getElementById: (id) => ir[id] ?? null,
      baseURI: "https://example.invalid/model/calculator.html",
      createTextNode: (text) => ({ text }),
      createElement: () => ({}),
    },
    Option: class {
      constructor(label, value) {
        Object.assign(this, { label, value });
      }
    },
    FormData: class extends URLSearchParams {
      constructor() {
        super(
          Object.entries(fields)
            .filter(([, field]) => !field.disabled)
            .map(([name, field]) => [name, field.value]),
        );
      }
    },
    fetch(url) {
      assert.equal(url.href, "https://example.invalid/dataset/models.json");
      return { ok: true, json: () => models };
    },
  });
  runInContext(script("catalog-tools.js"), context);
  await runInContext(script("catalog-page.js"), context);
  return {
    output,
    basis,
    updates,
    fields,
    select(name, value) {
      const target = fields[name];
      assert.equal(target.disabled, false);
      assert.ok(
        target.options.some(
          (option) => option.value === value && !option.disabled,
        ),
      );
      target.value = value;
      listeners.input({ target });
    },
  };
}

test("a link to an unpriced model does not show or share another model's estimate", async () => {
  const page = await open("?model=unpriced&input=2000000");
  assert.match(page.output.textContent, /Unpriced model 暂无可试算/);
  assert.equal(page.fields.price.disabled, true);
  assert.deepEqual(page.updates, []);
  page.select("model", "priced");
  assert.equal(page.output.textContent, "$4.00 USD");
  assert.equal(
    new URL(page.updates.at(-1), "https://example.invalid").searchParams.get(
      "model",
    ),
    "priced",
  );
});

test("an unavailable historical price does not silently become the launch price", async () => {
  const page = await open("?model=priced&price=2025-03-01");
  assert.match(page.output.textContent, /价格依据不可用/);
  assert.deepEqual(page.basis.nodes, []);
  assert.deepEqual(page.updates, []);
  page.select("price", "2025-02-01");
  assert.equal(page.output.textContent, "$1.00 USD");
  assert.equal(page.basis.nodes.at(-1).href, dated.source);
});

test("valid price-selection links and unlinked defaults still estimate", async () => {
  const launch = await open("");
  assert.equal(launch.output.textContent, "$2.00 USD");
  const historic = await open("?model=priced&price=2025-02-01");
  assert.equal(historic.output.textContent, "$1.00 USD");
  assert.equal(historic.basis.nodes.at(-1).href, dated.source);
});

test("a price-only link does not assume a model", async () => {
  const page = await open("?price=2025-02-01");
  assert.match(page.output.textContent, /选择.*型号/);
  assert.deepEqual(page.updates, []);
});

test("finder links can name a dated observation when launch prices are unknown", async () => {
  const page = await open("?model=history-only&price=2025-02-01");
  assert.equal(page.fields.model.value, "history-only");
  assert.equal(page.fields.price.value, "2025-02-01");
  assert.equal(page.output.textContent, "$1.00 USD");
  assert.match(page.basis.nodes[0].text, /历史观测 · 2025-02-01/);
  assert.equal(page.basis.nodes.at(-1).href, dated.source);
});
