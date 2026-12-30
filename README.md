# 模型编年史（Model Chronicle）

记录主流语言、推理和代码模型的宣布、公开可用、代际更替与退役。按规格筛选候选型号，在同一工作量下试算费用，回到原始来源核对每一次发布。

[English](https://majiayu000.github.io/model-chronicle/en/) · [浏览时间轴](https://majiayu000.github.io/model-chronicle/) · [按需求找模型](https://majiayu000.github.io/model-chronicle/model/finder.html) · [查看资料覆盖](https://majiayu000.github.io/model-chronicle/model/coverage.html) · [查看待确认字段](https://majiayu000.github.io/model-chronicle/model/coverage.html#review) · [查弃用与下线](https://majiayu000.github.io/model-chronicle/model/lifecycle.html)

网站提供简体中文和英文。可在任一型号、对比、资料页或时间轴切换语言，当前筛选与分享链接的参数会保留。直接打开根目录时沿用上次选择的语言。英文版用 `/en/` 下的对应路径，例如 [Model finder](https://majiayu000.github.io/model-chronicle/en/model/finder.html)。

[查找支持中文的型号](https://majiayu000.github.io/model-chronicle/model/finder.html?language=zh)按厂商明确列出的自然语言筛选。语言清单可能不完整，未列入表示缺少充分依据。筛选语言和界面语言可以独立选择。语言依据针对文本任务，图像或语音输入的语言范围还需查看原厂说明。

## 使用

```bash
bun install
bun run dev        # 校验数据、生成独立页面并启动开发服务器
bun run build      # 校验数据 + 生成独立页面 + 类型检查 + 生产构建
bun run test       # 单元测试
bun run format:check # 检查应用模板和视图源码格式
bun run audit:sources --limit=10  # 抽查 10 个来源；完整检查省略 --limit
```

## 收录数据

每个模型一个 YAML：`data/models/<vendor>/<id>.yaml`，字段说明见 [docs/DATA_SCHEMA.md](docs/DATA_SCHEMA.md)。
本次收录数量、字段覆盖和剩余边界见 [docs/COLLECTION_STATUS.md](docs/COLLECTION_STATUS.md)。
`bun run data` 会校验全部文件（schema、predecessor 是否存在且同线、时间先后、文件名与 id 一致），失败时构建直接中止。
新增或修正记录的步骤见 [CONTRIBUTING.md](CONTRIBUTING.md)；PR 会自动运行构建和测试。

首页使用 `Chronicle Graph v2` 导出稿。页面结构在 `index.html`，视图逻辑与运行时在 `public/graph-v2/`。`src/design/bootstrap.ts` 与资料工具读取同一次构建的 `dataset/models.json` 或 `en/dataset/models.json`。统计只含已入库型号。导出稿指定的 React 18 已保存在 `public/graph-v2/vendor/`。

状态与事件处理在 `src/design/application.js`，维护入口和第三方运行时边界见 [前端维护说明](docs/FRONTEND_MAINTENANCE.md)。

构建时还会生成 `public/dataset/` 和 `public/en/dataset/` 下的 JSON、CSV、字段覆盖和待复核清单，随网站一起发布。来源链接检查每周运行一次，生成可下载的 Actions 报告；不可访问只进入人工复核，不会自动改写 YAML。

引用整份数据时，请连同 `dataset/manifest.json` 一起保存。清单给出记录数、各导出文件与许可的 SHA-256、复核统计采用的 UTC 日期（`as_of`），以及构建时的 Git 提交（`source_commit`；工作区有改动或无法读取版本时为 `null`）。分享链接保存的是视图，不会锁定数据版本。在同一提交上运行 `DATASET_AS_OF=2026-12-24 bun run data` 可按指定日期重算覆盖率和待复核清单；该日期不改变模型记录，也不用于回溯历史价格。

构建还会在 `public/model/` 生成每个模型的独立 HTML 页面、[模型索引](https://majiayu000.github.io/model-chronicle/model/)和[站点地图](https://majiayu000.github.io/model-chronicle/sitemap.xml)。这些目录是构建产物，不应手改；所有页面沿用 YAML 的缺失值和来源。

## 在线访问与部署

[打开模型编年史](https://majiayu000.github.io/model-chronicle/)

推送到 `main` 后，GitHub Actions 使用 Bun 1.3.11 安装锁定依赖，完成数据校验、类型检查、构建和测试，再将 `dist/` 发布到 GitHub Pages。仓库 Pages 的 Source 使用 GitHub Actions。

部署地址统一来自 `site.config.json`，也可用 `SITE_URL=https://example.com/catalog/ bun run build` 覆盖；首页 canonical、结构化数据、分享标签、模型页、sitemap 和 robots.txt 使用同一地址。迁移域名或子路径时无需改构建脚本。`robots.txt` 只有部署在域名根路径才会被爬虫自动读取；GitHub Pages 项目子路径下的文件需由根站点配置引用，不能宣称项目文件已控制整个域名的抓取。

支持 ⌘K / Ctrl+K 搜索、最多四个模型并排对比，以及 1–8 切换视图。视图、模型、筛选和对比选择可复制链接分享。对比中的基准高亮只使用已核实的同条件对照组，并可切换已核实的组；价格图使用发布时定价，模型详情中的有来源历史观测单独展示。

首页时间轴用淡紫色虚线表示下一代宣布时间的历史推测，非厂商预告。菱形标出参考日，半透明带只显示从今天起仍有效的窗口。参考日已过就隐藏菱形，窗口已过或依据不足时只在系列下方说明原因。悬停或键盘聚焦可查看解释，点击查看计算依据。隐藏对应型号会一起隐藏该条推测，推测不进入型号统计、热图、数据导出、近期发布或 RSS。

“发布推测”（快捷键 8，`#/forecast`）按人工标注的同厂商、同系列、同档位继任链统计。只取相邻型号首次宣布日之间精确到天的正间隔，至少 3 个、最多最近 5 个，不用正式可用日补缺。以最新宣布日为起点，用间隔中位数推算参考日，按第 25 和第 75 百分位计算窗口。窗口只描述历史间隔，不能用于判断发布概率。点击时间轴上的具体推测或原因会定位对应型号并展开已有依据。单个型号的推测链接（例如 `#/forecast/claude-haiku-5-5`）可分享，按打开时的日期重新计算。[计算与显示规则](docs/TIMELINE_FOCUS_SPEC.md#首页发布推测子轨)。

时间轴默认聚焦最近 12 个日历月，按“厂商 → 系列 → 版本 → 具体型号”展示。GPT 系列只占一行，mini、nano、Pro 等在对应版本内展开；档位只是型号属性。可切换全部历史、展开早期型号，或通过厂商单选与“只看这家”聚焦。每个具体型号、版本和系列左侧都有隐藏入口，支持撤销、逐个恢复和全部恢复。隐藏设置只保存在本机浏览器，刷新保留，不写入分享链接，不影响搜索、详情、其他分析视图与数据下载。卡片和覆盖率跟随时间轴内的可见型号；热图默认展示全部已收录年份，按月统计至当前月份，并保留厂商、能力与隐藏筛选。[行为约定与验收](docs/TIMELINE_FOCUS_SPEC.md)。

## 资料入口与工具

首页“资料与工具”链接进入 `model/explore.html`。构建根据现有 YAML 生成厂商页、系列演进页、六组精选代际对比、百万上下文专题、数据口径说明和生命周期索引。型号页展示关键变化、前后代与同版本型号、规格差异、引用复制和预填纠错链接。纠错链接只打开草稿，不自动创建 Issue；仓库地址来自 `site.config.json` 的 `repository`。

- 点击时间轴热图的月份可查看型号并分享链接，如 [2026 年 12 月](https://majiayu000.github.io/model-chronicle/#/timeline?month=2026-12)。月度收录包含仅知月份的记录，近 30 日只计精确到日的发布。
- [按需求找模型](https://majiayu000.github.io/model-chronicle/model/finder.html)支持中英文检索，组合筛选支持语言、输入输出模态、上下文、最大输出、发布价上限、推理、权重、日期和弃用状态。可排序、导出 CSV、跨搜索保留最多四个型号。只知月份的日期按区间重叠处理，缺失价格不会当作免费。
- [用量费用试算](https://majiayu000.github.io/model-chronicle/model/calculator.html)支持单型号和多型号。可从筛选或对比页带入二至四个型号，共用输入、输出 token 数和请求次数，按发布价或有日期的历史观测试算美元费用。用量、选择和价格口径可分享。结果不保证当前仍可购买，也不包含缓存、阶梯、长上下文等特殊计费。
- [能力趋势](https://majiayu000.github.io/model-chronicle/#/trends?bench=Terminal-Bench+4.0&groupOnly=1)可切换评测组、只看本组，或展开原始记录核对分数和来源。未分组的成绩只作观测展示。
- [收录与复核](https://majiayu000.github.io/model-chronicle/model/coverage.html)按厂商列出规格、价格、架构、评测等覆盖情况。生命周期页分开显示即将发生和已经发生的变化，未核实的服务状态不保证可用。
- 交互搜索忽略常见空格、连字符和点号差异，精确匹配优先，可查看全部结果；支持上下键选择、Enter 打开、Ctrl/Cmd+Enter 加入对比、Escape 关闭和弹窗内 Tab 循环。
- 交互对比默认展示已核实的同条件组，支持“只看差异”和所选型号 CSV。能力成本图的分数门槛随链接还原。编程筛选说明其收录依据；缺少开放权重/闭源任一侧的同组样本时，追赶图显示资料不足，不计算等待时间。
- `model/recent.html`、`releases.xml`、`updates.xml` 分别提供最近 30 天发布、发布 RSS 和记录复核 RSS。复核不等于新发布或首次收录；RSS 不把只有月份的记录编造成具体日期。

静态页面、近期窗口、生命周期倒计时和 RSS 在每次构建时刷新；数据修改后需重新构建部署。RSS 不会自主查询厂商新发布。`public/model/`、`public/en/`、两种语言的 RSS 与共用的 sitemap 均为生成产物。全站默认分享图为 `public/social-card.png`（1200 × 630）。首页加载期间只显示与正式界面一致的深色背景和加载提示，交互初始化完成后显示时间轴；不会先展示再收起另一套资料页。加载失败或 JavaScript 被禁用时显示明确提示和资料链接，完整资料通过导航中的“资料与工具”访问；字体提前加载，运行时脚本并行预加载、按依赖顺序执行。

## SEO 上线验收

1. 部署后抽查首页、厂商页、型号页及 `sitemap.xml` 的 HTTP 状态、canonical、分享图和相对链接；新 sitemap 同时包含专题页。
2. 由站点所有者在 Google Search Console 验证 `site.config.json` 指定的 URL 前缀属性，并提交站点根目录下的 `sitemap.xml`。仓库无法替代账号验证，也无法从构建成功推断实际收录或排名。
3. 使用 URL 检查抽查首页、一个型号页和一个厂商页；记录收录状态及 Google 读取的页面。查看搜索效果中的查询、页面、曝光与点击后，再决定补哪些专题。
4. 本地浏览器检查与真实用户性能数据分开记录；本地耗时不作为线上 Core Web Vitals 或排名收益的证明。

## 许可

本项目原创代码与文档采用 [MIT 许可](LICENSE)；整理的模型记录及其 JSON/CSV 导出采用 [CC BY 4.0 数据许可](data/LICENSE.md)。再利用数据时请署名 Model Chronicle（majiayu000）、链接原项目及许可，并注明修改。第三方运行文件保留各自权利，边界见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
