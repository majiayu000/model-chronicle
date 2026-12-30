import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { describe, expect, it } from "vitest";

function render(history, lang) {
  const window = { React: { createElement: (tag, props, ...children) => ({ tag, props, children }) } };
  runInContext(readFileSync(new URL("../public/graph-v2/price-chart.js", import.meta.url), "utf8"), createContext({ window, document: lang && { documentElement: { lang } } }));
  return window.ChroniclePriceChart({ history });
}

describe("price history chart", () => {
  it("explains date precision to English screen-reader users", () => {
    const at = observed_at => ({ observed_at, input_per_mtok: 1, output_per_mtok: 2 });
    expect(render([at("2026-01-01"), at("2026-03-02")], "en").props["aria-label"])
      .toBe("Input and output prices by observation date");
    expect(render([at("2026-01"), at("2026-03-02")], "en").props["aria-label"])
      .toBe("Input and output prices in observation order");
  });
  it("renders no chart for unknown prices", () => expect(render([])).toBeNull());
  it("renders two finite paths and four dots for two observations", () => {
    const chart = render([{ input_per_mtok: 5, output_per_mtok: 15 }, { input_per_mtok: 2.5, output_per_mtok: 10 }]);
    const paths = chart.children.filter(c => c.tag === "path");
    expect(paths.map(p => p.props.d)).toEqual(["M24.0,93.3 L376.0,111.7", "M24.0,20.0 L376.0,56.7"]);
    expect(chart.children.filter(c => c.tag === "circle")).toHaveLength(4);
  });
  it("centers a single zero-price observation without NaN", () => {
    const chart = render([{ input_per_mtok: 0, output_per_mtok: 0 }]);
    expect(chart.children.filter(c => c.tag === "circle").map(c => [c.props.cx, c.props.cy])).toEqual([[200, 130], [200, 130]]);
  });
  it("spaces exact observations by elapsed UTC days rather than record order", () => {
    const chart = render([
      { observed_at: "2024-02-28", input_per_mtok: 5, output_per_mtok: 15 },
      { observed_at: "2024-02-29", input_per_mtok: 3, output_per_mtok: 12 },
      { observed_at: "2024-03-08", input_per_mtok: 2.5, output_per_mtok: 10 },
    ]);
    const circles = chart.children.filter(c => c.tag === "circle");
    for (const [i, x] of [24, 24 + 352 / 9, 376].entries()) {
      expect(circles[i].props.cx).toBeCloseTo(x);
      expect(circles[i + 3].props.cx).toBeCloseTo(x);
    }
    expect(chart.children.filter(c => c.tag === "path").map(p => p.props.d)).toEqual([
      "M24.0,93.3 L63.1,108.0 L376.0,111.7",
      "M24.0,20.0 L63.1,42.0 L376.0,56.7",
    ]);
    expect(chart.props["aria-label"]).toBe("输入和输出价格随观测日期变化");
  });
  it("keeps ordinal spacing without implying exact dates for month-only observations", () => {
    const chart = render([
      { observed_at: "2024-02-28", input_per_mtok: 5, output_per_mtok: 15 },
      { observed_at: "2024-03", input_per_mtok: 3, output_per_mtok: 12 },
      { observed_at: "2024-10-01", input_per_mtok: 2.5, output_per_mtok: 10 },
    ]);
    expect(chart.children.filter(c => c.tag === "circle").map(c => c.props.cx)).toEqual([
      24, 200, 376, 24, 200, 376,
    ]);
    expect(chart.props["aria-label"]).toBe("按观测顺序排列的输入和输出价格");
  });
  it("does not expose SVG numeric placeholders to the HTML parser", () => {
    const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
    expect(html).not.toMatch(/\b(?:d|cx|cy)="\{\{/);
  });
});
