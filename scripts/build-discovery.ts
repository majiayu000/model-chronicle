import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { limitedSources } from "../src/lib/source-notice";
import { coverage } from "../src/lib/coverage";
import { VENDORS } from "../src/lib/constants";
import type { Model } from "../src/lib/schema";
import { releaseDate, gapBetween, formatGap, todayISO } from "../src/lib/intervals";
import { siteUrl, escapeHtml as e } from "./site-config";

type Layout = (title: string, description: string, canonical: string, body: string) => string;
export const vendorName = (id: string, en = false) => ({
  meta: "Meta / Llama / Muse",
  deepseek: "DeepSeek",
  xai: "xAI / Grok",
  mistral: "Mistral",
  cohere: "Cohere",
  amazon: "Amazon / Nova / Ergo",
  microsoft: "Microsoft / Phi / MAI",
  ibm: "IBM / Granite",
  nvidia: "NVIDIA / Nemotron",
  minimax: "MiniMax",
  ai21: "AI21 / Jamba",
  allenai: "Ai2 / OLMo",
  tii: "TII / Falcon",
  liquid: "Liquid AI",
  qwen: en ? "Qwen / Alibaba" : "Qwen / 通义千问",
  zhipu: en ? "Z.ai / Zhipu" : "Z.ai / 智谱",
  bytedance: en ? "Seed / ByteDance Doubao" : "Seed / 字节豆包",
  baidu: en ? "ERNIE / Baidu" : "ERNIE / 文心",
  tencent: en ? "Hunyuan / Tencent" : "Hunyuan / 腾讯混元",
  moonshot: en ? "Kimi / Moonshot AI" : "Kimi / 月之暗面",
  anthropic: "Anthropic / Claude",
  openai: "OpenAI / GPT",
  google: "Google / Gemini",
  stepfun: en ? "StepFun" : "阶跃星辰",
  iflytek: en ? "iFLYTEK / Spark" : "讯飞星火",
  "01ai": en ? "01.AI / Yi" : "零一万物",
  internlm: en ? "InternLM" : "书生浦语",
  baichuan: en ? "Baichuan AI" : "百川智能",
  huawei: en ? "Huawei / Pangu" : "Huawei / 华为 盘古",
  inclusionai: en ? "inclusionAI / Ant Group Ling" : "inclusionAI / 蚂蚁集团 Ant Group 百灵",
  meituan: en ? "Meituan / LongCat" : "Meituan / 美团 LongCat",
  sensetime: en ? "SenseTime / SenseNova" : "SenseTime / 商汤科技 日日新",
  xiaomi: en ? "Xiaomi / MiMo" : "Xiaomi / 小米 MiMo",
  databricks: "Databricks / MosaicML",
  essentialai: "Essential AI / Rnj",
  nousresearch: "Nous Research / Hermes",
  primeintellect: "Prime Intellect / INTELLECT",
  reflection: "Reflection AI / Beam",
  reka: "Reka AI",
  thinkingmachines: "Thinking Machines Lab / Inkling",
  upstage: "Upstage / Solar",
  arcee: "Arcee AI / Trinity",
  perplexity: "Perplexity / Sonar",
  snowflake: "Snowflake / Arctic",
  togetherai: "Together AI",
  writer: "Writer / Palmyra",
  elyza: "ELYZA",
  lgresearch: "LG AI Research / EXAONE",
  naver: "NAVER / HyperCLOVA",
  preferrednetworks: "Preferred Networks / PLaMo",
  sakanaai: "Sakana AI",
  alephalpha: "Aleph Alpha",
  eurollm: "EuroLLM",
  huggingface: "Hugging Face / SmolLM",
  openeurollm: "OpenEuroLLM / Prelude",
  swissai: "Swiss AI / Apertus",
  aisingapore: "AI Singapore / SEA-LION",
  inceptionai: "Inception / G42 JAIS",
  sarvam: "Sarvam AI",
  sber: "Sber / GigaChat",
  yandex: "Yandex / YandexGPT"
} as Record<string, string>)[id] || id;
export const modelLink = (m: Model) => `<a href="./${m.id}.html">${e(m.name)}</a>`;

const copy = (en: boolean) => (zh: string, english: string) => en ? english : zh;
const descending = (models: Model[]) => models.slice().sort((a, b) => releaseDate(b).localeCompare(releaseDate(a)) || a.id.localeCompare(b.id));
// ICU aliases differ by platform. Keep each of the distinct source language codes selectable.
export function languageNames(en: boolean) {
  const names = new Intl.DisplayNames(en ? "en" : "zh-CN", { type: "language" });
  const labels = new Map<string, string>();
  return (code: string) => {
    if (code === "tl") return en ? "Tagalog" : "他加禄语";
    if (code === "tw") return en ? "Twi" : "契维语";
    if (code === "kri") return en ? "Krio" : "克里奥语";
    // The Linux build's ICU lacks Chinese names for these two CLDR entries.
    if (!en && code === "lmo") return "伦巴第语";
    if (!en && code === "szl") return "西里西亚语";
    // The finder and model pages reuse language codes across many records.
    let label = labels.get(code);
    if (label === undefined) {
      label = names.of(code) ?? code;
      labels.set(code, label);
    }
    return label;
  };
}
const languageList = (m: Model, names: ReturnType<typeof languageNames>, en: boolean) =>
  m.languages?.codes.map(names).join(en ? ", " : "、");
const review = (m: Model, en: boolean) => m.review
  ? `<p class="review"><strong>${en ? "Review note" : "复核说明"}</strong> · ${e(en ? m.review.en : m.review.zh)}</p>`
  : "";

export function generationTable(models: Model[], en = false) {
  const t = copy(en);
  const names = languageNames(en);
  const yesNo = (value: boolean | null | undefined) => value == null ? null : value ? t("是", "Yes") : t("否", "No");
  const rows: [string, (m: Model) => unknown][] = [
    [t("发布（GA 优先）", "Release (GA preferred)"), releaseDate],
    [t("上下文 / token", "Context window (tokens)"), m => m.specs.context_window],
    [t("最大输出 / token", "Max output (tokens)"), m => m.specs.max_output],
    [t("输入模态", "Input types"), m => m.specs.modalities_in.join(" / ") || null],
    [t("输出模态", "Output types"), m => m.specs.modalities_out.join(" / ") || null],
    [t("厂商明列的语言", "Languages listed by the vendor"), m => languageList(m, names, en) || null],
    [t("输入发布价 / 百万 token / USD", "Input at launch (USD per million tokens)"), m => m.specs.pricing.input_per_mtok],
    [t("输出发布价 / 百万 token / USD", "Output at launch (USD per million tokens)"), m => m.specs.pricing.output_per_mtok],
    [t("开放权重", "Open weights"), m => yesNo(m.open_weights)],
    [t("支持推理", "Reasoning"), m => yesNo(m.reasoning)],
  ];
  const reviewRow = models.some(m => m.review)
    ? `<tr><th scope="row">${t("复核说明", "Review note")}</th>${models.map(m => `<td class="review">${e(m.review?.[en ? "en" : "zh"] ?? "—")}</td>`).join("")}</tr>`
    : "";
  return `<div class="table-scroll" tabindex="0" role="region" aria-label="${t("代际规格对比", "Specifications by generation")}"><table>
    <thead><tr><th>${t("规格", "Specification")}</th>${models.map(m => `<th scope="col">${modelLink(m)}</th>`).join("")}</tr></thead>
    <tbody>${reviewRow}${rows.map(([label, get]) => `<tr><th scope="row">${label}</th>${models.map(m => `<td>${e(get(m) ?? t("未核实", "Unverified"))}</td>`).join("")}</tr>`).join("")}</tbody>
  </table></div>`;
}

export function buildDiscovery(models: Model[], out: string, layout: Layout, today = todayISO(), en = false) {
  const t = copy(en);
  const base = siteUrl() + t("", "en/");
  const names = languageNames(en);
  const unverified = t("未核实", "Unverified");
  const vendorLabel = (id: string) => vendorName(id, en);
  const modelCount = (n: number) => t(`${n} 个型号`, `${n} model${n === 1 ? "" : "s"}`);
  const gap = (before: Model, after: Model) => {
    const g = gapBetween(releaseDate(before), releaseDate(after));
    if (!en) return formatGap(g);
    return g.kind === "exact" ? `${g.days} day${g.days === 1 ? "" : "s"}` : `about ${g.months} month${g.months === 1 ? "" : "s"}`;
  };
  const source = (m: Model) => `<a href="${e(m.sources[0])}" target="_blank" rel="noopener noreferrer" aria-label="${e(t(`${m.name} 来源`, `Source for ${m.name}`))}">${t("来源", "Source")}</a>`;
  const list = (items: Model[]) => `<ul class="model-list">${items.map(m => `<li data-model-id="${m.id}">${modelLink(m)} <span>${e(releaseDate(m))} · ${m.dates.ga ? t("正式可用", "Generally available") : t("仅宣布", "Announcement only")} · ${e(vendorLabel(m.vendor))}</span>${review(m, en)}${m.highlights.length ? `<p>${e(m.highlights[0])}</p>` : ""}${source(m)}</li>`).join("")}</ul>`;
  const urls: { url: string; date: string }[] = [];
  const latest = models.map(m => m.verified_at).filter(d => d.length === 10).sort().at(-1) || "";
  const write = (slug: string, title: string, description: string, body: string, date = latest) => {
    const url = `${base}model/${slug}.html`;
    writeFileSync(join(out, `${slug}.html`), layout(title + t("｜模型编年史", " | Model Chronicle"), description, url, `<p class="eyebrow">MODEL CHRONICLE / EXPLORE</p><h1>${e(title)}</h1><p class="lead">${e(description)}</p>${body}`));
    urls.push({ url, date });
  };
  // Preserve the first-match behavior of Array.find while indexing IDs once.
  const byId = new Map<string, Model>();
  for (const model of models) if (!byId.has(model.id)) byId.set(model.id, model);
  const chronologicallyDescending = descending(models);
  // The chronological order is already available. Partition it once instead of
  // rescanning (and sorting) the full catalog for every vendor and family.
  const byVendor = new Map<string, Model[]>();
  for (const model of chronologicallyDescending) {
    const key = model.vendor;
    const group = byVendor.get(key);
    if (group) group.push(model);
    else byVendor.set(key, [model]);
  }
  const vendors = VENDORS.filter(v => byVendor.has(v));
  const vendorStats = [];
  for (const vendor of vendors) {
    const items = byVendor.get(vendor)!;
    vendorStats.push({ vendor, latest: releaseDate(items[0]), context: items.filter(m => m.specs.context_window != null).length, ...coverage(items, today) });
    const byFamily = new Map<string, Model[]>();
    for (const model of items) {
      const key = model.family;
      const group = byFamily.get(key);
      if (group) group.push(model);
      else byFamily.set(key, [model]);
    }
    const families = [...byFamily.keys()];
    write(`vendor-${vendor}`, vendorLabel(vendor) + t(" 模型发布时间线", " release timeline"),
      t(`已收录 ${items.length} 个型号，按正式可用或宣布日期排列。每条记录可追溯到来源，收录不代表厂商全部产品。`,
        `${modelCount(items.length)} in this catalog, ordered by general availability or announcement date. Each entry links to its source. The vendor may offer other models.`),
      `<nav class="actions">${families.map(f => `<a href="./family-${vendor}-${f}.html">${e(f)} ${t("系列", "family")}</a>`).join("")}</nav>${list(items)}`);
    for (const family of families) {
      const familyModels = byFamily.get(family)!;
      const links = familyModels.filter(m => m.predecessor).map(m => {
        const previous = byId.get(m.predecessor!)!;
        return `<li>${modelLink(previous)} → ${modelLink(m)} · ${gap(previous, m)}</li>`;
      });
      write(`family-${vendor}-${family}`, `${vendorLabel(vendor)} · ${family} ${t("系列演进", "family history")}`,
        t(`查看 ${familyModels.length} 个已收录型号的发布时间、关键变化和已有继任关系。不同档位不自动视为前后代。`,
          `See release dates, changes and documented successors for ${modelCount(familyModels.length)}. Separate tiers may evolve independently.`),
        `<p><a href="./vendor-${vendor}.html">${t("返回厂商全部型号", "All models from this vendor")}</a></p>${list(familyModels)}
        <section><h2>${t("已记录的继任关系", "Documented successors")}</h2><ul>${links.join("") || `<li>${t("尚无已核实的继任关系。", "No successor has been verified yet.")}</li>`}</ul></section>`);
    }
  }

  const totals = coverage(models, today);
  const documented = models.filter(m => m.languages?.codes.length);
  const languages = [...new Set(documented.flatMap(m => m.languages!.codes))]
    .map(code => ({ code, name: names(code) }))
    .sort((a, b) => a.name.localeCompare(b.name, en ? "en" : "zh-CN"));
  const metrics: [string, number][] = [
    [t("正式可用日期", "General availability date"), totals.ga],
    [t("上下文窗口", "Context window"), models.filter(m => m.specs.context_window != null).length],
    [t("最大输出", "Maximum output"), totals.maxOutput],
    [t("完整发布价", "Both launch prices"), totals.pricing],
    [t("多次价格观测", "Multiple price observations"), totals.priceHistory],
    [t("有基准分数", "Benchmark score"), totals.benchmark],
    [t("有评测对照组", "Comparable benchmark group"), totals.comparable],
    [t("架构资料", "Architecture"), totals.architecture],
    [t("知识截止", "Knowledge cutoff"), totals.knowledgeCutoff],
    [t("API 生命周期", "API lifecycle"), totals.lifecycle],
    [t("厂商明列的语言", "Languages listed by the vendor"), documented.length],
  ];
  const columns = [
    [t("型号", "Models"), "total"], [t("上下文", "Context"), "context"],
    [t("最大输出", "Max output"), "maxOutput"], [t("完整发布价", "Launch prices"), "pricing"],
    [t("有分数", "Scores"), "benchmark"], [t("生命周期", "Lifecycle"), "lifecycle"],
    [t("超 90 天", "Over 90 days"), "stale"],
  ] as const;
  const flagged = models.filter(m => m.review);
  const limited = models.filter(m => m.sources.some(url => limitedSources.has(url)));
  const limitedCount = new Set(limited.flatMap(m => m.sources.filter(url => limitedSources.has(url)))).size;
  write("coverage", t("收录与复核", "Coverage and reviews"),
    t(`数据快照 · ${today}。本站收录 ${totals.total} 个型号、${vendors.length} 家厂商，其中 ${totals.stale} 条记录距上次整条复核已超过 90 天。`,
      `As of ${today}, the catalog covers ${modelCount(totals.total)} from ${vendors.length} vendors. The last full review was over 90 days ago for ${totals.stale} records.`),
    `<nav class="actions"><a href="#vendors">${t("按厂商查看", "Browse by vendor")} ↓</a><a href="#review">${t("复核说明", "Review notes")} · ${flagged.length}</a><a href="#source-checks">${t("受限引用", "Source access")} · ${limitedCount}</a><a href="./methodology.html">${t("统计口径", "Methodology")}</a><a href="../dataset/review-queue.json" download>${t("复核清单 JSON", "Review queue (JSON)")}</a><a href="../dataset/manifest.json">${t("数据版本与校验值", "Dataset version and checksums")}</a></nav>
    <section><h2>${t("哪些信息已有依据", "Documented fields")}</h2>
      <p class="muted">${t("每项按型号计数。完整发布价须同时有输入和输出标准价，多次价格观测须有至少两个日期。未收录的字段可能尚未公开，也可能不适用于该型号。",
        "Each count is per model. Complete launch pricing requires standard rates for both input and output. Multiple observations require at least two dates. Missing fields may be undisclosed or inapplicable.")}</p>
      <dl class="field-counts">${metrics.map(([name, count]) => `<div><dt>${name}</dt><dd>${count} / ${totals.total}<meter min="0" max="${totals.total}" value="${count}" aria-label="${name}${t("覆盖率", " coverage")}"></meter></dd></div>`).join("")}</dl>
    </section>
    <section id="vendors"><h2>${t("厂商明细", "Coverage by vendor")}</h2><p class="muted">${t("按本站收录量排列，点击厂商查看时间线。各列为有相应资料的型号数，最后一列是复核超过 90 天的记录数。最近发布取本站已收录的正式可用日，缺失时取宣布日。",
      "Vendors are sorted by model count. Select a vendor to see its timeline. Columns count models with each field and records last reviewed over 90 days ago. The latest release uses general availability where known, otherwise the announcement date.")}</p>
      <div class="table-scroll" tabindex="0" role="region" aria-label="${t("各厂商资料覆盖情况", "Data coverage by vendor")}"><table class="vendor-counts"><thead><tr><th>${t("厂商 / 最近发布", "Vendor / latest release")}</th>${columns.map(([label]) => `<th>${label}</th>`).join("")}<th>${t("选型", "Find")}</th></tr></thead>
        <tbody>${vendorStats.sort((a,b) => b.total - a.total).map(row => `<tr data-vendor="${row.vendor}"><th scope="row"><a href="./vendor-${row.vendor}.html">${e(vendorLabel(row.vendor))}</a><small>${e(row.latest)}</small></th>${columns.map(([label,key]) => `<td data-label="${label}">${row[key]}</td>`).join("")}<td><a href="./finder.html?vendor=${row.vendor}" aria-label="${t("筛选", "Filter")} ${e(vendorLabel(row.vendor))} ${t("型号", "models")}">${t("筛选", "Filter")} ↗</a></td></tr>`).join("")}</tbody>
      </table></div>
    </section>
    <section id="source-checks"><h2>${t("受限引用与补充出处", "Alternative sources")} · ${limitedCount}</h2>
      <p>${t(`2026 年 12 月 30 日复核时，${limitedCount} 条引用无法直接读取，涉及 ${limited.length} 款型号。下列链接会跳到对应型号的来源，列出补充材料、可确认的事实与原始链接。`,
        `On December 30, 2026 we could not read ${limitedCount} sources directly. They affect ${modelCount(limited.length)}. Follow a model link to see the alternative evidence, what it confirms and the original URLs.`)}</p>
      <div class="actions">${limited.map(m => `<a href="./${m.id}.html#sources">${e(m.name)}</a>`).join("")}</div>
    </section>
    <section id="review"><h2>${t("尚待确认的字段", "Fields awaiting confirmation")} · ${flagged.length}</h2>
      <p class="muted">${t("这些记录只完成了部分复核，原核验日期保留。筛选时，未知的规格不会当作满足要求。请点入对应型号查看证据和日期。",
        "These records were partially reviewed. Each retains its previous review date. Unverified specifications do not satisfy filters. Open a record for sources and dates.")}</p>
      <ul class="model-list">${flagged.map(m => `<li>${modelLink(m)}<p>${e(en ? m.review!.en : m.review!.zh)}</p></li>`).join("")}</ul>
    </section>
    <section><h2>${t("怎样看待这些空缺", "Understanding gaps")}</h2>
      <p>${t(`已收录 ${totals.evaluation} 款至少有一项评测条件的型号，其中 ${totals.comparable} 款进入同条件组。对比时还要选中同组的两款以上。只有下线或弃用公告的型号才计入生命周期，未列出公告无法证明服务仍然可用。`,
        `For ${modelCount(totals.evaluation)}, at least one evaluation setting is known. Of these, ${totals.comparable} belong to groups with matching settings. Select at least two models from one group to compare them. Lifecycle coverage requires a deprecation or retirement notice. A missing notice cannot confirm availability.`)}</p>
      <p>${t("来源检查只能发现部分失效链接。复核日期代表最近一次完整核对，单项修正不会自动刷新这个日期。",
        "Link checks can miss broken sources. The review date reflects the last full check of a record. Individual corrections leave the date unchanged.")} <a href="./recent.html">${t("按发布日期浏览", "Browse releases")}</a> ${t("或", "or")} <a href="../updates.xml">${t("订阅复核动态", "subscribe to record reviews")}</a>${t("。", ".")}</p>
    </section>`, today);

  const pairs = chronologicallyDescending.filter(m => m.predecessor && m.highlights.length && m.specs.context_window != null && byId.get(m.predecessor!)?.specs.context_window != null);
  const selected: Model[] = [];
  for (const m of pairs) if (!selected.some(p => p.vendor === m.vendor) && selected.length < 6) selected.push(m);
  for (const m of selected) {
    const previous = byId.get(m.predecessor!)!;
    const interval = gap(previous, m);
    write(`compare-${previous.id}-vs-${m.id}`,
      t(`${previous.name} 与 ${m.name} 的代际变化`, `${previous.name} vs. ${m.name}`),
      t(`两代发布间隔 ${interval}。对照已核实规格与发布价，不依据不同条件的基准判断胜负。`,
        `Released ${interval} apart. Compare verified specifications and launch prices. Benchmark results from different settings cannot establish a winner.`),
      `${generationTable([previous, m], en)}<section><h2>${t(`${e(m.name)} 的关键变化`, `What changed in ${e(m.name)}`)}</h2><ul>${m.highlights.map(h => `<li>${e(h)}</li>`).join("")}</ul></section>
       <section><h2>${t("来源与进一步比较", "Sources and further comparisons")}</h2><p>${modelLink(previous)} · ${source(previous)} / ${modelLink(m)} · ${source(m)}</p><a href="../#/compare?cmp=${previous.id},${m.id}">${t("在交互对比中打开", "Open interactive comparison")}</a></section>`);
  }
  write("comparisons", t("精选代际对比", "Selected generation comparisons"),
    t("优先选择有前代关系、上下文资料和关键变化说明的型号。发布价格不是当前报价。",
      "Each pair has a documented predecessor, context limits and notes on what changed. Launch prices may differ from current rates."),
    `<ul>${selected.map(m => { const p = byId.get(m.predecessor!)!; return `<li><a href="./compare-${p.id}-vs-${m.id}.html">${e(p.name)} → ${e(m.name)}</a></li>`; }).join("")}</ul><p><a href="../#/compare">${t("自行选择最多四个型号对比", "Choose up to four models to compare")}</a></p>`);
  const cutoff = new Date(Date.parse(today) - 29 * 864e5).toISOString().slice(0, 10);
  const recent = chronologicallyDescending.filter(m => releaseDate(m).length === 10 && releaseDate(m) >= cutoff && releaseDate(m) <= today);
  const monthOnly = chronologicallyDescending.filter(m => releaseDate(m).length === 7 && releaseDate(m) >= cutoff.slice(0, 7) && releaseDate(m) <= today.slice(0, 7));
  const byReviewDate = models.slice().sort((a, b) => b.verified_at.localeCompare(a.verified_at) || a.id.localeCompare(b.id));
  write("recent", t("最近 30 天发布与更新订阅", "Releases in the last 30 days and RSS feeds"),
    t(`数据快照覆盖 ${cutoff} 至 ${today}，共 ${recent.length} 款有精确发布日期。仅知月份的 ${monthOnly.length} 款单列，不将最近补录或复核当作新发布。`,
      `From ${cutoff} to ${today}, ${modelCount(recent.length)} with exact release dates. We list ${modelCount(monthOnly.length)} with month-only dates separately. Adding or reviewing a record does not count as a release.`),
    `<p class="actions"><a href="../releases.xml">${t("订阅发布 RSS", "Model releases (RSS)")}</a><a href="../updates.xml">${t("订阅记录复核 RSS", "Record reviews (RSS)")}</a></p>
      ${recent.length ? list(recent) : `<p>${t("此窗口尚无已收录的精确日期发布。", "No releases with exact dates are recorded for this period.")}</p>`}
      ${monthOnly.length ? `<section><h2>${t("仅知月份，可能与窗口重叠", "Known month only, possibly in this period")}</h2>${list(monthOnly)}</section>` : ""}
      <section><h2>${t("近期复核的记录", "Recently reviewed records")}</h2><p>${t("以下是核对日期，不是首次收录时间，也不表示每个字段发生了变化。",
        "These dates mark full reviews. A review can happen after initial publication and may leave fields unchanged.")}</p>
        <ul>${byReviewDate.slice(0, 20).map(m => `<li>${modelLink(m)} · ${t("复核", "Reviewed")} ${e(m.verified_at)}</li>`).join("")}</ul></section>`, today);

  const lifecycle = models.filter(m => m.dates.retired || m.dates.deprecated);
  const nextById = new Map(models.filter(m => m.predecessor).map(m => [m.predecessor, m]));
  // A known month does not establish an exact shutdown day within that month.
  const elapsed = (date: string) => date.length === 10 ? date <= today : date < today.slice(0, 7);
  const upcoming = lifecycle.filter(m => m.dates.retired && !elapsed(m.dates.retired))
    .sort((a, b) => a.dates.retired!.localeCompare(b.dates.retired!));
  const unconfirmed = lifecycle.filter(m => !m.dates.retired)
    .sort((a, b) => b.dates.deprecated!.localeCompare(a.dates.deprecated!));
  const past = lifecycle.filter(m => m.dates.retired && elapsed(m.dates.retired))
    .sort((a, b) => b.dates.retired!.localeCompare(a.dates.retired!));
  const events = (key: string, heading: string, rows: Model[]) =>
    `<section id="${key}"><h2>${heading} · ${rows.length}</h2><ul class="model-list">${rows.map(m => {
      const next = nextById.get(m.id), retired = m.dates.retired;
      return `<li data-model-id="${m.id}">${modelLink(m)}<span>${e(vendorLabel(m.vendor))} · ${t("弃用公告", "Deprecation notice")} ${e(m.dates.deprecated || unverified)} · ${t("下线", "Retirement")} ${e(retired || unverified)}</span>
        ${review(m, en)}<p>${next ? `${t("历史后继", "Recorded successor")} · ${modelLink(next)} · ` : ""}<a href="./${m.id}.html#sources">${t("核对厂商来源", "Check vendor sources")} ↗</a></p>
        ${m.highlights.length ? `<details><summary>${t("查看型号说明", "Show model notes")}</summary>${m.highlights.map(h => `<p>${e(h)}</p>`).join("")}</details>` : ""}</li>`;
    }).join("")}</ul></section>`;
  write("lifecycle", t("API 弃用与下线", "API deprecations and retirements"),
    t(`截至 ${today} 的原厂 API 公告。未填写日期不表示仍在服务。历史继任关系不等于官方迁移建议。`,
      `Vendor API notices as of ${today}. Missing dates cannot confirm availability. Check the vendor’s migration advice before switching to a recorded successor.`),
    `<nav class="actions"><a href="#upcoming">${t("计划下线", "Scheduled")} ${upcoming.length}</a><a href="#pending">${t("日期待核", "Date unverified")} ${unconfirmed.length}</a><a href="#past">${t("已到下线日", "Retirement date reached")} ${past.length}</a><a href="../#/life">${t("交互在役图", "Interactive lifecycle chart")} ↗</a></nav>
      <p class="muted">${t("日期指原型号停止服务的时间，部分端点随后转发到其他模型。迁移前请按区域、项目和具体快照核对原厂公告。只给出月份的日期在当月结束后列入历史。",
        "Retirement marks the end of service for the original model. Some endpoints may then route to another model. Check vendor notices for your region, project and snapshot before migrating. A month-only retirement moves to the past once that month ends.")}</p>
      ${events("upcoming", t("计划下线", "Scheduled retirements"), upcoming)}
      ${events("pending", t("已有弃用公告，下线日待核", "Deprecated with no verified retirement date"), unconfirmed)}
      ${events("past", t("已到下线日期", "Retirement date reached"), past)}`, today);
  write("million-context", t("哪些已收录模型支持百万 token 上下文？", "Which models support a million tokens of context?"),
    t("筛选已核实的上下文窗口 ≥ 1,000,000 token 的型号。窗口上限不代表任意输入长度下都有同样的质量、输出长度或价格。",
      "These models have a verified context window of at least 1,000,000 tokens. Quality, maximum output and pricing may vary with input length."),
    list(descending(models.filter(m => (m.specs.context_window ?? 0) >= 1e6))));
  write("methodology", t("如何读懂发布日期、价格与模型对比", "How to read release dates, prices and comparisons"),
    t("理解本站日期口径、发布价格、同条件评测和缺失值，再使用时间轴与分析图。",
      "A guide to the dates, prices, evaluation settings and missing values behind the charts."),
    `<section><h2>${t("宣布与正式可用有什么区别？", "How do announcements and general availability differ?")}</h2>
      <p>${t("宣布是厂商披露型号的时间。正式可用是记录来源确认 API 或产品向公众开放的时间。本站时间轴优先使用正式可用日期，缺失时明确标为仅宣布。月份精度不补造具体日期。",
        "The announcement records when the vendor unveiled the model. General availability (GA) marks when a source confirms public access to the product or API. The timeline uses GA when known and labels announcement-only entries. Dates known only to the month keep that precision.")}</p></section>
    <section><h2>${t("弃用与下线有什么区别？", "How does deprecation differ from retirement?")}</h2>
      <p>${t("发布弃用公告后服务可能仍可使用。下线日期是来源记载的服务结束时间。权重已经发布的模型仍可能自托管。未记录生命周期的型号显示状态未核实。",
        "Service may continue after a deprecation notice. Retirement marks the documented end of service. Models with published weights may still be self-hosted. Without a lifecycle record, service status remains unverified.")}</p></section>
    <section><h2>${t("为什么发布价不是当前价格？", "What do launch prices mean?")}</h2>
      <p>${t("发布价保留型号发布时的标准文本 API 价格。历史观测保存当时来源及日期。缓存、长上下文、地区、批处理和快照不同可能影响计费。最后一次观测不保证今天仍适用。",
        "Launch prices are standard text API rates at release. Historical observations include the date and source. Caching, long contexts, region, batching and model snapshots can affect billing. Even the latest observation may be out of date.")}</p>
      <a href="./calculator.html">${t("按已记录价格试算", "Estimate costs using recorded prices")}</a></section>
    <section><h2>${t("支持语言如何认定？", "Which languages count as supported?")}</h2>
      <p>${t("语言筛选只计入厂商为该型号明确列出的自然语言。仅称支持多语种、列出训练语料语言或给出评测语言，都不能据此推定支持。未列出的语言保持未知。",
        "The finder includes only natural languages the vendor explicitly lists for a model. Broad multilingual claims, training languages and benchmark languages alone do not establish support. Unlisted languages remain unknown.")}</p></section>
    <section><h2>${t("为什么有分数却不能排名？", "Why can some scores be shown but not ranked?")}</h2>
      <p>${t("基准版本、工具、推理强度和评测框架可能不同。只有这些条件完整且一致的同组记录用于排名。未收录分数不代表能力为零。缺少开放权重对照样本时也无法判断它们是否落后。",
        "Benchmark versions, tools, reasoning effort and evaluation harnesses can differ. Rankings require complete, matching settings in the same group. A missing score is unknown. Without open-weight examples for comparison, we cannot infer that they trail other models.")}</p></section>
    <section><h2>${t("开放权重是否等于可自由商用？", "Do open weights allow unrestricted commercial use?")}</h2>
      <p>${t("开放权重字段只描述权重可获取性，实际许可和使用条件应查看官方模型卡。本站 CC BY 4.0 许可只适用于整理的数据记录。",
        "This field only indicates whether the model weights are available. Check the official model card for licensing and usage terms. This site’s CC BY 4.0 license applies only to the compiled data records.")}</p></section>
    <p>${t("具体型号的事实依据、核对日期和原始链接均在其", "For evidence, review dates and original sources, see the ")}<a href="./">${t("独立资料页", "model pages")}</a>${t("。", ".")}</p>`);

  const tokens = (value: number | null) => value == null ? unverified : `${value.toLocaleString("en-US")} ${t("token", "tokens")}`;
  const price = (value: number | null) => value == null ? unverified : `$${value}`;
  const finderRow = (m: Model) => {
    const { input_per_mtok: input, output_per_mtok: output } = m.specs.pricing;
    const { deprecated, retired } = m.dates;
    const dates = [deprecated && `${t("弃用公告", "Deprecation notice")} ${deprecated}`, retired && `${t("下线", "Retirement")} ${retired}`].filter(Boolean);
    const info = [
      `${m.dates.ga ? t("正式可用日", "General availability") : t("仅有宣布日", "Announcement only")} ${releaseDate(m)}`, vendorLabel(m.vendor),
      m.open_weights == null ? t("权重开放情况未核实", "Weight availability unverified") : m.open_weights && t("开放权重", "Open weights"),
      m.reasoning && t("支持推理", "Reasoning supported"),
      dates.length ? dates.join(" · ") : t("服务状态未核实", "Service status unverified"),
    ].filter(Boolean).join(" · ");
    const launch = input != null && output != null;
    const estimate = launch ? "launch" : m.price_history?.at(-1)?.observed_at;
    const action = launch ? t("发布价试算", "Estimate at launch price") : t("历史价试算", "Estimate at historical price");
    const pricing = input == null && output == null ? t("发布价未核实", "Launch prices unverified")
      : t(`输入 ${price(input)} / 输出 ${price(output)}（发布价）`, `Launch prices · Input ${price(input)} / output ${price(output)}`);
    let languageInfo = "";
    if (m.languages?.codes.length) {
      const n = m.languages.codes.length;
      const details = `${e(languageList(m, names, en))} · <a href="${e(m.languages.source)}" target="_blank" rel="noopener noreferrer" aria-label="${e(t(`${m.name} 语言依据`, `Language source for ${m.name}`))}">${t("语言依据", "Language source")} ↗</a>`;
      languageInfo = n > 8
        ? `<details class="languages"><summary>${t(`厂商明列的 ${n} 种语言`, `${n} languages listed by the vendor`)}</summary><span class="finder-specs">${details}</span></details>`
        : `<span class="finder-specs languages">${t("厂商明列的语言", "Vendor-listed languages")} · ${details}</span>`;
    }
    return `<li data-model-id="${m.id}">
      <div class="actions">${modelLink(m)}${estimate ? `<a href="./calculator.html?model=${m.id}&amp;price=${estimate}" aria-label="${action} · ${e(m.name)}">${action}</a>` : ""}${source(m)}<button type="button" class="pick" hidden aria-pressed="false" aria-label="${t("对比", "Compare")} ${e(m.name)}">＋ ${t("对比", "Compare")}</button></div>
      ${review(m, en)}<span>${e(info)}</span>
      <span class="finder-specs">${t("输入", "Input")} ${e(m.specs.modalities_in.join(" / ") || unverified)} → ${t("输出", "Output")} ${e(m.specs.modalities_out.join(" / ") || unverified)}</span>
      <span class="finder-specs">${t("上下文", "Context")} ${tokens(m.specs.context_window)} · ${t("最大输出", "Max output")} ${tokens(m.specs.max_output)} · ${pricing}</span>
      ${languageInfo}${m.highlights.length ? `<p>${e(m.highlights[0])}</p>` : ""}
    </li>`;
  };
  const labels = Object.fromEntries(vendors.map(v => [v, [...new Set([vendorName(v), vendorName(v, true)])].join(" / ")]));
  const setup = `<script type="application/json" id="catalog-labels">${JSON.stringify(labels).replaceAll("<", "\\u003c")}</script>`;
  const modalities = `<option value="">${t("不限", "Any")}</option><option value="text">${t("文本", "Text")}</option><option value="image">${t("图像", "Image")}</option><option value="audio">${t("音频", "Audio")}</option><option value="video">${t("视频", "Video")}</option>`;
  write("finder", t("按需求找模型", "Find a model"),
    t("按规格和预算筛选。标准文本 API 发布价以美元 / 百万 token 计，现价请查阅厂商文档。",
      "Filter by specifications and budget. Standard text API launch prices are in USD per million tokens. Check vendor documentation for current rates."),
    `${setup}
    <p id="language-note" class="muted">${t(
      `已为 ${documented.length} 个型号核对文字任务的语言资料，未列出的语言仍待核实。语言和输入类型分别筛选，图像或语音任务可能支持不同的语言。`,
      `Vendors document text languages for ${modelCount(documented.length)} in this catalog. Other languages may also work. Language and input type are separate filters. Image and audio tasks may support different languages.`)}</p>
    <form id="finder" class="form-grid" data-as-of="${today}">
      <label>${t("型号或厂商", "Model or vendor")}<input name="q" type="search" placeholder="${t("例如 gpt 4o、千问", "e.g. GPT-4o, Qwen")}"></label>
      <label>${t("厂商", "Vendor")}<select name="vendor"><option value="">${t("全部", "All vendors")}</option>${vendors.map(v => `<option value="${v}">${e(vendorLabel(v))}</option>`).join("")}</select></label>
      <label>${t("支持语言", "Supported language")}<select name="language" aria-describedby="language-note"><option value="">${t("不限", "Any")}</option>${languages.map(({code, name}) => `<option value="${e(code)}">${e(name)}</option>`).join("")}</select></label>
      <label>${t("输入模态", "Input type")}<select name="modality">${modalities}<option value="pdf">PDF</option></select></label>
      <label>${t("结果排序", "Sort by")}<select name="sort">
        <option value="">${t("匹配度优先，最新在前", "Relevance, then newest")}</option>
        <option value="newest">${t("发布从新到旧", "Newest first")}</option><option value="oldest">${t("发布从旧到新", "Oldest first")}</option>
        <option value="context">${t("上下文从大到小", "Largest context")}</option><option value="output">${t("最大输出从大到小", "Largest output limit")}</option>
        <option value="inputPrice">${t("输入发布价从低到高", "Lowest input launch price")}</option><option value="outputPrice">${t("输出发布价从低到高", "Lowest output launch price")}</option>
      </select></label>
      <details class="finder-more">
        <summary>${t("更多筛选 · 规格、价格、权重、推理与日期", "More filters · Specs, prices, weights, reasoning and dates")}<span id="finder-count"></span></summary>
        <div class="finder-fields">
          <label>${t("最低上下文 / token", "Min. context (tokens)")}<input name="context" type="number" inputmode="numeric" min="0" step="1" placeholder="${t("例如", "e.g.")} 200000"></label>
          <label>${t("最大输出下限 / token", "Min. output limit (tokens)")}<input name="output" type="number" inputmode="numeric" min="0" step="1" placeholder="${t("例如", "e.g.")} 8192"></label>
          <label>${t("输入发布价上限 / 美元", "Max input launch price (USD)")}<input name="inputPrice" type="number" inputmode="decimal" min="0" step="any" placeholder="${t("例如", "e.g.")} 0.5"></label>
          <label>${t("输出发布价上限 / 美元", "Max output launch price (USD)")}<input name="outputPrice" type="number" inputmode="decimal" min="0" step="any" placeholder="${t("例如", "e.g.")} 2"></label>
          <label>${t("发布开始", "Released from")}<input name="from" type="date"></label><label>${t("发布结束", "Released through")}<input name="to" type="date"></label>
          <label>${t("输出模态", "Output type")}<select name="produces">${modalities}</select></label>
          <div class="finder-checks">
            <label><input name="open" value="1" type="checkbox">${t("仅开放权重", "Open weights only")}</label>
            <label><input name="reasoning" value="1" type="checkbox">${t("支持推理", "Supports reasoning")}</label>
            <label><input name="exclude" value="1" type="checkbox">${t("排除已弃用或已下线", "Exclude deprecated or retired models")}</label>
          </div>
        </div>
        <p class="muted">${t(`发布日优先采用正式可用日期，仅知月份时按区间重叠计入。生命周期以 ${today} 为准，弃用或下线仅知月份时在该月结束后排除。无记录不代表仍在服务。`,
          `Release dates use general availability where known. A month-only release counts if the month overlaps your range. Lifecycle status is as of ${today}. Month-only deprecations and retirements are excluded after that month ends. Missing records cannot confirm availability.`)}</p>
      </details>
      <div class="actions">
        <button type="reset">${t("清空筛选", "Clear filters")}</button>
        <button type="button" id="copy-selection" disabled>${t("复制筛选链接", "Copy filter link")}</button>
        <button type="button" id="export-selection" disabled>${t("导出结果 CSV", "Export results as CSV")}</button>
        <span id="share-status" role="status"></span>
        <input id="finder-link" aria-label="${t("筛选链接", "Filter link")}" readonly hidden>
      </div>
    </form>
    <p id="finder-status" role="status">${t("正在准备筛选，下方可直接浏览完整目录。", "Loading filters. You can browse the full catalog below.")}</p>
    <div id="shortlist" hidden>
      <div id="picked" aria-live="polite"></div>
      <a id="compare-selection" hidden></a>
      <a id="price-selection" hidden>${t("对比费用", "Compare costs")}</a>
      <button type="button" id="clear-picks" hidden>${t("清空对比", "Clear selection")}</button>
    </div>
    <div id="finder-results"><ul class="model-list">${chronologicallyDescending.map(finderRow).join("")}</ul></div>
    <noscript><p>${t("交互筛选需要 JavaScript，完整目录和厂商页仍可浏览。", "Filtering requires JavaScript. The full catalog and vendor pages are still available.")}</p></noscript>`);

  write("calculator", t("模型 API 用量费用试算", "Model API cost calculator"),
    t("用标准文本 API 的发布价或历史观测估算美元费用。实际价格和服务状态请查厂商文档。",
      "Estimate costs in USD using launch prices or historical observations for standard text APIs. Check vendor documentation for current rates and availability."),
    `<form id="calculator" class="form-grid">
      <label>${t("模型", "Model")}<select name="model" disabled><option>${t("正在加载可试算模型", "Loading models with prices")}</option></select></label>
      <label>${t("价格依据", "Price basis")}<select name="price" disabled></select></label>
      <label>${t("每次输入 token", "Input tokens per request")}<input name="input" type="number" min="0" step="1" value="3000" required></label>
      <label>${t("每次输出 token", "Output tokens per request")}<input name="output" type="number" min="0" step="1" value="1000" required></label>
      <label>${t("请求次数", "Requests")}<input name="requests" type="number" min="0" step="1" value="1000" required></label>
    </form>
    <section><h2>${t("试算结果", "Estimated cost")}</h2>
      <output id="estimate" aria-live="polite">${t("正在加载价格资料…", "Loading prices…")}</output>
      <div id="price-basis"></div><div id="price-comparison"></div>
      <p class="actions"><a id="edit-shortlist" href="./finder.html">${t("选择 2–4 款型号对比费用", "Select 2–4 models to compare costs")}</a></p>
      <p class="muted">${t("（每次输入 × 输入单价 + 每次输出 × 输出单价）× 请求次数 ÷ 1,000,000。未包含缓存、批处理、阶梯定价、长上下文附加费、税费或汇率。",
        "(Input tokens × input rate + output tokens × output rate) × requests ÷ 1,000,000. Excludes caching, batching, tiered pricing, long-context surcharges, taxes and currency conversion.")}</p>
    </section>
    <noscript><p>${t("费用试算需要 JavaScript。可在", "The calculator requires JavaScript. See ")}<a href="./">${t("模型页", "model pages")}</a>${t("查阅发布价与历史观测。", " for launch prices and historical observations.")}</p></noscript>`);
  const cards = [
    ["finder", t("按需求找模型", "Find a model"), t("按语言和规格筛选并导出", "Filter by language and specs, then export")],
    ["comparisons", t("精选代际对比", "Generation comparisons"), t("了解两代之间的变化", "See what changed between releases")],
    ["calculator", t("用量费用试算", "Cost calculator"), t("指定用量与价格依据", "Choose usage and price basis")],
    ["recent", t("近期发布与 RSS", "Recent releases and RSS"), t("区分发布与记录复核", "Follow releases and record reviews separately")],
    ["lifecycle", t("弃用与下线", "Deprecations and retirements"), t("查看日期与型号来源", "Check dates and vendor sources")],
    ["million-context", t("百万上下文模型", "Million-token context"), t("只列已核实窗口", "Verified context windows only")],
    ["coverage", t("收录与复核", "Coverage and reviews"), t("按厂商查看资料覆盖与缺项", "Explore coverage and gaps by vendor")],
    ["methodology", t("如何理解这些数据", "Reading the data"), t("日期、价格、评测与许可", "Dates, prices, benchmarks and licenses")],
  ];
  write("explore", t("模型资料与工具", "Explore models and tools"),
    t("从具体问题出发，查看系列演进、代际差异、发布动态与有来源的数据。",
      "Browse model families, compare generations and follow new releases. Each record links to its sources."),
    `<div class="cards">${cards.map(([id,title,sub]) => `<a class="card" href="./${id}.html"><strong>${title}</strong><span>${sub}</span></a>`).join("")}</div>
    <section><h2>${t("按厂商浏览", "Browse by vendor")}</h2><ul class="index">${vendors.map(v => `<li><a href="./vendor-${v}.html">${e(vendorLabel(v))}</a></li>`).join("")}</ul></section>`);
  const rss = (updates: boolean) => {
    const dated = (updates
      ? byReviewDate.filter(m => m.verified_at.length === 10 && m.verified_at <= today)
      : chronologicallyDescending.filter(m => releaseDate(m).length === 10 && releaseDate(m) <= today)
    ).slice(0, 40);
    const title = updates ? t("模型记录复核", "Record reviews") : t("模型发布", "Model releases");
    const description = updates ? t("核对日期不表示首次收录或字段发生变化", "Review dates may differ from initial publication dates and do not imply changes.")
      : t("按已核实发布日期，不按补录时间", "Ordered by verified release dates, regardless of when records were added.");
    return `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${title} · ${t("模型编年史", "Model Chronicle")}</title><link>${base}model/recent.html</link><description>${description}</description><language>${t("zh-cn", "en")}</language>${dated.map(m => {
      const date = updates ? m.verified_at : releaseDate(m);
      const event = updates ? t("记录复核", "Record reviewed") : m.dates.ga ? t("正式可用", "Generally available") : t("宣布", "Announced");
      const note = m.review ? t(m.review.zh, m.review.en) : "";
      const summary = m.highlights.join(t("。", " ")) || t("查看型号规格与来源。", "View model specifications and sources.");
      return `<item><title>${e(m.name)} · ${event}</title><link>${base}model/${m.id}.html</link><guid isPermaLink="false">${base}${updates ? "review" : "release"}/${m.id}/${date}</guid><pubDate>${new Date(`${date}T00:00:00Z`).toUTCString()}</pubDate><description>${e([date, note, summary].filter(Boolean).join(" · "))}</description></item>`;
    }).join("")}</channel></rss>`;
  };
  writeFileSync(join(out, "../releases.xml"), rss(false));
  writeFileSync(join(out, "../updates.xml"), rss(true));
  return { urls, labels: Object.fromEntries(languages.map(({ code, name }) => [code, name])) };
}
