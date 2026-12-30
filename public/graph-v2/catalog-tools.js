// Small, shared catalog operations used by the timeline and static tools.
(function () {
  const en =
    typeof document !== "undefined" && document.documentElement?.lang === "en";
  const normalize = (text) =>
    String(text || "")
      .normalize("NFKC")
      .toLowerCase()
      .replace(/[\s._-]+/g, "");
  function search(models, query, labels = {}) {
    const q = normalize(query);
    const exact = String(query ?? "")
      .trim()
      .toLowerCase();
    const score = (m) => {
      if (!q) return 1;
      const titles = [m.name, m.id, m.alternate_name].filter(Boolean);
      // Keep 1.3B and 13B distinct before trying punctuation-insensitive search.
      if (titles.some((name) => name.toLowerCase() === exact)) return 4;
      const names = titles.map(normalize);
      if (names.includes(q)) return 3;
      if (names.some((name) => name.startsWith(q))) return 2;
      return names.some((name) => name.includes(q)) ||
        [m.family, m.vendor, labels[m.vendor], m.generation].some((v) =>
          normalize(v).includes(q),
        )
        ? 1
        : 0;
    };
    return models
      .map((m) => ({ m, score: score(m) }))
      .filter((x) => x.score)
      .sort(
        (a, b) =>
          b.score - a.score ||
          (b.m.dates.ga || b.m.dates.announced).localeCompare(
            a.m.dates.ga || a.m.dates.announced,
          ) ||
          a.m.name.localeCompare(b.m.name),
      )
      .map((x) => x.m);
  }
  function filter(
    models,
    options,
    asOf = new Date().toISOString().slice(0, 10),
  ) {
    const atLeast = (value, min) =>
      min == null || min === "" || (value != null && value >= min);
    const atMost = (value, max) =>
      max == null || max === "" || (value != null && value <= max);
    const reached = (date) =>
      date && (date.length === 7 ? date < asOf.slice(0, 7) : date <= asOf);
    const release = (m) => m.dates.ga || m.dates.announced;
    const matches = models.filter((m) => {
      const date = release(m);
      const start = date.length === 7 ? date + "-01" : date;
      const end = date.length === 7 ? date + "-31" : date;
      return (
        (!options.vendor || m.vendor === options.vendor) &&
        (!options.language || m.languages?.codes.includes(options.language)) &&
        (!options.modality ||
          m.specs.modalities_in.includes(options.modality)) &&
        (!options.produces ||
          m.specs.modalities_out.includes(options.produces)) &&
        (!options.open || m.open_weights === true) &&
        (!options.reasoning || m.reasoning === true) &&
        (!options.exclude ||
          !(reached(m.dates.deprecated) || reached(m.dates.retired))) &&
        atLeast(m.specs.context_window, options.context) &&
        atLeast(m.specs.max_output, options.output) &&
        atMost(m.specs.pricing.input_per_mtok, options.inputPrice) &&
        atMost(m.specs.pricing.output_per_mtok, options.outputPrice) &&
        (!options.from || end >= options.from) &&
        (!options.to || start <= options.to)
      );
    });
    // Keep search relevance for ties, with unverified specifications last.
    const numeric = (get, order) =>
      matches.sort((a, b) => {
        const x = get(a),
          y = get(b);
        if (x == null || y == null)
          return Number(x == null) - Number(y == null);
        return order * (x - y);
      });
    switch (options.sort) {
      case "newest":
        return matches.sort((a, b) => release(b).localeCompare(release(a)));
      case "oldest":
        return matches.sort((a, b) => release(a).localeCompare(release(b)));
      case "context":
        return numeric((m) => m.specs.context_window, -1);
      case "output":
        return numeric((m) => m.specs.max_output, -1);
      case "inputPrice":
        return numeric((m) => m.specs.pricing.input_per_mtok, 1);
      case "outputPrice":
        return numeric((m) => m.specs.pricing.output_per_mtok, 1);
      default:
        return matches;
    }
  }
  function priceOptions(m) {
    const choices = [];
    if (
      m.specs.pricing.input_per_mtok != null &&
      m.specs.pricing.output_per_mtok != null
    )
      choices.push({
        ...m.specs.pricing,
        key: "launch",
        label: en
          ? `Launch price · ${m.dates.ga || m.dates.announced} (model release date)`
          : `发布价 · ${m.dates.ga || m.dates.announced}（型号发布日期）`,
        sources: m.sources,
      });
    for (const p of m.price_history || [])
      choices.push({
        ...p,
        key: p.observed_at,
        label: (en ? "Observed price · " : "历史观测 · ") + p.observed_at,
        sources: [p.source],
      });
    return choices;
  }
  function estimate(price, input, output, requests) {
    if (price.input_per_mtok == null || price.output_per_mtok == null)
      return null;
    if (![input, output, requests].every((n) => Number.isFinite(n) && n >= 0))
      return null;
    const total =
      ((input * price.input_per_mtok + output * price.output_per_mtok) *
        requests) /
      1e6;
    return Number.isFinite(total) ? total : null;
  }
  function csv(models) {
    const columns = [
      "id",
      "name",
      "vendor",
      "release",
      "context_window",
      "max_output",
      "input_launch_price",
      "output_launch_price",
      "verified_at",
      "sources",
      "modalities_in",
      "open_weights",
      "reasoning",
      "deprecated",
      "retired",
      "modalities_out",
      "languages",
      "language_source",
      "review",
    ];
    const quote = (v) => {
      const text = String(v ?? "");
      return (
        '"' +
        (/^[=+@\-\t\r]/.test(text) ? "'" : "") +
        text.replaceAll('"', '""') +
        '"'
      );
    };
    return (
      "\ufeff" +
      [
        columns,
        ...models.map((m) => [
          m.id,
          m.name,
          m.vendor,
          m.dates.ga || m.dates.announced,
          m.specs.context_window,
          m.specs.max_output,
          m.specs.pricing.input_per_mtok,
          m.specs.pricing.output_per_mtok,
          m.verified_at,
          m.sources.join(" | "),
          m.specs.modalities_in.join(" | "),
          m.open_weights,
          m.reasoning,
          m.dates.deprecated,
          m.dates.retired,
          m.specs.modalities_out.join(" | "),
          m.languages?.codes.join(" | "),
          m.languages?.source,
          m.review?.[en ? "en" : "zh"],
        ]),
      ]
        .map((r) => r.map(quote).join(","))
        .join("\r\n")
    );
  }
  function download(models, filename) {
    const url = URL.createObjectURL(
      new Blob([csv(models)], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  window.MCCatalog = {
    normalize,
    search,
    filter,
    priceOptions,
    estimate,
    csv,
    download,
  };
})();
