import { defineConfig } from "vite";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { englishHome } from "./scripts/english-home.ts";
import { siteUrl, escapeHtml, socialMeta, languageLinks } from "./scripts/site-config.ts";
import { catalogPath } from "./scripts/dataset-manifest.ts";

// Keep the exported runtime modules from mixing versions in a returning visitor's cache.
const runtimeHash = createHash("sha256");
for (const directory of ["./public/graph-v2/", "./public/graph-v2/vendor/"]) {
  for (const file of readdirSync(new URL(directory, import.meta.url)).filter(name => name.endsWith(".js")).sort()) {
    runtimeHash.update(file).update(readFileSync(new URL(directory + file, import.meta.url)));
  }
}
const runtimeVersion = runtimeHash.digest("hex").slice(0, 16);

export default defineConfig({
  base: "./",
  build: { rolldownOptions: { input: ["index.html", "en/index.html"] } },
  define: { __CHRONICLE_RUNTIME_VERSION__: JSON.stringify(runtimeVersion) },
  plugins: [{
    name: "bilingual-template",
    transformIndexHtml: {
      order: "pre",
      handler(html, ctx) {
        const en = ctx.filename.endsWith("/en/index.html");
        const template = en ? englishHome(readFileSync(new URL("./index.html", import.meta.url), "utf8")) : html;
        const other = en ? "zh-CN" : "en";
        const link = `<a data-language-switch="${other}" lang="${other}" hreflang="${other}" href="${en ? "../" : "./en/"}" class="language-switch">${en ? "中文" : "English"}</a>`;
        return template.replace('<html lang="zh-CN">', `<html lang="${en ? "en" : "zh-CN"}">`).replace("<!-- LANGUAGE_SWITCH -->", link);
      },
    },
  }, {
    name: "site-metadata",
    transformIndexHtml(html, ctx) {
      const en = ctx.filename.endsWith("/en/index.html");
      const url = siteUrl() + (en ? "en/" : "");
      const title = en ? "Model Chronicle | AI Model Releases, Specs and Launch Prices" : "模型编年史｜大模型发布时间线、规格与发布价格";
      const dataset = {
        "@context": "https://schema.org", "@type": "Dataset", name: en ? "Model Chronicle" : "模型编年史",
        inLanguage: en ? "en" : "zh-CN",
        description: en
          ? "AI model release dates, specifications, launch prices and benchmark results with sources. Missing values are unknown."
          : "带来源的大模型发布时间、规格、发布价与基准观测数据集。缺失字段不代表零。",
        url, creator: { "@type": "Organization", name: "Model Chronicle (majiayu000)" },
        license: "https://creativecommons.org/licenses/by/4.0/",
        distribution: [
          { "@type": "DataDownload", encodingFormat: "application/json", contentUrl: `${url}dataset/models.json` },
          { "@type": "DataDownload", encodingFormat: "text/csv", contentUrl: `${url}dataset/models.csv` },
        ],
      };
      const labels = readFileSync(new URL(en ? "./src/generated/languages.en.json" : "./src/generated/languages.json", import.meta.url), "utf8");
      return html.replace("<!-- SITE_METADATA -->", `<link id="catalog-data" rel="preload" as="fetch" href="./${catalogPath(en)}" crossorigin="anonymous">
<link rel="canonical" href="${escapeHtml(url)}">
${languageLinks()}
<link rel="alternate" type="application/rss+xml" title="${en ? "Model releases" : "模型发布"}" href="${escapeHtml(url)}releases.xml">
<link rel="alternate" type="application/rss+xml" title="${en ? "Record reviews" : "记录复核"}" href="${escapeHtml(url)}updates.xml">
${socialMeta(title, dataset.description, url, en)}
<script type="application/json" id="language-names">${labels.replaceAll("<", "\\u003c")}</script>
<script type="application/ld+json">${JSON.stringify(dataset).replaceAll("<", "\\u003c")}</script>
<script defer src="${en ? "../" : "./"}graph-v2/locale.js?v=${runtimeVersion}"></script>`);
    },
  }],
});
