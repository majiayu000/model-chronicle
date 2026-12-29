import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { siteUrl } from "../scripts/site-config";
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
