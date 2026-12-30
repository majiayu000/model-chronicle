import { createHash } from "node:crypto";
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test, vi } from "vitest";
import { buildDiscovery, languageNames } from "../scripts/build-discovery";
import { makeModel } from "./fixture";

test("discovery resolves repeated language codes once per edition without changing labels", () => {
  const dir = mkdtempSync(join(tmpdir(), "chronicle-language-cache-"));
  const codes = ["en", "zh", "de", "ja", "tl", "tw", "kri", "lmo", "szl"];
  const models = Array.from({ length: 128 }, (_, i) => makeModel({
    id: "model-" + String(i).padStart(3, "0"),
    languages: { codes, source: "https://example.com/languages" },
  }));
  const spy = vi.spyOn(Intl.DisplayNames.prototype, "of");
  const lookupCounts: number[] = [];
  try {
    for (const en of [false, true]) {
      const root = join(dir, en ? "en" : "zh");
      const out = join(root, "model");
      mkdirSync(out, { recursive: true });
      spy.mockClear();
      const { labels } = buildDiscovery(models, out, (_title, _description, _canonical, body) => body, "2026-12-30", en);
      const calls = spy.mock.calls.length;
      const native = new Intl.DisplayNames(en ? "en" : "zh-CN", { type: "language" });
      const expected = Object.fromEntries(codes.map(code => [code,
        ({ tl: en ? "Tagalog" : "他加禄语", tw: en ? "Twi" : "契维语",
          kri: en ? "Krio" : "克里奥语",
          ...(!en ? { lmo: "伦巴第语", szl: "西里西亚语" } : {}),
        } as Record<string, string>)[code] ?? native.of(code) ?? code,
      ]));
      expect(labels).toEqual(expected);
      const finder = readFileSync(join(out, "finder.html"), "utf8");
      expect(finder).toContain(codes.map(code => expected[code]).join(en ? ", " : "、"));
      const digest = createHash("sha256");
      for (const file of [...readdirSync(out).map(f => "model/" + f), "releases.xml", "updates.xml"].sort()) {
        digest.update(file).update("\0").update(readFileSync(join(root, file)));
      }
      console.log(en ? "en" : "zh", "ICU lookups", calls, "generated SHA256", digest.digest("hex"));
      lookupCounts.push(calls);
    }
    expect(lookupCounts).toEqual([4, 6]);
  } finally {
    spy.mockRestore();
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a resolver retains locale-specific names and the source code fallback", () => {
  const native = new Intl.DisplayNames("en", { type: "language" });
  const en = languageNames(true);
  const zh = languageNames(false);
  expect(en("tl")).toBe("Tagalog");
  expect(zh("tl")).toBe("他加禄语");
  expect(en("qaa")).toBe(native.of("qaa") ?? "qaa");
  expect(en("qaa")).toBe(native.of("qaa") ?? "qaa");
  expect(en("en")).not.toBe(zh("en"));
});
