import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { catalogPath } from "../scripts/dataset-manifest";
import { limitedSources, sourceNotice } from "../src/lib/source-notice";
import { escapeHtml, siteUrl } from "../scripts/site-config";
import type { Model } from "../src/lib/schema";

const root = join(import.meta.dirname, "..");
const data = JSON.parse(readFileSync(join(root, "src/generated/models.json"), "utf8")) as Model[];
const modelDir = join(root, "public/model");

describe("static model pages", () => {
  it("generates one crawlable HTML page and index link for each validated model", () => {
    const index = readFileSync(join(modelDir, "index.html"), "utf8");
    const sitemap = readFileSync(join(root, "public/sitemap.xml"), "utf8");
    for (const model of data) expect(index).toContain(`href="./${model.id}.html"`);
    for (const model of data) expect(sitemap).toContain(`<loc>${siteUrl()}model/${model.id}.html</loc><lastmod>${model.verified_at}</lastmod>`);
    for (const model of data) expect(existsSync(join(modelDir, `${model.id}.html`))).toBe(true);
    expect(readFileSync(join(root, "public/dataset/LICENSE.md"), "utf8")).toContain("CC BY 4.0");
  });

  it("publishes the same model and topic URLs in both languages with reciprocal metadata", () => {
    const englishDir = join(root, "public/en/model");
    const filenames = (dir: string) => readdirSync(dir).filter(file => file.endsWith(".html")).sort();
    const files = filenames(modelDir);
    expect(filenames(englishDir)).toEqual(files);
    const sitemap = readFileSync(join(root, "public/sitemap.xml"), "utf8");
    const urls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]);
    const base = siteUrl();
    const paths = ["", ...files.map(name => name === "index.html" ? "model/" : "model/" + name)];
    expect(urls.sort()).toEqual(paths.flatMap(path => [base + path, base + "en/" + path]).sort());
    for (const file of ["index.html", "gpt-4o.html", "finder.html", "vendor-openai.html", "family-anthropic-sonnet.html"]) {
      const path = file === "index.html" ? "model/" : "model/" + file;
      for (const en of [false, true]) {
        const html = readFileSync(join(en ? englishDir : modelDir, file), "utf8");
        const canonical = base + (en ? "en/" : "") + path;
        const alternate = base + (en ? "" : "en/") + path;
        expect(html).toContain(`<html lang="${en ? "en" : "zh-CN"}">`);
        expect(html).toContain(`<link rel="canonical" href="${canonical}">`);
        expect(html).toContain(`<meta property="og:url" content="${canonical}">`);
        expect(html).toContain(`<link rel="alternate" hreflang="zh-CN" href="${base}${path}">`);
        expect(html).toContain(`<link rel="alternate" hreflang="en" href="${base}en/${path}">`);
        expect(html).toContain(`<link rel="alternate" hreflang="x-default" href="${base}${path}">`);
        const href = html.match(/<a [^>]*data-language-switch[^>]*href="([^"]+)"/)![1];
        expect(new URL(href, canonical).href).toBe(alternate);
        expect(html.match(/graph-v2\/locale\.js\?/g)).toHaveLength(1);
        expect(html).toContain(`src="${en ? "../../" : "../"}graph-v2/catalog-page.js?`);
        expect(html).toContain(`data-dataset="../${catalogPath(en)}"`);
        expect(html).toContain('href="../dataset/LICENSE.md"');
        expect(html).toContain('href="../dataset/models.csv"');
        expect(html).toContain('href="../releases.xml"');
        expect(html).toContain('href="../updates.xml"');
      }
    }
  });

  it("uses the English catalog, URLs and citation text on English records", () => {
    const english = JSON.parse(readFileSync(join(root, "src/generated/models.en.json"), "utf8")) as Model[];
    const page = (id: string) => readFileSync(join(root, "public/en/model", id + ".html"), "utf8");
    const index = page("index");
    const links = new Set([...index.matchAll(/href="\.\/([^"]+)\.html"/g)].map(m => m[1]));
    expect(english.map(m => m.id).sort()).toEqual(data.map(m => m.id).sort());
    expect(english.filter(m => !links.has(m.id))).toEqual([]);
    const record = english.find(m => m.predecessor && m.highlights.length)!;
    const html = page(record.id);
    expect(html).toContain(`<h1>${escapeHtml(record.name)}</h1>`);
    expect(html).toContain(`<li>${escapeHtml(record.highlights[0])}</li>`);
    expect(html).toContain(`href="./${record.predecessor}.html"`);
    expect(html).toContain(`href="../#/detail/${record.id}"`);
    expect(html).toContain(`href="../#/compare?cmp=${record.predecessor},${record.id}"`);
    expect(html).toContain(`"item":"${siteUrl()}en/model/vendor-${record.vendor}.html"`);
    expect(html).toContain(`Record reviewed on ${record.verified_at}. ${siteUrl()}en/model/${record.id}.html`);
    expect(html).toContain("Copy citation");
    expect(page("claude-mythos-preview")).toContain("General availability</dt><dd>Unverified");
    expect(page("gpt-4o")).toContain("https://openai.com/index/api-prompt-caching/");
    expect(page("gpt-4-1")).toContain("Tested snapshot openai/gpt-4.1-2025-04-14");
    expect(page("trinity-large-thinking")).toContain("Input Unverified / output $0.9");
  });

  it("keeps review notes, language evidence and unverified fields visible in both languages", () => {
    for (const en of [false, true]) {
      const dir = join(root, "public", en ? "en" : "", "model");
      const index = readFileSync(join(dir, "index.html"), "utf8");
      // Check against the labels visitors select. ICU versions differ between the
      // Bun page builder and Node, e.g. Tagalog and Filipino can be collapsed.
      const coverage = readFileSync(join(dir, "coverage.html"), "utf8");
      const finder = readFileSync(join(dir, "finder.html"), "utf8");
      const options = finder.split('name="language"')[1].split("</select>")[0];
      const names = new Map([...options.matchAll(/<option value="([a-z]+)">([^<]+)<\/option>/g)].map(([, code, label]) => [code, label]));
      expect(new Set(names.values()).size).toBe(names.size);
      const labels = JSON.parse(readFileSync(join(root, "src/generated", en ? "languages.en.json" : "languages.json"), "utf8"));
      expect(labels).toEqual(Object.fromEntries(names));
      for (const [code, label] of names) expect(label).not.toBe(code);
      expect(names.get("tl")).toBe(en ? "Tagalog" : "他加禄语");
      expect(names.get("fil")).toBe(en ? "Filipino" : "菲律宾语");
      const unknown = en ? "Unverified" : "未核实";
      for (const m of data) {
        const notices = m.sources.map(url => sourceNotice(url, en)).filter(Boolean);
        if (!m.review && !m.languages && m.open_weights != null && m.specs.modalities_in.length && m.specs.modalities_out.length && !notices.length) continue;
        const html = readFileSync(join(dir, m.id + ".html"), "utf8");
        if (m.review) {
          const note = escapeHtml(en ? m.review.en : m.review.zh);
          expect(coverage).toContain(note);
          expect(index).toContain(note);
          expect(html).toContain(note);
        }
        if (m.languages) {
          const list = m.languages.codes.map(code => names.get(code)).join(en ? ", " : "、");
          expect(html).toContain(`<dd>${list}</dd>`);
          expect(html).toContain(`href="${escapeHtml(m.languages.source)}" rel="noopener noreferrer" target="_blank">${en ? "Language source" : "语言来源"}</a>`);
        }
        if (m.open_weights == null) expect(html).toContain(`${en ? "Open weights" : "开放权重"}</dt><dd>${unknown}`);
        if (!m.specs.modalities_in.length) expect(html).toContain(`${en ? "Input modalities" : "输入模态"}</dt><dd>${unknown}`);
        if (!m.specs.modalities_out.length) expect(html).toContain(`${en ? "Output modalities" : "输出模态"}</dt><dd>${unknown}`);
        if (m.sources.some(url => limitedSources.has(url))) {
          expect(coverage).toContain(`href="./${m.id}.html#sources"`);
          expect(m.sources.some(url => !limitedSources.has(url) && sourceNotice(url, en))).toBe(true);
        }
        for (const notice of notices) expect(html).toContain(`<span class="source-notice">${escapeHtml(notice)}</span>`);
      }
    }
  });

  it("distinguishes announced-only dates and keeps historical prices sourced", () => {
    const announced = readFileSync(join(modelDir, "claude-mythos-preview.html"), "utf8");
    expect(announced).toContain("仅有宣布日期");
    expect(announced).toContain("正式可用</dt><dd>未核实");
    const priced = readFileSync(join(modelDir, "gpt-4o.html"), "utf8");
    expect(priced).toContain("2024-10-01");
    expect(priced).toContain("https://openai.com/index/api-prompt-caching/");
    expect(priced).toContain(`<link rel="canonical" href="${siteUrl()}model/gpt-4o.html"`);
  });

  it("publishes sourced specifications, lifecycle dates, architecture and social metadata", () => {
    const model = data.find(m => m.id === "gpt-4-5")!;
    const page = readFileSync(join(modelDir, `${model.id}.html`), "utf8");
    expect(page).toContain(`API 下线</dt><dd>${model.dates.retired}`);
    expect(page).toContain("输入模态</dt><dd>text / image");
    expect(page).toContain('property="og:url"');
    expect(page).toContain('<link rel="icon" type="image/svg+xml" href="../icon.svg">');
    expect(existsSync(join(root, "public/icon.svg"))).toBe(true);
    expect(page).toContain('name="twitter:card" content="summary_large_image"');
    const architecture = data.find(m => m.arch)!;
    expect(readFileSync(join(modelDir, `${architecture.id}.html`), "utf8")).toContain(architecture.arch!.source);
    expect(readFileSync(join(modelDir, "gpt-4o.html"), "utf8")).toContain("知识截止</dt><dd>2023-10");
    expect(readFileSync(join(root, "public/robots.txt"), "utf8")).toContain(`Sitemap: ${siteUrl()}sitemap.xml`);
  });

  it("links model history, sources, citation drafts, and discoverable topic pages", () => {
    const model = data.find(m => m.predecessor && m.highlights.length)!;
    const page = readFileSync(join(modelDir, `${model.id}.html`), "utf8");
    expect(page).toContain(`href="./${model.predecessor}.html"`);
    expect(page).toContain("这一代的关键变化");
    expect(page).toContain("BreadcrumbList");
    expect(page).toContain("data-copy-citation");
    expect(page).toContain("issues/new?");
    const sitemap = readFileSync(join(root, "public/sitemap.xml"), "utf8");
    for (const slug of ["explore", "finder", "calculator", "coverage", "comparisons", "recent", "lifecycle", "methodology", "million-context", "vendor-openai", "family-anthropic-sonnet"]) {
      expect(existsSync(join(modelDir, `${slug}.html`))).toBe(true);
      expect(sitemap).toContain(`<loc>${siteUrl()}model/${slug}.html</loc>`);
    }
    expect(readFileSync(join(modelDir, "finder.html"), "utf8")).toContain("data-model-id=");
    expect(readFileSync(join(modelDir, "lifecycle.html"), "utf8")).toContain("历史继任关系不等于官方迁移建议");
    expect(readFileSync(join(root, "public/social-card.png")).subarray(1, 4).toString()).toBe("PNG");
  });

  it("keeps coverage, linked catalog version and individual benchmark snapshots visible", () => {
    const manifest = JSON.parse(readFileSync(join(root, "public/dataset/manifest.json"), "utf8"));
    const page = (id: string) => readFileSync(join(modelDir, id + ".html"), "utf8");
    const metrics = page("coverage");
    const vendors = new Set(data.map(m => m.vendor));
    expect(metrics).toContain(`${data.length} 个型号、${vendors.size} 家厂商`);
    expect(metrics).toContain(manifest.as_of);
    expect(metrics).toContain("review-queue.json");
    expect([...metrics.matchAll(/<tr data-vendor=/g)]).toHaveLength(vendors.size);
    for (const vendor of vendors) {
      expect(metrics).toContain(`href="./finder.html?vendor=${vendor}"`);
      expect(metrics).toContain(`href="./vendor-${vendor}.html"`);
    }
    for (const slug of ["finder", "calculator"])
      expect(page(slug)).toContain(`data-dataset="../dataset/models.json?v=${manifest.sha256["models.json"].slice(0, 16)}"`);
    expect(page("gpt-4-1")).toContain("实测版本 openai/gpt-4.1-2025-04-14");
    expect(page("gpt-4-1")).toContain("按逐题明细重算");
    expect(page("gpt-4o")).toContain("calculator.html?model=gpt-4o&amp;price=launch");
    expect(page("trinity-large-thinking")).toContain("输入 未核实 / 输出 $0.9");
  });

  it("lists every lifecycle event once and separates scheduled shutdowns from past and undated ones", () => {
    const html = readFileSync(join(modelDir, "lifecycle.html"), "utf8");
    const today = JSON.parse(readFileSync(join(root, "public/dataset/manifest.json"), "utf8")).as_of;
    const sections = Object.fromEntries([...html.matchAll(/<section id="(upcoming|past|pending)">([\s\S]*?)<\/section>/g)].map(([, key, section]) => [key, section]));
    const events = data.filter(m => m.dates.deprecated || m.dates.retired);
    expect([...html.matchAll(/data-model-id=/g)]).toHaveLength(events.length);
    for (const m of events) {
      const r = m.dates.retired;
      const bucket = !r ? "pending" : (r.length === 10 ? r <= today : r < today.slice(0,7)) ? "past" : "upcoming";
      expect(sections[bucket]).toContain(`href="./${m.id}.html#sources"`);
    }
  });

  it("exposes every supported input modality in the model finder", () => {
    const finder = readFileSync(join(modelDir, "finder.html"), "utf8");
    const select = finder.match(/<select name="modality">(.*?)<\/select>/)?.[1];
    const options = Array.from(select?.matchAll(/<option value="([^"]*)">/g) ?? [], match => match[1]);
    expect(new Set(options)).toEqual(new Set(["", "text", "image", "audio", "video", "pdf"]));
    expect(options).toHaveLength(6);
    const presentModalities = new Set(data.flatMap(model => model.specs.modalities_in));
    for (const modality of presentModalities) expect(options).toContain(modality);
    expect(data.some(model => model.specs.modalities_in.includes("pdf"))).toBe(true);
  });

  it("separates publication and verification RSS and never invents day precision", () => {
    const releases = readFileSync(join(root, "public/releases.xml"), "utf8");
    const updates = readFileSync(join(root, "public/updates.xml"), "utf8");
    expect(releases).toContain("按已核实发布日期，不按补录时间");
    expect(updates).toContain("核对日期不表示首次收录或字段发生变化");
    for (const m of data.filter(m => (m.dates.ga ?? m.dates.announced)!.length < 10)) {
      expect(releases).not.toContain(`<guid isPermaLink="false">${siteUrl()}release/${m.id}/`);
    }
    expect(releases).not.toContain("Invalid Date");
    expect(updates).not.toContain("Invalid Date");
  });
});
