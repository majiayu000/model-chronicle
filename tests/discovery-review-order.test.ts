import { mkdtempSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test, vi } from "vitest";
import { buildDiscovery } from "../scripts/build-discovery";
import { makeModel } from "./fixture";

test("the recent review list and updates feed reuse the review-date order", () => {
  const dir = mkdtempSync(join(tmpdir(), "chronicle-review-"));
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 18, 12));
  try {
    let reads = 0;
    const entries = [
      { id: "future", date: "2026-12-19" },
      { id: "month", date: "2026-12" },
      ...Array.from({ length: 96 }, (_, i) => ({
        id: `model-${String(95 - i).padStart(2, "0")}`,
        date: `2026-11-${String(1 + (i * 7) % 24).padStart(2, "0")}`,
      })),
    ];
    const models = entries.map(({ id, date }) => {
      const model = makeModel({ id });
      return Object.defineProperty(model, "verified_at", { get() { reads++; return date; } });
    });
    const out = join(dir, "model");
    mkdirSync(out);
    buildDiscovery(models, out, (_title, _description, _canonical, body) => body);
    const recent = readFileSync(join(out, "recent.html"), "utf8");
    const updates = readFileSync(join(dir, "updates.xml"), "utf8");
    const order = entries.slice().sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
    expect([...recent.matchAll(/href="\.\/([^"]+)\.html">[^<]+<\/a> · 复核/g)].map(m => m[1])).toEqual(
      order.slice(0, 20).map(m => m.id),
    );
    expect([...updates.matchAll(/\/review\/([^/]+)\//g)].map(m => m[1])).toEqual(
      order.filter(m => m.date.length === 10 && m.date <= "2026-12-18").slice(0, 40).map(m => m.id),
    );
    expect(reads).toBeLessThan(1800);
  } finally {
    vi.useRealTimers();
    rmSync(dir, { recursive: true, force: true });
  }
});
