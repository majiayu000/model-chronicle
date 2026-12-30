(function () {
  const en =
    typeof document !== "undefined" && document.documentElement?.lang === "en";
  const t = (zh, english) => (en ? english : zh);
  const unknown = t("未核实", "Unverified");
  const undisclosed = t("未公开", "Undisclosed");
  const V = {
    anthropic: { label: "Anthropic", color: "#D97757" },
    openai: { label: "OpenAI", color: "#10A37F" },
    google: { label: "Google", color: "#4285F4" },
    meta: { label: "Meta", color: "#8B5CF6" },
    deepseek: { label: "DeepSeek", color: "#4D6BFE" },
    qwen: { label: "Qwen", searchLabel: "Qwen / 通义千问", color: "#E8A33D" },
    moonshot: { label: "Kimi", color: "#5AA8F2" },
    zhipu: { label: "Z.ai", searchLabel: "Z.ai / 智谱", color: "#35C7B2" },
    minimax: { label: "MiniMax", color: "#F47BA8" },
    bytedance: {
      label: "Seed",
      searchLabel: "Seed / 字节豆包",
      color: "#F08B4B",
    },
    baidu: { label: "ERNIE", searchLabel: "ERNIE / 文心", color: "#5F91FF" },
    tencent: {
      label: "Hunyuan",
      searchLabel: "Hunyuan / 腾讯混元",
      color: "#48C2D5",
    },
    xai: { label: "xAI", color: "#D7D8DC" },
    mistral: { label: "Mistral", color: "#F7A13C" },
    cohere: { label: "Cohere", color: "#B995D8" },
    amazon: { label: "Amazon", color: "#FFB34E" },
    microsoft: { label: "Microsoft", color: "#7AB8F5" },
    ibm: { label: "IBM", color: "#9B8BFA" },
    nvidia: { label: "NVIDIA", color: "#76B900" },
    stepfun: {
      label: t("阶跃星辰", "StepFun"),
      searchLabel: "StepFun / 阶跃星辰",
      color: "#29A7E8",
    },
    iflytek: {
      label: t("讯飞星火", "iFLYTEK Spark"),
      searchLabel: "iFLYTEK Spark / 讯飞星火",
      color: "#6D94FF",
    },
    ai21: { label: "AI21", color: "#E8A580" },
    allenai: { label: "Ai2", color: "#74BEA5" },
    "01ai": {
      label: t("零一万物", "01.AI"),
      searchLabel: "01.AI / 零一万物",
      color: "#C595ED",
    },
    internlm: {
      label: t("书生浦语", "InternLM"),
      searchLabel: "InternLM / 书生浦语",
      color: "#70B9DC",
    },
    baichuan: {
      label: t("百川智能", "Baichuan"),
      searchLabel: "Baichuan / 百川智能",
      color: "#E69173",
    },
    tii: { label: "TII / Falcon", color: "#A3BA64" },
    liquid: { label: "Liquid AI", color: "#D69CCC" },
    huawei: {
      label: t("华为", "Huawei"),
      searchLabel: "Huawei / 华为 盘古",
      color: "#F07476",
    },
    inclusionai: {
      label: t("蚂蚁集团", "Ant Group"),
      searchLabel: "inclusionAI / 蚂蚁集团 Ant Group 百灵",
      color: "#5A97FA",
    },
    meituan: {
      label: t("美团", "Meituan"),
      searchLabel: "Meituan / 美团 LongCat",
      color: "#FFC645",
    },
    sensetime: {
      label: t("商汤科技", "SenseTime"),
      searchLabel: "SenseTime / 商汤科技 日日新",
      color: "#DE8D7E",
    },
    xiaomi: {
      label: t("小米", "Xiaomi"),
      searchLabel: "Xiaomi / 小米 MiMo",
      color: "#FF9752",
    },
    databricks: {
      label: "Databricks",
      searchLabel: "Databricks / MosaicML",
      color: "#F88465",
    },
    essentialai: {
      label: "Essential AI",
      searchLabel: "Essential AI / Rnj",
      color: "#DAA998",
    },
    nousresearch: {
      label: "Nous Research",
      searchLabel: "Nous Research / Hermes",
      color: "#9A9EFA",
    },
    primeintellect: {
      label: "Prime Intellect",
      searchLabel: "Prime Intellect / INTELLECT",
      color: "#95CD84",
    },
    reflection: {
      label: "Reflection",
      searchLabel: "Reflection AI / Beam",
      color: "#96BECF",
    },
    reka: { label: "Reka", searchLabel: "Reka AI", color: "#B387DF" },
    thinkingmachines: {
      label: "Thinking Machines",
      searchLabel: "Thinking Machines Lab / Inkling",
      color: "#E4B8E5",
    },
    upstage: {
      label: "Upstage",
      searchLabel: "Upstage / Solar",
      color: "#E9A85B",
    },
    arcee: {
      label: "Arcee AI",
      searchLabel: "Arcee AI / Trinity",
      color: "#A1AAFA",
    },
    perplexity: {
      label: "Perplexity",
      searchLabel: "Perplexity / Sonar",
      color: "#57B1BC",
    },
    snowflake: {
      label: "Snowflake",
      searchLabel: "Snowflake / Arctic",
      color: "#66BBE8",
    },
    togetherai: {
      label: "Together AI",
      searchLabel: "Together AI",
      color: "#6AD7B4",
    },
    writer: {
      label: "Writer",
      searchLabel: "Writer / Palmyra",
      color: "#F197BB",
    },
    elyza: { label: "ELYZA", searchLabel: "ELYZA", color: "#F2A85E" },
    lgresearch: {
      label: "LG AI Research",
      searchLabel: "LG AI Research / EXAONE",
      color: "#DC849C",
    },
    naver: {
      label: "NAVER",
      searchLabel: "NAVER / HyperCLOVA",
      color: "#52D293",
    },
    preferrednetworks: {
      label: "Preferred Networks",
      searchLabel: "Preferred Networks / PLaMo",
      color: "#7FB5E3",
    },
    sakanaai: {
      label: "Sakana AI",
      searchLabel: "Sakana AI",
      color: "#AEA0F2",
    },
    alephalpha: {
      label: "Aleph Alpha",
      searchLabel: "Aleph Alpha",
      color: "#A598E4",
    },
    eurollm: { label: "EuroLLM", searchLabel: "EuroLLM", color: "#7C9DE4" },
    huggingface: {
      label: "Hugging Face",
      searchLabel: "Hugging Face / SmolLM",
      color: "#F8D749",
    },
    openeurollm: {
      label: "OpenEuroLLM",
      searchLabel: "OpenEuroLLM / Prelude",
      color: "#81BADB",
    },
    swissai: {
      label: "Swiss AI",
      searchLabel: "Swiss AI / Apertus",
      color: "#EB8187",
    },
    aisingapore: {
      label: "AI Singapore",
      searchLabel: "AI Singapore / SEA-LION",
      color: "#F58982",
    },
    inceptionai: {
      label: "Inception",
      searchLabel: "Inception / G42 JAIS",
      color: "#65B6D6",
    },
    sarvam: { label: "Sarvam AI", searchLabel: "Sarvam AI", color: "#FF995B" },
    sber: { label: "Sber", searchLabel: "Sber / GigaChat", color: "#75CF92" },
    yandex: {
      label: "Yandex",
      searchLabel: "Yandex / YandexGPT",
      color: "#FAB85B",
    },
  };
  const VENDORS = Object.keys(V),
    TIERS = ["flagship", "mid", "small"];
  const TIER_LABEL = {
    flagship: t("旗舰", "Flagship"),
    mid: t("中档", "Mid-tier"),
    small: t("小型", "Small"),
  };
  const BENCH = [
    "SWE-bench Verified",
    "SWE-bench Pro",
    "GPQA Diamond",
    "MMLU",
    "MMLU-Pro",
    "AIME 2024",
    "AIME 2025",
    "MMMU",
    "HumanEval",
    "IFEval",
    "FrontierCode 2.0 Main",
    "Multilingual MMLU",
    "MMMLU",
    "Terminal-Bench 4.0",
    "ARC-AGI-2",
  ];
  // Only schema-validated YAML records are shown and used in analysis.
  const verified = window.__CHRONICLE_MODELS__ || [];
  const all = verified.map((m) => ({
    ...m,
    arch: m.arch
      ? { ...m.arch, total: m.arch.total ?? m.specs.params_b }
      : null,
    sample: false,
  }));
  const rel = (m) => m.dates.ga || m.dates.announced;
  const toTime = (d) => Date.parse(d.length === 10 ? d : d + "-15");
  all.forEach((m) => {
    m.date = rel(m);
    m.dateKind = m.dates.ga ? "ga" : "announced";
    m.dateLabel = m.dates.ga
      ? t("正式可用", "Generally available")
      : t("仅有宣布日期", "Announcement only");
    m.weightsLabel =
      m.open_weights == null
        ? unknown
        : m.open_weights
          ? t("开放权重", "Open weights")
          : t("闭源", "Closed weights");
    m.reasoningLabel =
      m.reasoning == null
        ? unknown
        : m.reasoning
          ? t("支持", "Supported")
          : t("不支持", "Not supported");
    m.reviewText = m.review?.[en ? "en" : "zh"];
    m.t = toTime(m.date);
    m.year = +m.date.slice(0, 4);
    m.month = m.date.slice(0, 7);
    m.vendorLabel = V[m.vendor].label;
    m.color = V[m.vendor].color;
    m.tierLabel = TIER_LABEL[m.tier];
  });
  all.sort((a, b) => a.t - b.t);
  const lk = (m) => m.vendor + "/" + m.family + "/" + m.tier;

  const byId = Object.fromEntries(all.map((m) => [m.id, m]));
  const fmtTokens = (n) =>
    n == null
      ? undisclosed
      : n >= 1e6
        ? Math.round(n / 1e5) / 10 + "M"
        : n < 1000
          ? String(n)
          : Math.round(n / 1000) + "K";
  const fmtParams = (n) =>
    n == null ? undisclosed : n >= 1000 ? n / 1000 + "T" : n + "B";
  const modalities = {
    text: t("文本", "Text"),
    image: t("图像", "Image"),
    audio: t("音频", "Audio"),
    video: t("视频", "Video"),
    pdf: "PDF",
  };
  const fmtModalities = (values) =>
    values.length ? values.map((v) => modalities[v]).join(" / ") : unknown;
  let languageNames;
  const fmtLanguages = (languages) => {
    if (!languages?.codes.length) return unknown;
    languageNames ??= new Intl.DisplayNames(en ? "en" : "zh-CN", {
      type: "language",
    });
    return languages.codes
      .map((code) => {
        // Some browser ICU releases fold these into Filipino and Akan.
        if (code === "tl") return t("他加禄语", "Tagalog");
        if (code === "tw") return t("契维语", "Twi");
        if (code === "kri") return t("克里奥语", "Krio");
        return languageNames.of(code);
      })
      .join(t("、", ", "));
  };
  const fmtDays = (n) => t(n + " 天", n + (n === 1 ? " day" : " days"));
  const gapDays = (a, b) => Math.round((toTime(b) - toTime(a)) / 864e5);
  const fmtGap = (a, b) => {
    if (a.length === 10 && b.length === 10) return fmtDays(gapDays(a, b));
    const [fy, fm] = a.split("-").map(Number),
      [ty, tm] = b.split("-").map(Number);
    const months = (ty - fy) * 12 + tm - fm;
    return t(
      "约 " + months + " 个月",
      "About " + months + (months === 1 ? " month" : " months"),
    );
  };
  // A single model can have a vendor score and independent runs of the same benchmark.
  const benchRecord = (m, n, group) =>
    m.benchmarks.find(
      (b) => b.name === n && (!group || b.comparison_group === group),
    ) || null;
  const bench = (m, n, group) => benchRecord(m, n, group)?.score ?? null;
  const comparisonGroups = (models, n) => {
    const groups = new Map();
    for (const m of models) {
      for (const b of m.benchmarks) {
        if (b.name !== n || !b.comparison_group || !b.evaluation) continue;
        const group = groups.get(b.comparison_group) || [];
        if (!group.includes(m)) group.push(m);
        groups.set(b.comparison_group, group);
      }
    }
    return [...groups]
      .filter(([, group]) => group.length >= 2)
      .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
  };
  const comparable = (models, n, selected) => {
    const groups = comparisonGroups(models, n);
    const group = groups.find(([name]) => name === selected) || groups[0];
    return group
      ? { name: group[0], models: group[1] }
      : { name: null, models: [] };
  };
  const groups = BENCH.flatMap((benchmark) =>
    comparisonGroups(all, benchmark).map(([, models]) => ({
      benchmark,
      models,
    })),
  );
  const defaultBenchmark =
    groups.slice().sort((a, b) => b.models.length - a.models.length)[0]
      ?.benchmark || "GPQA Diamond";
  const latestGroup = groups.sort(
    (a, b) => b.models.at(-1).t - a.models.at(-1).t,
  )[0];
  const exampleIds = latestGroup?.models.slice(-3).map((m) => m.id) || [];
  const CAPS = {
    reasoning: t("推理", "Reasoning"),
    code: t("代码", "Coding"),
    vision: t("多模态", "Multimodal"),
    long: t("长上下文", "Long context"),
    open: t("开放权重", "Open weights"),
  };
  all.forEach((m) => {
    const c = [];
    if (m.reasoning) c.push("reasoning");
    const swe = bench(m, "SWE-bench Verified"),
      he = bench(m, "HumanEval");
    if (
      (swe != null && swe >= 50) ||
      (he != null && he >= 85) ||
      m.family.includes("code") ||
      m.family === "devstral"
    )
      c.push("code");
    if (m.specs.modalities_in.some((x) => x !== "text" && x !== "pdf"))
      c.push("vision");
    if ((m.specs.context_window || 0) >= 200000) c.push("long");
    m.caps = c;
    m.capLabels = c.map((k) => CAPS[k]);
    const a = m.arch;
    m.archType = a ? a.type : null;
    m.archLabel = !a ? unknown : a.type === "moe" ? "MoE" : "Dense";
    m.paramsLabel =
      a && a.type === "moe"
        ? fmtParams(a.total) +
          " · " +
          t("激活 " + fmtParams(a.active), fmtParams(a.active) + " active")
        : fmtParams(a?.total ?? m.specs.params_b);
    m.ctxLabel = fmtTokens(m.specs.context_window);
  });
  // Index once in release order, preserving the first match for same-day records.
  const firstSuccessor = new Map();
  for (const m of all) {
    if (m.predecessor && !firstSuccessor.has(m.predecessor))
      firstSuccessor.set(m.predecessor, m);
  }
  all.forEach((m) => {
    m.prev = m.predecessor ? byId[m.predecessor] || null : null;
    m.next = firstSuccessor.get(m.id) || null;
  });
  function lines(models) {
    const map = new Map();
    models.forEach((m) => {
      let root = m,
        seen = new Set();
      while (root.prev && !seen.has(root.id)) {
        seen.add(root.id);
        root = root.prev;
      }
      const k = lk(m) + "/" + root.id;
      if (!map.has(k))
        map.set(k, {
          key: k,
          vendor: m.vendor,
          family: m.family,
          tier: m.tier,
          models: [],
        });
      map.get(k).models.push(m);
    });
    return [...map.values()].sort(
      (a, b) =>
        VENDORS.indexOf(a.vendor) - VENDORS.indexOf(b.vendor) ||
        a.family.localeCompare(b.family) ||
        TIERS.indexOf(a.tier) - TIERS.indexOf(b.tier),
    );
  }
  // 架构方块图数据
  function archDiagram(m) {
    const a = m.arch;
    if (!a) return null;
    const moe = a.type === "moe";
    const n = moe && a.experts ? Math.min(a.experts, 64) : 0;
    const experts = Array.from({ length: n }, (_, i) => ({
      i,
      active: i < a.topk,
    }));
    const attnLabel =
      a.attn === "MLA"
        ? t("多头潜在注意力 MLA", "Multi-head latent attention (MLA)")
        : a.attn === "GQA"
          ? t("分组查询注意力 GQA", "Grouped-query attention (GQA)")
          : a.attn === "MHA"
            ? t("多头注意力 MHA", "Multi-head attention (MHA)")
            : t("注意力结构未公开", "Attention type undisclosed");
    const attnDetail =
      a.attn === "GQA" && a.heads && a.kv
        ? t(
            `${a.heads} Q 头 / ${a.kv} KV 头`,
            `${a.heads} Q ${a.heads === 1 ? "head" : "heads"} / ${a.kv} KV ${a.kv === 1 ? "head" : "heads"}`,
          )
        : a.heads
          ? a.heads + t(" 头", a.heads === 1 ? " head" : " heads")
          : "";
    return {
      moe,
      experts,
      moreExperts: moe && a.experts > 64 ? "+" + (a.experts - 64) : "",
      expertsLabel:
        moe && a.experts
          ? a.experts +
            t(
              " 路由专家",
              a.experts === 1 ? " routed expert" : " routed experts",
            ) +
            (a.topk
              ? t(" · 每 token 激活 " + a.topk, ` · ${a.topk} active per token`)
              : "") +
            (a.shared
              ? t(" · " + a.shared + " 共享专家", ` · ${a.shared} shared`)
              : "")
          : moe
            ? t("专家数未公开", "Expert count undisclosed")
            : "",
      layersLabel:
        "× " +
        (a.layers || "?") +
        t(" 层", a.layers === 1 ? " layer" : " layers"),
      attnLabel,
      attnDetail,
      ffnLabel: moe
        ? t("MoE 前馈层", "MoE feed-forward layer")
        : t("稠密前馈层", "Dense feed-forward layer"),
      ffnDetail: moe ? "" : "d_model " + (a.d || "?"),
      vision: a.vision || null,
      visionLabel:
        a.vision === "early"
          ? t(
              "早期融合：图像 token 与文本共用主干",
              "Early fusion with a shared backbone for image and text tokens",
            )
          : a.vision === "adapter"
            ? t("视觉编码器 + 适配器", "Vision encoder + adapter")
            : "",
      vocabLabel: a.vocab
        ? t("词表 ", "Vocabulary ") + Math.round(a.vocab / 1000) + "K"
        : "",
      interleave: !!a.interleave,
      mtp: !!a.mtp,
      rows: [
        [
          t("结构", "Architecture"),
          moe ? t("稀疏 MoE", "Sparse MoE") : t("稠密 Dense", "Dense"),
        ],
        [t("总参数", "Total parameters"), fmtParams(a.total)],
        [
          t("激活参数", "Active parameters"),
          moe ? fmtParams(a.active) : fmtParams(a.total),
        ],
        [t("层数", "Layers"), a.layers || undisclosed],
        [t("隐藏维度", "Hidden size"), a.d || undisclosed],
        [
          t("注意力", "Attention"),
          attnLabel +
            (attnDetail ? t("（" + attnDetail + "）", " · " + attnDetail) : ""),
        ],
        [
          t("专家", "Experts"),
          moe && a.experts
            ? a.experts +
              (a.topk ? t(" 选 ", " · top ") + a.topk : "") +
              (a.shared ? " + " + a.shared + t(" 共享", " shared") : "")
            : "—",
        ],
        [
          t("训练数据", "Training data"),
          a.tokens ? a.tokens + t("T token", "T tokens") : undisclosed,
        ],
        [
          t("词表", "Vocabulary"),
          a.vocab
            ? a.vocab.toLocaleString(en ? "en-US" : "zh-CN")
            : undisclosed,
        ],
      ].map(([k, v]) => ({ k, v: String(v) })),
    };
  }
  const now = new Date(),
    today = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, "0"),
      String(now.getDate()).padStart(2, "0"),
    ].join("-");
  window.MC = Object.assign(window.MC || {}, {
    V,
    VENDORS,
    TIERS,
    TIER_LABEL,
    BENCH,
    CAPS,
    models: all,
    byId,
    lines,
    t,
    fmtDays,
    fmtModalities,
    fmtLanguages,
    fmtTokens,
    fmtParams,
    fmtGap,
    toTime,
    bench,
    benchRecord,
    comparisonGroups,
    defaultBenchmark,
    exampleIds,
    comparable,
    archDiagram,
    today,
  });
})();
