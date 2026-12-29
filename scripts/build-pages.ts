import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import type { Model } from "../src/lib/schema";
import { VENDORS } from "../src/lib/constants";
import { siteUrl, escapeHtml as escape, socialMeta, repositoryUrl } from "./site-config";
import { catalogPath, datasetDate } from "./dataset-manifest";

import { buildDiscovery, generationTable, modelLink, vendorName } from "./build-discovery";
import { releaseDate, gapBetween, formatGap } from "../src/lib/intervals";

const root = join(import.meta.dirname, "..");
const models = JSON.parse(readFileSync(join(root, "src/generated/models.json"), "utf8")) as Model[];
const modelById = new Map<string, Model>();
const successorsById = new Map<string, Model[]>();
for (const model of models) {
  modelById.set(model.id, model);
  if (model.predecessor == null) continue;
  const successors = successorsById.get(model.predecessor);
  if (successors) successors.push(model);
  else successorsById.set(model.predecessor, [model]);
}
const out = join(root, "public/model");
const base = siteUrl();
const dataset = catalogPath();
const assetVersion = createHash("sha256").update(readFileSync(import.meta.filename)).update(readFileSync(join(root, "public/graph-v2/catalog-tools.js"))).update(readFileSync(join(root, "public/graph-v2/catalog-page.js"))).digest("hex").slice(0, 12);
const show = (value: unknown) => value === null || value === undefined ? "未核实" : escape(value);
const fact = (label: string, value: unknown) => `<div class="fact"><dt>${escape(label)}</dt><dd>${show(value)}</dd></div>`;
const sourceLink = (url: string, label = url) => `<a href="${escape(url)}" rel="noopener noreferrer" target="_blank">${escape(label)}</a>`;

function layout(title: string, description: string, canonical: string, body: string) {
  return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="icon" type="image/svg+xml" href="../icon.svg">
<title>${escape(title)}</title><meta name="description" content="${escape(description)}"><link rel="canonical" href="${escape(canonical)}">${socialMeta(title, description, canonical)}<link rel="stylesheet" href="./site.css?v=${assetVersion}"><link rel="alternate" type="application/rss+xml" title="模型发布" href="../releases.xml"><link rel="alternate" type="application/rss+xml" title="记录复核" href="../updates.xml"><script defer src="../graph-v2/catalog-tools.js?v=${assetVersion}"></script><script defer src="../graph-v2/catalog-page.js?v=${assetVersion}" data-dataset="../${dataset}"></script></head>
<body><header><a class="brand" href="../"><img src="../icon.svg" width="22" height="22" alt=""> <span>model-chronicle</span></a><nav><a href="./finder.html">找模型</a><a href="./recent.html">近期发布</a><a href="./explore.html">资料与工具</a><a href="./coverage.html">收录与复核</a><a href="./">模型索引</a><a href="../">交互时间轴</a></nav></header><main>${body}</main><footer>模型编年史 · 只展示已有来源的数据；未核实不等于零。 <a href="../dataset/models.csv">下载 CSV</a> · <a href="../dataset/LICENSE.md">数据许可</a></footer></body></html>`;
}

const archLabel: Record<string, string> = {
  type: "架构类型", total: "总参数 / B", active: "激活参数 / B", layers: "层数", d: "隐藏维度",
  heads: "注意力头", kv: "KV 头", attn: "注意力机制", tokens: "训练量 / 万亿 token", ctxTrain: "训练上下文 / token",
  vocab: "词表大小", vision: "视觉融合", interleave: "交错结构", mtp: "多 token 预测",
  experts: "路由专家", shared: "共享专家", topk: "每个 token 选用专家",
};

function page(model: Model) {
  const url = `${base}model/${model.id}.html`;
  const published = model.dates.ga ?? model.dates.announced;
  const description = `${model.name}：${model.dates.ga ? "正式可用" : "仅有宣布日期"} ${published}。${model.specs.context_window != null ? `上下文 ${model.specs.context_window.toLocaleString("en-US")} token。` : ""}${model.highlights[0] || "查看已核实的规格、发布价、基准与来源。"}`;
  const { input_per_mtok: input, output_per_mtok: output } = model.specs.pricing;
  const quote = (value: number | null) => value == null ? "未核实" : `$${value}`;
  const price = input != null || output != null ? `输入 ${quote(input)} / 输出 ${quote(output)}，美元 / 百万文本 token` : null;
  const estimate = input != null && output != null ? "launch" : model.price_history?.at(-1)?.observed_at;
  const estimateLink = estimate ? `<a class="action" href="./calculator.html?model=${model.id}&amp;price=${estimate}">${estimate === "launch" ? "按发布价试算" : "按历史价试算"}</a>` : "";
  const facts = [
    fact("厂商", vendorName(model.vendor)), fact("产品线 / 档位", `${model.family} / ${model.tier}`),
    fact("宣布", model.dates.announced), fact("正式可用", model.dates.ga),
    fact("API 弃用公告", model.dates.deprecated), fact("API 下线", model.dates.retired),
    fact("输入模态", model.specs.modalities_in.join(" / ") || null),
    fact("输出模态", model.specs.modalities_out.join(" / ") || null),
    fact("知识截止", model.specs.knowledge_cutoff),
    fact("开放权重", model.open_weights ? "是" : "否"), fact("推理模式", model.reasoning == null ? null : model.reasoning ? "支持" : "不支持"),
    fact("上下文窗口", model.specs.context_window === null ? null : `${model.specs.context_window.toLocaleString()} token`),
    fact("最大输出", model.specs.max_output === null ? null : `${model.specs.max_output.toLocaleString()} token`),
    fact("参数量", model.specs.params_b === null ? null : `${model.specs.params_b}B`),
    fact("发布时标准 API 价格", price),
  ].join("");
  const architecture = model.arch
    ? `<section><h2>架构资料</h2><p>${sourceLink(model.arch.source, "架构来源")}</p><dl class="facts">${Object.entries(model.arch).filter(([key]) => key !== "source").map(([key, value]) => fact(archLabel[key] || key, typeof value === "boolean" ? value ? "是" : "否" : value)).join("")}</dl></section>`
    : "";
  const benchmarks = model.benchmarks.length
    ? `<section><h2>基准观测</h2><p class="muted">同名评测可能来自不同版本或不同设置。只在同一对照组内比较，分数不一定来自首发版。</p><ul>${model.benchmarks.map(b => {
      const e = b.evaluation;
      const details = [b.model_snapshot && `实测版本 ${b.model_snapshot}`, e?.benchmark_version, e?.tools == null ? null : e.tools ? "使用工具" : "不用工具", e?.reasoning_effort, e?.harness].filter(Boolean);
      return `<li><strong>${escape(b.name)} · ${escape(b.score)}%</strong><span>${sourceLink(b.source, b.reported_by === "vendor" ? "厂商来源" : "第三方来源")} · ${b.comparison_group ? escape(b.comparison_group) : "未归入同条件组"}</span>${details.length ? `<details><summary>查看评测条件</summary><p>${escape(details.join(" · "))}</p></details>` : ""}</li>`;
    }).join("")}</ul></section>`
    : "";
  const prices = model.price_history?.length
    ? `<section><h2>有来源的价格观测</h2><p class="muted">观测日期不等于价格生效日；最后一条也不代表今天仍按该价格计费。</p><ul>${model.price_history.map((p) => `<li><strong>${escape(p.observed_at)} · 输入 $${escape(p.input_per_mtok)} / 输出 $${escape(p.output_per_mtok)}</strong><span>${sourceLink(p.source, "来源")}${p.note ? ` · ${escape(p.note)}` : ""}</span></li>`).join("")}</ul></section>`
    : "";
  const sources = `<section id="sources"><h2>记录来源</h2><ul>${model.sources.map((url) => `<li>${sourceLink(url)}</li>`).join("")}</ul></section>`;
  const previous = model.predecessor == null ? undefined : modelById.get(model.predecessor);
  const next = successorsById.get(model.id) ?? [];
  const siblings = models.filter(m => m.vendor === model.vendor && m.family === model.family && m.generation === model.generation && m.id !== model.id);
  const highlights = model.highlights.length ? `<section><h2>这一代的关键变化</h2><ul>${model.highlights.map(h => `<li>${escape(h)}</li>`).join("")}</ul></section>` : "";
  const changes = previous ? `<section><h2>与 ${escape(previous.name)} 相比</h2><p>发布间隔 ${formatGap(gapBetween(releaseDate(previous), releaseDate(model)))}；日期按 GA 优先。规格变化不直接代表性能提升。</p>${generationTable([previous, model])}<p><a href="../#/compare?cmp=${previous.id},${model.id}">打开交互对比</a></p></section>` : "";
  const related = `<section><h2>版本关系与同系列型号</h2><p>前代：${previous ? modelLink(previous) : "尚无记录"}</p><p>后继：${next.map(modelLink).join("、") || "尚无记录"}</p>${siblings.length ? `<p>同版本其他型号：${siblings.map(modelLink).join("、")}</p>` : ""}<p><a href="./family-${model.vendor}-${model.family}.html">查看系列演进</a> · <a href="./vendor-${model.vendor}.html">${escape(vendorName(model.vendor))} 全部收录</a></p><p class="muted">历史后继不等于官方迁移建议。迁移前请核对厂商公告。</p></section>`;
  const citation = `${model.name} — 模型编年史。记录核对：${model.verified_at}。${url}\n来源：${model.sources.join("\n")}\n数据许可：CC BY 4.0；整理：Model Chronicle（majiayu000）。`;
  const issue = new URL(`${repositoryUrl}/issues/new`);
  issue.searchParams.set("title", `数据纠错：${model.name}`);
  issue.searchParams.set("body", `型号：${model.id}\n页面：${url}\n\n需要修正的字段：\n建议值：\n官方依据链接与说明：\n`);
  const actions = `<section><h2>引用或纠正这条记录</h2><p class="actions"><button type="button" data-copy-citation>复制引用</button><a href="${escape(issue.href)}" target="_blank" rel="noopener noreferrer">报告数据问题</a><a href="./calculator.html?model=${model.id}">费用试算</a></p><textarea readonly aria-label="可复制的引用" id="citation">${escape(citation)}</textarea><p role="status" id="copy-status"></p></section>`;
  const breadcrumb = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "模型资料", item: `${base}model/explore.html` }, { "@type": "ListItem", position: 2, name: vendorName(model.vendor), item: `${base}model/vendor-${model.vendor}.html` }, { "@type": "ListItem", position: 3, name: model.name, item: url }] };
  const body = `<nav aria-label="面包屑"><a href="./explore.html">模型资料</a> / <a href="./vendor-${model.vendor}.html">${escape(vendorName(model.vendor))}</a> / ${escape(model.name)}</nav><h1>${escape(model.name)}</h1><p class="lead">${model.dates.ga ? "正式可用" : "仅有宣布日期"} · ${escape(published)} · ${model.open_weights ? "开放权重" : "未确认开放权重"} · ${escape(model.specs.modalities_in.join(" / "))} 输入</p><p class="actions"><a class="action primary" href="../#/detail/${model.id}">在交互图中打开 ↗</a> <a class="action" href="./finder.html?cmp=${model.id}">选择其他型号对比</a>${estimateLink}<a href="#sources">记录来源 ↓</a></p>${highlights}<dl class="facts">${facts}</dl>${changes}${related}${architecture}${benchmarks}${prices}${sources}<p class="muted">本条记录最近核对：${escape(model.verified_at)}。可访问的来源链接不代表其中每个字段已再次核实。</p>${actions}<script type="application/ld+json">${JSON.stringify(breadcrumb).replaceAll("<", "\\u003c")}</script>`;
  writeFileSync(join(out, `${model.id}.html`), layout(`${model.name} 发布时间、规格与发布价格｜模型编年史`, description, url, body));
}

rmSync(out, { recursive: true, force: true }); // This directory contains generated pages only.
mkdirSync(out, { recursive: true });
for (const model of models) page(model);
const groups = VENDORS.map((vendor) => ({ vendor, models: models.filter((m) => m.vendor === vendor).sort((a, b) => a.name.localeCompare(b.name)) })).filter((g) => g.models.length);
const list = groups.map((g) => `<section id="vendor-${g.vendor}"><h2><a href="./vendor-${g.vendor}.html">${escape(vendorName(g.vendor))}</a> <small>${g.models.length}</small></h2><ul class="index">${g.models.map((m) => `<li><a href="./${m.id}.html">${escape(m.name)}</a><span>${m.dates.ga ? "正式可用" : "仅宣布"} ${escape(m.dates.ga ?? m.dates.announced)}</span></li>`).join("")}</ul></section>`).join("");
writeFileSync(join(out, "index.html"), layout("模型索引 | 模型编年史", `浏览 ${models.length} 个已收录模型的独立资料页与来源。`, `${base}model/`, `<p class="eyebrow">DATA INDEX / ${models.length} MODELS</p><h1>模型索引</h1><p class="lead">每个页面都保留宣布与正式可用日期、发布时价格和来源。缺失资料保持未核实。</p><nav class="actions"><a class="action primary" href="./finder.html">按需求找模型</a><a href="./coverage.html">按厂商查看覆盖</a></nav><details class="vendor-jump"><summary>跳到厂商 · ${groups.length} 家</summary><p class="actions">${groups.map(g => `<a href="#vendor-${g.vendor}">${escape(vendorName(g.vendor))}</a>`).join("")}</p></details>${list}`));
writeFileSync(join(out, "site.css"), `*{box-sizing:border-box}body{margin:0;background:#0e0f11;color:#ecebe6;font:15px/1.7 -apple-system,BlinkMacSystemFont,"Noto Sans SC",sans-serif}a{color:#d4f53c}a:hover{color:#e9ff92}:focus-visible{outline:2px solid #d4f53c;outline-offset:3px}header,footer{padding:16px max(24px,calc((100vw - 1120px)/2));background:#141518;border-bottom:1px solid #26282d}header{display:flex;justify-content:space-between;gap:20px;align-items:center}header a{text-decoration:none}header nav{display:flex;gap:18px;font-size:13px}.brand{color:#ecebe6;font:600 14px ui-monospace,monospace}.brand:first-letter{color:#d4f53c}main{max-width:1120px;margin:auto;padding:56px 24px 96px}.eyebrow{color:#858892;text-transform:uppercase;font:12px ui-monospace,monospace}h1{font-size:clamp(36px,6vw,64px);line-height:1.08;margin:12px 0 20px}h2{font-size:20px;margin:0 0 12px}.lead{font-size:17px;color:#b9bbc1;max-width:760px}.action{display:inline-block;padding:8px 14px;border:1px solid #d4f53c;border-radius:6px;text-decoration:none}.facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:1px;background:#26282d;border:1px solid #26282d;border-radius:10px;overflow:hidden;margin:38px 0 28px}.fact{background:#141518;padding:14px 16px}dt{font-size:12px;color:#9a9ca3}dd{margin:4px 0 0;font:500 15px ui-monospace,monospace}section{background:#141518;border:1px solid #26282d;border-radius:10px;padding:20px;margin-top:16px}section ul{padding-left:20px;margin:12px 0 0}section li{padding:8px 0;overflow-wrap:anywhere}section li span{display:block;color:#9a9ca3;font-size:12px}.muted{color:#9a9ca3;font-size:13px}.actions{display:flex;gap:12px;flex-wrap:wrap;align-items:center}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:14px}.card{display:flex;flex-direction:column;padding:22px;border:1px solid #33363c;border-radius:10px;background:#141518;text-decoration:none}.card span{color:#9a9ca3;font-size:13px;margin-top:8px}.form-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:18px;background:#141518;padding:22px;border:1px solid #33363c;border-radius:10px}.form-grid label{display:flex;flex-direction:column;gap:6px;font-size:13px}input,select,button,textarea{font:inherit;color:#ecebe6;background:#1b1c20;border:1px solid #555;border-radius:5px;padding:9px;max-width:100%}input[type=checkbox]{align-self:flex-start}button{cursor:pointer}button:disabled{opacity:.5;cursor:wait}textarea{width:100%;min-height:140px}.table-scroll{overflow:auto}table{border-collapse:collapse;width:100%;min-width:520px}th,td{padding:12px;border-bottom:1px solid #33363c;text-align:left}th{background:#141518}th:first-child{position:sticky;left:0;min-width:140px}.model-list{list-style:none;padding:0}.model-list li{padding:16px 0;border-bottom:1px solid #33363c}.model-list span{display:block;color:#9a9ca3;font-size:13px}.model-list p{margin:5px 0}output{font-size:32px;color:#d4f53c}header nav{flex-wrap:wrap}.index{columns:2;column-gap:32px}.index li{break-inside:avoid}.index li span{display:inline;margin-left:12px}small{font:12px ui-monospace,monospace;color:#858892}footer{border-top:1px solid #26282d;border-bottom:0;color:#9a9ca3;font-size:12px}@media(max-width:650px){header{padding:12px 16px;flex-wrap:wrap}main{padding:32px 16px 64px}.index{columns:1}}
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
  header{gap:10px}header nav{display:grid;grid-template-columns:repeat(3,1fr);width:100%;gap:2px 8px;font-size:13px}header nav a{padding:5px 0}
  h1{font-size:32px}.lead{font-size:15px}
  .form-grid{padding:15px;gap:12px;grid-template-columns:minmax(0,1fr)}
  .form-grid .actions{gap:7px}.form-grid button{font-size:13px}
  #shortlist:not([hidden]){gap:7px;padding:10px}
  #picked{flex-basis:100%}
  #finder-results .actions a:first-child{flex-basis:100%}
  .facts{grid-template-columns:minmax(0,1fr)}
  .actions button{min-height:36px}
}
`);
// Partial verification dates cannot be expanded into an invented calendar day.
const lastmod = (date: string) => /^\d{4}-\d{2}-\d{2}$/.test(date) ? `<lastmod>${date}</lastmod>` : "";
const latest = models.map(m => m.verified_at).filter(d => d.length === 10).sort().at(-1) ?? "";
const discoveryUrls = buildDiscovery(models, out, layout, datasetDate());
const urls = [...discoveryUrls, { url: base, date: latest }, { url: `${base}model/`, date: latest }, ...models.map(m => ({ url: `${base}model/${m.id}.html`, date: m.verified_at }))];
writeFileSync(join(root, "public/sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(({ url, date }) => `  <url><loc>${escape(url)}</loc>${lastmod(date)}</url>`).join("\n")}\n</urlset>\n`);
writeFileSync(join(root, "public/robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${base}sitemap.xml\n`);
console.log(`已生成 ${models.length} 个独立模型页面、模型索引和 sitemap.xml`);
