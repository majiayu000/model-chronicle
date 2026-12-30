const copy: Record<string, string> = {
  // Page metadata, loading and navigation
  "模型编年史｜大模型发布时间线、规格与发布价格":
    "Model Chronicle | AI Model Releases, Specs and Launch Prices",
  "有来源的大模型发布时间线、规格、价格观测与同条件基准对照。":
    "Explore AI model releases, specs, API price history and benchmark results under matching test conditions, with links to sources.",
  模型编年史: "Model Chronicle",
  "正在加载模型编年史…": "Loading Model Chronicle…",
  查看模型资料: "Browse models",
  "请启用 JavaScript 查看时间轴。": "Enable JavaScript to view the timeline.",
  "展开 ▾": "Expand ▾",
  "收起 ▴": "Collapse ▴",
  主要视图: "Main views",
  资料与工具: "Tools",
  搜索模型: "Search models",
  "搜索模型（/ 或 ⌘ K）": "Search models (/ or ⌘ K)",
  搜索: "Search",
  "按发布时间查看各项基准的原始分数。只有评测条件一致的型号才用于计算领先成绩。":
    "Browse reported benchmark scores by release date. Only models tested under the same conditions can set a record.",
  "根据同系列、同档位型号的历史宣布间隔，推测下一代可能的宣布时间。推测不代表厂商预告。展开卡片可查看计算依据。":
    "We estimate the next announcement from past intervals within each model family and tier. These forecasts are unofficial. Expand a card to see the calculations.",
  "已公开模型的参数规模、稠密与混合专家结构、注意力机制。":
    "Explore published parameter counts, dense and mixture-of-experts architectures, and attention mechanisms.",
  "仅在基准版本、工具、推理强度和评测框架一致且已核实的对照组内计算追赶用时。":
    "We measure catch-up time only when the benchmark version, tools, reasoning effort and evaluation harness are verified and match.",
  "达到同一分数线的模型，其发布时 API 定价所形成的历史最低记录。":
    "Track new lows in API launch prices for models that meet the same score threshold.",
  "任选最多 4 个模型并排查看规格、发布价与基准分数，只高亮同一评测条件下的较优成绩。":
    "Compare specs, launch prices and benchmark scores for up to four models. We highlight leading scores only when test conditions match.",
  "查看原厂 API 的弃用和下线时间。缺少公告的型号标为未核实，开放权重仍可单独部署。":
    "Track API deprecations and retirements. Without a vendor notice, we mark the status as unverified. You can still deploy open-weight models independently.",

  // Release calendar and timeline controls
  全库: "Catalog ·",
  个型号: "models",
  家厂商: "vendors",
  "最近复核 {{ lastReview }}": "Last reviewed {{ lastReview }}",
  大模型编年史: "Model Chronicle",
  "按需求找模型 ↗": "Find a model ↗",
  费用试算: "Estimate cost",
  "发布与订阅 ↗": "Releases &amp; RSS ↗",
  "所选范围内暂无发布记录。点选热图中的月份，或调整下方筛选。":
    "No releases in this range. Choose a month on the heatmap or adjust the filters below.",
  模型发布频率: "Model release frequency",
  每月发布: "Monthly releases",
  "点选月份查看型号 · 共 {{ heatTotal }} 个":
    "Select a month · {{ heatTotal }} total",
  "每月发布 · {{ heatTotal }} 个型号":
    "Monthly releases · {{ heatTotal }} total",
  月: "Month",
  "按全库月度峰值计算，筛选时保持同一色尺":
    "The color scale uses the busiest month in the entire catalog and stays fixed as you filter.",
  "{{ heatMax }} 个/月": "{{ heatMax }}/mo",
  "截至 {{ heatAsOf }} · 虚线为未来": "As of {{ heatAsOf }} · Dashed = future",
  时间窗口: "Timeline window",
  时间范围: "Date range",
  "最近 12 个月": "Last 12 months",
  全部历史: "All time",
  厂商: "Vendor",
  恢复全部: "Show all",
  "已隐藏 {{ visibility.count }}": "Hidden ({{ visibility.count }})",
  "恢复隐藏模型（{{ visibility.count }}）":
    "Restore hidden models ({{ visibility.count }})",
  "显示 {{ tl.visibleCount }} / {{ visibility.eligible }} 个型号 · {{ tl.rowCount }} 个系列 · 范围内隐藏 {{ visibility.inScope }} 个":
    "{{ tl.visibleCount }} / {{ visibility.eligible }} models · Families {{ tl.rowCount }} · Hidden in range {{ visibility.inScope }}",
  "优先取正式可用日，缺失时用宣布日。近 30 天只计精确到日的发布，月历也含仅知月份的型号。两者跟随筛选与隐藏，覆盖全部年份。淡紫色虚线表示历史间隔推测。":
    "We use the general availability date when known, otherwise the announcement date. The 30-day count requires an exact date. The calendar also includes releases known only to the month. Both respect filters and hidden models across all years. Dashed lavender lines show estimates based on past intervals.",
  已隐藏模型: "Hidden models",
  关闭已隐藏模型: "Close hidden models panel",
  关闭: "Close",
  "恢复后仍按当前厂商、时间和能力筛选显示；早期型号可在“全部历史”查看。":
    "Restored models still follow your vendor, date and capability filters. Select “All time” to see older models.",
  全部恢复: "Restore all",
  暂无隐藏模型: "No hidden models",
  恢复: "Restore",
  撤销: "Undo",
  "浏览器未能保存显示设置，本次隐藏仍生效；刷新后可能恢复。":
    "Your browser couldn’t save this setting. Hidden models may reappear when you refresh.",

  // Coverage and filters
  数据覆盖: "Data coverage",
  "正式可用 {{ coverage.ga }}/{{ coverageTotal }} · 发布价 {{ coverage.pricing }}/{{ coverageTotal }} · 有评测对照组 {{ coverage.comparable }}/{{ coverageTotal }}":
    "GA dates {{ coverage.ga }}/{{ coverageTotal }} · Launch prices {{ coverage.pricing }}/{{ coverageTotal }} · Matched tests {{ coverage.comparable }}/{{ coverageTotal }}",
  基准分数: "Benchmark scores",
  已记录评测条件: "Test conditions",
  架构资料: "Architecture",
  官方生命周期: "Official lifecycle",
  "超过 90 天未复核": "Last reviewed over 90 days ago",
  "缺失字段表示尚无足够依据，不代表数值为零。":
    "A blank means we lack evidence. It doesn’t indicate a value of zero.",
  按厂商查看覆盖: "Coverage by vendor",
  模型索引: "Model index",
  按需求找模型: "Find a model",
  "近期发布 / RSS": "Recent releases / RSS",
  导出当前选择: "Export selection",
  待复核清单: "Review queue",
  "CSV 数据": "CSV data",
  "JSON 数据": "JSON data",
  数据许可: "Data license",
  "多选厂商 · {{ vendorSummary }}": "Vendors · {{ vendorSummary }}",
  全选: "Select all",
  清空: "Clear",
  档位: "Tier",
  能力: "Capabilities",
  重置筛选: "Reset filters",

  // Timeline and tooltips
  缩放: "Zoom",
  节点图形说明: "Timeline marker key",
  "未公开 / 混合": "Unknown / hybrid",
  推理: "Reasoning",
  仅宣布: "Announced only",
  "实线表示已记录的继任关系；悬停查看具体型号和间隔":
    "Solid lines link known successors. Hover for models and time between releases.",
  "缩小至全览时，方向按钮会先放大": "At full view, arrows zoom in first.",
  时间轴向左移动: "Pan timeline left",
  时间轴向右移动: "Pan timeline right",
  "◇ 推测子轨": "◇ Forecasts",
  "{{ tl.forecastCount }} 个观察窗口 · 按首次宣布日推算 · 非厂商预告":
    "Windows {{ tl.forecastCount }} · Unofficial estimates based on first announcements",
  "跳到推测区 →": "Jump to forecasts →",
  当前可见型号暂无推测窗口: "No forecasts for visible models",
  "全部推测与计算依据 ↗": "All forecasts and calculations ↗",
  按厂商查看发布时间轴: "Model release timeline by vendor",
  "未来 · 历史推测": "Future · Estimates",
  只看这家: "Only",
  "{{ r.n }} 个型号": "Models {{ r.n }}",
  "◇ {{ r.forecasts.length }} 条推测": "◇ Forecasts {{ r.forecasts.length }}",
  "{{ v.name }} 型号分支": "{{ v.name }} model branches",
  "{{ f.labelTag }} · {{ f.name }} → 下一代":
    "{{ f.labelTag }} · {{ f.name }} → Next gen",
  "{{ r.family }} 暂无未来推测的原因":
    "Why {{ r.family }} has no upcoming forecast",
  "{{ r.family }} 窗口前历史": "{{ r.family }} releases before this window",
  "{{ r.family }} · 早期型号": "{{ r.family }} · Earlier models",
  "{{ r.archiveLabel }} · {{ r.archiveModels }} 个模型":
    "{{ r.archiveLabel }} · Models {{ r.archiveModels }}",
  "{{ r.vendorLabel }} 窗口外系列":
    "{{ r.vendorLabel }} families outside this window",
  "当前范围没有可见型号；可切换全部历史、展开窗口外系列。":
    "No visible models in this range. Select “All time” or expand families outside the window.",
  选择隐藏模型并恢复: "Choose hidden models to restore",
  "历史周期推测 · 非厂商预告": "Estimate based on past intervals · Unofficial",
  "剩余窗口 {{ hover.forecast.remainingWindow }}":
    "Remaining window {{ hover.forecast.remainingWindow }}",
  "状态 {{ hover.forecast.status }}": "Status · {{ hover.forecast.status }}",
  "中位数参考 {{ hover.forecast.target }}":
    "Median estimate {{ hover.forecast.target }}",
  "依据 {{ hover.forecast.count }} 个周期 · 间隔中位数 {{ hover.forecast.median }} 天":
    "Based on {{ hover.forecast.count }} intervals · Median {{ hover.forecast.median }} days",
  "参考日已过，仅显示剩余窗口。":
    "The median date has passed. Only the remaining window is shown.",
  "按首次宣布日计算。窗口源于历史间隔的第 25 至 75 百分位，不能据此判断发布概率。点击查看计算依据。":
    "The window covers the middle 50% of past intervals between first announcements (25th–75th percentiles). It gives no release probability. Click for details.",
  光标日期: "Date at cursor",
  "{{ hover.count }} 个可见型号 · 点击展开":
    "Visible models {{ hover.count }} · Click to expand",
  "另有 {{ hover.remaining }} 个型号，点击展开查看":
    "{{ hover.remaining }} more · Click to expand",
  架构: "Architecture",
  参数: "Parameters",
  上下文: "Context",

  // Benchmark trends
  同条件对照组: "Matched group",
  暂无可比模型: "No comparable models",
  对照组最高: "Top score in group",
  组内开源权重最高: "Best open-weight score",
  "组内闭源 − 开源": "Closed − open-weight scores",
  "分差（百分点）": "Gap in percentage points",
  "观测 n={{ trend.count }} · 可比 n={{ trend.comparableCount }} · {{ trend.comparisonGroup }}":
    "Results {{ trend.count }} · Comparable {{ trend.comparableCount }} · {{ trend.comparisonGroup }}",
  只看本组: "This group only",
  组内最高分前沿: "Group record",
  组内开源前沿: "Open-weight record",
  闭源: "Closed",
  开源权重: "Open weights",
  "基准分数图，可横向滚动": "Benchmark scores, scroll horizontally",
  "横轴为型号发布日期。每个点代表一条观测，点击可查型号。淡色点来自其他条件，领先成绩和分差只用所选组计算。":
    "The x-axis shows release dates. Select a point to see the model behind a score. Faded points use other test conditions. Only the selected group counts toward records and gaps.",
  "{{ trend.resultsTitle }} · {{ trend.shown }} 条":
    "{{ trend.resultsTitle }} · {{ trend.shown }} shown",
  "来源 ↗": "Source ↗",

  // Architecture
  "稠密 Dense": "Dense",
  "混合专家 MoE": "Mixture of experts (MoE)",
  架构未核实: "Unverified architecture",
  参数量: "Parameter count",
  "Dense 总参数": "Dense total",
  "MoE 总参数": "MoE total",
  "MoE 激活参数": "MoE active",
  "已收录 {{ arch.known }} 款架构，图中展示总参数已知的 {{ arch.plotted }} 款。点击数据点查看型号和来源。":
    "We have architecture details for {{ arch.known }} models. The chart shows the {{ arch.plotted }} with known total parameter counts. Select a point to see the model and its sources.",
  "模型参数量图，可横向滚动": "Model parameter counts, scroll horizontally",
  注意力机制: "Attention mechanisms",
  "模型架构明细，可滚动查阅": "Model architecture table, scroll for details",
  模型: "Model",
  发布: "Released",
  结构: "Type",
  总参数: "Total params",
  激活: "Active",
  层数: "Layers",
  注意力: "Attention",
  "专家 总/选+共享": "Experts (total/selected + shared)",
  "训练 token": "Training tokens",

  // Catch-up time and cost
  中位追赶用时: "Median catch-up time",
  最近一次追平: "Latest catch-up",
  当前未追平: "Time without a match",
  "{{ cu.count }} 次闭源纪录 · {{ cu.comparisonGroup }}":
    "Closed-model records {{ cu.count }} · {{ cu.comparisonGroup }}",
  闭源刷新最高分: "New closed-model record",
  开源首次达到: "First open-weight match",
  追赶用时: "Catch-up time",
  尚未追平: "Unmatched",
  "{{ r.openName }} 已先达到": "{{ r.openName }} matched it first",
  "资料不足：需要同条件的开放权重与闭源模型样本，才能计算追平时间。":
    "We need both open-weight and closed models tested under the same conditions to calculate catch-up time.",
  "只比较同条件对照组；追平指开源权重模型首次达到该组的闭源纪录。":
    "Catch-up time measures how long it takes an open-weight model to match or beat a closed model’s record under the same test conditions.",
  分数线: "Score threshold",
  "混合发布价 = (3 × 输入 + 输出) ÷ 4，美元 / 百万 token。":
    "Blended launch price = (3 × input + output) ÷ 4, in USD per million tokens.",
  按自己的用量试算: "Estimate your costs",
  组内首个达标发布价: "First qualifying launch price",
  组内历次发布最低价: "Lowest qualifying launch price",
  发布价降幅: "Launch price drop",
  "{{ co.qCount }}/{{ co.count }} 达标 · {{ co.comparisonGroup }} · log":
    "{{ co.qCount }}/{{ co.count }} qualify · {{ co.comparisonGroup }} · log scale",
  历史最低发布价: "Record low launch price",
  达标: "Meets threshold",
  未达标: "Below threshold",
  "能力成本图，可横向滚动": "Cost by benchmark threshold, scroll horizontally",
  "有定价的达标模型 · 按发布价": "Qualifying models by launch price",
  分数: "Score",
  输入: "Input",
  输出: "Output",
  混合: "Blended",
  "没有可比且达到分数线的定价模型；需先核实评测条件":
    "No priced models meet the threshold under verified, matching test conditions.",
  "记录使用发布时标准 API 定价，包括后来下线的型号，不代表当前可购买价格；{{ co.excluded }} 个有分数但缺少同条件对照组或官方 API 价格的模型未计入。":
    "These are standard API launch prices, including those for retired models. Current pricing and availability may differ. Models with scores but no matched group or official API price are excluded ({{ co.excluded }}).",

  // API lifecycle
  状态未核实: "Unverified status",
  已公告弃用: "Deprecation announced",
  已下线: "Retired",
  发布至下线中位时长: "Median time to retirement",
  计划下线: "Due to retire",
  "原厂 API 的停用计划与迁移说明以厂商公告为准。历史后继只表示版本关系。":
    "Check vendor notices for API retirement dates and migration guidance. Successor links show version history only.",
  型号: "Model",
  弃用公告: "Deprecation",
  剩余时间: "Time left",
  厂商说明与来源: "Vendor notes and sources",
  说明与来源: "Notes and sources",
  当前筛选下没有计划下线的模型: "No scheduled retirements match your filters.",
  弃用中: "Deprecated",
  各型号的原厂服务周期: "Vendor API lifecycle by model",
  当前筛选下没有模型: "No models match your filters.",
  "日期指原厂 API，第三方服务与开放权重的可用性需另行核对。":
    "Dates apply to the vendor’s API. Check third-party services and open weights separately for availability.",

  // Comparison
  "+ 添加模型": "+ Add model",
  "已达上限，移除一个后可继续添加": "Remove a model to add another.",
  查看同条件示例: "See a matched example",
  只看差异: "Differences only",
  "导出对比 CSV": "Export comparison CSV",
  对比费用: "Compare costs",
  精选代际对比: "Compare generations",
  "默认示例来自已核实的同条件评测组。":
    "The example uses models tested under the same verified conditions.",
  还没有选择模型: "No models selected",
  "左右滑动查看其余型号，首列固定显示指标。":
    "Swipe to see more models. The metric names stay fixed on the left.",
  "型号对比表，可横向滚动": "Model comparison table, scroll horizontally",
  同条件基准领先项: "Leads in matched tests",
  "移除 {{ h.name }}": "Remove {{ h.name }}",
  移除: "Remove",
  规格: "Specs",
  "基准测试 · 来源分数": "Benchmarks · Reported scores",
  "实测 {{ c.snapshot }}": "Tested version {{ c.snapshot }}",
  "原始成绩 ↗": "Original result ↗",
  本组以外的观测: "Outside this group",
  所选模型没有已收录的基准分数: "No benchmark scores on file for these models.",
  "规格高亮表示所选模型中的最高值或最低发布价。基准高亮与领先项只统计已核实的同条件对照组，其他分数仅作展示。":
    "Highlights mark the highest specs or lowest launch prices among selected models. Only scores from verified, matching tests count toward benchmark highlights and leads. Other scores appear for reference.",

  // Forecasts
  模型发布推测: "Model release forecasts",
  "下一代可能何时宣布？": "When might the next generation be announced?",
  "计算日 {{ fc.today }} · 仅据库内记录":
    "Calculated {{ fc.today }} · Catalog records only",
  "按继任链计数，每条分支单独统计。仅推测首次宣布日，非厂商预告。收录可能滞后。":
    "Each branch of a model family counts separately. We estimate first announcement dates from past records. These estimates are unofficial, and the catalog may lag behind.",
  "怎么算的？": "How do the estimates work?",
  "沿人工标注的同厂商、同系列、同档位继任关系，取最近最多 5 个有效间隔，至少需要 3 个。相邻两次首次宣布必须精确到天，且间隔大于 0。跳过缺失、仅知月份和非正间隔，不跨记录拼接，也不用正式可用日补缺。":
    "We manually link successive models in the same family and tier from a single vendor. We use up to five of the most recent valid intervals between first announcements and require at least three. Each pair of consecutive models needs exact dates and a positive gap. We skip incomplete dates and zero or negative gaps. We never bridge missing records or substitute general availability dates.",
  "从最新型号的宣布日往后推，按间隔中位数取参考日（四舍五入到整天），按第 25 和第 75 百分位取窗口边界（线性插值，向外取整）。四分位窗口只描述历史样本，不能解读为未来的命中概率或置信区间。":
    "We add the median interval, rounded to the nearest day, to the latest announcement date. For the window, we use the 25th and 75th percentiles, interpolate linearly and round outward to whole days. This range describes past intervals. It gives neither a probability of release nor a confidence interval.",
  "窗口含结束当天。参考日已过时只显示剩余窗口，整个窗口已过则保留历史依据，不往后顺延。厂商、档位和能力筛选只看每条链的最新型号。未收录后继型号不能证明厂商尚未发布。":
    "The window includes its final day. Once the median date passes, we show only the remaining window. When the window closes, we keep the history without shifting dates forward. Vendor, tier and capability filters apply to the latest model in each branch. The catalog may still be missing a successor that has already launched.",
  当前筛选的推测统计: "Forecast totals for current filters",
  窗口未结束: "open or upcoming",
  窗口已过: "expired",
  依据不足: "insufficient data",
  时间线图例: "Timeline key",
  剩余推测窗口: "Remaining window",
  中位数参考日: "Median estimate",
  今日: "Today",
  "当前筛选下暂无可显示的推测窗口。":
    "No forecast windows are available with these filters.",
  "窗口已过或依据不足的原因见下方记录。":
    "See below for past windows and cases with too little data.",
  "→ 下一代": "→ Next generation",
  "首次宣布 {{ f.date }} · 记录复核 {{ f.verified }}":
    "First announced {{ f.date }} · Reviewed {{ f.verified }}",
  "推测参考日（中位数）": "Estimated date (median)",
  "参考日已过 · 观察剩余窗口": "Median date passed · Window still open",
  "剩余窗口 {{ f.remainingWindow }}":
    "Remaining window {{ f.remainingWindow }}",
  上次宣布: "Last announcement",
  "推测窗口 →": "Forecast window →",
  "间隔中位数 {{ f.median }} 天": "Median {{ f.median }} days",
  "已过 {{ f.elapsed }} 天": "{{ f.elapsed }} days elapsed",
  "{{ f.count }} 个历史周期": "{{ f.count }} past intervals",
  "查看 {{ f.count }} 个周期的依据": "See the {{ f.count }} intervals used",
  "原窗口 {{ f.window }} · 原参考日 {{ f.target }}":
    "Original window {{ f.window }} · Median date {{ f.target }}",
  "{{ p.start }} → {{ p.end }} · {{ p.days }} 天":
    "{{ p.start }} → {{ p.end }} · {{ p.days }} days",
  "另有 {{ f.earlier }} 个更早的有效间隔，未纳入最近 5 个样本。":
    "Earlier valid intervals outside the latest five · {{ f.earlier }}",
  "跳过 {{ f.excluded }} 个日期不完整或非正的间隔。":
    "Intervals skipped for incomplete dates or nonpositive gaps · {{ f.excluded }}",
  "点击型号查看来源。": "Select a model to see its sources.",
  "窗口已过，暂无未来日期 · {{ fc.overdue.length }} 条继任链":
    "Past windows · Branches {{ fc.overdue.length }}",
  "以下日期仅作历史依据。发布节奏可能已变，库内记录也可能尚未更新。":
    "These dates are for reference. Release patterns may have changed, or a recent model may still be missing from the catalog.",
  "· 历史周期参考": "· Past intervals",
  "原参考日 {{ f.target }}": "Original median date {{ f.target }}",
  "原推测窗口 {{ f.window }}": "Original window {{ f.window }}",
  "依据不足 · {{ fc.insufficient.length }} 条继任链":
    "Insufficient data · Branches {{ fc.insufficient.length }}",
  "最新型号缺少确切宣布日，或同一继任链不足 3 个有效间隔，暂不给出日期。":
    "We need the latest model’s exact announcement date and at least three valid intervals in the same branch to estimate a date.",
  "另有 {{ fc.ended }} 条继任链的最新型号已弃用或下线，未计入以上统计。":
    "Branches excluded because the latest model was deprecated or retired · {{ fc.ended }}",

  // Model detail, search and shortcuts
  关闭型号详情: "Close model details",
  关闭搜索: "Close search",
  "示意数据 · 待核实": "Illustrative data · Unverified",
  关键变化: "Key changes",
  文本输入: "Text input",
  图像输入: "Image input",
  "Token 嵌入": "Token embeddings",
  "Transformer 块": "Transformer block",
  路由器: "Router",
  "MoE 层与稠密层交替堆叠": "Alternating MoE and dense layers",
  "RMSNorm → 输出头": "RMSNorm → Output head",
  "+ 多 token 预测（MTP）模块": "+ Multi-token prediction (MTP) module",
  文本输出: "Text output",
  "{{ d.m.vendorLabel }} 未公开该模型的架构细节（层数、注意力、是否 MoE）":
    "{{ d.m.vendorLabel }} hasn’t disclosed the layer count, attention mechanism or whether this model uses MoE.",
  基准测试: "Benchmarks",
  评测条件与原始来源: "Test conditions and sources",
  "查看原始评测 ↗": "View original evaluation ↗",
  "仅同条件组显示前代分数。展开各项可查看评测设置和来源。":
    "We show a predecessor’s score only when test conditions match. Expand a result for its settings and source.",
  暂无已核实的基准数据: "No verified benchmark results yet.",
  "有来源的 API 价格观测": "API price history",
  "· 美元 / 百万文本 token": "· USD per million text tokens",
  "● 输入": "● Input",
  "● 输出": "● Output",
  "输入 {{ p.inputLabel }} · 输出 {{ p.outputLabel }}":
    "Input {{ p.inputLabel }} · Output {{ p.outputLabel }}",
  来源: "Source",
  "这是有日期依据的历史观测，最新一条也不代表今天仍可购买或仍按该价格计费。":
    "Each price comes from a dated source. Even the latest entry may no longer reflect current pricing or availability.",
  生命周期: "Lifecycle",
  继任线: "Model lineage",
  "距前代 {{ d.prev.gap }}": "From predecessor · {{ d.prev.gap }}",
  "距后继 {{ d.next.gap }}": "To successor · {{ d.next.gap }}",
  暂无后继: "No known successor",
  "打开独立模型页面 ↗": "Open model page ↗",
  "示意数据，尚无来源": "Illustrative data with no source yet",
  "模型名、厂商或产品线": "Model, vendor or product line",
  "将 {{ h.name }} 加入对比": "Add {{ h.name }} to comparison",
  "+ 对比": "+ Compare",
  已在对比中: "Added",
  对比已满: "At limit",
  "查看全部 {{ pal.count }} 个结果": "Show all {{ pal.count }} results",
  没有匹配的模型: "No matching models",
  "↑↓ 选择 · ↵ 打开": "↑↓ Select · ↵ Open",
  "⌘↵ 加入对比": "⌘↵ Compare",
  "价格 {{ priceCount }}/{{ total }} · 基准 {{ benchmarkCount }}/{{ total }}":
    "Prices {{ priceCount }}/{{ total }} · Benchmarks {{ benchmarkCount }}/{{ total }}",
  "1–8 切换视图 · ⌘K 搜索 · esc 返回":
    "1–8 Switch views · ⌘K Search · Esc Back",
  版式: "Layout",
  时间轴: "Timeline",
};

// Match an entire label or paragraph, allowing Prettier to rewrap it. Keep
// bindings byte-for-byte, including any line breaks inside the braces.
function translate(value: string): string {
  const source = value.trim();
  const message = copy[source.replace(/\s+/g, " ")];
  if (typeof message !== "string") return value;
  const bindings = source.match(/\{\{[^{}]+\}\}/g) ?? [];
  const translated = message.replace(
    /\{\{[^{}]+\}\}/g,
    (name) => bindings.shift() ?? name,
  );
  return value.replace(source, () => translated);
}

// Localize the static template at build time. Keep event handlers, links,
// embedded code and other non-display attributes out of the translation table.
export function englishHome(html: string): string {
  return html.replace(
    /<!--[\s\S]*?-->|<style\b[^>]*>[\s\S]*?<\/style>|<script\b[^>]*>[\s\S]*?<\/script>|<(?:"[^"]*"|'[^']*'|[^'">])*>|[^<]+/g,
    (part) => {
      if (!/\p{Script=Han}/u.test(part) || part.startsWith("<!--")) return part;
      if (part.startsWith("<style"))
        return part.replace(/(?<=\bcontent:\s*")[^"]+/g, translate);
      if (part.startsWith("<script"))
        return part.replace(/(?<=\sdata-props=')[^']+/g, (props) =>
          props.replace(/(?<="section":\s*")[^"]+/g, translate),
        );
      if (part.startsWith("<"))
        return part.replace(
          /(?<=\s(?:aria-label|title|placeholder|data-label|content)=")[^"]+/g,
          translate,
        );
      return translate(part);
    },
  );
}
