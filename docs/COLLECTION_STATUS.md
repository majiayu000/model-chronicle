# 数据收录状态

## 2026-12-30 争议字段与语言资料

两种界面共用 1,282 个型号和 61 家厂商。上一轮仅部分确认的 22 个型号均附中英文说明，保留原核验日。涉及 10 个型号的 7 条引用在本次复核时仍有访问限制。独立型号页与交互详情保留这些链接，并注明可读的交易所披露、厂商新闻稿或银行新闻中能核实的内容。

- [Seed 1.8](https://majiayu000.github.io/model-chronicle/model/seed-1-8.html) 的最大输出有 64K 和 96K 两种说法。[Hunyuan A13B](https://majiayu000.github.io/model-chronicle/model/hunyuan-a13b.html) 的独立上限缺少依据。两者均不再以争议值匹配输出下限。星火 X2 Flash 的下线计划按渠道说明。
- 目前有上下文数值的型号 1,149 个，最大输出 283 个，有明确弃用或下线日期 296 个。146 个型号保留完整发布价，298 条带日期的历史观测仍与发布价分开。基准仍为 2,256 条。
- 434 款型号有可追溯的自然语言说明，覆盖 42 家厂商、143 个语言代码。资料仅覆盖本次能确认的范围。尚无逐语言证据的 848 款可通过取消语言限制查看。使用[按语言筛选](https://majiayu000.github.io/model-chronicle/model/finder.html?language=zh)或 [English model finder](https://majiayu000.github.io/model-chronicle/en/model/finder.html?language=zh) 可对照同一组型号。

## 2026-12-29 全目录复核

以 `8ca8486` 的 360 条为基线，新增 922 条，保留原有全部 ID。复核原有 360 条后，338 条有充分依据更新核对日期，22 条仅能部分确认，保留原日期。新增条目含历史补录，不等于本月发布数。下表中间列只统计原有 ID，便于排除扩容的影响。

| 项目 | 更新前 | 原 360 条复核后 | 更新后全库 |
|---|---:|---:|---:|
| 型号 | 360 | 360 | 1,282 |
| 厂商 | 28 | 28 | 61 |
| 有上下文长度 | 239 | 336 | 1,151 |
| 有最大输出 | 81 | 166 | 286 |
| 发布时输入与输出价格齐全 | 81 | 100 | 146 |
| 有日期的价格历史 | 4 | 148 | 216 |
| 可按至少一种口径试算 | 83 | 172 | 261 |
| 有基准分数 | 47 | 323 | 836 |
| 有架构资料 | 81 | 220 | 877 |
| 有弃用或下线日期 | 34 | 105 | 297 |

全库覆盖 230 个厂商与系列组合，626 条直接继任关系，897 个开放权重型号。2026 年 12 月收录 37 个型号，其中 3 个仅确认到月。按正式可用日优先、缺失时取宣布日统计，最新精确日期为 12 月 26 日。持续更新的数字见[收录与复核](https://majiayu000.github.io/model-chronicle/model/coverage.html)和[构建清单](https://majiayu000.github.io/model-chronicle/dataset/manifest.json)。

- 2,256 条基准记录来自 15 项基准。按有足够公开条件的记录组成 44 个可比组，共覆盖 92 个型号。未分组的分数不参加组内排名。设置限制见[基准说明](DATA_SCHEMA.md#基准白名单)。
- 298 次有日期的价格观测中，同一型号可以有多次。只有能确认发布时适用的费率才计入发布价。开放权重不保证有标准 API 价格。本次扩容后发布价覆盖率从 22.5% 降至 11.4%。
- 复核 174 条涉及预训练或基础版的成绩。24 条移到独立基础版，74 条在涵盖多个阶段的系列记录中补充实测版本，58 条维持原归属。另 18 条缺少成品版依据，已从成品记录中移除。
- 区分基础权重、指令微调、独立版本和托管别名。Mistral 7B 与 Mixtral 的 API 退役只记在相应服务型号。部分仅公布或有限开放的型号仍无正式可用日期。纯媒体模型、未证实的别名和常规快照不另建条目。
- 后续优先复核缺少原始公告的记录、将到期的服务和仍缺输出上限的型号。核对日期不能从链接状态或页面构建日期推断。

以下按原日期保留历次快照和当时的判断，较新的型号资料以各条记录及所附来源为准。

## 2026-11-25 Claude 5 前代复核

目录增至 360 条。补入 Claude Mythos 5 和 5.1，连起 5 → 5.1 → 5.2。官方将这三个型号标为需验证访问，按首次发布日期入时间轴，公众正式可用日期留空。对照官方型号页补齐 Claude Fable 5 与 5.1 的图像输入和相关规格，两代都可出现在视觉筛选中。[Claude Mythos 5](https://platform.claude.com/docs/en/models/mythos-5/overview) · [Claude Mythos 5.1](https://platform.claude.com/docs/en/models/mythos-5-1/overview) · [Claude Fable 5](https://platform.claude.com/docs/en/models/fable-5/overview) · [Claude Fable 5.1](https://platform.claude.com/docs/en/models/fable-5-1/overview)

## 2026-11-24 目录更新

从 327 条增至 358 条，仍覆盖 28 家厂商。沿用独立命名的主力语言模型口径，优先补齐 10 月至 11 月的官方发布，同时补入 IBM 与 Cohere 此前遗漏的现行主力系列。每个条目的发布与规格来源见对应 YAML。

| 厂商 | 本次新增 |
|---|---|
| OpenAI | GPT-6.1 Terra、GPT-6.2 Astra、GPT-6.2 Sol |
| Anthropic | Claude Fable 5.2、Claude Mythos 5.2 |
| Google | Gemini 4 Carbon、Hydrogen、Neon |
| Meta | Muse Wonder、Muse Wonder Full、Muse Spark Open、Muse Ember |
| DeepSeek、Qwen、Moonshot、智谱 | DeepSeek-V4.1-Flash-1017、Qwen4-Max、Kimi K3.1 Pro、GLM-5.4 |
| 腾讯、百度 | Hy4、Hy4 flash、ERNIE 5.5 Flash Preview、ERNIE-Light-DT-1.0 |
| NVIDIA | Nemotron 3.5 Super VL、Bolt 74B-A9B、Bolt E4B |
| Liquid AI | LFM2.5-24B-A2B、LFM3-1.7B、LFM3-VL-2B、LFM3-Omni-2B |
| IBM、Cohere | Granite 4.2 3B、8B、30B，Command A+ |

- Gemini 4 Argon 保留 9 月 30 日的宣布日期，正式可用填 10 月 13 日。Argon、Carbon 的引入期优惠记入说明，两个标准发布价字段留空。Gemini 4 的百万输出上限适用于长解码，默认同步上限另列。 [Gemini API 更新日志](https://ai.google.dev/gemini-api/docs/changelog)
- MiniMax M3.1 Flash 的预览和正式版共用原条目与 URL。10 月 19 日正式开放 API，当前已公开权重。Mistral Large 4 的 10 月 6 日预览、10 月 29 日开放权重、11 月 5 日 API 正式可用分别记录；本次看到的标准价单列为历史观测。 [MiniMax 发布文](https://www.minimax.io/blog/minimax-m31f) · [MiniMax 权重](https://huggingface.co/MiniMaxAI/MiniMax-M3.1-Flash) · [Mistral 开放权重公告](https://huggingface.co/blog/mistral-large4) · [Mistral 模型卡](https://docs.mistral.ai/models/mistral-large-latest)
- Claude Mythos 5.2 仅向符合条件的机构开放，正式可用日期留空。GLM-5.4 已在官方聊天和订阅产品首发，通用 API、开放权重与标准 API 价格待复核。Qwen4-Max 的国际站美元价作为发布后观测。 [Anthropic 发布文](https://www.anthropic.com/claude-fable-and-mythos-5-2) · [智谱发布文](https://z.ai/blog/glm-5.4) · [阿里云价格文章](https://www.alibabacloud.com/blog/qwen4-max-one-flagship-for-complex-work-at-a-price-that-scales_603806)
- DeepSeek-V4.1-Flash-1017 有独立发布文和公开权重，作为有官方宣传的独立更新记录。Grok 4.7 Fast 是同一模型的加速服务，ChatGPT 11 月 23 日上线的 GPT-6.2 是消费端变体，两者暂不另建条目。 [DeepSeek 更新日志](https://api-docs.deepseek.com/updates/) · [Grok 4.7 文档](https://docs.x.ai/developers/grok-4-7) · [ChatGPT 更新日志](https://help.openai.com/en/articles/6825453-chatgpt-release-notes)
- 本轮未新增厂商或重审全量历史记录。纯媒体、专用任务模型和常规日期快照沿用既有收录规则。

## 历次复核和 2026-09-30 快照

> 2026-10-20 biannianshi 迁移：从已停止维护的 [biannianshi](https://github.com/majiayu000/biannianshi) 迁入 7 条本库缺失、属于收录范围且能找到官方来源的记录：Claude 1、ChatGLM-6B、Qwen-7B、Qwen-14B、Kimi k1.5、Qwen3-Max、Grok 4.1。当前共 327 个模型、28 家厂商。所有字段按本库规则重新核对官方来源，没有沿用 biannianshi 的 Wikipedia 来源或二手日期：ChatGLM-6B 与 Kimi k1.5 只确认到月份；Kimi k1.5 的来源没有明确写出公众可用，`ga` 留空；Qwen-7B 官方表格里的分数对应 9 月更新版，因此不填。Qwen3-Max-Thinking 的前代由 Qwen3-235B-A22B 改为 Qwen3-Max，避免同一条线分叉。GLM-4 没有找到智谱官方发布页，暂不收录。Code Llama、Magistral、GPT-5.x-Codex、Muse Spark、DeepSeek LLM 和 MiniMax-Text-01 需要先新增产品线，Gemini Deep Think 属于推理模式；这些都留给后续单独决定。2022-11 之前的模型和 Kimi 智能助手（消费产品）不在收录范围内。

> 2026-10-27 迁移记录复核：按 [Claude 1 发布文](https://www.anthropic.com/news/introducing-claude)记载的 Poe 用户可用渠道，补入 `ga: 2023-03-14`；直连 API 的申请访问不等于所有产品渠道均未公开。[API 生命周期历史](https://platform.claude.com/docs/en/about-claude/model-deprecations)逐项列出 Claude 1.0–1.3，补入 2024-09-04 弃用、2024-11-06 下线。[百炼官方发布日志](https://help.aliyun.com/zh/model-studio/newly-released-models)的华北 2（北京）时间列为 2025-09-23，明确 `qwen3-max` 为本次发布的正式版；国际及全球地区的时间列为 2025-09-24。[Qwen 同期发布文](https://qwen.ai/blog?from=research.latest-advancements-list&id=241398b9cd6353de490b0f82806c7848c5d2777d)也在 9 月 24 日说明 Instruct 已在 Qwen Chat 与阿里云 API 可用，而 Thinking 尚在训练。因此本条 Qwen3-Max 限定当时公开的 Instruct 非思考版，按已有正式发布行中最早的北京日期填写 `announced` 与 `ga: 2025-09-23`、`reasoning: false`；23 日不代表全球发布或团队博客首次公告，也不能仅解释为快照名，独立 Thinking 记录保留。Claude 1 与 Qwen3-Max 的已填事实重新核对后更新 `verified_at`；Kimi k1.5 的月份精度、GA 未知和 Qwen 精确参数未知均保留。另按同 vendor/family/tier 的已收录发布顺序补齐 Claude 1 → Claude 2、Kimi k1.5 → Kimi K2 Thinking、Grok 4.1 → Grok 4.5；这些是本库的发布继任关系，不代表训练或权重血缘，仅改关系的三条保留原 `verified_at`。

> 2026-10-11 MiniMax 补录：已核实官方发布帖与调用文档，新增 MiniMax M3.1 Flash Preview；当前共 320 个模型、28 家厂商，MiniMax 从 6 条增至 7 条。9 月 27 日为预览发布日，正式版日期与按 token 发布价留空。此前因官方依据不足暂缓的条目已完成补核，详见 [10 月 11 日复核记录](DATA_REVIEW_2026-10-11.md#minimax-m31-flash-preview-补录)。

> 2026-10-11 增量更新：新增 Claude Haiku 5.5、Gemini 4 Argon、Mistral Large 4，当前共 319 个模型、28 家厂商；Anthropic 26、Google 33、Mistral 13，其余厂商数量不变。同步 GPT-5.1、GPT-5.4 nano 与 Gemini 3.5／3.7 Flash 的官方生命周期公告。Argon 仍为受邀访问，Mistral Large 4 为公开预览且尚未公开权重；日期、价格与缺失字段的处理见 [10 月 11 日复核记录](DATA_REVIEW_2026-10-11.md)。下方表格保留 9 月 30 日历史快照，当前统计以生成的 `dataset/coverage.json` 为准。

> 2026-10-01 局部补核：DeepSeek-V4.1-Flash 的[官方模型卡](https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash/raw/main/README.md)补入 GPQA Diamond 90.9（Instruct、最大推理强度 100）、40 层架构、384 个路由专家/6 个激活/1 个共享专家及关键变化。552B 明确为主干参数，另有 196B 条件记忆，因此移除把主干当作整模总参数的 `params_b` 与 `arch.total`；预填充 8B、解码 16B 的激活量只作文字说明。未将 Base 模型的 MMLU-Pro/HumanEval 转填给 Instruct，也未因同表出现而新增可比组。未重新核对该条全部日期事实，保留原 `verified_at`。下文仍为 9 月 30 日快照；当前有基准记录 46、部分评测条件 6、关键变化 172、总参数量 150，完整可比模型仍为 2。当前精确统计以生成的 `dataset/coverage.json` 为准。

此快照按 [数据 Schema](DATA_SCHEMA.md) 的二十八家厂商、2022-11 起的通用语言模型范围统计。一个 YAML 代表一个独立命名的模型；日期快照通常不单列，官方作为新版本发布的例外。

## 2026-09-30 厂商分布

| 厂商 | YAML 数 |
|---|---:|
| Anthropic | 25 |
| OpenAI | 40 |
| Google | 32 |
| Meta | 21 |
| DeepSeek | 15 |
| Qwen | 34 |
| Kimi / Moonshot | 5 |
| Z.ai / GLM | 9 |
| MiniMax | 6 |
| ByteDance Seed | 6 |
| Baidu ERNIE | 4 |
| Tencent Hunyuan | 2 |
| xAI Grok | 11 |
| Mistral | 12 |
| Cohere | 4 |
| Amazon | 9 |
| Microsoft Phi | 5 |
| IBM Granite | 2 |
| NVIDIA Nemotron | 3 |
| 阶跃星辰 / StepFun | 4 |
| 讯飞星火 | 11 |
| AI21 | 11 |
| Ai2 | 14 |
| 零一万物 / Yi | 10 |
| 书生浦语 / InternLM | 7 |
| 百川智能 | 3 |
| TII / Falcon | 4 |
| Liquid AI | 7 |
| **合计** | **316** |

原设计稿中的 58 条示意记录均已转为独立 YAML，并补入 Llama 3.2 1B 等后续确认的型号。此前依据厂商发布页、官方文档与模型卡增加了 13 家厂商的 69 条记录；9 月 30 日先补入下列 5 条近期发布，随后按缺漏核查补入 9 家新厂商和 83 条记录；详见 [覆盖核查](COVERAGE_AUDIT_2026-09-30.md)。页面只读取通过构建校验的 YAML，不再把设计稿中的示意价格、基准或生命周期日期用于统计。

| 字段 | 已填写模型数 / 316 |
|---|---:|
| 宣布日期 | 314 |
| 正式可用日期 | 284 |
| 上下文窗口 | 198 |
| 最大输出 | 60 |
| 参数量 | 151 |
| 输入和输出价格均有值 | 64 |
| 知识截止月份 | 33 |
| 有多次有来源价格观测 | 1 |
| 至少一项白名单基准 | 45 |
| 至少一项评测条件有记录 | 5 |
| 至少一项同条件基准 | 2 |
| 有架构资料 | 68 |
| 有关键变化短句 | 171 |
| 有官方弃用或下线日期 | 29 |

`null` 和空数组表示未获得足以填写的资料，不能按零解释。价格按 Schema 记录发布时标准 API 文本 token 价；多地区、长上下文、缓存和促销价无法用现有两个价格字段完整表达。基准分数保留来源的报告者类型。已核实的对照组只有 Claude Opus 4 与 Sonnet 4 的 SWE-bench Verified（500 道题、相同工具脚手架、无扩展思考；见 [Anthropic 发布文及附录](https://www.anthropic.com/news/claude-4)）；其余记录仍只展示原始观测点，不参与跨模型比较。

GPT-5 mini 的 SWE-bench Verified，以及 GPT-5 nano 的 SWE-bench Verified、GPQA Diamond 和 AIME 2025 分数已按 [OpenAI 发布表](https://openai.com/index/introducing-gpt-5-for-developers/) 补入。该表的 SWE-bench Verified 使用 477/500 道题，与上述 Claude 4 的 500 道题结果不属于同一对照组。

同一发布表明确标注 GPT-5、GPT-5 mini、GPT-5 nano 的 AIME 2025 与 GPQA Diamond 为 high 推理强度、无工具，因此这 3 个型号的上述 6 条分数补记了已知评测条件。来源未完整说明评测框架，故仍不赋予 `comparison_group`，可比模型数保持 2。

## 可核实性与剩余边界

- 每条记录至少有一个来源 URL；构建检查字段结构、日期顺序、继任关系，以及基准和架构来源是否列在该记录的 `sources` 中。它不自动证明网页内容逐项支持每个字段，也不判定链接是否为厂商官方页面。
- 厂商没有统一的“全部主力模型”清单，“主力”及尺寸变体的界限仍需人工维护。本文件的 316 是当前收录数，不是行业模型总数，也不能证明二十八家厂商旗下型号已经穷尽。
- 生命周期覆盖 12 个 Anthropic、11 个 OpenAI 和 6 个 Google 型号。未来下线日期不提前判为已下线；实验型号缺少 GA 日期不影响已核实的下线状态。没有状态依据的记录仍显示“状态未核实”。
- 架构图只使用 YAML 中带来源的架构字段；没有可核实细节的型号不应从设计稿补值。
- GPT-4o 的价格历史记录了 2024-05-13 发布价及 2024-10-01 官方价格表对 `gpt-4o-2024-08-06` 快照的观测值；后者的日期是来源发布日期，并非价格生效日，也不代表当前价格。
- Gemini 2.5 Flash 增加了 2025-06-17 稳定版价格观测；早期预览版按思考模式分档，发布价继续保持未知。多次观测模型数仍为 1，不用重复记录人为提高覆盖率。
- 本次生命周期、17 条知识截止与 3 组发布价的逐项依据及未补值原因见 [字段复核记录](DATA_REVIEW_2026-09-27.md)。同条件基准仍为 2，不能通过放宽评测条件提高这个数字。
- 每周来源链接检查只报告可达、需人工复核或访问不确定；HTTP 可达不能证明字段值正确。

重新统计可运行 `bun run data` 后读取 `src/generated/models.json`；构建产物不纳入版本控制。


## 2026-09-30 近期发布更新依据

本次以 9 月 16 日至 30 日的官方发布为入口，补入三条新发布及核查时发现的两条 8 月漏收记录，未重新审计全部历史数据。

| 新增模型 | 宣布 / 公开可用日期 | 已核实内容与来源 |
|---|---|---|
| GPT-6.1 Sol | 2026-09-29 | [API 更新日志](https://developers.openai.com/api/docs/changelog)确认 9 月 29 日发布；[发布文](https://openai.com/index/introducing-gpt-6-1-sol/)确认公开可用及标准输入／输出价格 2／10 美元每百万 token；[型号文档](https://developers.openai.com/api/docs/models/gpt-6.1-sol)确认 105 万上下文、128K 输出、图文输入和 2026-04 知识截止。价格适用于输入不超过 272K 的标准请求。继任 GPT-6 Sol。 |
| Claude Sonnet 5.5 | 2026-09-28 | [发布文](https://www.anthropic.com/claude-sonnet-5-5)确认发布、可用性及 2 / 10 美元每百万 token 的发布价；[模型文档](https://platform.claude.com/docs/en/models/overview)确认 1M 上下文、128K 输出、图文输入与 2026-06 知识截止。继任 Sonnet 5。 |
| Qwen3.8-Omni-Flash | 2026-09-18 | Qwen 官方研究列表标注 9 月 18 日，[原文入口](https://qwen.ai/blog?id=qwen3.8-omni-flash)；[阿里云官方转载](https://www.alibabacloud.com/blog/qwen3-8-omni-flash-omni-senses--agentic-delivery-_603580)日期为 9 月 20 日，不作为首发日期。[型号文档](https://www.alibabacloud.com/help/en/model-studio/qwen3-8-omni-flash)确认 1M 上下文、131072 输出、四种输入模态和文本输出。 |
| GLM-5.3 | 2026-08-14 | [发布博客](https://z.ai/blog/glm-5.3)当日宣布发布并开放 Coding Plan；[API 更新日志](https://docs.z.ai/release-notes/new-released)另列 8 月 18 日，不能反推首发。当前[官方权重](https://huggingface.co/zai-org/GLM-5.3)已公开；[型号文档](https://docs.z.ai/guides/llm/glm-5.3)确认文本输入、1M 上下文、128K 输出及始终启用推理。继任 GLM-5.2。 |
| GLM-5.3-Flash | 2026-08-26 | [发布博客](https://z.ai/blog/glm-5.3-flash)与 [API 更新日志](https://docs.z.ai/release-notes/new-released)确认日期；[型号文档](https://docs.z.ai/guides/vlm/glm-5.3-flash)确认 1M 上下文、128K 输出、图像/视频/文本输入及总参数 320B；[官方模型卡](https://huggingface.co/zai-org/GLM-5.3-Flash)确认权重公开。 |

- GLM-5.3 属于旗舰档；GLM-5.3-Flash 和 Qwen3.8-Omni-Flash 按低成本定位归入 small，这是本库的分类判断。两个 Flash 型号未建立未经核实的同档位前代连线。
- 除 Sonnet 5.5 和 GPT-6.1 Sol 外，未核实其余三条的发布时标准美元文本 API 价格，继续留空。未将当前价、促销价或多模态价格填成发布价。
- 新发布文中的 Terminal-Bench、FrontierCode、DeepSWE、OSWorld 等不在当前基准白名单。GLM-5.3-Flash 博客的 MMLU 表属于 Base 模型，不转填到对话模型；这五条的 benchmarks 保持空数组。
- MiniMax M3.1-Flash-Preview 在 9 月 30 日复核时仅找到二手报道，因官方发布依据不足暂未收录；10 月 11 日已核实官方发布帖与文档并补录，见页首更新。官方文档中的 GLM-5.3-FlashX 是加速服务变体，本次未将其作为独立主力模型新增。
- Google 近期 Live/TTS、Qwen 图像及专用翻译发布按现有通用 LLM 收录范围未新增；已有的 GPT-6 Sol/Luna、Opus 5.5、Grok 4.7 未重复建档。


## 2026-09-30 厂商与历史缺漏补录

新增 83 条：StepFun 4、讯飞 11、AI21 11、Ai2 14、Yi 10、InternLM 7、百川 3、Falcon 4、Liquid AI 7，以及已有厂商的 12 条缺漏。数据 Schema、筛选菜单和系列显示名已同步接入；GLM-5 → 5.1 → 5.2 的版本连线已补齐。

日期窗口仍为默认最近 12 个月；“全部历史”包含全部 316 条数据。默认窗口内没有发布的厂商仍保留历史入口。完整来源清单、日期口径差异及待核查项见 [覆盖核查](COVERAGE_AUDIT_2026-09-30.md)。厂商数、模型数以及通过测试均不能作为收录穷尽的证明。
