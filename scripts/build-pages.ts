import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import type { Model } from "../src/lib/schema";
import { VENDORS } from "../src/lib/constants";
import { siteUrl, escapeHtml as escape, languageLinks, socialMeta, repositoryUrl } from "./site-config";
import { sourceNotice } from "../src/lib/source-notice";
import { catalogPath, datasetDate } from "./dataset-manifest";
import { buildDiscovery, generationTable, modelLink, vendorName, languageNames } from "./build-discovery";
import { releaseDate, gapBetween, formatGap } from "../src/lib/intervals";

const root = join(import.meta.dirname, "..");
const base = siteUrl();
const today = datasetDate();
const assets = createHash("sha256").update(readFileSync(import.meta.filename));
for (const file of ["locale.js", "catalog-tools.js", "catalog-page.js"]) {
  assets.update(readFileSync(join(root, "public/graph-v2", file)));
}
const assetVersion = assets.digest("hex").slice(0, 12);
const sourceLink = (url: string, label = url) => `<a href="${escape(url)}" rel="noopener noreferrer" target="_blank">${escape(label)}</a>`;

function buildPages(en: boolean) {
  const t = (zh: string, english: string) => en ? english : zh;
  const lang = t("zh-CN", "en");
  const other = t("en", "zh-CN");
  const home = base + t("", "en/");
  const shared = t("../", "../../");
  const out = join(root, "public", t("", "en"), "model");
  const models = JSON.parse(readFileSync(join(root, "src/generated", t("models.json", "models.en.json")), "utf8")) as Model[];
  const dataset = catalogPath(en);
  const names = languageNames(en);
  const modelById = new Map(models.map(m => [m.id, m]));
  const successorsById = new Map<string, Model[]>();
  for (const model of models) {
    if (model.predecessor == null) continue;
    const successors = successorsById.get(model.predecessor);
    if (successors) successors.push(model);
    else successorsById.set(model.predecessor, [model]);
  }

  function layout(title: string, description: string, canonical: string, body: string) {
    const path = canonical.slice(home.length);
    const switchUrl = shared + t("en/", "") + path;
    return `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="icon" type="image/svg+xml" href="${shared}icon.svg">
<title>${escape(title)}</title><meta name="description" content="${escape(description)}">
<link rel="canonical" href="${escape(canonical)}">
${languageLinks(path)}
${socialMeta(title, description, canonical, en)}
<link rel="stylesheet" href="${t("./", "../../model/")}site.css?v=${assetVersion}">
<link rel="alternate" type="application/rss+xml" title="${t("模型发布", "Model releases")}" href="../releases.xml">
<link rel="alternate" type="application/rss+xml" title="${t("记录复核", "Record reviews")}" href="../updates.xml">
<script defer src="${shared}graph-v2/locale.js?v=${assetVersion}"></script>
<script defer src="${shared}graph-v2/catalog-tools.js?v=${assetVersion}"></script>
<script defer src="${shared}graph-v2/catalog-page.js?v=${assetVersion}" data-dataset="../${dataset}"></script>
</head>
<body><header>
<a class="brand" href="../"><img src="${shared}icon.svg" width="22" height="22" alt=""> <span>model-chronicle</span></a>
<nav aria-label="${t("主导航", "Main navigation")}"><a href="./finder.html">${t("找模型", "Find models")}</a><a href="./recent.html">${t("近期发布", "Releases")}</a><a href="./explore.html">${t("资料与工具", "Explore")}</a><a href="./coverage.html">${t("收录与复核", "Coverage")}</a><a href="./">${t("模型索引", "Model index")}</a><a href="../">${t("交互时间轴", "Timeline")}</a></nav>
<a class="language-switch" data-language-switch="${other}" lang="${other}" hreflang="${other}" href="${escape(switchUrl)}">${t("English", "中文")}</a>
</header><main>${body}</main>
<footer>${t("模型编年史 · 只展示已有来源的数据。未核实不等于零。", "Model Chronicle · We cite the sources for our data. Unverified values are not zero.")} <a href="../dataset/models.csv">${t("下载 CSV", "Download CSV")}</a> · <a href="../dataset/LICENSE.md">${t("数据许可", "Data license")}</a></footer></body></html>`;
  }

  const unknown = t("未核实", "Unverified");
  const fact = (label: string, value: unknown) => `<div class="fact"><dt>${escape(label)}</dt><dd>${escape(value ?? unknown)}</dd></div>`;
  const yesNo = (value: boolean | null) => value == null ? unknown : value ? t("是", "Yes") : t("否", "No");
  const tokens = (n: number | null) => n == null ? unknown : `${n.toLocaleString("en-US")} ${en && n !== 1 ? "tokens" : "token"}`;
  const quote = (n: number | null) => n == null ? unknown : `$${n}`;
  const archLabel: Record<string, string> = {
    type: t("架构类型", "Architecture"), total: t("总参数 / B", "Total parameters (B)"), active: t("激活参数 / B", "Active parameters (B)"),
    layers: t("层数", "Layers"), d: t("隐藏维度", "Hidden size"), heads: t("注意力头", "Attention heads"), kv: t("KV 头", "KV heads"),
    attn: t("注意力机制", "Attention mechanism"), tokens: t("训练量 / 万亿 token", "Training tokens (trillions)"),
    ctxTrain: t("训练上下文 / token", "Training context (tokens)"), vocab: t("词表大小", "Vocabulary size"),
    vision: t("视觉融合", "Vision integration"), interleave: t("交错结构", "Interleaved layers"), mtp: t("多 token 预测", "Multi-token prediction"),
    experts: t("路由专家", "Routed experts"), shared: t("共享专家", "Shared experts"), topk: t("每个 token 选用专家", "Experts per token"),
  };

  function languageFact(model: Model) {
    const label = t("已列明的语言", "Documented languages");
    if (!model.languages) return fact(label, null);
    const { codes, source } = model.languages;
    const list = codes.map(names).join(t("、", ", "));
    return `<div class="fact languages"><dt>${label} · ${sourceLink(source, t("语言来源", "Language source"))}</dt><dd>${escape(list)}</dd></div>`;
  }

  function reviewNote(model: Model) {
    if (!model.review) return "";
    return `<p class="review"><strong>${t("争议说明", "Verification note")}</strong> · ${escape(t(model.review.zh, model.review.en))}</p>`;
  }

  function page(model: Model) {
    const url = `${home}model/${model.id}.html`;
    const vendor = vendorName(model.vendor, en);
    const published = releaseDate(model);
    const status = model.dates.ga ? t("正式可用", "Generally available") : t("仅有宣布日期", "Announcement date only");
    const { specs } = model;
    const summary = model.review ? t(model.review.zh, model.review.en) : model.highlights[0] || t("查看已核实的规格、发布价、基准与来源。", "See verified specifications, launch prices, benchmarks and sources.");
    const description = en
      ? `${model.name} — ${status} · ${published}. ${specs.context_window != null ? `Context window of ${tokens(specs.context_window)}. ` : ""}${summary}`
      : `${model.name}：${status} ${published}。${specs.context_window != null ? `上下文 ${tokens(specs.context_window)}。` : ""}${summary}`;
    const { input_per_mtok: input, output_per_mtok: output } = specs.pricing;
    const price = input != null || output != null
      ? t(`输入 ${quote(input)} / 输出 ${quote(output)}，美元 / 百万文本 token`, `Input ${quote(input)} / output ${quote(output)} per million text tokens (USD)`)
      : null;
    const estimate = input != null && output != null ? "launch" : model.price_history?.at(-1)?.observed_at;
    const estimateLink = estimate ? `<a class="action" href="./calculator.html?model=${model.id}&amp;price=${estimate}">${estimate === "launch" ? t("按发布价试算", "Estimate at launch prices") : t("按历史价试算", "Estimate at historical prices")}</a>` : "";
    const facts = [
      fact(t("厂商", "Vendor"), vendor), fact(t("产品线 / 档位", "Family / tier"), `${model.family} / ${model.tier}`),
      fact(t("宣布", "Announced"), model.dates.announced), fact(t("正式可用", "General availability"), model.dates.ga),
      fact(t("API 弃用公告", "API deprecation notice"), model.dates.deprecated), fact(t("API 下线", "API shutdown"), model.dates.retired),
      fact(t("输入模态", "Input modalities"), specs.modalities_in.join(" / ") || null),
      fact(t("输出模态", "Output modalities"), specs.modalities_out.join(" / ") || null),
      fact(t("知识截止", "Knowledge cutoff"), specs.knowledge_cutoff),
      fact(t("开放权重", "Open weights"), yesNo(model.open_weights)),
      fact(t("推理模式", "Reasoning mode"), model.reasoning == null ? null : model.reasoning ? t("支持", "Supported") : t("不支持", "Not supported")),
      fact(t("上下文窗口", "Context window"), tokens(specs.context_window)),
      fact(t("最大输出", "Maximum output"), tokens(specs.max_output)),
      fact(t("参数量", "Parameters"), specs.params_b === null ? null : `${specs.params_b}B`),
      fact(t("发布时标准 API 价格", "Standard API price at launch"), price),
      languageFact(model),
    ].join("");
    const architecture = model.arch
      ? `<section><h2>${t("架构资料", "Architecture")}</h2><p>${sourceLink(model.arch.source, t("架构来源", "Architecture source"))}</p><dl class="facts">${Object.entries(model.arch).filter(([key]) => key !== "source").map(([key, value]) => fact(archLabel[key] || key, typeof value === "boolean" ? yesNo(value) : value)).join("")}</dl></section>`
      : "";
    const benchmarks = model.benchmarks.length
      ? `<section><h2>${t("基准观测", "Benchmark results")}</h2><p class="muted">${t("同名评测可能来自不同版本或不同设置。只在同一对照组内比较，分数不一定来自首发版。", "Benchmark versions and settings can vary. Compare scores within the same group. They may come from a later model snapshot.")}</p><ul>${model.benchmarks.map(b => {
        const e = b.evaluation;
        const details = [b.model_snapshot && `${t("实测版本", "Tested snapshot")} ${b.model_snapshot}`, e?.benchmark_version, e?.tools == null ? null : e.tools ? t("使用工具", "With tools") : t("不用工具", "Without tools"), e?.reasoning_effort, e?.harness].filter(Boolean);
        return `<li><strong>${escape(b.name)} · ${escape(b.score)}%</strong><span>${sourceLink(b.source, b.reported_by === "vendor" ? t("厂商来源", "Vendor source") : t("第三方来源", "Third-party source"))} · ${b.comparison_group ? escape(b.comparison_group) : t("未归入同条件组", "No matching comparison group")}</span>${details.length ? `<details><summary>${t("查看评测条件", "Evaluation settings")}</summary><p>${escape(details.join(" · "))}</p></details>` : ""}</li>`;
      }).join("")}</ul></section>`
      : "";
    const prices = model.price_history?.length
      ? `<section><h2>${t("有来源的价格观测", "Historical API prices")}</h2><p class="muted">${t("观测日期不等于价格生效日。最后一条也不代表今天仍按该价格计费。", "Prices are in USD per million text tokens. The observation date may differ from the effective date. Even the latest price may be out of date.")}</p><ul>${model.price_history.map(p => `<li><strong>${escape(p.observed_at)} · ${t("输入", "Input")} ${quote(p.input_per_mtok)} / ${t("输出", "output")} ${quote(p.output_per_mtok)}</strong><span>${sourceLink(p.source, t("来源", "Source"))}${p.note ? ` · ${escape(p.note)}` : ""}</span></li>`).join("")}</ul></section>`
      : "";
    const sources = `<section id="sources"><h2>${t("记录来源", "Sources")}</h2><ul>${model.sources.map(url => {
      const notice = sourceNotice(url, en);
      return `<li>${sourceLink(url)}${notice ? `<span class="source-notice">${escape(notice)}</span>` : ""}</li>`;
    }).join("")}</ul></section>`;
    const previous = model.predecessor == null ? undefined : modelById.get(model.predecessor);
    const next = successorsById.get(model.id) ?? [];
    const siblings = models.filter(m => m.vendor === model.vendor && m.family === model.family && m.generation === model.generation && m.id !== model.id);
    const highlights = model.highlights.length ? `<section><h2>${t("这一代的关键变化", "What changed in this generation")}</h2><ul>${model.highlights.map(h => `<li>${escape(h)}</li>`).join("")}</ul></section>` : "";
    let changes = "";
    if (previous) {
      const gap = gapBetween(releaseDate(previous), published);
      const interval = gap.kind === "exact" ? `${gap.days} ${gap.days === 1 ? "day" : "days"}` : `about ${gap.months} ${gap.months === 1 ? "month" : "months"}`;
      const heading = t(`与 ${previous.name} 相比`, `Compared with ${previous.name}`);
      const note = t(`发布间隔 ${formatGap(gap)}。优先使用正式可用日期。规格变化不直接代表性能提升。`, `Time between releases was ${interval}, using general availability dates when known. Changes in specifications alone do not establish a performance gain.`);
      changes = `<section><h2>${escape(heading)}</h2><p>${note}</p>${generationTable([previous, model], en)}<p><a href="../#/compare?cmp=${previous.id},${model.id}">${t("打开交互对比", "Open interactive comparison")}</a></p></section>`;
    }
    const missing = t("尚无记录", "None recorded");
    const related = `<section><h2>${t("版本关系与同系列型号", "Related models")}</h2>
<p>${t("前代：", "Predecessor: ")}${previous ? modelLink(previous) : missing}</p>
<p>${t("后继：", "Successors: ")}${next.map(modelLink).join(t("、", ", ")) || missing}</p>
${siblings.length ? `<p>${t("同版本其他型号：", "Other models in this generation: ")}${siblings.map(modelLink).join(t("、", ", "))}</p>` : ""}
<p><a href="./family-${model.vendor}-${model.family}.html">${t("查看系列演进", "Explore this family")}</a> · <a href="./vendor-${model.vendor}.html">${escape(t(`${vendor} 全部收录`, `All ${vendor} models in the catalog`))}</a></p>
<p class="muted">${t("历史后继不等于官方迁移建议。迁移前请核对厂商公告。", "Check the vendor’s migration guidance before choosing a replacement. The vendor may recommend a different model.")}</p></section>`;
    const citation = en
      ? `${model.name} — Model Chronicle. Record reviewed on ${model.verified_at}. ${url}\nSources: ${model.sources.join("\n")}\nData licensed under CC BY 4.0. Compiled by Model Chronicle (majiayu000).`
      : `${model.name} — 模型编年史。记录核对：${model.verified_at}。${url}\n来源：${model.sources.join("\n")}\n数据许可：CC BY 4.0。整理：Model Chronicle（majiayu000）。`;
    const issue = new URL(`${repositoryUrl}/issues/new`);
    issue.searchParams.set("title", t("数据纠错：", "Data correction: ") + model.name);
    issue.searchParams.set("body", en
      ? `Model: ${model.id}\nPage: ${url}\n\nField to correct:\nSuggested value:\nOfficial source and explanation:\n`
      : `型号：${model.id}\n页面：${url}\n\n需要修正的字段：\n建议值：\n官方依据链接与说明：\n`);
    const actions = `<section><h2>${t("引用或纠正这条记录", "Cite or correct this record")}</h2>
<p class="actions"><button type="button" data-copy-citation>${t("复制引用", "Copy citation")}</button>
<a href="${escape(issue.href)}" target="_blank" rel="noopener noreferrer">${t("报告数据问题", "Report a data issue")}</a><a href="./calculator.html?model=${model.id}">${t("费用试算", "Estimate cost")}</a></p>
<textarea readonly aria-label="${t("可复制的引用", "Citation text")}" id="citation">${escape(citation)}</textarea><p role="status" id="copy-status"></p></section>`;
    const explore = t("模型资料", "Explore");
    const breadcrumb = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: explore, item: `${home}model/explore.html` },
      { "@type": "ListItem", position: 2, name: vendor, item: `${home}model/vendor-${model.vendor}.html` },
      { "@type": "ListItem", position: 3, name: model.name, item: url },
    ] };
    const weights = model.open_weights == null ? t("权重开放状态未核实", "Weight availability unverified")
      : model.open_weights ? t("开放权重", "Open weights") : t("未开放权重", "Closed weights");
    const modalities = specs.modalities_in.join(" / ") || unknown;
    const body = `<nav aria-label="${t("面包屑", "Breadcrumb")}"><a href="./explore.html">${explore}</a> / <a href="./vendor-${model.vendor}.html">${escape(vendor)}</a> / ${escape(model.name)}</nav>
<h1>${escape(model.name)}</h1><p class="lead">${status} · ${escape(published)} · ${weights} · ${escape(t(`输入 ${modalities}`, `Input: ${modalities}`))}</p>
${reviewNote(model)}
<p class="actions"><a class="action primary" href="../#/detail/${model.id}">${t("在交互图中打开", "Open on the timeline")} ↗</a> <a class="action" href="./finder.html?cmp=${model.id}">${t("选择其他型号对比", "Compare with another model")}</a>${estimateLink}<a href="#sources">${t("记录来源", "Sources")} ↓</a></p>
${highlights}<dl class="facts">${facts}</dl>${changes}${related}${architecture}${benchmarks}${prices}${sources}
<p class="muted">${t(`本条记录最近核对：${model.verified_at}。可访问的来源链接不代表其中每个字段已再次核实。`, `Record last reviewed on ${model.verified_at}. A working link alone does not confirm that every field has been rechecked.`)}</p>
${actions}<script type="application/ld+json">${JSON.stringify(breadcrumb).replaceAll("<", "\\u003c")}</script>`;
    const title = t(`${model.name} 发布时间、规格与发布价格｜模型编年史`, `${model.name} release date, specifications and launch prices | Model Chronicle`);
    writeFileSync(join(out, `${model.id}.html`), layout(title, description, url, body));
  }

  rmSync(out, { recursive: true, force: true }); // Only the generated model pages for this language.
  mkdirSync(out, { recursive: true });
  for (const model of models) page(model);
  const groups = VENDORS.map(vendor => ({
    vendor,
    models: models.filter(m => m.vendor === vendor).sort((a, b) => a.name.localeCompare(b.name, lang)),
  })).filter(g => g.models.length);
  const list = groups.map(g => `<section id="vendor-${g.vendor}"><h2><a href="./vendor-${g.vendor}.html">${escape(vendorName(g.vendor, en))}</a> <small>${g.models.length}</small></h2>
<ul class="index">${g.models.map(m => `<li>${modelLink(m)}<span>${m.dates.ga ? t("正式可用", "Generally available") : t("仅宣布", "Announcement only")} ${escape(releaseDate(m))}</span>${reviewNote(m)}</li>`).join("")}</ul></section>`).join("");
  const indexTitle = t("模型索引 | 模型编年史", "Model index | Model Chronicle");
  const intro = t(`浏览 ${models.length} 个已收录模型的独立资料页与来源。`, `Browse release dates, specifications and sources for ${models.length} models by vendor.`);
  const index = `<p class="eyebrow">DATA INDEX / ${models.length} MODELS</p><h1>${t("模型索引", "Model index")}</h1>
<p class="lead">${t("每个页面都保留宣布与正式可用日期、发布时价格和来源。缺失资料保持未核实。", "Each record lists announcement and general availability dates, launch prices and sources. Missing information is marked as unverified.")}</p>
<nav class="actions"><a class="action primary" href="./finder.html">${t("按需求找模型", "Find a model")}</a><a href="./coverage.html">${t("按厂商查看覆盖", "View coverage by vendor")}</a></nav>
<details class="vendor-jump"><summary>${t(`跳到厂商 · ${groups.length} 家`, `Jump to a vendor · ${groups.length} vendors`)}</summary><p class="actions">${groups.map(g => `<a href="#vendor-${g.vendor}">${escape(vendorName(g.vendor, en))}</a>`).join("")}</p></details>${list}`;
  writeFileSync(join(out, "index.html"), layout(indexTitle, intro, `${home}model/`, index));
  const latest = models.map(m => m.verified_at).filter(d => d.length === 10).sort().at(-1) ?? "";
  const { urls, labels } = buildDiscovery(models, out, layout, today, en);
  writeFileSync(join(root, "src/generated", t("languages.json", "languages.en.json")), JSON.stringify(labels));
  return [...urls, { url: home, date: latest }, { url: `${home}model/`, date: latest },
    ...models.map(m => ({ url: `${home}model/${m.id}.html`, date: m.verified_at }))];
}

const urls = [...buildPages(false), ...buildPages(true)];
writeFileSync(join(root, "public/model/site.css"), `*{box-sizing:border-box}body{margin:0;background:#0e0f11;color:#ecebe6;font:15px/1.7 -apple-system,BlinkMacSystemFont,"Noto Sans SC",sans-serif}a{color:#d4f53c}a:hover{color:#e9ff92}:focus-visible{outline:2px solid #d4f53c;outline-offset:3px}header,footer{padding:16px max(24px,calc((100vw - 1120px)/2));background:#141518;border-bottom:1px solid #26282d}header{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:20px;align-items:center}header a{text-decoration:none}header nav{display:flex;justify-content:flex-end;gap:18px;font-size:13px}.brand{color:#ecebe6;font:600 14px ui-monospace,monospace}.brand:first-letter{color:#d4f53c}main{max-width:1120px;margin:auto;padding:56px 24px 96px}.eyebrow{color:#858892;text-transform:uppercase;font:12px ui-monospace,monospace}h1{font-size:clamp(36px,6vw,64px);line-height:1.08;margin:12px 0 20px}h2{font-size:20px;margin:0 0 12px}.lead{font-size:17px;color:#b9bbc1;max-width:760px}.action{display:inline-block;padding:8px 14px;border:1px solid #d4f53c;border-radius:6px;text-decoration:none}.facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:1px;background:#26282d;border:1px solid #26282d;border-radius:10px;overflow:hidden;margin:38px 0 28px}.fact{background:#141518;padding:14px 16px}dt{font-size:12px;color:#9a9ca3}dd{margin:4px 0 0;font:500 15px ui-monospace,monospace}section{background:#141518;border:1px solid #26282d;border-radius:10px;padding:20px;margin-top:16px}section ul{padding-left:20px;margin:12px 0 0}section li{padding:8px 0;overflow-wrap:anywhere}section li span{display:block;color:#9a9ca3;font-size:12px}.muted{color:#9a9ca3;font-size:13px}.actions{display:flex;gap:12px;flex-wrap:wrap;align-items:center}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:14px}.card{display:flex;flex-direction:column;padding:22px;border:1px solid #33363c;border-radius:10px;background:#141518;text-decoration:none}.card span{color:#9a9ca3;font-size:13px;margin-top:8px}.form-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:18px;background:#141518;padding:22px;border:1px solid #33363c;border-radius:10px}.form-grid label{display:flex;flex-direction:column;gap:6px;font-size:13px}input,select,button,textarea{font:inherit;color:#ecebe6;background:#1b1c20;border:1px solid #555;border-radius:5px;padding:9px;max-width:100%}input[type=checkbox]{align-self:flex-start}button{cursor:pointer}button:disabled{opacity:.5;cursor:wait}textarea{width:100%;min-height:140px}.table-scroll{overflow:auto}table{border-collapse:collapse;width:100%;min-width:520px}th,td{padding:12px;border-bottom:1px solid #33363c;text-align:left}th{background:#141518}th:first-child{position:sticky;left:0;min-width:140px}.model-list{list-style:none;padding:0}.model-list li{padding:16px 0;border-bottom:1px solid #33363c}.model-list span{display:block;color:#9a9ca3;font-size:13px}.model-list p{margin:5px 0}output{font-size:32px;color:#d4f53c}header nav{flex-wrap:wrap}.index{columns:2;column-gap:32px}.index li{break-inside:avoid}.index li span{display:inline;margin-left:12px}small{font:12px ui-monospace,monospace;color:#858892}footer{border-top:1px solid #26282d;border-bottom:0;color:#9a9ca3;font-size:12px}@media(max-width:650px){header{padding:12px 16px}main{padding:32px 16px 64px}.index{columns:1}}
body{color-scheme:dark;overflow-wrap:anywhere}
details>summary{cursor:pointer;color:#c9ccd2;font-size:13px}
details[open]>summary{color:#e4f5a1}
details>p{color:#bdc0c7;font-size:14px}
.field-counts{display:grid;grid-template-columns:1fr 1fr;column-gap:32px;row-gap:20px;margin:24px 0 8px}
.field-counts>div{display:grid;grid-template-columns:1fr auto}
.field-counts dt{font-size:14px;color:#dbdde2}
.field-counts dd{display:contents;font:13px ui-monospace,monospace;color:#bbc0c9}
.field-counts meter{display:block;grid-column:1/-1;width:100%;height:14px;accent-color:#d4f53c}
.field-counts meter::-webkit-meter-bar{background:#2a2d33;border:0}
.field-counts meter::-webkit-meter-optimum-value{background:#c2df45}
.vendor-counts{font-variant-numeric:tabular-nums;font-size:14px}
.vendor-counts td,.vendor-counts th:not(:first-child){text-align:right;white-space:nowrap;padding:12px 8px}
.vendor-counts td:first-of-type{font-weight:700}
.vendor-counts small{display:block;margin-top:4px;color:#9a9ca3}
.vendor-counts a{text-decoration:none}
.vendor-counts a:hover{text-decoration:underline}
.vendor-counts th:first-child{max-width:190px}
.vendor-counts tbody tr:hover>*,.vendor-counts tbody tr:focus-within>*{background:#1b1d22}
@media(max-width:860px){
 .vendor-counts,.vendor-counts tbody{display:block;min-width:0}
 .vendor-counts thead{position:absolute;width:1px;height:1px;clip-path:inset(50%);overflow:hidden}
 .vendor-counts tr{display:grid;grid-template-columns:1fr 1fr;column-gap:14px;border-top:1px solid #34363e;padding:14px 0;row-gap:7px}
 .vendor-counts td,.vendor-counts th:first-child{padding:0;border:none;font-size:13px;display:flex;justify-content:space-between;align-items:center;column-gap:6px}
 .vendor-counts th:first-child{position:static;grid-column:1/-1;font-size:15px;max-width:none;padding:3px 0 8px}
 .vendor-counts small{flex-shrink:0;margin:0}
 .vendor-counts td:before{content:attr(data-label);font-weight:400;color:#a8abb4;font-size:12px}
 .vendor-counts td:last-child{justify-content:flex-end}
}
@media(max-width:650px){
 .field-counts{grid-template-columns:1fr;row-gap:12px}
 section{padding:16px}
 .cards{grid-template-columns:minmax(0,1fr)}
}

header nav{row-gap:6px}
header nav a{color:#bfc2c9}
header nav a:hover{color:#d4f53c}
header .brand{display:inline-flex;align-items:center;gap:7px;color:#eeefe9}
h1{text-wrap:balance}
.lead{text-wrap:pretty}
.action.primary{background:#d4f53c;color:#151610;font-weight:650}
.action.primary:hover{background:#e9ff92}
.action{font-size:14px}
.vendor-jump{margin-top:22px}
.vendor-jump summary{font-size:15px}
.vendor-jump p{column-gap:20px;font-size:14px}
#sources{scroll-margin-top:16px}
button,input,select{accent-color:#d4f53c}
.form-grid label{min-width:0;color:#c7cad0}
.form-grid button{padding:7px 12px}
.form-grid button:not(:disabled):hover,.card:hover,.pick:hover{border-color:#d4f53c}
button:disabled{cursor:not-allowed}
.form-grid input:not([type=checkbox]),.form-grid select{width:100%;min-width:0}
.form-grid select{overflow:hidden;text-overflow:ellipsis}
#finder .finder-more,#finder>.actions,#finder .finder-checks{grid-column:1/-1}
.finder-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:14px;margin-top:14px}
.finder-more{border-block:1px solid #30323a;padding-block:12px;font-size:14px}
.finder-more summary{cursor:pointer}
#finder-count{color:#d4f53c}
#calculator.compare-cost{grid-template-columns:repeat(3,minmax(0,1fr))}
#calculator.compare-cost+section>h2{display:none}
#calculator.compare-cost+section output{font-size:clamp(20px,3vw,28px)}
@media(max-width:640px){#calculator.compare-cost{grid-template-columns:repeat(2,minmax(0,1fr));padding:12px;gap:10px}#calculator.compare-cost label:last-child{grid-column:1/-1}#calculator.compare-cost label{font-size:12px}#calculator.compare-cost input{font-size:16px}}
#price-comparison article{display:grid;grid-template-columns:minmax(120px,1fr) repeat(2,minmax(0,1.15fr));gap:14px;padding:20px 0;border-bottom:1px solid #30333a}
#price-comparison h3{margin:0;font-size:17px;overflow-wrap:anywhere}
#price-comparison h3 a{color:inherit}
#price-comparison article>div{display:flex;flex-direction:column;align-items:flex-start;gap:4px;min-width:0;overflow-wrap:anywhere}
#price-comparison small,#price-comparison span{font-size:13px;color:#a8acb4}
#price-comparison div a:first-of-type{font-size:clamp(16px,2.1vw,23px);font-weight:600;font-variant-numeric:tabular-nums;line-height:1.4;text-decoration:none}
#price-comparison div a:hover{text-decoration:underline}
#price-comparison div a:nth-of-type(2){font-size:13px;color:#c7cad0}
#price-comparison p{grid-column:1/-1;margin:0;color:#ffd385;font-size:13px}
#price-selection{padding:4px;font-size:14px}
@media(max-width:680px){#price-comparison article{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}#price-comparison h3{grid-column:1/-1}}

#finder .finder-checks{display:flex;flex-wrap:wrap;gap:10px 18px}
#finder .finder-checks label{flex-direction:row;align-items:center;cursor:pointer}
#finder .finder-checks input{align-self:center;width:16px;height:16px;margin:2px}
#finder-status{font-size:14px;color:#b6bac4}
#shortlist:not([hidden]){position:sticky;top:0;z-index:2;display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;padding:12px 14px;border:1px solid #36383f;background:#18191d;border-radius:8px;font-size:13px}
#picked{display:flex;gap:6px;align-items:center;flex-wrap:wrap;flex:1 1 55%;color:#c7cad0}
#picked button,#clear-picks,.pick{font-size:12px;padding:5px 10px;border-color:#3b3d43}
#picked button:hover,#clear-picks:hover{border-color:#d4f53c}
#compare-selection{color:#111315;background:#d4f53c;text-decoration:none;font-weight:600;border-radius:6px;padding:6px 10px}
#finder-results li{padding:20px 2px}
#finder-results li[hidden]{display:none}
#finder-results .actions{row-gap:6px;margin-bottom:5px}
#finder-results .actions a{text-decoration:none}
#finder-results .actions a:first-child{font-size:18px;font-weight:600;color:#f3f3f0}
#finder-results .actions a:not(:first-child){font-size:13px;color:#c0d693}
#finder-results .actions a:hover{color:#d4f53c;text-decoration:underline}
#finder-results li p{font-size:14px;color:#b6bac4}
#finder-results .finder-specs{color:#dadce0;margin-top:4px}
.pick{margin-left:auto}
.pick[aria-pressed=true]{background:#d4f53c;color:#141518}
#finder-link{width:100%}
#copy-selection{border-color:#97ad35;color:#d4f53c}
@media(max-width:650px){
  h1{font-size:32px}.lead{font-size:15px}
  .form-grid{padding:15px;gap:12px;grid-template-columns:minmax(0,1fr)}
  .form-grid .actions{gap:7px}.form-grid button{font-size:13px}
  #shortlist:not([hidden]){gap:7px;padding:10px}
  #picked{flex-basis:100%}
  #finder-results .actions a:first-child{flex-basis:100%}
  .facts{grid-template-columns:minmax(0,1fr)}
  .actions button{min-height:36px}
}
header nav a,header .brand{white-space:nowrap}
.language-switch{display:inline-flex;align-items:center;justify-content:center;min-height:36px;min-width:64px;padding:4px 12px;border:1px solid #535b35;border-radius:6px;color:#d4f53c;font-size:13px;font-weight:600}
.language-switch:hover{border-color:#d4f53c;background:#272c18}
.fact.languages{grid-column:1/-1}
@media(min-width:651px){
  main>.facts{grid-template-columns:repeat(2,minmax(0,1fr))}
  main>.facts .fact:has(+.languages){grid-column:span 2}
}
@media(min-width:940px){main>.facts{grid-template-columns:repeat(4,minmax(0,1fr))}}
.languages dd{line-height:1.6;font-family:inherit}
.review,#finder-results li .review,.source-notice{color:#ffd385}
.source-notice{display:block;font-size:.9rem;margin-top:.2em}
main>.review{padding:12px 16px;background:#242017;border-left:3px solid #e5b462;border-radius:4px}
.index .review{margin:4px 0 0;font-size:13px}
@media(max-width:860px){
  header{grid-template-columns:minmax(0,1fr) auto;gap:8px}
  header nav{grid-row:2;grid-column:1/-1;justify-content:space-between}
}
@media(max-width:650px){
  header nav{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:2px 8px}
  header nav a{display:flex;align-items:center;min-height:36px;white-space:normal;padding:5px 0}
  header nav a:nth-child(3n+2){justify-content:center}
  header nav a:nth-child(3n){justify-content:flex-end}
  .language-switch{min-height:40px}
}
`);

// Partial verification dates cannot be expanded into an invented calendar day.
const lastmod = (date: string) => /^\d{4}-\d{2}-\d{2}$/.test(date) ? `<lastmod>${date}</lastmod>` : "";
writeFileSync(join(root, "public/sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(({ url, date }) => `  <url><loc>${escape(url)}</loc>${lastmod(date)}</url>`).join("\n")}\n</urlset>\n`);
writeFileSync(join(root, "public/robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${base}sitemap.xml\n`);
console.log(`已生成中英文模型页面，sitemap.xml 共收录 ${urls.length} 个网址`);
