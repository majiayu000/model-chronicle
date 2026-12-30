// 能力趋势、架构图与单个型号详情。
(function () {
  const MC = window.MC;
  const { t } = MC;
  const startYear = Math.min(2023, ...MC.models.map((m) => m.year)),
    endYear = Number(MC.today.slice(0, 4));
  const T0 = Date.UTC(startYear, 0, 1),
    T1 = Date.UTC(endYear + 1, 0, 1);
  const xTicks = Array.from({ length: endYear - startYear + 1 }, (_, i) => {
    const y = startYear + i;
    return { y, left: ((Date.UTC(y, 0, 1) - T0) / (T1 - T0)) * 100 };
  });
  const pct = (t) => ((t - T0) / (T1 - T0)) * 100;
  const paramScale = MC.models
    .flatMap((m) => [m.arch?.total, m.arch?.active])
    .filter((v) => v > 0);
  const low = Math.floor(Math.log10(Math.min(0.1, ...paramScale)));
  const high = Math.ceil(Math.log10(Math.max(3000, ...paramScale) / 3));
  const paramTicks = Array.from(
    { length: high - low + 1 },
    (_, i) => 10 ** (i + low),
  ).flatMap((v) => [v, 3 * v]);
  const logTop = (v) =>
    (1 - (Math.log10(v) - low) / (high + Math.log10(3) - low)) * 100;

  MC.inspect = function (s, set, models, go, opts) {
    const out = {};
    const open = (id) => go("detail", id);
    // —— 能力趋势
    if (s.view === "trends") {
      const comparable = MC.comparable(models, s.bench, s.groups?.[s.bench]);
      const pts = models
        .flatMap((m) =>
          m.benchmarks
            .filter((b) => b.name === s.bench)
            .map((b) => ({ m, t: m.t, v: b.score, b })),
        )
        .sort((a, b) => a.t - b.t || b.v - a.v);
      const groups = MC.comparisonGroups(models, s.bench).map(
        ([name, members]) => ({
          name,
          count: members.length,
          on: name === comparable.name,
          pick: () => set({ groups: { ...(s.groups || {}), [s.bench]: name } }),
        }),
      );
      const comparablePts = pts.filter(
        (p) => comparable.name && p.b.comparison_group === comparable.name,
      );
      const groupOnly = !!(s.groupOnly && comparable.name);
      const visible = groupOnly ? comparablePts : pts;
      const step = (list) => {
        const f = [];
        let best = -1;
        list.forEach((p) => {
          if (p.v > best) {
            best = p.v;
            f.push(p);
          }
        });
        return f;
      };
      const fAll = step(comparablePts),
        fOpen = step(comparablePts.filter((p) => p.m.open_weights === true));
      const segsOf = (f, endT) => {
        const segs = [];
        f.forEach((p, i) => {
          const nx = f[i + 1];
          const x2 = pct(nx ? nx.t : endT);
          segs.push({
            left: pct(p.t),
            top: 100 - p.v,
            w: Math.max(0, x2 - pct(p.t)),
          });
          if (nx)
            segs.push({ left: x2, top: 100 - nx.v, h: nx.v - p.v, v: true });
        });
        return segs;
      };
      const endT = comparablePts.at(-1)?.t ?? T1;
      const fset = new Set(fAll),
        oset = new Set(fOpen);
      const bestClosed = Math.max(
          -1,
          ...comparablePts
            .filter((p) => p.m.open_weights === false)
            .map((p) => p.v),
        ),
        bestOpen = Math.max(
          -1,
          ...comparablePts
            .filter((p) => p.m.open_weights === true)
            .map((p) => p.v),
        );
      out.trend = {
        bench: s.bench,
        groups,
        hasGroups: groups.length > 0,
        tabs: MC.BENCH.map((b) => ({
          label: b,
          on: b === s.bench,
          n: models.filter((m) => MC.bench(m, b) != null).length,
          pick: () => set({ bench: b }),
        })),
        groupOnly,
        toggleGroup: () => set({ groupOnly: !groupOnly }),
        hasRuns: visible.length > 0,
        resultsTitle: groupOnly
          ? t("本组成绩与原始来源", "Scores and sources for this group")
          : t("按发布时间查阅全部观测", "All results by release date"),
        shown: visible.length,
        points: visible.map((p) => ({
          href: "#/detail/" + p.m.id,
          side: pct(p.t) > 60 ? "left" : "right",
          anchor: p.v > 82 ? "bottom" : "top",
          left: pct(p.t),
          top: 100 - p.v,
          bottom: p.v,
          color: p.m.color,
          open: p.m.open_weights,
          name: p.m.name,
          score: p.v,
          emphasis:
            !comparable.name || p.b.comparison_group === comparable.name
              ? 1
              : 0.33,
          protocol: [
            p.m.open_weights == null &&
              t("权重状态未核实", "Weight access unverified"),
            p.b.model_snapshot,
            p.b.comparison_group ||
              (p.b.reported_by === "vendor"
                ? t("厂商自报", "Vendor-reported")
                : t("第三方", "Third party")),
          ]
            .filter(Boolean)
            .join(" · "),
          date: p.m.date,
          frontier: fset.has(p),
          openFrontier: oset.has(p) && !fset.has(p),
          label: p === fAll.at(-1),
          go: open(p.m.id),
        })),
        hAll: segsOf(fAll, endT).filter((x) => !x.v),
        vAll: segsOf(fAll, endT).filter((x) => x.v),
        hOpen: segsOf(fOpen, endT).filter((x) => !x.v),
        vOpen: segsOf(fOpen, endT).filter((x) => x.v),
        yTicks: [0, 20, 40, 60, 80, 100].map((v) => ({ v, top: 100 - v })),
        xTicks,
        count: pts.length,
        runs: visible
          .slice()
          .sort((a, b) =>
            groupOnly
              ? b.v - a.v || b.t - a.t
              : b.t - a.t || a.m.name.localeCompare(b.m.name),
          )
          .map(({ m, b }) => ({
            name: m.name,
            report: [
              b.reported_by === "vendor"
                ? t("厂商", "Vendor")
                : t("第三方", "Third party"),
              b.evaluation?.benchmark_version,
              b.comparison_group || b.evaluation?.harness,
              b.model_snapshot &&
                t("实测版本 ", "Tested version ") + b.model_snapshot,
            ]
              .filter(Boolean)
              .join(" · "),
            score: b.score,
            date: m.date,
            source: b.source,
            access: m.weightsLabel,
            href: "#/detail/" + m.id,
            go: open(m.id),
          })),
        comparisonGroup:
          comparable.name || t("暂无同条件对照组", "No comparable group"),
        comparableCount: comparablePts.length,
        bestAll: fAll.length ? fAll[fAll.length - 1].v : "—",
        bestClosed: bestClosed < 0 ? "—" : bestClosed,
        bestOpen: bestOpen < 0 ? "—" : bestOpen,
        gap:
          bestClosed < 0 || bestOpen < 0
            ? "—"
            : (bestClosed - bestOpen).toFixed(1),
        leader: fAll.length ? fAll[fAll.length - 1].m.name : "—",
        openLeader: fOpen.length ? fOpen[fOpen.length - 1].m.name : "—",
      };
    }

    // —— 架构演进
    if (s.view === "arch") {
      const known = models.filter((m) => m.arch).sort((a, b) => a.t - b.t);
      const plotted = known.filter((m) => m.arch.total > 0);
      const LABEL = new Set([
        "llama-65b",
        "llama-2-70b",
        "llama-3-1-405b",
        "llama-4-maverick",
        "llama-4-behemoth",
        "llama-4-scout",
        "deepseek-v2",
        "deepseek-v3",
        "qwen3-235b-a22b",
        "qwen3-coder-480b",
        "gpt-oss-120b",
        "gemma-3-27b",
        "llama-7b",
        "gpt-oss-20b",
      ]);
      out.arch = {
        known: known.length,
        plotted: plotted.length,
        points: plotted.map((m) => {
          const a = m.arch,
            moe = a.type === "moe",
            hasActive = moe && !!a.active;
          return {
            left: pct(m.t),
            top: logTop(a.total),
            activeTop: hasActive ? logTop(a.active) : null,
            barH: hasActive ? logTop(a.active) - logTop(a.total) : 0,
            hasActive,
            moe,
            color: m.color,
            name: m.name,
            label: LABEL.has(m.id),
            params: m.paramsLabel,
            go: open(m.id),
          };
        }),
        yTicks: paramTicks.map((v) => ({
          label: v < 1 ? Math.round(v * 1000) + "M" : MC.fmtParams(v),
          top: logTop(v),
        })),
        xTicks,
        attn: ["MHA", "GQA", "MLA"].map((k) => ({
          k,
          name:
            k === "MHA"
              ? t("多头注意力", "Multi-head")
              : k === "GQA"
                ? t("分组查询", "Grouped-query")
                : t("多头潜在", "Multi-head latent"),
          dots: known
            .filter((m) => m.arch.attn === k)
            .map((m) => ({
              left: pct(m.t),
              color: m.color,
              title: m.name,
              go: open(m.id),
            })),
        })),
        moeCount: known.filter((m) => m.arch.type === "moe").length,
        denseCount: known.filter((m) => m.arch.type === "dense").length,
        closedCount: models.filter((m) => !m.arch).length,
        table: known
          .slice()
          .reverse()
          .map((m) => {
            const a = m.arch,
              moe = a.type === "moe";
            return {
              name: m.name,
              color: m.color,
              date: m.date,
              type: moe ? "MoE" : "Dense",
              moe,
              total: MC.fmtParams(a.total),
              active: moe ? MC.fmtParams(a.active) : "—",
              layers: a.layers || "—",
              attn: a.attn || "—",
              experts:
                moe && a.experts
                  ? a.experts +
                    (a.topk ? "/" + a.topk : "") +
                    (a.shared ? "+" + a.shared : "")
                  : "—",
              tokens: a.tokens ? a.tokens + "T" : "—",
              ctx: m.ctxLabel,
              go: open(m.id),
            };
          }),
      };
    }

    // —— 详情
    if (s.view === "detail" && s.id) {
      const m = MC.byId[s.id],
        p = m.prev,
        n = m.next;
      const lineModels = MC.models.filter(
        (x) =>
          x.vendor === m.vendor && x.family === m.family && x.tier === m.tier,
      );
      const num = (label, c, pv, f, hi) => {
        const value = c == null ? t("未公开", "Undisclosed") : f(c);
        if (c == null || pv == null || pv === 0)
          return { label, value, delta: "", tone: "none" };
        if (c === pv)
          return { label, value, delta: t("持平", "Unchanged"), tone: "none" };
        const r = c / pv;
        const delta =
          r >= 2 || r <= 0.5
            ? "×" + r.toFixed(r < 1 ? 2 : 1)
            : (r > 1 ? "+" : "") + Math.round((r - 1) * 100) + "%";
        return {
          label,
          value,
          delta,
          tone: (hi ? r > 1 : r < 1) ? "up" : "down",
        };
      };
      const ps = p && p.specs;
      const specRows = [
        num(
          t("上下文窗口", "Context window"),
          m.specs.context_window,
          ps && ps.context_window,
          MC.fmtTokens,
          true,
        ),
        num(
          t("输入价格 / 百万 token", "Input / 1M tokens"),
          m.specs.pricing.input_per_mtok,
          ps && ps.pricing.input_per_mtok,
          (v) => "$" + v,
          false,
        ),
        num(
          t("输出价格 / 百万 token", "Output / 1M tokens"),
          m.specs.pricing.output_per_mtok,
          ps && ps.pricing.output_per_mtok,
          (v) => "$" + v,
          false,
        ),
        num(
          t("参数量", "Parameters"),
          m.specs.params_b,
          ps && ps.params_b,
          MC.fmtParams,
          true,
        ),
        {
          label: t("知识截止", "Knowledge cutoff"),
          value: m.specs.knowledge_cutoff || t("未公开", "Undisclosed"),
          delta: "",
          tone: "none",
        },
        {
          label: t("输入模态", "Input modalities"),
          value: MC.fmtModalities(m.specs.modalities_in),
          delta: "",
          tone: "none",
        },
        {
          label: t("输出模态", "Output modalities"),
          value: MC.fmtModalities(m.specs.modalities_out),
          delta: "",
          tone: "none",
        },
        { label: t("权重", "Weights"), value: m.weightsLabel },
        { label: t("推理", "Reasoning"), value: m.reasoningLabel },
        {
          label: t("已列明的语言", "Documented languages"),
          value: MC.fmtLanguages(m.languages),
          source: m.languages?.source,
          sourceLabel: t("来源", "Source"),
        },
      ];
      if (m.reviewText)
        specRows.push({
          label: t("核实说明", "Review note"),
          value: m.reviewText,
        });
      specRows.forEach((r) => {
        r.delta ??= "";
        r.color =
          r.tone === "up"
            ? opts.up || "#1d8a5f"
            : r.tone === "down"
              ? opts.down || "#c2463d"
              : opts.muted || "#7a7a74";
      });
      const benchRows = m.benchmarks.map((b) => {
        const prior = p ? MC.benchRecord(p, b.name, b.comparison_group) : null;
        const pb =
          prior &&
          b.comparison_group &&
          b.comparison_group === prior.comparison_group
            ? prior.score
            : null;
        const ev = b.evaluation,
          conditions = ev
            ? [
                ev.benchmark_version,
                ev.tools === undefined
                  ? null
                  : ev.tools
                    ? t("用工具", "With tools")
                    : t("不用工具", "Without tools"),
                ev.reasoning_effort
                  ? t("推理 ", "Reasoning effort · ") + ev.reasoning_effort
                  : null,
                ev.harness || t("评测框架未记录", "Harness unrecorded"),
              ]
                .filter(Boolean)
                .join(" · ")
            : t("评测条件未核实", "Evaluation conditions unverified");
        return {
          name: b.name,
          score: b.score,
          w: b.score,
          prevW: pb == null ? 0 : pb,
          hasPrev: pb != null,
          prevScore: pb,
          delta:
            pb == null
              ? ""
              : (b.score >= pb ? "+" : "") + (b.score - pb).toFixed(1),
          color:
            pb == null
              ? opts.muted || "#7a7a74"
              : b.score >= pb
                ? opts.up || "#1d8a5f"
                : opts.down || "#c2463d",
          by:
            b.reported_by === "vendor"
              ? t("厂商自报", "Vendor-reported")
              : t("第三方", "Third party"),
          evaluation: b.model_snapshot
            ? t("实测版本 ", "Tested version ") +
              b.model_snapshot +
              " · " +
              conditions
            : conditions,
          source: b.source,
          protocol: b.comparison_group || "",
        };
      });
      const diag = MC.archDiagram(m);
      const priceHistory = m.price_history || [];
      const sources = m.languages?.source
        ? [...new Set([...m.sources, m.languages.source])]
        : m.sources;

      out.d = {
        m,
        diag,
        hasDiag: !!diag,
        noDiag: !diag,
        benchRows,
        hasBench: benchRows.length > 0,
        noBench: benchRows.length === 0,
        specRows,
        caps: m.capLabels,
        hasCaps: m.caps.length > 0,
        priceHistory: priceHistory.map((p) => ({
          ...p,
          inputLabel: "$" + p.input_per_mtok,
          outputLabel: "$" + p.output_per_mtok,
        })),
        hasPriceHistory: priceHistory.length > 0,
        facts: [
          [m.dateLabel, m.date],
          [t("架构", "Architecture"), m.archLabel],
          [t("参数", "Parameters"), m.paramsLabel],
          [t("上下文", "Context"), m.ctxLabel],
          [
            t("发布价 入/出", "Launch price, in/out"),
            [m.specs.pricing.input_per_mtok, m.specs.pricing.output_per_mtok]
              .map((price) => (price == null ? "—" : "$" + price))
              .join(" / "),
          ],
        ].map(([k, v]) => ({ k, v })),
        prev: p
          ? {
              name: p.name,
              gap:
                p.dateKind === "ga" && m.dateKind === "ga"
                  ? MC.fmtGap(p.date, m.date)
                  : t(
                      "日期口径不同，暂不计算",
                      "No comparable availability dates",
                    ),
              go: open(p.id),
            }
          : null,
        next: n
          ? {
              name: n.name,
              gap:
                m.dateKind === "ga" && n.dateKind === "ga"
                  ? MC.fmtGap(m.date, n.date)
                  : t(
                      "日期口径不同，暂不计算",
                      "No comparable availability dates",
                    ),
              go: open(n.id),
            }
          : null,
        noPrev: !p,
        noNext: !n,
        cmp: p ? t("对比 ", "Compare with ") + p.name : "",
        life: [
          ["announced", t("宣布", "Announced")],
          ["ga", t("正式可用", "Generally available")],
          ["deprecated", t("弃用", "Deprecated")],
          ["retired", t("下线", "Retired")],
        ].map(([k, label]) => ({
          label,
          d: m.dates[k] || "—",
          done: !!m.dates[k],
        })),
        line: lineModels.map((x) => ({
          gen: x.generation,
          name: x.name,
          date: x.date,
          cur: x.id === m.id,
          go: open(x.id),
        })),
        lineLabel: m.family + " · " + m.tierLabel,
        sources: sources.map((url) => ({ url, note: MC.sourceNotice?.(url) })),
        hasSources: sources.length > 0,
        staticUrl: `./model/${m.id}.html`,
        back: go("timeline"),
      };
    }
    return out;
  };
})();
