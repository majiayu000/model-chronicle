// Display hierarchy only. Source dates, IDs and predecessor edges remain unchanged.
(function () {
  const MC = window.MC;
  const en =
    typeof document !== "undefined" && document.documentElement?.lang === "en";
  const t = (zh, english) => (en ? english : zh);
  const titles = {
    gpt: "GPT",
    "o-series": t("o 系列", "o-series"),
    "gpt-oss": "gpt-oss",
    gemini: "Gemini",
    gemma: "Gemma",
    llama: "Llama",
    "muse-spark": "Muse Spark",
    "muse-wonder": "Muse Wonder",
    "muse-ember": "Muse Ember",
    qwen: "Qwen",
    opus: "Opus",
    sonnet: "Sonnet",
    haiku: "Haiku",
    fable: "Fable",
    mythos: "Mythos",
    hy: "Hy",
    step: "Step",
    spark: t("星火", "Spark"),
    "spark-x": t("星火 X", "Spark X"),
    jurassic: "Jurassic",
    jamba: "Jamba",
    olmo: "Olmo",
    olmoe: "OLMoE",
    "olmo-think": "Olmo Think",
    "olmo-hybrid": "Olmo Hybrid",
    yi: "Yi",
    "yi-vl": "Yi-VL",
    internlm: "InternLM",
    baichuan: "Baichuan",
    falcon: "Falcon",
    lfm: "LFM",
    "lfm-vl": "LFM-VL",
    "lfm-thinking": "LFM Thinking",
    "lfm-omni": "LFM Omni",
    claude: "Claude",
    instant: "Claude Instant",
    codex: "Codex",
    "gpt-instruct": "GPT Instruct",
    palm: "PaLM",
    codegemma: "CodeGemma",
    diffusiongemma: "DiffusionGemma",
    recurrentgemma: "RecurrentGemma",
    "code-llama": "Code Llama",
    "muse-glimmer": "Muse Glimmer",
    "deepseek-v": "DeepSeek V",
    "deepseek-r": "DeepSeek R",
    "deepseek-coder": "DeepSeek Coder",
    "deepseek-llm": "DeepSeek LLM",
    "deepseek-moe": "DeepSeekMoE",
    "deepseek-r-distill": "DeepSeek R Distill",
    "deepseek-r-zero": "DeepSeek R Zero",
    "deepseek-speciale": "DeepSeek Speciale",
    "deepseek-vl": "DeepSeek VL",
    janus: "Janus",
    qwq: "QwQ",
    "qwen-coder": "Qwen Coder",
    "qwen-next": "Qwen Next",
    "qwen-omni": "Qwen Omni",
    "qwen-vl": "Qwen VL",
    kimi: "Kimi",
    "kimi-thinking": "Kimi Thinking",
    "kimi-code": "Kimi Code",
    "kimi-linear": "Kimi Linear",
    "kimi-vl": "Kimi VL",
    moonlight: "Moonlight",
    "moonshot-v1": "Moonshot v1",
    glm: "GLM",
    "glm-air": "GLM Air",
    "glm-edge": "GLM Edge",
    "glm-turbo": "GLM Turbo",
    "glm-v": "GLM V",
    "glm-z1": "GLM Z1",
    "minimax-m": "MiniMax M",
    "minimax-01": "MiniMax 01",
    seed: t("豆包 Seed", "Doubao Seed"),
    "seed-vl": "Seed VL",
    coze: "Coze",
    "seed-code": "Seed Code",
    "seed-oss": "Seed OSS",
    "seed-thinking": "Seed Thinking",
    skylark: t("云雀 Skylark", "Skylark"),
    ernie: t("文心 ERNIE", "ERNIE"),
    "ernie-x": "ERNIE X",
    "ernie-open": t("ERNIE 开放权重", "ERNIE Open Weights"),
    "ernie-open-vl": t("ERNIE VL 开放权重", "ERNIE VL Open Weights"),
    "ernie-vl": "ERNIE VL",
    "qianfan-vl": t("千帆 VL", "Qianfan VL"),
    "hunyuan-t": t("混元 T", "Hunyuan T"),
    "hunyuan-a": t("混元 A", "Hunyuan A"),
    hunyuan: t("混元", "Hunyuan"),
    grok: "Grok",
    "grok-fast": "Grok Fast",
    "grok-code": "Grok Code",
    "mistral-large": "Mistral Large",
    "mistral-medium": "Mistral Medium",
    "mistral-small": "Mistral Small",
    "mistral-nemo": "Mistral NeMo",
    "mistral-7b": "Mistral 7B",
    mixtral: "Mixtral",
    codestral: "Codestral",
    devstral: "Devstral",
    magistral: "Magistral",
    ministral: "Ministral",
    "mistral-5": "Mistral 5",
    "mistral-saba": "Mistral Saba",
    pixtral: "Pixtral",
    voxtral: "Voxtral",
    command: "Command",
    "command-a": "Command A",
    aya: "Aya",
    "aya-vision": "Aya Vision",
    north: "North",
    "tiny-aya": "Tiny Aya",
    nova: "Nova",
    "titan-text": "Titan Text",
    ergo: "Ergo",
    phi: "Phi",
    aion: "Aion",
    mai: "MAI",
    "mai-code": "MAI Code",
    granite: "Granite",
    nemotron: "Nemotron",
    "nemotron-cascade": "Nemotron Cascade",
    "nemotron-dory": "Nemotron Dory",
    "step-vl": "Step VL",
    molmo: "Molmo",
    "yi-coder": "Yi Coder",
    "internlm-xcomposer": "InternLM XComposer",
    "baichuan-omni": "Baichuan Omni",
    "falcon-arabic": "Falcon Arabic",
    "falcon-h1": "Falcon H1",
    "falcon-mamba": "Falcon Mamba",
    "falcon-vlm": "Falcon VLM",
    "lfm-audio": "LFM Audio",
    openpangu: "openPangu",
    "openpangu-embedded": t("openPangu 端侧", "openPangu Embedded"),
    "openpangu-r": "openPangu R",
    "openpangu-vl": "openPangu VL",
    pangu: t("盘古 Pangu", "Pangu"),
    ling: t("百灵 Ling", "Ling"),
    "ling-coder": "Ling Coder",
    "ling-vl": "Ling VL",
    llada: "LLaDA",
    ming: "Ming",
    ring: t("百灵 Ring", "Ring"),
    longcat: "LongCat",
    "longcat-omni": "LongCat Omni",
    "longcat-thinking": "LongCat Thinking",
    sensenova: t("日日新 SenseNova", "SenseNova"),
    "sensenova-loop": "SenseNova Loop",
    "sensenova-u": "SenseNova U",
    mimo: "MiMo",
    "mimo-vl": "MiMo VL",
    dbrx: "DBRX",
    dolly: "Dolly",
    mpt: "MPT",
    rnj: "Rnj",
    capybara: "Nous Capybara",
    deephermes: "DeepHermes",
    hermes: "Hermes",
    obsidian: "Obsidian",
    yarn: "YaRN",
    intellect: "INTELLECT",
    beam: "Beam",
    reka: "Reka",
    rho: "Rho",
    inkling: "Inkling",
    solar: "Solar",
    "solar-mini": "Solar Mini",
    "solar-open": "Solar Open",
    "solar-pro": "Solar Pro",
    syn: "Syn",
    afm: "AFM",
    "arcee-nova": "Arcee Nova",
    "arcee-spark": "Arcee Spark",
    supernova: "SuperNova",
    trinity: "Trinity",
    virtuoso: "Virtuoso",
    pplx: "PPLX",
    sonar: "Sonar",
    arctic: "Arctic",
    dragonfly: "Dragonfly",
    "gpt-jt": "GPT-JT",
    hybridagent: "HybridAgent",
    openchatkit: "OpenChatKit",
    redpajama: "RedPajama",
    stripedhyena: "StripedHyena",
    palmyra: "Palmyra",
    "palmyra-mini": "Palmyra Mini",
    "palmyra-vision": "Palmyra Vision",
    "palmyra-x": "Palmyra X",
    "elyza-diffusion": "ELYZA Diffusion",
    "elyza-jp": "ELYZA Japanese",
    "elyza-shortcut": "ELYZA Shortcut",
    "elyza-thinking": "ELYZA Thinking",
    exaone: "EXAONE",
    "exaone-deep": "EXAONE Deep",
    "k-exaone": "K-EXAONE",
    "hyperclova-x": "HyperCLOVA X",
    "hyperclova-x-seed": "HyperCLOVA X SEED",
    plamo: "PLaMo",
    "plamo-nict": "PLaMo NICT",
    "plamo-prime": "PLaMo Prime",
    "evollm-jp": "EvoLLM-JP",
    "evovlm-jp": "EvoVLM-JP",
    tinyswallow: "TinySwallow",
    bienenelfe: "Bienenelfe",
    luminous: "Luminous",
    pharia: "Pharia",
    eurollm: "EuroLLM",
    euromoe: "EuroMoE",
    eurovlm: "EuroVLM",
    idefics: "Idefics",
    smollm: "SmolLM",
    smolvlm: "SmolVLM",
    prelude: "Prelude",
    apertus: "Apertus",
    "sea-lion": "SEA-LION",
    "sea-lion-vl": "SEA-LION VL",
    jais: "JAIS",
    "jais-adapted": "JAIS Adapted",
    openhathi: "OpenHathi",
    sarvam: "Sarvam",
    gigachat: "GigaChat",
    "gigachat-omni": "GigaChat Omni",
    "gigachat-reasoning": "GigaChat Reasoning",
    "alice-ai": "Alice AI",
    yandexgpt: "YandexGPT",
  };
  function seriesOf(model) {
    let family = model.family;
    if (model.vendor === "openai") {
      if (family === "gpt-pro") family = "gpt";
      if (family === "o-series-pro") family = "o-series";
    }
    return {
      id: `series-${model.vendor}-${family}`,
      vendor: model.vendor,
      family: titles[family] || family,
      key: `${model.vendor}/${family}`,
    };
  }
  function versionOf(model) {
    if (
      model.vendor === "openai" &&
      ["gpt", "gpt-pro"].includes(model.family)
    ) {
      const match = model.name.match(/^GPT[- ](\d+(?:\.\d+)?[a-z]?)/i);
      if (match) return match[1] + (/turbo/i.test(model.name) ? " Turbo" : "");
    }
    if (
      model.vendor === "openai" &&
      ["o-series", "o-series-pro"].includes(model.family)
    ) {
      const match = model.name.match(/^(o\d+)(-preview)?/i);
      if (match) return match[0];
    }
    return model.generation;
  }
  // Keep source generations in version IDs so links work across locales.
  function versionLabel(version) {
    if (!en) return version;
    if (version === "初代") return "Original";
    if (version === "3.5 新") return "3.5 (new)";
    return version;
  }
  function catalogSeries() {
    const series = new Map();
    for (const model of MC.models) {
      const info = seriesOf(model);
      if (!series.has(info.id))
        series.set(info.id, { ...info, models: [], versions: [] });
      series.get(info.id).models.push(model);
    }
    for (const row of series.values()) {
      const buckets = new Map();
      for (const model of row.models) {
        const version = versionOf(model);
        if (!buckets.has(version)) buckets.set(version, []);
        buckets.get(version).push(model);
      }
      for (const [version, members] of buckets) {
        const ids = new Set(members.map((m) => m.id)),
          revisions = new Map();
        for (const model of members) {
          let depth = 0;
          const seen = new Set();
          for (
            let prev = model.prev;
            prev && !seen.has(prev.id);
            prev = prev.prev
          ) {
            seen.add(prev.id);
            if (ids.has(prev.id)) depth++;
          }
          if (!revisions.has(depth)) revisions.set(depth, []);
          revisions.get(depth).push(model);
        }
        for (const [depth, models] of revisions) {
          models.sort((a, b) => a.t - b.t || a.id.localeCompare(b.id));
          const revision = revisions.size > 1 ? ` · ${models[0].date}` : "";
          const label = versionLabel(version) + revision;
          row.versions.push({
            id:
              "version-" +
              encodeURIComponent(
                `${row.key}/${version}${revisions.size > 1 ? `/revision-${depth}` : ""}`,
              ),
            version,
            label,
            name: `${row.family}${row.family === "GPT" ? "-" : " "}${label}`,
            models,
          });
        }
      }
      row.versions.sort(
        (a, b) => a.models[0].t - b.models[0].t || a.id.localeCompare(b.id),
      );
    }
    return [...series.values()].sort(
      (a, b) =>
        MC.VENDORS.indexOf(a.vendor) - MC.VENDORS.indexOf(b.vendor) ||
        a.family.localeCompare(b.family),
    );
  }
  const catalog = catalogSeries();
  const bySeries = new Map(catalog.map((row) => [row.id, row]));
  const byVersion = new Map(
    catalog.flatMap((row) => row.versions.map((v) => [v.id, v])),
  );
  function windowRange(mode = "recent", today = MC.today) {
    const end = Date.parse(today),
      [year, month, day] = today.split("-").map(Number);
    const lastDay = new Date(Date.UTC(year - 1, month, 0)).getUTCDate();
    const start = Date.UTC(year - 1, month - 1, Math.min(day, lastDay));
    return {
      mode: mode === "all" ? "all" : "recent",
      start,
      end,
      startDate: new Date(start).toISOString().slice(0, 10),
      endDate: today,
    };
  }
  // ISO dates sort chronologically at equal precision. A month-only release
  // overlaps any window beginning or ending within that month.
  function beforeWindow(model, range) {
    return model.date < range.startDate.slice(0, model.date.length);
  }
  function inWindow(model, range) {
    return (
      range.mode === "all" ||
      (!beforeWindow(model, range) && model.date <= range.endDate)
    );
  }
  function partition(models, range) {
    const ids = new Set(models.map((m) => m.id));
    const rows = catalog
      .map((row) => ({
        ...row,
        models: row.models.filter((m) => ids.has(m.id)),
        versions: row.versions
          .map((v) => ({ ...v, models: v.models.filter((m) => ids.has(m.id)) }))
          .filter((v) => v.models.length),
      }))
      .filter((row) => row.models.length);
    return {
      rows: rows.filter((row) => row.models.some((m) => inWindow(m, range))),
      archived: rows.filter(
        (row) => !row.models.some((m) => inWindow(m, range)),
      ),
    };
  }
  function normalizeVersionIds(ids) {
    const result = [];
    for (const id of ids) {
      if (byVersion.has(id)) result.push(id);
      else if (id.startsWith("variants-")) {
        // Previously shared version groups map through their actual source model IDs.
        let parts;
        try {
          parts = decodeURIComponent(id.slice(9)).split("/");
        } catch {
          continue;
        }
        const matches = MC.models.filter(
          (m) =>
            m.vendor === parts[0] &&
            m.family === parts[1] &&
            m.generation === parts.slice(2).join("/"),
        );
        for (const v of byVersion.values())
          if (v.models.some((m) => matches.some((old) => old.id === m.id)))
            result.push(v.id);
      }
    }
    return [...new Set(result)];
  }
  function normalizeHistoryIds(ids) {
    return [
      ...new Set(
        ids.flatMap((id) =>
          bySeries.has(id)
            ? [id]
            : MC.byId[id]
              ? [seriesOf(MC.byId[id]).id]
              : [],
        ),
      ),
    ];
  }
  function versionLinks(versions) {
    const visible = new Map();
    for (const version of versions) {
      for (const model of version.models) visible.set(model.id, version);
    }
    const links = new Map();
    for (const target of versions) {
      for (const item of target.models) {
        const model = MC.byId[item.id];
        const predecessor = model?.predecessor && MC.byId[model.predecessor];
        const source = predecessor && visible.get(predecessor.id);
        // Both actual endpoints must be visible. Never bridge a hidden or filtered model.
        if (!source || source.key === target.key) continue;
        const key = JSON.stringify([source.key, target.key]);
        if (!links.has(key)) links.set(key, { key, source, target, pairs: [] });
        links.get(key).pairs.push({
          from: predecessor.id,
          to: model.id,
          label: `${predecessor.name} → ${model.name}`,
          gap:
            predecessor.dateKind === "ga" && model.dateKind === "ga"
              ? MC.fmtGap(predecessor.date, model.date)
              : null,
        });
      }
    }
    return [...links.values()].map((link) => {
      const gaps = new Set(link.pairs.map((pair) => pair.gap));
      return {
        ...link,
        title: link.pairs
          .map(
            (pair) =>
              pair.label +
              (pair.gap
                ? ` · ${pair.gap}`
                : t(
                    " · 日期口径不同，不计算间隔",
                    " · Both GA dates are needed to calculate the gap",
                  )),
          )
          .join("\n"),
        gap: gaps.size === 1 ? link.pairs[0].gap : null,
      };
    });
  }
  MC.timeline = {
    windowRange,
    beforeWindow,
    inWindow,
    seriesOf,
    versionOf,
    catalog,
    bySeries,
    byVersion,
    partition,
    normalizeVersionIds,
    normalizeHistoryIds,
    versionLinks,
  };
})();
