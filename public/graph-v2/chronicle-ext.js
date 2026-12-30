// 扩展视图：开源追赶、能力成本、在役状态
(function init() {
  if (!window.MC || !window.MC.models) return setTimeout(init, 20);
  const MC = window.MC,
    { t, fmtDays } = MC,
    DAY = 864e5;
  const startYear = Math.min(2023, ...MC.models.map((m) => m.year)),
    endYear = Number(MC.today.slice(0, 4));
  const T0 = Date.UTC(startYear, 0, 1),
    T1 = Date.UTC(endYear + 1, 0, 1);
  const pct = (t) => Math.max(0, Math.min(100, ((t - T0) / (T1 - T0)) * 100));
  const TODAY = MC.toTime(MC.today),
    todayPct = pct(TODAY);
  const days = (a, b) => Math.round((b - a) / DAY);
  const median = (a) => {
    if (!a.length) return null;
    const s = a.slice().sort((x, y) => x - y),
      h = s.length >> 1;
    return s.length % 2 ? s[h] : Math.round((s[h - 1] + s[h]) / 2);
  };
  const xTicks = Array.from({ length: endYear - startYear + 1 }, (_, i) => {
    const y = startYear + i;
    return { y, left: pct(Date.UTC(y, 0, 1)) };
  });

  const DEF_THR = {
    "GPQA Diamond": 60,
    MMLU: 80,
    "MMLU-Pro": 70,
    "SWE-bench Verified": 50,
    "SWE-bench Pro": 50,
    "AIME 2024": 70,
    "AIME 2025": 80,
    MMMU: 60,
    HumanEval: 85,
    IFEval: 70,
    "FrontierCode 2.0 Main": 50,
    "Multilingual MMLU": 70,
    MMMLU: 80,
    "Terminal-Bench 4.0": 50,
    "ARC-AGI-2": 50,
  };
  const blend = (m) => {
    const p = m.specs.pricing;
    return p.input_per_mtok == null || p.output_per_mtok == null
      ? null
      : (3 * p.input_per_mtok + p.output_per_mtok) / 4;
  };
  const fmt$ = (p) =>
    p == null
      ? "—"
      : "$" +
        (p < 0.1
          ? p.toFixed(3)
          : p < 10
            ? p.toFixed(2)
            : Math.round(p * 10) / 10);
  const logTop = (p) =>
    Math.max(0, Math.min(100, (1 - (Math.log10(p) + 2) / 4) * 100));

  function ext(s, set) {
    const out = {
      isCatchup: s.view === "catchup",
      isCost: s.view === "cost",
      isLife: s.view === "life",
    };

    if (!out.isCatchup && !out.isCost && !out.isLife) return out;
    const MC = window.MC;
    const pass = (m) =>
      s.vendors.includes(m.vendor) &&
      s.tiers.includes(m.tier) &&
      s.caps.every((c) => (c === "open" ? m.open_weights : m.caps.includes(c)));
    const models = MC.models.filter(pass);
    const open = (id) => (e) => {
      if (e && e.preventDefault) e.preventDefault();
      set({ view: "detail", id, hover: null });
      window.scrollTo(0, 0);
    };
    const tabs = () =>
      MC.BENCH.map((b) => ({
        label: b,
        on: b === s.bench,
        n: models.filter((m) => MC.bench(m, b) != null).length,
        pick: () => set({ bench: b }),
      }));
    const groupTabs = (selected) =>
      MC.comparisonGroups(models, s.bench).map(([name, members]) => ({
        name,
        count: members.length,
        on: name === selected,
        pick: () => set({ groups: { ...(s.groups || {}), [s.bench]: name } }),
      }));
    if (out.isCatchup) {
      const comparable = MC.comparable(models, s.bench, s.groups?.[s.bench]);
      const pts = comparable.models
        .map((m) => ({ m, t: m.t, v: MC.bench(m, s.bench, comparable.name) }))
        .sort((a, b) => a.t - b.t || b.v - a.v);
      const openPts = pts.filter((p) => p.m.open_weights === true),
        fr = [];
      let best = -1;
      pts
        .filter((p) => p.m.open_weights === false)
        .forEach((p) => {
          if (p.v > best) {
            best = p.v;
            fr.push(p);
          }
        });
      const rows = (openPts.length ? fr : []).map((c) => {
        const o = openPts.find((p) => p.v >= c.v),
          led = !!o && o.t <= c.t,
          matched = !!o && !led;
        const L = pct(c.t),
          R = matched ? pct(o.t) : o ? L : todayPct,
          lag = matched ? days(c.t, o.t) : days(c.t, TODAY);
        return {
          name: c.m.name,
          color: c.m.color,
          date: c.m.date,
          score: c.v,
          left: L,
          right: R,
          w: R - L,
          mid: (L + R) / 2,
          matched,
          led,
          pending: !o,
          lag,
          oT: o ? o.t : 0,
          lagLabel: matched
            ? fmtDays(lag)
            : t("已 " + fmtDays(lag), fmtDays(lag) + " so far"),
          openName: o ? o.m.name : "",
          openScore: o ? o.v : "",
          nameTf: R > 70 ? "translateX(-100%)" : "none",
          go: open(c.m.id),
          goOpen: o ? open(o.m.id) : null,
        };
      });
      const m = rows.filter((r) => r.matched),
        latest = m.slice().sort((a, b) => b.oT - a.oT)[0],
        pend = rows.find((r) => r.pending);
      const med = median(m.map((r) => r.lag));
      const bestOpen = Math.max(-1, ...openPts.map((p) => p.v));
      out.cu = {
        tabs: tabs(),
        groups: groupTabs(comparable.name),
        bench: s.bench,
        rows,
        xTicks,
        todayPct,
        count: rows.length,
        empty: rows.length === 0,
        comparisonGroup:
          comparable.name || t("暂无同条件对照组", "No comparable group"),
        insufficient: !openPts.length || !fr.length,
        median: med == null ? "—" : fmtDays(med),
        medianSub: t(
          m.length + " 次追平闭源纪录",
          m.length +
            (m.length === 1
              ? " closed-weight record matched"
              : " closed-weight records matched"),
        ),
        latest: latest ? fmtDays(latest.lag) : "—",
        latestSub: latest
          ? latest.openName + t(" 追平 ", " matched ") + latest.name
          : t("暂无", "No matches yet"),
        pendingDays: pend
          ? fmtDays(pend.lag)
          : openPts.length && fr.length
            ? "0"
            : "—",
        pendingSub: pend
          ? t(
              `自 ${pend.name}（${pend.score}）起，开放权重最高 ${bestOpen}`,
              `${pend.name} scored ${pend.score}. The best open-weight score is ${bestOpen}.`,
            )
          : openPts.length && fr.length
            ? t(
                "开放权重模型已追平该组闭源纪录",
                "Open-weight models have matched the best closed-weight score in this group.",
              )
            : t(
                "资料不足：需要同组的开放权重与闭源样本",
                "This group needs both open- and closed-weight models for comparison.",
              ),
      };
    }

    if (out.isCost) {
      const thr = (s.thr && s.thr[s.bench]) ?? DEF_THR[s.bench];
      const comparable = MC.comparable(models, s.bench, s.groups?.[s.bench]);
      const scored = comparable.models;
      const pts = scored
        .filter((m) => blend(m) != null)
        .map((m) => ({
          m,
          t: m.t,
          v: MC.bench(m, s.bench, comparable.name),
          p: blend(m),
        }))
        .sort((a, b) => a.t - b.t || a.p - b.p);
      const q = pts.filter((x) => x.v >= thr),
        fr = [];
      let min = Infinity;
      q.forEach((x) => {
        if (x.p < min) {
          min = x.p;
          fr.push(x);
        }
      });
      const frSet = new Set(fr.map((x) => x.m.id));
      const hSeg = fr.map((x, i) => {
        const t2 = fr[i + 1] ? fr[i + 1].t : TODAY;
        return { left: pct(x.t), top: logTop(x.p), w: pct(t2) - pct(x.t) };
      });
      const vSeg = fr.slice(1).map((x, i) => ({
        left: pct(x.t),
        top: logTop(fr[i].p),
        h: logTop(x.p) - logTop(fr[i].p),
      }));
      const first = fr[0],
        last = fr[fr.length - 1],
        drop = first && last ? first.p / last.p : null;
      out.co = {
        tabs: tabs(),
        groups: groupTabs(comparable.name),
        bench: s.bench,
        thr,
        min: 20,
        max: 95,
        comparisonGroup:
          comparable.name || t("暂无同条件对照组", "No comparable group"),
        onThr: (e) =>
          set({ thr: { ...(s.thr || {}), [s.bench]: +e.target.value } }),
        points: pts.map((x) => {
          const ok = x.v >= thr,
            f = frSet.has(x.m.id);
          return {
            left: pct(x.t),
            top: logTop(x.p),
            fill: ok ? x.m.color : "transparent",
            bd: ok ? x.m.color : "#33363c",
            size: f ? 13 : 9,
            z: f ? 3 : ok ? 2 : 1,
            label: f,
            name: x.m.name,
            price: fmt$(x.p),
            tip: x.m.name + " · " + x.v + " · " + fmt$(x.p),
            go: open(x.m.id),
          };
        }),
        hSeg,
        vSeg,
        xTicks,
        todayPct,
        yTicks: [100, 10, 1, 0.1, 0.01].map((v) => ({
          label: "$" + v,
          top: logTop(v),
        })),
        count: pts.length,
        qCount: q.length,
        empty: q.length === 0,
        firstPrice: first ? fmt$(first.p) : "—",
        firstSub: first
          ? first.m.name + " · " + first.m.date
          : t(
              "暂无可比且有价格的达标模型",
              "No qualifying model has a comparable score and a known price.",
            ),
        bestPrice: last ? fmt$(last.p) : "—",
        bestSub: last ? last.m.name + " · " + last.m.date : "—",
        drop:
          drop && drop > 1
            ? "×" + (drop >= 10 ? Math.round(drop) : drop.toFixed(1))
            : "—",
        dropSub:
          drop && drop > 1
            ? t("用时 ", "Over ") + fmtDays(days(first.t, last.t))
            : first
              ? t(
                  "尚无更便宜的达标模型",
                  "No cheaper model has met the threshold.",
                )
              : t("暂无可比降幅", "No price drop to compare."),
        table: q
          .slice()
          .sort((a, b) => a.p - b.p)
          .slice(0, 10)
          .map((x) => ({
            name: x.m.name,
            color: x.m.color,
            date: x.m.date,
            score: x.v,
            pin: fmt$(x.m.specs.pricing.input_per_mtok),
            pout: fmt$(x.m.specs.pricing.output_per_mtok),
            blend: fmt$(x.p),
            fg: frSet.has(x.m.id) ? "#d4f53c" : "#ecebe6",
            go: open(x.m.id),
          })),
        excluded:
          models.filter((m) => MC.bench(m, s.bench) != null).length -
          pts.length,
      };
    }

    if (out.isLife) {
      // Reserve room for scheduled retirements beyond the current calendar year.
      const lastYear = Math.max(
        endYear,
        ...models.map((m) => Number(m.dates.retired?.slice(0, 4) || 0)),
      );
      const horizon = Date.UTC(lastYear + 1, 0, 1);
      const pct = (t) =>
        Math.max(0, Math.min(100, ((t - T0) / (horizon - T0)) * 100));
      const todayPct = pct(TODAY);
      const xTicks = Array.from(
        { length: lastYear - startYear + 1 },
        (_, i) => ({
          y: startYear + i,
          left: pct(Date.UTC(startYear + i, 0, 1)),
        }),
      ).filter((tick) => Math.abs(tick.left - todayPct) > 5);
      const T = (d) => (d ? MC.toTime(d) : null);
      const exact = (d) => d?.length === 10;
      // Month-only source dates confirm the event only once the month ends.
      const reached = (d) =>
        !!d && (exact(d) ? d <= MC.today : d < MC.today.slice(0, 7));
      const st = (m) =>
        reached(m.dates.retired)
          ? "retired"
          : reached(m.dates.deprecated)
            ? "deprecated"
            : "unknown";
      const ST = {
        unknown: [t("状态未核实", "Status unverified"), "#9a9ca3"],
        deprecated: [t("弃用中", "Deprecated"), "#ff6b5b"],
        retired: [t("已下线", "Retired"), "#858892"],
      };
      const mode = s.lifeMode || "all";
      const counts = {
        all: models.length,
        unknown: 0,
        deprecated: 0,
        retired: 0,
      };
      models.forEach((m) => counts[st(m)]++);
      const served = models
        .filter(
          (m) =>
            st(m) === "retired" &&
            exact(m.dates.retired) &&
            exact(m.dates.ga || m.dates.announced),
        )
        .map((m) => days(m.t, T(m.dates.retired)));
      const rows = [];
      const visible = models.filter((m) => mode === "all" || st(m) === mode);
      MC.VENDORS.forEach((v) => {
        const vendorModels = visible.filter((m) => m.vendor === v);
        vendorModels
          .sort((a, b) => a.t - b.t)
          .forEach((m, index) => {
            const k = st(m),
              r = T(m.dates.retired),
              d = T(m.dates.deprecated),
              end = k === "retired" ? r : k === "unknown" ? m.t : TODAY;
            const depStart = reached(m.dates.deprecated) ? d : null,
              liveEnd = depStart ?? end;
            rows.push({
              group: index === 0,
              href: "#/detail/" + m.id,
              vendorLabel: MC.V[v].label,
              vendorCount: vendorModels.length,
              color: m.color,
              name: m.name,
              stLabel: ST[k][0],
              stColor: ST[k][1],
              left: pct(m.t),
              liveW: Math.max(0.3, pct(liveEnd) - pct(m.t)),
              liveBg:
                k === "unknown"
                  ? "#858892"
                  : k === "retired"
                    ? "#44474f"
                    : m.color,
              hasDep: depStart != null,
              depLeft: pct(depStart || 0),
              depW: pct(end) - pct(depStart || 0),
              isRetired: k === "retired",
              endLeft: pct(end),
              hasSched: exact(m.dates.retired) && !reached(m.dates.retired),
              schedLeft: todayPct,
              schedW: pct(r || 0) - todayPct,
              schedAt: pct(r || 0),
              go: open(m.id),
            });
          });
      });
      const upcoming = models
        .filter((m) => m.dates.retired && !reached(m.dates.retired))
        .sort((a, b) => a.dates.retired.localeCompare(b.dates.retired))
        .map((m) => ({
          name: m.name,
          color: m.color,
          dep: m.dates.deprecated || "—",
          ret: m.dates.retired,
          left: exact(m.dates.retired)
            ? fmtDays(days(TODAY, T(m.dates.retired)))
            : t("仅知月份", "Month only"),
          href: "#/detail/" + m.id,
          notes: m.highlights,
          sources: m.sources,
          go: open(m.id),
        }));
      out.li = {
        rows,
        upcoming,
        hasUpcoming: upcoming.length > 0,
        noUpcoming: upcoming.length === 0,
        xTicks,
        todayPct,
        empty: rows.length === 0,
        unknown: counts.unknown,
        deprecated: counts.deprecated,
        retired: counts.retired,
        served: served.length ? fmtDays(median(served)) : "—",
        servedSub: t(
          served.length + " 个日期精确的已下线模型，发布到下线的中位数",
          `Median time from release to retirement for ${served.length} ${served.length === 1 ? "model" : "models"} with exact dates.`,
        ),
        modes: [
          ["all", t("全部", "All")],
          ["unknown", t("未核实", "Unverified")],
          ["deprecated", t("已弃用", "Deprecated")],
          ["retired", t("已下线", "Retired")],
        ].map(([k, label]) => ({
          label,
          n: counts[k],
          on: mode === k,
          pick: () => set({ lifeMode: k }),
        })),
      };
    }
    return out;
  }
  MC.ext = ext;
})();
