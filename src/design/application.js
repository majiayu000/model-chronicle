class Component extends DCLogic {
  // Only the time axis is paged. Filtering, totals, search and export always
  // use the entire catalog, including rows beyond the current viewport.
  rowLimit = 12;
  showAllRows(focusNext = false, endEvent) {
    const scroller = document.querySelector(".timeline-scroll");
    if (!scroller?.querySelector(".timeline-load")) return;
    endEvent?.preventDefault();
    if (
      !focusNext &&
      document.activeElement === scroller.querySelector(".timeline-load")
    )
      scroller.focus({ preventScroll: true });
    const previous = scroller.querySelectorAll(
      "button:not(.timeline-load), a[href]",
    ).length;
    this.rowLimit = Infinity;
    this.setState({ hover: null }, () => {
      if (endEvent) scroller.scrollTop = scroller.scrollHeight;
      if (focusNext)
        scroller.querySelectorAll("button, a[href]")[previous]?.focus();
    });
  }
  state = { ready: false };
  en =
    typeof document !== "undefined" && document.documentElement?.lang === "en";
  update(p) {
    const patch = { ...p };
    if (!Object.hasOwn(patch, "hover")) patch.hover = null;
    if (Object.hasOwn(patch, "hiddenModels")) {
      patch.hiddenModels = window.MC.visibility.normalize(patch.hiddenModels);
      try {
        patch.hiddenPersistent = window.MC.visibility.save(
          window.localStorage,
          patch.hiddenModels,
        );
      } catch {
        patch.hiddenPersistent = false;
      }
    }
    this.setState(patch, () => {
      if (
        Object.hasOwn(patch, "hiddenModels") ||
        Object.hasOwn(patch, "hiddenManager")
      ) {
        const target = this.state.hiddenManager
          ? document.querySelector("[data-hidden-close]")
          : patch.hideUndo?.length
            ? document.querySelector("[data-hide-undo]")
            : document.querySelector("[data-hidden-recovery]") ||
              document.querySelector("[data-hidden-manager]");
        target?.focus({ preventScroll: true });
      }
      const MC = window.MC;
      if (!MC?.route) return;
      const hash = MC.route.serialize(this.state);
      if (hash !== window.location.hash) {
        const major =
          p.view !== undefined ||
          p.id !== undefined ||
          p.cmp !== undefined ||
          p.window !== undefined ||
          p.month !== undefined ||
          p.history !== undefined ||
          p.archives !== undefined ||
          p.variants !== undefined ||
          p.vendors !== undefined;
        window.history[major ? "pushState" : "replaceState"]({}, "", hash);
      }
    });
  }
  componentDidMount() {
    let preference;
    try {
      preference = window.MC.visibility.load(window.localStorage);
    } catch {
      preference = { ids: [], persistent: false };
    }
    const tick = () =>
      window.MC &&
      window.MC.vm &&
      window.MC.ext &&
      window.MC.ext2 &&
      window.MC.route &&
      window.MC.models
        ? this.setState({
            ...window.MC.initState(),
            ...window.MC.route.parse(window.location.hash),
            hiddenModels: preference.ids,
            hiddenPersistent: preference.persistent,
            ready: true,
          })
        : setTimeout(tick, 30);
    tick();
    this._route = () =>
      this.setState({
        ...window.MC.initState(),
        ...window.MC.route.parse(window.location.hash),
        ready: true,
      });
    window.addEventListener("popstate", this._route);
    window.addEventListener("hashchange", this._route);
    this._key = (e) => {
      if (!this.state.ready) return;
      if (this.state.view === "timeline" && !this.state.pal) {
        const find = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f";
        if (find) this.showAllRows();
        if (e.key === "End" && e.target?.closest?.(".timeline-scroll"))
          this.showAllRows(false, e);
      }
      if (this.state.pal && e.key === "Tab") {
        const dialog = document.querySelector('[data-search-dialog="true"]');
        const nodes = [
          ...(dialog?.querySelectorAll(
            "a[href],button:not([disabled]),input",
          ) || []),
        ];
        const first = nodes[0],
          last = nodes.at(-1);
        if (
          e.shiftKey &&
          (document.activeElement === first ||
            !dialog?.contains(document.activeElement))
        ) {
          e.preventDefault();
          last?.focus();
        } else if (
          !e.shiftKey &&
          (document.activeElement === last ||
            !dialog?.contains(document.activeElement))
        ) {
          e.preventDefault();
          first?.focus();
        }
      }
      if (e.key === "Escape" && this.state.hover) {
        this.update({ hover: null });
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        this.update({
          pal: !this.state.pal,
          q: "",
          searchIndex: 0,
          searchAll: false,
        });
        return;
      }
      if (e.key === "Escape" && this.state.pal) {
        this.update({ pal: false });
        return;
      }
      if (e.key === "Escape" && this.state.hiddenManager) {
        this.update({ hiddenManager: false });
        return;
      }
      if (
        this.state.pal ||
        /input|textarea|select/i.test((e.target && e.target.tagName) || "")
      )
        return;
      if (e.key === "/") {
        e.preventDefault();
        this.update({ pal: true, q: "", searchIndex: 0, searchAll: false });
        return;
      }
      const map = {
        1: "timeline",
        2: "trends",
        3: "arch",
        4: "catchup",
        5: "cost",
        6: "life",
        7: "compare",
        8: "forecast",
      };
      if (map[e.key]) this.update({ view: map[e.key], id: null, hover: null });
      else if (e.key === "Escape" && this.state.view === "detail")
        this.update({ view: "timeline", id: null });
    };
    window.addEventListener("keydown", this._key);
    this._resize = () =>
      this.setState({ viewportWidth: window.innerWidth, hover: null });
    window.addEventListener("resize", this._resize);
    this._scroll = (event) => {
      const target = event?.target;
      if (
        target?.classList?.contains("timeline-scroll") &&
        target.scrollTop > 0 &&
        target.scrollHeight - target.scrollTop < target.clientHeight * 2.25 &&
        target.querySelector(".timeline-load:not(:focus)")
      ) {
        this.rowLimit += 24;
        this.setState({ hover: null });
      } else if (this.state.hover) this.setState({ hover: null });
    };
    window.addEventListener("scroll", this._scroll, true);
  }
  componentDidUpdate() {
    const dialog = document.querySelector('[data-search-dialog="true"]');
    if (dialog && !this._searchDialog) {
      this._searchReturn = document.activeElement;
      const input = dialog.querySelector("input");
      input?.focus();
      // WebKit can ignore focus until the newly opened dialog has layout.
      if (input && !dialog.contains(document.activeElement)) {
        requestAnimationFrame(() => {
          if (input.isConnected && !dialog.contains(document.activeElement))
            input.focus();
        });
      }
    } else if (!dialog && this._searchDialog) {
      this._searchReturn?.focus?.({ preventScroll: true });
    }
    this._searchDialog = dialog;
    if (dialog)
      dialog
        .querySelector('[data-search-active="true"]')
        ?.scrollIntoView({ block: "nearest" });
    if (this.state.ready) {
      document.documentElement.dataset.appReady = "true";
      document.getElementById("site-loading")?.remove();
    }
    if (this.state.hover) {
      const preview = document.querySelector(".model-preview");
      if (preview) {
        const r = preview.getBoundingClientRect();
        const top = Math.max(
          12,
          Math.min(r.top, window.innerHeight - r.height - 12),
        );
        if (top !== r.top) {
          preview.style.top = `${top}px`;
          preview.style.bottom = "auto";
        }
      }
    }
    const key = `${this.state.view}/${this.state.window}/${this.state.lifeMode}/${this.state.vendors}/${this.state.tiers}/${this.state.caps}`;
    const inForecast = this.state.view === "forecast";
    const previousCard = inForecast && window.history.state?.forecast;
    const forecastId =
      inForecast &&
      (previousCard?.id || (this.state.id && `forecast-${this.state.id}`));
    if (forecastId && this._forecastId !== forecastId) {
      const card = document.getElementById(forecastId);
      if (card) {
        const archive = card.closest(".forecast-archive");
        if (archive) archive.open = true;
        const evidence = card.querySelector(".forecast-evidence");
        if (evidence) evidence.open = previousCard?.open ?? true;
        // 浏览器在 popstate 后恢复滚动位置，等这一帧完成再对齐目标。
        requestAnimationFrame(() => {
          if (card.isConnected && this._forecastId === forecastId) {
            card.focus({ preventScroll: true });
            if (previousCard) {
              window.scrollBy(
                0,
                card.getBoundingClientRect().top - previousCard.top,
              );
            } else {
              card.scrollIntoView({ block: "start" });
            }
          }
        });
      }
    }
    this._forecastId = forecastId;
    if (key !== this._timelineViewportKey) {
      this._timelineViewportKey = key;
      const scroller = document.querySelector(".timeline-scroll, .life-plot");
      if (scroller) scroller.scrollTo(0, 0);
    }
  }
  componentWillUnmount() {
    window.removeEventListener("keydown", this._key);
    window.removeEventListener("popstate", this._route);
    window.removeEventListener("hashchange", this._route);
    window.removeEventListener("resize", this._resize);
    window.removeEventListener("scroll", this._scroll, true);
  }
  clockEl() {
    if (!this._Clock) {
      this._Clock = class extends React.Component {
        state = { t: new Date() };
        componentDidMount() {
          this.i = setInterval(() => this.setState({ t: new Date() }), 1000);
        }
        componentWillUnmount() {
          clearInterval(this.i);
        }
        render() {
          return React.createElement(
            "span",
            null,
            this.state.t.toISOString().slice(11, 19) + " UTC",
          );
        }
      };
    }
    return React.createElement(this._Clock);
  }
  linksEl(row, width) {
    const h = React.createElement;
    return h(
      "svg",
      {
        className: "series-link-svg",
        width,
        height: row.height,
        role: "img",
        "aria-label": this.en
          ? row.family + " succession links"
          : `${row.family} 已记录的继任关系`,
      },
      ...row.versions
        .filter((v) => v.expanded)
        .flatMap((v) =>
          v.models.map((m) =>
            h(
              "g",
              { key: `branch-${m.id}` },
              h("path", {
                d: m.branchPath,
                fill: "none",
                stroke: row.color,
                strokeWidth: 1.5,
                className: "model-branch",
                "aria-hidden": true,
              }),
              h("path", {
                d: m.branchPath,
                fill: "none",
                stroke: "transparent",
                strokeWidth: 14,
                className: "series-link-hit",
                onMouseEnter: m.enter,
                onMouseLeave: m.leave,
              }),
            ),
          ),
        ),
      ...row.links.map((link) => {
        const x1 = link.source.px + 8,
          x2 = link.target.px - 8,
          y = link.source.top;
        const sourceIndex = row.versions.indexOf(link.source),
          targetIndex = row.versions.indexOf(link.target);
        const branch = Math.abs(targetIndex - sourceIndex) > 1;
        const d = branch
          ? `M${x1},${y} Q${(x1 + x2) / 2},${y - 36} ${x2},${y}`
          : `M${x1},${y} H${x2}`;
        const showGap = link.gap && !branch && x2 - x1 >= 64;
        return h(
          "g",
          { key: link.key, className: "series-connection" },
          h("path", {
            d,
            className: "series-link",
            fill: "none",
            stroke: row.color,
            strokeWidth: 2,
            "data-relations": link.pairs.length,
          }),
          h("path", {
            d,
            className: "series-link-hit",
            fill: "none",
            stroke: "transparent",
            strokeWidth: 18,
            tabIndex: 0,
            role: "img",
            "aria-label": link.title,
            onMouseEnter: link.enter,
            onMouseMove: link.enter,
            onMouseLeave: link.leave,
            onFocus: link.enter,
            onBlur: link.leave,
          }),
          showGap
            ? h(
                "text",
                {
                  x: (x1 + x2) / 2,
                  y: y - 9,
                  textAnchor: "middle",
                  className: "series-link-gap",
                },
                link.gap,
              )
            : null,
        );
      }),
      ...row.forecasts.map((f) =>
        h("path", {
          key: `forecast-${f.id}`,
          d: f.connector,
          className: "prediction-connector",
          fill: "none",
          "aria-hidden": true,
        }),
      ),
    );
  }
  heatmap(models, today, peak) {
    const cnt = {};
    models.forEach((m) => {
      const k = String(m.date).slice(0, 7);
      cnt[k] = (cnt[k] || 0) + 1;
    });
    const max = peak || Math.max(1, ...Object.values(cnt));
    const ys = models.map((m) => +String(m.date).slice(0, 4)).filter(Boolean);
    const y0 = Math.min(Number(today.slice(0, 4)), ...ys),
      y1 = Math.max(...ys, Number(today.slice(0, 4)));
    const nowK = today.slice(0, 7),
      rows = [];
    for (let y = y0; y <= y1; y++)
      rows.push({
        y,
        cells: Array.from({ length: 12 }, (_, i) => {
          const k = y + "-" + String(i + 1).padStart(2, "0"),
            n = cnt[k] || 0,
            future = k > nowK,
            intensity = n / max;
          return {
            month: k,
            canPick: !future && n > 0,
            selected: this.state.month === k,
            tip:
              k +
              (future ? (this.en ? " · Upcoming" : " · 尚未到来") : " · " + n),
            label: this.en
              ? k +
                " · " +
                (future ? "Upcoming" : n + (n === 1 ? " model" : " models")) +
                (k === nowK ? " through " + today : "")
              : `${k}：${future ? "尚未到来" : `${n} 个型号`}${k === nowK ? `，截至 ${today}` : ""}`,
            count: future ? "—" : n,
            color: future
              ? "#62656d"
              : intensity >= 0.4
                ? "#141518"
                : "#ecebe6",
            bg: future
              ? "transparent"
              : `rgb(${Math.round(28 + 184 * intensity)},${Math.round(29 + 216 * intensity)},${Math.round(33 + 27 * intensity)})`,
            ol:
              k === nowK
                ? "1px solid #ecebe6"
                : future
                  ? "1px dashed #26282d"
                  : "none",
          };
        }),
      });
    return rows;
  }
  renderVals() {
    const t = (zh, english) => (this.en ? english : zh);
    const showHero = this.props.showHero ?? true;
    const base = { clock: this.clockEl() };
    if (!this.state.ready || !window.MC || !window.MC.vm)
      return {
        ...base,
        mode: "LOADING",
        total: "…",
        heroTotal: "…",
        heatTotal: "…",
        coverageTotal: "…",
        statLabel: t("收录模型", "Models"),
        shown: "…",
        priceCount: "…",
        benchmarkCount: "…",
        vendorCount: "…",
        coverage: {
          ga: "…",
          pricing: "…",
          benchmark: "…",
          evaluation: "…",
          comparable: "…",
          architecture: "…",
          lifecycle: "…",
          stale: "…",
        },
        span: "",
        heat: [],
        nav: [],
        vendorChips: [],
        tierChips: [],
        capChips: [],
        showFilters: true,
        isTimeline: false,
        hero: showHero,
        filterGap: showHero ? 0 : 24,
      };
    const MC = window.MC,
      set = (p) => this.update(p);
    const v = MC.vm(this.state, set, {
      up: "#7ee081",
      down: "#ff6b5b",
      muted: "#858892",
    });
    Object.assign(v, base, MC.ext(this.state, set), MC.ext2(this.state, set));
    if (v.tl) {
      const rows = v.tl.rows;
      // A shared link may have expanded a late series or provider archive.
      const expanded = rows.findLastIndex(
        (row) =>
          row.archiveOpen ||
          row.historyOpen ||
          row.versions?.some((version) => version.expanded),
      );
      // Keep the newly exposed rows mounted when the visitor closes a shared
      // expansion. Keyboard focus and the next scroll both depend on this.
      this.rowLimit = Math.max(this.rowLimit, expanded + 1);
      if (this.rowLimit < rows.length) {
        v.tl.rows = rows.slice(0, this.rowLimit);
        v.tl.moreRows = t("显示剩余全部系列", "Show all remaining series");
        v.tl.showRemaining = () => this.showAllRows(true);
      }
      for (const row of v.tl.rows) {
        if (row.isLine) row.linksEl = this.linksEl(row, v.tl.width);
      }
    }
    // Native option text avoids the template runtime's interpolation spans inside <option>.
    const focus = v.vendorFocus;
    v.vendorSelect = React.createElement(
      "select",
      {
        id: "vendor-focus",
        "aria-label": t("只看某个厂商", "Filter by vendor"),
        value: focus.value,
        onChange: focus.change,
      },
      React.createElement(
        "option",
        { value: "all" },
        t("全部厂商", "All vendors"),
      ),
      focus.custom
        ? React.createElement(
            "option",
            { value: "custom", disabled: true },
            focus.customLabel,
          )
        : null,
      ...focus.options.map((option) =>
        React.createElement(
          "option",
          { key: option.id, value: option.id },
          option.label,
        ),
      ),
    );
    if (v.isCompare) v.showFilters = false;
    v.nav = v.nav.concat(
      [
        ["catchup", t("开源追赶", "Catch-up")],
        ["cost", t("能力成本", "Cost")],
        ["life", t("在役状态", "Lifecycle")],
        ["compare", t("对比", "Compare")],
        ["forecast", t("发布推测", "Forecast")],
      ].map(([k, label]) => ({
        label,
        view: k,
        on: this.state.view === k,
        go: (e) => {
          e.preventDefault();
          set({ view: k, id: null, hover: null });
          window.scrollTo(0, 0);
        },
      })),
    );
    const TX = "#ecebe6",
      MU = "#9a9ca3",
      FA = "#858892",
      LN = "#26282d",
      ACC = "#d4f53c";
    v.mode =
      {
        timeline: "TIMELINE",
        trends: "TRENDS",
        arch: "ARCH",
        catchup: "CATCH-UP",
        cost: "COST",
        life: "LIFECYCLE",
        compare: "COMPARE",
        forecast: "FORECAST",
        detail: "DETAIL",
      }[this.state.view] || "READY";
    v.hero = showHero && !v.isDetail;
    v.filterGap = v.hero ? 0 : 24;
    v.pageTitle = v.isTimeline
      ? t("大模型编年史", "Model Chronicle")
      : this.en && this.state.view === "arch"
        ? "Architecture"
        : v.nav.find((n) => n.on)?.label;
    v.brandCount = MC.VENDORS.length;
    v.lastReview = MC.models.reduce(
      (last, m) => (m.verified_at > last ? m.verified_at : last),
      "",
    );
    v.heatOpen = !!this.state.heatOpen;
    v.toggleHeat = () => set({ heatOpen: !this.state.heatOpen });
    v.pickMonth = (event) => {
      const value = event.currentTarget.dataset.month;
      set({
        month: this.state.month === value ? null : value,
        expandNews: false,
      });
    };
    v.vendorSummary =
      this.state.vendors.length === MC.VENDORS.length
        ? t("全部厂商", "All vendors")
        : this.en
          ? this.state.vendors.length + " selected"
          : "已选 " + this.state.vendors.length + " 家";
    v.clearVendors = () => set({ vendors: [] });
    v.resetFilters = () =>
      set({ vendors: MC.VENDORS.slice(), tiers: MC.TIERS.slice(), caps: [] });
    v.anyFilters =
      focus.canReset ||
      this.state.tiers.length !== MC.TIERS.length ||
      this.state.caps.length;
    const stats = v.statsModels;
    v.heroTotal = stats.length;
    v.statLabel = v.isTimeline
      ? v.range.mode === "all"
        ? t("历史模型 · 筛选后", "All time · filtered")
        : t("窗口内模型 · 筛选后", "In range · filtered")
      : t("收录模型", "Models");
    v.coverageTotal = stats.length;
    v.vendorCount = new Set(stats.map((m) => m.vendor)).size;
    v.priceCount = stats.filter(
      (m) =>
        m.specs.pricing.input_per_mtok != null &&
        m.specs.pricing.output_per_mtok != null,
    ).length;
    v.benchmarkCount = stats.filter((m) => m.benchmarks.length > 0).length;
    v.coverage = {
      ga: stats.filter((m) => !!m.dates.ga).length,
      pricing: v.priceCount,
      benchmark: v.benchmarkCount,
      evaluation: stats.filter((m) => m.benchmarks.some((b) => !!b.evaluation))
        .length,
      comparable: stats.filter((m) =>
        m.benchmarks.some((b) => b.comparison_group && b.evaluation),
      ).length,
      architecture: stats.filter((m) => !!m.arch).length,
      lifecycle: stats.filter((m) => !!m.dates.deprecated || !!m.dates.retired)
        .length,
      stale: stats.filter(
        (m) => (Date.now() - Date.parse(m.verified_at)) / 864e5 > 90,
      ).length,
    };
    v.heatTotal = v.heatModels.length;
    // Keep the same color scale across filters and date windows.
    const monthlyTotals = {};
    MC.models
      .filter((m) => m.date <= MC.today)
      .forEach((m) => {
        monthlyTotals[m.month] = (monthlyTotals[m.month] || 0) + 1;
      });
    v.heatMax = Math.max(1, ...Object.values(monthlyTotals));
    v.heatAsOf = MC.today;
    v.heat = this.heatmap(v.heatModels, MC.today, v.heatMax);
    const ys = stats.map((m) => Number(m.date.slice(0, 4)));
    v.span =
      v.isTimeline && v.range.mode === "recent"
        ? v.range.startDate + " → " + v.range.endDate
        : ys.length
          ? Math.min(...ys) + " → " + Math.max(...ys)
          : t("暂无匹配模型", "No matching models");
    v.nav.forEach((n, i) => {
      n.fullLabel = this.en && n.view === "arch" ? "Architecture" : n.label;
      n.off = !n.on;
      n.key = i + 1;
      n.href = MC.route.serialize({ ...this.state, view: n.view, id: null });
    });
    v.vendorChips.forEach((c) => {
      c.fg = c.on ? TX : FA;
      c.bd = c.on ? "#33363c" : LN;
      c.bg = c.on ? "#1b1c20" : "transparent";
      c.dotOp = c.on ? 1 : 0.3;
    });
    v.tierChips.forEach((c) => {
      c.fg = c.on ? TX : FA;
      c.bd = c.on ? "#33363c" : LN;
      c.bg = c.on ? "#1b1c20" : "transparent";
    });
    v.capChips.forEach((c) => {
      c.fg = c.on ? "#0e0f11" : MU;
      c.bd = c.on ? ACC : LN;
      c.bg = c.on ? ACC : "transparent";
    });
    if (v.trend) {
      v.trend.tabs.forEach((t) => {
        t.bg = t.on ? TX : "transparent";
        t.fg = t.on ? "#0e0f11" : MU;
        t.bd = t.on ? TX : LN;
      });
      v.trend.points.forEach((p) => {
        p.fill = p.open == null ? "#858892" : p.open ? "#141518" : p.color;
        p.layer = p.emphasis === 1 ? 3 : 2;
        p.tip = p.name + " · " + p.score + " · " + p.date + " · " + p.protocol;
      });
      v.trend.bestClosedAny = v.trend.bestAll;
    }
    for (const groupList of [
      v.trend?.groups,
      v.cu?.groups,
      v.co?.groups,
      ...(v.cp?.bench || []).map((r) => r.groups),
    ]) {
      if (groupList)
        groupList.forEach((g) => {
          g.bg = g.on ? "#d4f53c" : "#141518";
          g.fg = g.on ? "#0e0f11" : "#9a9ca3";
        });
    }
    if (v.trend) v.trend.noGroups = !v.trend.groups.length;
    if (v.cu) v.cu.noGroups = !v.cu.groups.length;
    if (v.co) v.co.noGroups = !v.co.groups.length;
    const tabStyle = (t) => {
      t.bg = t.on ? TX : "transparent";
      t.fg = t.on ? "#0e0f11" : MU;
      t.bd = t.on ? TX : LN;
    };
    if (v.cu) v.cu.tabs.forEach(tabStyle);
    if (v.co) v.co.tabs.forEach(tabStyle);
    if (v.li)
      v.li.modes.forEach((t) => {
        t.bg = t.on ? "#26282d" : "transparent";
        t.fg = t.on ? TX : MU;
      });
    if (v.arch)
      v.arch.points.forEach((p) => {
        p.dense = !p.moe;
        p.tip = p.name + " · " + p.params;
      });
    if (v.d) {
      const c = v.d.m.color;
      v.d.specRows.forEach((r, i) => {
        r.ln = i + 1;
      });
      v.d.life.forEach((l) => {
        l.dot = l.done ? ACC : "#33363c";
      });
      v.d.line.forEach((x) => {
        x.dot = x.cur ? c : "#33363c";
        x.weight = x.cur ? 600 : 400;
        x.fg = x.cur ? TX : MU;
      });
      if (v.d.diag && v.d.diag.experts)
        v.d.diag.experts.forEach((e) => {
          e.bg = e.active ? ACC : "transparent";
          e.bd = e.active ? ACC : "#33363c";
        });
      v.d.noSources = !v.d.hasSources;
    }
    v.exportFiltered = () =>
      window.MCCatalog.download(v.exportModels, "model-selection.csv");
    v.goHome = (e) => {
      e.preventDefault();
      set({ view: "timeline", id: null, month: null, expandNews: false });
      window.scrollTo(0, 0);
    };
    return v;
  }
}
