// Native SVG is created only after the template has resolved its data.
(function () {
  const en =
    typeof document !== "undefined" && document.documentElement?.lang === "en";
  const t = (zh, english) => (en ? english : zh);
  window.ChroniclePriceChart = function ({ history = [] }) {
    const h = window.React.createElement;
    if (!history.length) return null;
    const max = Math.max(
      1,
      ...history.flatMap((p) => [p.input_per_mtok, p.output_per_mtok]),
    );
    // Month-only observations do not identify an exact day. Use the
    // observation order for the whole series rather than inventing dates.
    const dates = history.map(({ observed_at }) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(observed_at)) return NaN;
      const timestamp = Date.parse(`${observed_at}T00:00:00Z`);
      return Number.isFinite(timestamp) &&
        new Date(timestamp).toISOString().slice(0, 10) === observed_at
        ? timestamp
        : NaN;
    });
    const byDate = dates.every(
      (date, i) => Number.isFinite(date) && (i === 0 || date > dates[i - 1]),
    );
    const x = (i) => {
      if (history.length === 1) return 200;
      const position = byDate
        ? (dates[i] - dates[0]) / (dates.at(-1) - dates[0])
        : i / (history.length - 1);
      return 24 + position * 352;
    };
    const y = (price) => 130 - (price / max) * 110;
    const series = [
      ["input_per_mtok", "#5ad1c8"],
      ["output_per_mtok", "#d4f53c"],
    ];
    return h(
      "svg",
      {
        viewBox: "0 0 400 150",
        role: "img",
        "aria-label": byDate
          ? t(
              "输入和输出价格随观测日期变化",
              "Input and output prices by observation date",
            )
          : t(
              "按观测顺序排列的输入和输出价格",
              "Input and output prices in observation order",
            ),
        style: {
          display: "block",
          width: "100%",
          minWidth: 280,
          maxHeight: 180,
        },
      },
      ...series.flatMap(([key, color]) => [
        h("path", {
          key,
          d: history
            .map(
              (p, i) =>
                `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p[key]).toFixed(1)}`,
            )
            .join(" "),
          fill: "none",
          stroke: color,
          strokeWidth: 2,
        }),
        ...history.map((p, i) =>
          h("circle", {
            key: `${key}-${i}`,
            cx: x(i),
            cy: y(p[key]),
            r: 4,
            fill: color,
          }),
        ),
      ]),
    );
  };
})();
