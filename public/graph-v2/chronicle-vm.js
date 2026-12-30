// 页面共用的筛选状态与时间轴视图。
(function init() {
  if (!window.MC || !window.MC.models) return setTimeout(init, 20);
  const MC = window.MC;
  const en =
    typeof document !== "undefined" && document.documentElement?.lang === "en";
  const t = (zh, english) => (en ? english : zh);
  const modelCount = (n) => `${n} model${n === 1 ? "" : "s"}`;
  const YEAR = 365.25 * 864e5;
  const CAP_KEYS = ["reasoning", "code", "vision", "long", "open"];
  const T0 = Date.UTC(Math.min(2023, ...MC.models.map((m) => m.year)), 0, 1);

  function vm(s, set, opts) {
    opts = opts || {};
    const tog = (arr, v) =>
      arr.includes(v) ? arr.filter((x) => x !== v) : arr.concat(v);
    const matchesSpecs = (m) =>
      s.tiers.includes(m.tier) &&
      s.caps.every((c) =>
        c === "open" ? m.open_weights === true : m.caps.includes(c),
      );
    const pass = (m) => s.vendors.includes(m.vendor) && matchesSpecs(m);
    const range = MC.timeline.windowRange(s.window);
    const hidden = MC.visibility.normalize(s.hiddenModels);
    const hiddenSet = new Set(hidden);
    const availableModels =
      s.view === "timeline"
        ? MC.models.filter((m) => !hiddenSet.has(m.id))
        : MC.models;
    const windowModels =
      s.view === "timeline"
        ? availableModels.filter((m) => MC.timeline.inWindow(m, range))
        : availableModels;
    const models = windowModels.filter(pass);
    const eligible = MC.models.filter(
      (m) => pass(m) && MC.timeline.inWindow(m, range),
    );
    const hide = (ids, label) => {
      const result = MC.visibility.hide(hidden, ids);
      if (result.added.length)
        set({
          hiddenModels: result.ids,
          hideUndo: result.added,
          hideNotice: en
            ? `Hidden ${label} (${modelCount(result.added.length)})`
            : `已隐藏 ${label}（${result.added.length} 个型号）`,
          hover: null,
        });
    };
    const restore = (ids) =>
      set({
        hiddenModels: MC.visibility.restore(hidden, ids),
        hideUndo: [],
        hideNotice: "",
        hover: null,
      });
    const visibility = {
      count: hidden.length,
      inScope: eligible.filter((m) => hiddenSet.has(m.id)).length,
      eligible: eligible.length,
      managerOpen: !!s.hiddenManager,
      empty: !hidden.length,
      toggleManager: () => set({ hiddenManager: !s.hiddenManager }),
      rows: MC.models
        .filter((m) => hiddenSet.has(m.id))
        .map((m) => ({
          name: m.name,
          vendor: m.vendorLabel,
          restoreLabel: `${t("恢复", "Restore")} ${m.name}`,
          restore: () => restore([m.id]),
        })),
      restoreAll: () => restore(hidden),
      hasNotice: !!s.hideNotice && !s.hiddenManager,
      notice: s.hideNotice || "",
      undo: () => restore(s.hideUndo || []),
      storageFailed: s.hiddenPersistent === false,
    };
    const go = (view, id) => (e) => {
      if (
        e?.currentTarget?.href &&
        (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)
      )
        return;
      if (e && e.preventDefault) e.preventDefault();
      if (s.view === "forecast" && view === "detail") {
        const card = e?.currentTarget?.closest(
          ".forecast-card, .forecast-insufficient",
        );
        if (card) {
          const forecast = {
            id: card.id,
            top: card.getBoundingClientRect().top,
            open: !!card.querySelector(".forecast-evidence")?.open,
          };
          window.history.replaceState(
            { ...window.history.state, forecast },
            "",
          );
        }
      }
      set({ view, id: id || null, hover: null });
      window.scrollTo(0, 0);
    };
    const open = (id) => go("detail", id);

    const viewport = window.innerWidth || 1440;
    const mobile = viewport <= 760;
    const nav = [
      ["timeline", t("时间轴", "Timeline")],
      ["trends", t("能力趋势", "Trends")],
      ["arch", t("架构演进", mobile ? "Arch." : "Architecture")],
    ].map(([k, label]) => ({
      label,
      view: k,
      on: s.view === k || (k === "timeline" && s.view === "detail"),
      go: go(k),
    }));
    const vendorCounts = new Map();
    for (const m of windowModels) {
      if (matchesSpecs(m))
        vendorCounts.set(m.vendor, (vendorCounts.get(m.vendor) || 0) + 1);
    }
    const vendorChips = MC.VENDORS.map((v) => ({
      label: MC.V[v].label,
      color: MC.V[v].color,
      on: s.vendors.includes(v),
      n: vendorCounts.get(v) || 0,
      toggle: () => set({ vendors: tog(s.vendors, v) }),
    }));
    const allVendors = s.vendors.length === MC.VENDORS.length;
    const vendorFocus = {
      value: allVendors
        ? "all"
        : s.vendors.length === 1
          ? s.vendors[0]
          : "custom",
      custom: !allVendors && s.vendors.length !== 1,
      customLabel: s.vendors.length
        ? en
          ? `${s.vendors.length} selected`
          : `已选 ${s.vendors.length} 家（多选）`
        : t("未选择厂商", "No vendors selected"),
      canReset: !allVendors,
      options: vendorChips.map((chip, i) => ({
        id: MC.VENDORS[i],
        label: `${chip.label} (${chip.n})`,
      })),
      change: (e) => {
        const vendor = e.target.value;
        if (vendor === "all") set({ vendors: MC.VENDORS.slice(), hover: null });
        else if (MC.VENDORS.includes(vendor))
          set({ vendors: [vendor], hover: null });
      },
      reset: () => set({ vendors: MC.VENDORS.slice(), hover: null }),
    };
    const tierChips = MC.TIERS.map((t) => ({
      label: MC.TIER_LABEL[t],
      on: s.tiers.includes(t),
      toggle: () => set({ tiers: tog(s.tiers, t) }),
    }));
    const capChips = CAP_KEYS.map((c) => ({
      label: MC.CAPS[c],
      description:
        c === "code"
          ? t(
              "已收录编程评测达标或属于 Coder 系列；缺少评测不等于不支持编程。",
              "Includes coding-focused families and models with qualifying benchmark scores. Models without scores may still support coding.",
            )
          : MC.CAPS[c],
      on: s.caps.includes(c),
      toggle: () => set({ caps: tog(s.caps, c) }),
    }));

    const out = {
      nav,
      vendorChips,
      vendorFocus,
      visibility,
      tierChips,
      capChips,
      total: windowModels.length,
      catalogTotal: MC.models.length,
      exportModels: models,
      statsModels: s.view === "timeline" ? models : MC.models,
      heatModels:
        s.view === "timeline"
          ? availableModels.filter((m) => pass(m) && m.date <= MC.today)
          : MC.models,
      range,
      shown: models.length,
      priceCount: MC.models.filter(
        (m) =>
          m.specs.pricing.input_per_mtok != null &&
          m.specs.pricing.output_per_mtok != null,
      ).length,
      benchmarkCount: MC.models.filter((m) => m.benchmarks.length > 0).length,
      isTimeline: s.view === "timeline",
      isTrends: s.view === "trends",
      isArch: s.view === "arch",
      isDetail: s.view === "detail",
      isForecast: s.view === "forecast",
      showFilters: s.view !== "detail",
      empty: models.length === 0,
    };

    if (out.isForecast) {
      const fc = MC.forecast(s);
      const href = (id) => MC.route.serialize({ ...s, view: "detail", id });
      for (const f of [...fc.available, ...fc.overdue, ...fc.insufficient]) {
        f.href = href(f.id);
        f.open = open(f.id);
        for (const p of f.samples) {
          p.fromHref = href(p.fromId);
          p.href = href(p.toId);
          p.openFrom = open(p.fromId);
          p.open = open(p.toId);
        }
      }
      out.fc = fc;
    }

    // —— 时间轴（横向泳道）
    if (s.view === "timeline") {
      const forecastLink = (id) => ({
        href: MC.route.serialize({ ...s, view: "forecast", id }),
        go: go("forecast", id),
      });
      // The heatmap and release list share filters across all years. Do not infer days for month-only records.
      const cutoff = new Date(Date.parse(MC.today) - 29 * 864e5)
        .toISOString()
        .slice(0, 10);
      const releases = out.heatModels
        .filter((m) =>
          s.month
            ? m.month === s.month
            : m.date.length === 10 && m.date >= cutoff,
        )
        .sort(
          (a, b) =>
            b.date.localeCompare(a.date) || a.name.localeCompare(b.name),
        );
      const expanded = !!s.month || !!s.expandNews;
      out.news = {
        title: s.month
          ? `${s.month} ${t("发布", "releases")}`
          : t("近 30 天发布", "Releases · 30 days"),
        count: releases.length,
        empty: !releases.length,
        hasToggle: !!s.month || releases.length > 3,
        toggleLabel: s.month
          ? t("回到最近", mobile ? "Latest" : "Back to latest")
          : expanded
            ? t("收起", "Show less")
            : t("展开全部", "Show all"),
        toggle: () => set({ month: null, expandNews: !expanded }),
        rows: (expanded ? releases : releases.slice(0, 3)).map((m) => ({
          id: m.id,
          name: m.name,
          vendor: m.vendorLabel,
          color: m.color,
          href: MC.route.serialize({ ...s, view: "detail", id: m.id }),
          date:
            m.date.length === 10
              ? m.date.slice(5)
              : t("仅知月份", "Month only"),
          fullDate: m.date,
          kind: m.dates.ga
            ? t("正式可用", "Available")
            : t("宣布", "Announced"),
          open: open(m.id),
        })),
      };
      // Keep the time scale stable when hiding models; only the visible overlay changes.
      const forecastResult = MC.forecast(s);
      const forecastCandidates = forecastResult.available.filter((f) =>
        MC.timeline.inWindow(MC.byId[f.id], range),
      );
      const forecasts = forecastCandidates.filter((f) => !hiddenSet.has(f.id));
      const forecastNotes = [
        ...forecastResult.overdue,
        ...forecastResult.insufficient,
      ].filter(
        (f) =>
          !hiddenSet.has(f.id) && MC.timeline.inWindow(MC.byId[f.id], range),
      );
      const bySeries = (items) => {
        const groups = new Map();
        for (const f of items) {
          const key = MC.timeline.seriesOf(MC.byId[f.id]).id;
          if (!groups.has(key)) groups.set(key, []);
          groups.get(key).push(f);
        }
        return groups;
      };
      const predictionsBySeries = bySeries(forecasts);
      const notesBySeries = bySeries(forecastNotes);
      const hasFutureForecasts = forecasts.some((f) => f.end > MC.today);
      const today = range.end,
        start = range.mode === "all" ? T0 : range.start,
        end =
          Math.max(today, ...forecastCandidates.map((f) => Date.parse(f.end))) +
          YEAR / 12;
      const axisSpace =
        Math.min(viewport, 1440) - (mobile ? 32 + 164 : 64 + 232);
      const labelWidth = Math.min(260, Math.max(100, axisSpace - 14));
      const trackStep = labelWidth < 260 ? 92 : 70;
      const available = axisSpace - 72;
      const P =
        s.autoScale !== false && range.mode !== "all"
          ? Math.max(
              220,
              Math.min(
                840,
                Math.floor(available / ((end - start) / YEAR) / 20) * 20,
              ),
            )
          : s.px;
      const x = (t) => 24 + ((t - start) / YEAR) * P;
      const fullModels = availableModels.filter(pass);
      const grouped = MC.timeline.partition(fullModels, range);
      const preview = (items, title, extra = {}) => ({
        enter: (e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const height = window.innerHeight || 900;
          const above = r.top > height / 2;
          set({
            hover: {
              ids: items.map((m) => m.id),
              title,
              ...extra,
              x: Math.max(8, Math.min(r.left, viewport - 328)),
              y: above ? height - r.top + 12 : r.bottom + 12,
              above,
            },
          });
        },
        leave: () => set({ hover: null }),
      });
      const linkPreview = (link) => {
        const pairs = link.pairs.map((pair) => {
          const from = MC.byId[pair.from],
            to = MC.byId[pair.to];
          return {
            ...pair,
            fromName: from.name,
            toName: to.name,
            fromDate: `${from.date} · ${from.dateLabel}`,
            toDate: `${to.date} · ${to.dateLabel}`,
            interval: pair.gap
              ? en
                ? `${pair.gap} apart`
                : `相隔 ${pair.gap}`
              : t(
                  "日期口径不同，未计算间隔",
                  "Both GA dates are needed to calculate the gap",
                ),
          };
        });
        const enter = (e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const svg = e.currentTarget.ownerSVGElement.getBoundingClientRect();
          const pointer = Number.isFinite(e.clientX);
          const clientX = pointer ? e.clientX : r.left + r.width / 2;
          const clientY = pointer ? e.clientY : r.top + r.height / 2;
          const px = Math.max(
            Math.min(link.source.px, link.target.px),
            Math.min(
              Math.max(link.source.px, link.target.px),
              ((clientX - svg.left) * x(end)) / svg.width,
            ),
          );
          const time =
            Math.round((start + ((px - 24) / P) * YEAR) / 864e5) * 864e5;
          const height = window.innerHeight || 900;
          const above = clientY > height / 2;
          set({
            hover: {
              line: true,
              title: `${link.source.name} → ${link.target.name}`,
              date: new Date(time).toISOString().slice(0, 10),
              pairs,
              x: Math.max(8, Math.min(clientX + 16, viewport - 328)),
              y: above ? height - clientY + 18 : clientY + 18,
              above,
            },
          });
        };
        return { ...link, enter, leave: () => set({ hover: null }) };
      };
      const chip = (m) => ({
        id: m.id,
        name: m.name,
        date: m.date,
        label: m.dateLabel,
        open: open(m.id),
        ...preview([m], m.name),
        tier: m.tierLabel,
        hideLabel: `${t("隐藏", "Hide")} ${m.name}`,
        hide: () => hide([m.id], m.name),
      });
      const changeWindow = (mode) => () =>
        set({
          window: mode,
          px: mode === "all" ? 420 : 840,
          autoScale: true,
          history: [],
          variants: [],
          archives: [],
          hover: null,
        });
      const pan = (direction) => (e) => {
        const scroller = e.currentTarget
          .closest("section")
          ?.querySelector(".timeline-scroll");
        if (!scroller) return;
        const move = () => {
          const target = document.querySelector(".timeline-scroll");
          if (target)
            target.scrollBy({
              left: direction * Math.max(320, target.clientWidth * 0.65),
              behavior: "smooth",
            });
        };
        if (scroller.scrollWidth <= scroller.clientWidth && P < 420) {
          set({ px: 420, autoScale: false });
          requestAnimationFrame(() => requestAnimationFrame(move));
        } else move();
      };
      const years = [];
      for (
        let y = new Date(start).getUTCFullYear();
        y <= new Date(end).getUTCFullYear();
        y++
      ) {
        const t = Date.UTC(y, 0, 1);
        if (t >= start) years.push({ y, px: x(t) });
      }
      // Near New Year, the first January tick already occupies this label's space.
      if (range.mode !== "all" && (!years.length || years[0].px >= 76))
        years.unshift({ y: range.startDate.slice(0, 7), px: 0 });
      const quarters = [];
      for (
        let y = new Date(start).getUTCFullYear();
        y <= new Date(end).getUTCFullYear();
        y++
      ) {
        for (const mo of [3, 6, 9]) {
          const t = Date.UTC(y, mo, 1);
          if (
            t >= start &&
            t < end &&
            Math.abs(x(t) - x(today)) >= 60 &&
            !years.some((tick) => Math.abs(tick.px - x(t)) < 80)
          )
            quarters.push({ label: "Q" + (mo / 3 + 1), px: x(t) });
        }
      }
      const rows = [];
      const hideSeries = (row) => ({
        hideLabel: en
          ? `Hide all models in ${row.family}`
          : `隐藏 ${row.family} 系列的全部型号`,
        hide: () =>
          hide(
            MC.timeline.bySeries.get(row.id).models.map((m) => m.id),
            en ? row.family : `${row.family} 系列`,
          ),
      });
      const toVersion = (v) => {
        const visible = v.models.filter((m) => MC.timeline.inWindow(m, range));
        if (!visible.length) return null;
        const original = MC.timeline.byVersion.get(v.id);
        const anchors = original.models.filter(
          (m) => pass(m) && MC.timeline.inWindow(m, range),
        );
        const dates = anchors.map((m) => m.date).sort();
        const multiple = visible.length > 1;
        const expanded = multiple && (s.variants || []).includes(v.id);
        const architectures = new Set(visible.map((m) => m.archType));
        const architecture =
          architectures.size === 1 ? visible[0].archType : null;
        const reasoning = visible.every((m) => m.reasoning);
        const announcedOnly = visible.every((m) => m.dateKind === "announced");
        return {
          key: v.id,
          label: v.label,
          name: v.name,
          px: Math.max(24, x(anchors[0].t)),
          n: visible.length,
          eligible: anchors.length,
          date: dates[0],
          dateRange:
            dates[0] === dates.at(-1)
              ? dates[0]
              : `${dates[0]} — ${dates.at(-1)}`,
          multiple,
          dense: architecture === "dense",
          moe: architecture === "moe",
          unknown: !architecture,
          reasoning,
          announcedOnly,
          markerHint: `${v.name} · ${dates.join(" / ")} · ${architecture ? visible[0].archLabel : t("架构未公开或不一致", "Unknown or mixed architecture")}${reasoning ? t(" · 推理", " · Reasoning") : ""}`,
          expanded,
          expansionState: multiple ? expanded : null,
          expansionTarget: multiple ? v.id : null,
          action: multiple
            ? en
              ? `${expanded ? "Collapse" : "Expand"} ${modelCount(visible.length)} in ${v.name}`
              : `${v.name}：${expanded ? "收起" : "展开"} ${visible.length} 个型号`
            : en
              ? `View details for ${visible[0].name}`
              : `查看 ${visible[0].name} 详情`,
          toggle: multiple
            ? () => set({ variants: tog(s.variants || [], v.id), hover: null })
            : open(visible[0].id),
          models: visible.map(chip),
          ...preview(visible, v.name),
          hideLabel: multiple
            ? en
              ? `Hide all models in ${v.name}`
              : `隐藏 ${v.name} 的全部型号`
            : `${t("隐藏", "Hide")} ${visible[0].name}`,
          hide: () =>
            hide(
              multiple ? original.models.map((m) => m.id) : [visible[0].id],
              multiple ? v.name : visible[0].name,
            ),
        };
      };
      for (const vendor of MC.VENDORS.filter((v) => s.vendors.includes(v))) {
        const vendorRows = [];
        for (const row of grouped.rows.filter((row) => row.vendor === vendor)) {
          const versions = row.versions.map(toVersion).filter(Boolean);
          const touch = window.matchMedia?.("(pointer: coarse)")?.matches;
          const control = touch ? 44 : 24,
            step = control + 8,
            baseline = touch ? 64 : 48;
          const labelEnds = [];
          // Partition pointer targets between nearby dates without moving their glyphs.
          const positions = [...new Set(versions.map((v) => v.px))].sort(
            (a, b) => a - b,
          );
          positions.forEach((px, i) => {
            const members = versions.filter((v) => v.px === px);
            const left = Math.max(
              px - 10,
              i ? (positions[i - 1] + px) / 2 : px - 10,
            );
            const right = Math.min(
              px + 10,
              i + 1 < positions.length ? (positions[i + 1] + px) / 2 : px + 10,
            );
            members.forEach((v, j) => {
              v.hitWidth = (right - left) / members.length;
              v.hitLeft = left - px + j * v.hitWidth;
              v.hitOffset = -v.hitLeft;
              v.glyphLeft = -v.hitLeft - 7;
              v.rimLeft = -v.hitLeft - 14;
            });
          });
          for (const v of versions) {
            // Only labels alternate; every marker and the main successor line stay on one baseline.
            const nameWidth = Math.min(
              150,
              Math.max(20, v.label.length * 6 + (v.multiple ? 18 : 0)),
            );
            const labelLeft = Math.max(-nameWidth / 2, control + 4 - v.px);
            const left = v.px + labelLeft - control,
              right = v.px + labelLeft + nameWidth;
            let lane = labelEnds.findIndex((end) => end + 8 <= left);
            if (lane < 0) lane = labelEnds.length;
            labelEnds[lane] = right;
            v.top = baseline;
            v.labelLane = lane;
            v.labelTop =
              lane === 1 ? -(control + 14) : 18 + Math.max(0, lane - 1) * step;
            v.labelLeft = labelLeft;
            v.labelWidth = nameWidth;
            v.hideLeft = labelLeft - control;
            v.ring = v.reasoning
              ? `0 0 0 2px #141518,0 0 0 3px ${MC.V[vendor].color}`
              : "none";
          }
          const baseHeight =
            baseline +
            18 +
            Math.max(0, labelEnds.length - 2) * step +
            control +
            10;
          let treeBottom = baseHeight;
          for (const v of versions.filter((v) => v.expanded)) {
            const reverse = v.px + 280 > x(end);
            v.treeLeft = reverse ? Math.max(8, v.px - 264) : v.px + 44;
            v.treeDirection = reverse ? "row-reverse" : "row";
            const anchor = v.treeLeft + (reverse ? 210 : 10);
            v.models = v.models.map((m, i) => ({
              ...m,
              treeTop: treeBottom + i * 56,
              branchPath: `M${v.px},${v.top + 12} V${treeBottom + i * 56 + 22} H${anchor}`,
            }));
            treeBottom += v.models.length * 56 + 12;
          }
          const predictions = (predictionsBySeries.get(row.id) || []).map(
            (f, i) => {
              const source = versions.find((v) =>
                v.models.some((m) => m.id === f.id),
              );
              const left = x(Math.max(Date.parse(f.start), today)),
                right = x(Date.parse(f.end));
              const target = x(Math.max(Date.parse(f.target), today)),
                top = treeBottom + 16 + i * trackStep;
              // Keep the text clear of the pinned series column after “跳到推测区”.
              const labelLeft = mobile
                ? Math.max(x(today) - 18, target - Math.max(labelWidth, 180))
                : Math.max(8, Math.min(target - 130, x(end) - 268));
              return {
                ...f,
                labelTag: f.hasFutureTarget
                  ? t("推测", "Forecast")
                  : t("推测剩余窗口", "Remaining window"),
                displayWindow: f.remainingWindow,
                left,
                top,
                hitTop: top - 12,
                width: Math.max(20, right - left),
                rangeWidth: Math.max(2, right - left),
                markerLeft: target - left,
                labelWidth,
                labelLeft: labelLeft - left,
                connector: `M${source.px},${source.top + 12} V${top} H${left}`,
                action: en
                  ? `Successor to ${f.name}. ${f.status}. Remaining window ${f.remainingWindow}. ${f.hasFutureTarget ? `Median estimate ${f.target}.` : "The median date has passed."} Independent forecast based on past announcements. View calculation.`
                  : `${f.name} 的下一代，${f.status}，剩余窗口 ${f.remainingWindow}，${f.hasFutureTarget ? `参考日期 ${f.target}` : "参考日已过，不给出单日推测"}。历史推测，非厂商预告。查看计算依据`,
                ...preview(
                  [],
                  `${f.name} → ${t("下一代", "Next generation")}`,
                  { forecast: f },
                ),
                ...forecastLink(f.id),
              };
            },
          );
          const earlier =
            range.mode === "all"
              ? []
              : row.models.filter(
                  (m) => MC.timeline.dateBounds(m.date)[1] < range.start,
                );
          const historyOpen =
            earlier.length > 0 && (s.history || []).includes(row.id);
          vendorRows.push({
            key: row.id,
            isLine: true,
            archive: false,
            family: row.family,
            n: versions.reduce((n, v) => n + v.n, 0),
            versions,
            links: MC.timeline.versionLinks(versions).map(linkPreview),
            forecasts: predictions,
            hasForecasts: predictions.length > 0,
            forecastNotes: (notesBySeries.get(row.id) || []).map((f) => ({
              ...f,
              className: f.overdue ? "forecast-note-overdue" : "",
              text: `${f.name} · ${f.overdue ? "" : t("依据不足：", "Insufficient data · ")}${f.reason}`,
              ...forecastLink(f.id),
            })),
            height:
              treeBottom +
              predictions.length * trackStep +
              (predictions.length ? 12 : 0),
            ...hideSeries(row),
            hasHistory: earlier.length > 0,
            historyOpen,
            history: earlier.map(chip),
            historyId: `history-${row.id}`,
            historyLabel: historyOpen
              ? t("收起历史", "Hide history")
              : en
                ? `${earlier.length} earlier`
                : `··· 早期 ${earlier.length} 个型号`,
            historyAction: en
              ? `${historyOpen ? "Hide" : "Show"} ${earlier.length} earlier model${earlier.length === 1 ? "" : "s"} in ${MC.V[vendor].label} ${row.family}`
              : `${MC.V[vendor].label} ${row.family}：${historyOpen ? "收起历史" : `展开早期 ${earlier.length} 个型号`}`,
            toggleHistory: () =>
              set({ history: tog(s.history || [], row.id), hover: null }),
          });
        }
        const archived = grouped.archived.filter(
          (row) => row.vendor === vendor,
        );
        if (archived.length) {
          const archiveOpen = (s.archives || []).includes(vendor);
          vendorRows.push({
            key: `archive-${vendor}`,
            isLine: false,
            archive: true,
            archiveOpen,
            archiveId: `archive-${vendor}`,
            archiveModels: archived.reduce(
              (n, row) => n + row.models.length,
              0,
            ),
            archiveLabel: `${archiveOpen ? "▾" : "▸"} ${en ? `${archived.length} series outside this range` : `窗口外系列 ${archived.length} 条`}`,
            archivedRows: archived.map((row) => ({
              key: row.id,
              family: row.family,
              models: row.models.map(chip),
              ...hideSeries(row),
            })),
            toggleArchive: () =>
              set({ archives: tog(s.archives || [], vendor), hover: null }),
          });
        }
        vendorRows.forEach((row, i) =>
          rows.push({
            ...row,
            group: i === 0,
            vendorLabel: MC.V[vendor].label,
            color: MC.V[vendor].color,
            vendorCount: vendorCounts.get(vendor) || 0,
            canFocusVendor: s.vendors.length !== 1 || s.vendors[0] !== vendor,
            focusLabel: en
              ? `Show only ${MC.V[vendor].label}`
              : `只看 ${MC.V[vendor].label}`,
            focusVendor: () => set({ vendors: [vendor], hover: null }),
          }),
        );
      }
      out.tl = {
        width: x(end),
        years,
        quarters,
        todayPx: x(today),
        futureWidth: x(end) - x(today),
        futureLabelLeft: x(today) + 24,
        hasForecasts: forecasts.length > 0,
        hasFutureForecasts,
        noForecasts: forecasts.length === 0,
        forecastCount: forecasts.length,
        seeForecast: go("forecast"),
        forecastHref: MC.route.serialize({ ...s, view: "forecast", id: null }),
        panForecast: (e) =>
          e.currentTarget
            .closest("section")
            ?.querySelector(".timeline-scroll")
            ?.scrollTo({
              left: Math.max(0, x(today) - (mobile ? 24 : 80)),
              behavior: "smooth",
            }),
        rows,
        recent: range.mode !== "all",
        all: range.mode === "all",
        rangeLabel:
          range.mode === "all"
            ? t("全部历史", "All time")
            : `${range.startDate} — ${range.endDate}`,
        showRecent: changeWindow("recent"),
        showAll: changeWindow("all"),
        rowCount: grouped.rows.length,
        archiveCount: grouped.archived.length,
        visibleCount: models.length,
        pxPerYear: P,
        onZoom: (e) => set({ px: +e.target.value, autoScale: false }),
        panLeft: pan(-1),
        panRight: pan(1),
      };
      const hovered = (s.hover?.ids || [])
        .map((id) => fullModels.find((m) => m.id === id))
        .filter(Boolean);
      const h = hovered.length === 1 ? hovered[0] : null;
      out.hover =
        s.hover?.line || s.hover?.forecast
          ? { ...s.hover, position: s.hover.above ? "bottom" : "top" }
          : hovered.length
            ? {
                ...s.hover,
                position: s.hover.above ? "bottom" : "top",
                title: h ? h.name : s.hover.title,
                m: h,
                group: !h,
                count: hovered.length,
                models: hovered.slice(0, 6),
                remaining: Math.max(0, hovered.length - 6),
                caps: h?.capLabels || [],
                bench: h?.benchmarks.slice(0, 3) || [],
                hasBench: !!h?.benchmarks.length,
                hasCaps: !!h?.caps.length,
              }
            : null;
    }

    if (out.isTrends || out.isArch || out.isDetail)
      Object.assign(out, MC.inspect(s, set, models, go, opts));
    return out;
  }
  MC.vm = vm;
})();
