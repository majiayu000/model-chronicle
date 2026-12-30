// 发布推测只读取已收录的继任链，不生成模型记录或官方发布日期。
(function () {
  const MC = window.MC;
  const { t, fmtDays } = MC;
  const DAY = 864e5;
  const iso = (t) => new Date(t).toISOString().slice(0, 10);
  const exact = (d) => d?.length === 10;
  const quantile = (sorted, p) => {
    const index = (sorted.length - 1) * p;
    const lo = Math.floor(index),
      hi = Math.ceil(index);
    return sorted[lo] + (sorted[hi] - sorted[lo]) * (index - lo);
  };

  function forecast(s) {
    const today = MC.today;
    const now = Date.parse(today);
    // 与在役状态页相同，仅知月份的弃用或下线到次月才确认。
    const reached = (d) =>
      !!d && (exact(d) ? d <= today : d < today.slice(0, 7));
    // 先找完整继任链的末代，再筛选；筛选不能把旧模型变成“最新一代”。
    const known = MC.models.filter(
      (m) => (m.dates.announced || m.dates.ga) <= today,
    );
    const byId = new Map(known.map((m) => [m.id, m]));
    const succeeded = new Set(known.map((m) => m.predecessor));
    const heads = known.filter((m) => !succeeded.has(m.id));
    const available = [],
      overdue = [],
      insufficient = [];
    let ended = 0;
    for (const latest of heads) {
      if (
        !s.vendors.includes(latest.vendor) ||
        !s.tiers.includes(latest.tier) ||
        !s.caps.every((c) =>
          c === "open" ? latest.open_weights : latest.caps.includes(c),
        )
      )
        continue;
      if (reached(latest.dates.deprecated) || reached(latest.dates.retired)) {
        ended++;
        continue;
      }
      const chain = [];
      for (let m = latest; m; m = byId.get(m.predecessor)) chain.unshift(m);
      const pairs = chain.slice(1).map((to, i) => {
        const from = chain[i];
        const start = from.dates.announced,
          end = to.dates.announced;
        return {
          from,
          to,
          start,
          end,
          days:
            exact(start) && exact(end)
              ? (Date.parse(end) - Date.parse(start)) / DAY
              : null,
        };
      });
      // 只用相邻、精确到天、正间隔的宣布日期；不跨过缺失记录拼接周期。
      const usable = pairs.filter((p) => p.days !== null && p.days > 0);
      const samples = usable.slice(-5);
      const row = {
        id: latest.id,
        name: latest.name,
        vendor: latest.vendorLabel,
        tier: latest.tierLabel,
        color: latest.color,
        date:
          latest.dates.announced ||
          t("未收录宣布日", "Announcement date unknown"),
        verified: latest.verified_at,
        count: samples.length,
        samples: samples.map((p) => ({
          from: p.from.name,
          to: p.to.name,
          start: p.start,
          end: p.end,
          days: p.days,
          fromId: p.from.id,
          toId: p.to.id,
        })),
        excluded: pairs.length - usable.length,
        earlier: usable.length - samples.length,
      };
      if (!exact(latest.dates.announced) || samples.length < 3) {
        row.reason = !exact(latest.dates.announced)
          ? t(
              "最新型号缺少精确到天的宣布日期",
              "The latest model has no exact announcement date.",
            )
          : t(
              `仅有 ${samples.length} 个有效周期，至少需要 3 个`,
              `${samples.length || "No"} usable ${samples.length === 1 ? "interval" : "intervals"}. At least 3 are required.`,
            );
        insufficient.push(row);
        continue;
      }
      const gaps = samples.map((p) => p.days).sort((a, b) => a - b);
      const median = quantile(gaps, 0.5);
      const referenceDays = Math.round(median);
      const low = Math.floor(quantile(gaps, 0.25)),
        high = Math.ceil(quantile(gaps, 0.75));
      const anchor = Date.parse(latest.dates.announced);
      const target = anchor + referenceDays * DAY,
        start = anchor + low * DAY,
        end = anchor + high * DAY;
      const elapsed = Math.round((now - anchor) / DAY);
      const passed = now > end;
      const remainingStart = iso(Math.max(start, now));
      const remainingWindow = passed
        ? null
        : remainingStart === iso(end)
          ? remainingStart
          : `${remainingStart} — ${iso(end)}`;
      const horizon = Math.max(high, elapsed, 1) * 1.12;
      Object.assign(row, {
        median,
        elapsed,
        overdue: passed,
        hasFutureTarget: target >= now,
        remainingWindow,
        reason: passed
          ? t(
              "历史周期已过，暂无法推测未来日期",
              "The historical window has passed. No future date can be estimated.",
            )
          : null,
        target: iso(target),
        start: iso(start),
        end: iso(end),
        window: start === end ? iso(start) : `${iso(start)} — ${iso(end)}`,
        status: passed
          ? t("窗口已过", "Window passed")
          : now >= start
            ? t("处于推测窗口", "Within the estimated window")
            : t("尚未到窗口", "Before the estimated window"),
        statusColor: passed ? "#edb96d" : "#d4f53c",
        note: passed
          ? t(
              "原窗口已过。库内尚无后继记录，无法据此推算新的日期。",
              "The original window has passed. No successor is on record, so there is no basis for a new estimate.",
            )
          : target >= now
            ? t(
                "仅按历史间隔推算，非厂商预告。",
                "This estimate uses past intervals only. It does not represent a vendor announcement.",
              )
            : t(
                `参考日已过 ${elapsed - referenceDays} 天，仅显示剩余窗口。此为历史推测，非厂商预告。`,
                `The reference date passed ${fmtDays(elapsed - referenceDays)} ago. Only the remaining window is shown. This estimate uses historical intervals and does not represent a vendor announcement.`,
              ),
        rangeLeft: (Math.max(low, elapsed) / horizon) * 100,
        rangeWidth:
          (Math.max(0, high - Math.max(low, elapsed)) / horizon) * 100,
        targetLeft: (referenceDays / horizon) * 100,
        todayLeft: (elapsed / horizon) * 100,
      });
      (passed ? overdue : available).push(row);
    }
    const byTarget = (a, b) =>
      a.target.localeCompare(b.target) || a.id.localeCompare(b.id);
    available.sort(byTarget);
    overdue.sort((a, b) => byTarget(b, a));
    insufficient.sort(
      (a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id),
    );
    return {
      today,
      available,
      overdue,
      insufficient,
      ended,
      count: available.length + overdue.length + insufficient.length,
      noAvailable: !available.length,
      hasOverdue: !!overdue.length,
      hasInsufficient: !!insufficient.length,
      hasEnded: ended > 0,
    };
  }
  MC.forecast = forecast;
})();
