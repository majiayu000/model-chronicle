# 数据 Schema

一个模型一个 YAML 文件：`data/models/<vendor>/<id>.yaml`。厂商及产品线取值在 `src/lib/constants.ts`。
构建时 `scripts/build-data.ts` 校验全部文件并编译成 `src/generated/models.json`，校验失败构建即失败。

## 收录范围

- 收录 2022-11 起独立命名的通用语言、推理和代码模型，含开放权重、基础版与指令版，以及具备通用语言能力的多模态型号。
- 以官方发布、文档或模型卡为依据。独立发布的参数规模、基础版和指令版可分别记录。各自核实日期、规格和分数，不能把基础版评测移给指令版。独立权重和对应的托管别名不重复计数。
- 若同一条目涵盖同一规模的多个训练阶段，基础版观测用 `model_snapshot` 指出实测权重或阶段。其他评测在来源明确给出阶段或快照时同样标注，不从名称猜测。已有独立条目的成绩归入对应版本，无法确认归属的预训练分数不填到成品上。
- 常规日期快照（如 `gpt-4-0613`）、加速通道、相同权重的量化重包均不单列。厂商明确作为独立版本发布的更新可收录，如 Claude 3.5 Sonnet 2024-10 版。
- 排除纯图像、视频、语音、嵌入和其他单一任务模型。未确认公众可用的预览版保留宣布日期，正式可用日期留空。

## 字段

```yaml
id: claude-3-7-sonnet          # kebab-case，全局唯一，等于文件名
name: Claude 3.7 Sonnet        # 官方展示名
vendor: anthropic              # 取值见 src/lib/constants.ts 的 VENDORS
family: sonnet                 # 产品线，见下方“family 取值”
tier: mid                      # flagship | mid | small
generation: "3.7"              # 字符串形式的代号/版本
predecessor: claude-3-5-sonnet-new   # 同 vendor + family + tier 的上一个模型 id；该线第一个填 null
open_weights: false            # 已确认的开放状态。资料不足时用 null
reasoning: true                # 可选；官方明确支持推理模式时填写
dates:
  announced: 2025-02-24        # YYYY-MM-DD 或 YYYY-MM（只知道月份时）；未知 null
  ga: 2025-02-24               # 正式可用（API/产品对公众开放）；未知 null
  deprecated: null             # 官方宣布弃用日期
  retired: null                # 官方下线日期
specs:
  context_window: 200000       # token 数；未公开 null
  max_output: null
  modalities_in: [text, image] # text | image | audio | video | pdf
  modalities_out: [text]       # text | image | audio | video
  knowledge_cutoff: null       # YYYY-MM 或 null
  params_b: null               # 参数量（十亿），仅官方公开时填写；MoE 填总参数
  pricing:                     # 美元 / 百万 token，发布时官方 API 价格；未知 null
    input_per_mtok: null
    output_per_mtok: null
# price_history:               # 可选；只记有日期和来源的标准文本 API 非缓存价
#   - observed_at: 2025-02-24 # 官方来源的观测日期，不推断价格生效日
#     input_per_mtok: 3
#     output_per_mtok: 15
#     source: https://...     # 必须同时列在 sources 中；按观测日期严格递增
#     note: 标准文本 API 价格
arch:                         # 可选；无可核实架构资料时省略
  type: dense                 # dense | moe
  source: https://...        # 必须同时列在 sources 中
  layers: 32                  # 只填写来源明确公开的参数
benchmarks:                    # 只允许下方“基准白名单”里的 name
  - name: SWE-bench Verified
    score: 62.3                # 百分比数值
    reported_by: vendor        # vendor | third_party
    source: https://...
    # model_snapshot: "..."      # 实测的 API 快照或权重名，可与型号首发版不同，不属于运行条件
    # evaluation:                # 可选；只填来源明确说明的项目，允许部分已知
    #   benchmark_version: "..." # 试题集/版本
    #   tools: false             # 是否允许外部工具
    #   reasoning_effort: "..."  # 推理设置
    #   harness: "..."           # 评测框架与运行方式
    # comparison_group: "..."    # 只有上述四项均已核实且相同时才能赋予相同组名
highlights:                    # 1~4 条中文短句，描述该模型相对前代的关键变化，必须能在 sources 中找到依据
  - 首个混合推理模型，可切换扩展思考
sources:                       # 至少 1 个官方来源 URL（发布博客/文档/模型卡）
  - https://www.anthropic.com/news/claude-3-7-sonnet
verified_at: 2026-09-24
```

`specs.pricing` 始终是发布价。`price_history` 是逐次核实的历史观测，不等于当前可购买价格；不同缓存、地区、长上下文、批处理或快照价格不可混为一条记录。资料缺失时留空，不从旧观测推断今天的价格。

`specs.modalities_in` 的 `pdf` 标签表示有官方资料确认厂商第一方模型 API 接受 PDF 文档输入；即使服务端先提取文本或渲染页面图像也可收录（例如 [Claude PDF 文档](https://platform.claude.com/docs/en/build-with-claude/pdf-support)）。仅能通过用户自行转换文档为文本或图像的情况不算。此标签不代表模型原生读取 PDF 二进制、不保证第三方平台也支持，也不推断首次支持日期；无标签仅表示目录未记录该能力，不证明不支持。

## 语言与复核说明

- `languages` 为可选对象。`codes` 是有厂商明确依据的两位或三位小写语言代码数组，如 `[en, zh]`。`source` 指向该版本的说明，必须同时列入 `sources`。只记录文字任务的语言支持，其他模态的适用范围需回到来源核实。没有单独列出的语言不进入确定匹配。多语言宣传、训练材料、演示对话和跑分本身不足以确认支持。
- `review` 为可选对象，包含 `zh` 与 `en` 两段说明。遇到同一型号在不同渠道或版本上规格冲突时，留下原始口径，通用数值填 `null`。未知的 `reasoning` 省略，输入或输出模态完全未确认时使用空数组。部分复核保留原核验日。
- 中英文页面均以 YAML 为事实来源。`data/en.json` 的 `highlights` 按 ID 保存英文要点，`terms` 翻译名称、评测条件和报价备注。英文要点暂缺时展示标有 Chinese original 的原文。译名不同的 JSON 记录额外生成 `alternate_name` 供双语搜索。若对照组名称被翻译，英文 JSON 的 `comparison_key` 保留分享链接使用的原组名。这两个派生字段无需写入 YAML。

## family 取值

| vendor | family |
|---|---|
| anthropic | `opus`、`sonnet`、`haiku`、`fable`、`mythos`、`claude`（Claude 1 / 2 / 2.1）、`instant` |
| openai | `gpt`（GPT-3.5/4/4o/4.1/4.5/5…）、`gpt-pro`、`o-series`（o1/o3/o4…）、`o-series-pro`、`gpt-oss`、`codex`、`gpt-instruct` |
| google | `gemini`、`gemma`、`palm`、`codegemma`、`diffusiongemma`、`recurrentgemma` |
| meta | `llama`、`muse-spark`、`muse-wonder`、`muse-ember`、`code-llama`、`muse-glimmer` |
| deepseek | `deepseek-v`（V2/V3…）、`deepseek-r`（R1…）、`deepseek-coder`、`deepseek-llm`、`deepseek-moe`、`deepseek-r-distill`、`deepseek-r-zero`、`deepseek-speciale`、`deepseek-vl`、`janus` |
| qwen | `qwen`、`qwq`、`qwen-coder`、`qwen-next`、`qwen-omni`、`qwen-vl` |
| moonshot | `kimi`、`kimi-thinking`、`kimi-code`、`kimi-linear`、`kimi-vl`、`moonlight`、`moonshot-v1` |
| zhipu | `glm`、`glm-air`、`glm-edge`、`glm-turbo`、`glm-v`、`glm-z1` |
| minimax | `minimax-m`、`minimax-01` |
| bytedance | `seed`、`seed-vl`、`coze`、`seed-code`、`seed-oss`、`seed-thinking`、`skylark` |
| baidu | `ernie`、`ernie-x`、`ernie-open`、`ernie-open-vl`、`ernie-vl`、`qianfan-vl` |
| tencent | `hunyuan-t`、`hunyuan-a`、`hy`、`hunyuan` |
| xai | `grok`、`grok-fast`、`grok-code` |
| mistral | `mistral-large`、`mistral-medium`、`mistral-small`、`mistral-nemo`、`mistral-7b`、`mixtral`、`codestral`、`devstral`、`magistral`、`ministral`、`mistral-5`、`mistral-saba`、`pixtral`、`voxtral` |
| cohere | `command`、`command-a`、`aya`、`aya-vision`、`north`、`tiny-aya` |
| amazon | `nova`、`titan-text`、`ergo` |
| microsoft | `phi`、`aion`、`mai`、`mai-code` |
| ibm | `granite` |
| nvidia | `nemotron`、`nemotron-cascade`、`nemotron-dory` |
| stepfun | `step`、`step-vl` |
| iflytek | `spark`、`spark-x` |
| ai21 | `jurassic`、`jamba` |
| allenai | `olmo`、`olmoe`、`olmo-think`、`olmo-hybrid`、`molmo` |
| 01ai | `yi`、`yi-vl`、`yi-coder` |
| internlm | `internlm`、`internlm-xcomposer` |
| baichuan | `baichuan`、`baichuan-omni` |
| tii | `falcon`、`falcon-arabic`、`falcon-h1`、`falcon-mamba`、`falcon-vlm` |
| liquid | `lfm`、`lfm-vl`、`lfm-thinking`、`lfm-omni`、`lfm-audio` |
| huawei | `openpangu`、`openpangu-embedded`、`openpangu-r`、`openpangu-vl`、`pangu` |
| inclusionai | `ling`、`ling-coder`、`ling-vl`、`llada`、`ming`、`ring` |
| meituan | `longcat`、`longcat-omni`、`longcat-thinking` |
| sensetime | `sensenova`、`sensenova-loop`、`sensenova-u` |
| xiaomi | `mimo`、`mimo-vl` |
| databricks | `dbrx`、`dolly`、`mpt` |
| essentialai | `rnj` |
| nousresearch | `capybara`、`deephermes`、`hermes`、`obsidian`、`yarn` |
| primeintellect | `intellect` |
| reflection | `beam` |
| reka | `reka`、`rho` |
| thinkingmachines | `inkling` |
| upstage | `solar`、`solar-mini`、`solar-open`、`solar-pro`、`syn` |
| arcee | `afm`、`arcee-nova`、`arcee-spark`、`supernova`、`trinity`、`virtuoso` |
| perplexity | `pplx`、`sonar` |
| snowflake | `arctic` |
| togetherai | `dragonfly`、`gpt-jt`、`hybridagent`、`openchatkit`、`redpajama`、`stripedhyena` |
| writer | `palmyra`、`palmyra-mini`、`palmyra-vision`、`palmyra-x` |
| elyza | `elyza-diffusion`、`elyza-jp`、`elyza-shortcut`、`elyza-thinking` |
| lgresearch | `exaone`、`exaone-deep`、`k-exaone` |
| naver | `hyperclova-x`、`hyperclova-x-seed` |
| preferrednetworks | `plamo`、`plamo-nict`、`plamo-prime` |
| sakanaai | `evollm-jp`、`evovlm-jp`、`tinyswallow` |
| alephalpha | `bienenelfe`、`luminous`、`pharia` |
| eurollm | `eurollm`、`euromoe`、`eurovlm` |
| huggingface | `idefics`、`smollm`、`smolvlm` |
| openeurollm | `prelude` |
| swissai | `apertus` |
| aisingapore | `sea-lion`、`sea-lion-vl` |
| inceptionai | `jais`、`jais-adapted` |
| sarvam | `openhathi`、`sarvam` |
| sber | `gigachat`、`gigachat-omni`、`gigachat-reasoning` |
| yandex | `alice-ai`、`yandexgpt` |

## tier 判定

- `flagship`：该产品线当时能力最强的档位（Opus、GPT-4/4o/5、Gemini Ultra/Pro、Llama 最大尺寸）。
- `mid`：均衡档（Sonnet、Gemini Flash、Llama 中尺寸）。
- `small`：小/快/便宜档（Haiku、*-mini、*-nano、Flash-Lite、Llama 小尺寸）。

## 基准白名单

`SWE-bench Verified`、`SWE-bench Pro`、`GPQA Diamond`、`MMLU`、`MMLU-Pro`、`AIME 2024`、`AIME 2025`、`MMMU`、`HumanEval`、`IFEval`、`FrontierCode 2.0 Main`、`Multilingual MMLU`、`MMMLU`、`Terminal-Bench 4.0`、`ARC-AGI-2`

SWE-bench Pro 与 Verified 分开。厂商未说明 Pro 子集时，保留说明并不参与分组。同一型号可以有多个来源的同名成绩。评测条件不同时保留各条观测，计算时只用当前选中组的记录。IFEval 的整题严格通过率（prompt-level strict）不与逐指令、宽松或未注明口径的分数混算。HELM 的整题重算值在每条评测说明中注明算式和分母。Multilingual MMLU 单列多语言翻译题集，保留具体译本和设置，不能与原始英文 MMLU 或 14 种非英语的 MMMLU 混算。

[Vals 的 Terminal-Bench 4.0](https://www.vals.ai/benchmarks/terminal-bench-4) 采用 66 题、mini-swe-agent、每题 8 小时、三次单轮通过率取均值的原始榜单。只在同供应方、同推理参数与档位、同输出上限及相同公开采样设置内分组。缺少 temperature 或 top_p 的数值时逐条注明，不推断服务端默认值。厂商自测独立列出。4.1 的验证器不混入。缺少可核实设置或来源日期有疑问的记录只用于查阅。

[ARC-AGI-2](https://arcprize.org/leaderboard) 只取 120 道半私有题、明确档位且没有部分覆盖提示的成绩。[FrontierCode 2.0 Main](https://cognition.com/frontiercode) 只取主榜加权分，并保留实际工具。不同代理、不同重试次数的分数不做横向推断。

## 硬规则

1. 不确定就填 `null`，不要猜，不要估算。
2. 日期只写能从来源确认的精度；只知道月份就写 `YYYY-MM`。
3. `predecessor` 是人工判断的“同档位上一代”，不是按名字推断。
4. 预览发布与正式可用分开记录：`announced` 填发布或预览日，`ga` 仅在来源明确可公开使用时填写。
5. `verified_at` 表示本条已填写事实的核对时间；`null` 仍表示未知，不能被页面用示意值替代。
6. `evaluation` 可以只记录已知条件；未填写 `comparison_group` 的分数仍仅作为来源观测点展示，不参与最高分、开源追赶、能力成本或前代分差计算。组名必须对应完整 `evaluation`，同组四项设置必须一致；不能仅因基准名称相同或同一张表就归入同组。

生命周期日期采用厂商 API 的确切公告口径。不得将 ChatGPT 等消费产品下架、单个日期快照停用或最早可能下线日直接推广为整个型号的 API 下线日期。实验型号即使没有 GA 日期，也可以有明确的弃用/下线记录。

## CSV 导出

JSON 与 CSV 均按模型 `id` 的固定字符顺序导出，不依赖文件系统顺序。CSV 保留原先的前 11 列，共 31 列，后续列为 generation、predecessor、open_weights、reasoning、deprecated、retired、context_window、max_output、knowledge_cutoff、params_b、modalities_in、modalities_out、architecture、benchmarks、price_history、highlights、languages、language_source、review_zh、review_en。语言代码与来源列表均使用 ` | ` 分隔。

空单元格表示 null 或未提供；数字 0 与布尔 false 保留。模态、架构、基准（含评测条件与来源）、价格历史和关键变化使用单元格内 JSON；sources 延续 ` | ` 分隔。采用双引号包裹并转义逗号、引号和换行，读取时应使用 CSV 解析器。价格列仍为发布价，价格历史不能覆盖它。
