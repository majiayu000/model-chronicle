# 参与模型编年史

欢迎修正模型数据、补充可核实记录和改进页面。每次提交尽量只处理一个模型或一项明确的页面行为，并在 PR 中写清来源和验证结果。

提交时请确保你有权提供所贡献的内容：原创代码与文档按仓库的 MIT 许可分发，模型数据按 `data/LICENSE.md` 的 CC BY 4.0 条款分发。第三方运行时和厂商来源网页不在这些授权范围内。

## 提交模型数据

1. 先在 `data/models/` 查找已有型号和托管别名，避免把日期快照或加速通道重复收录。新增厂商或系列时同步更新 `src/lib/constants.ts` 和[数据 Schema](docs/DATA_SCHEMA.md)的产品线表。
2. 新增记录放在 `data/models/<vendor>/<id>.yaml`；修改记录时保留已有可核实字段。日期只写来源支持的精度，缺失值填 `null`，不要从相近型号推断规格或价格。
3. 每条记录列出官方发布页、文档或模型卡。基准与架构各有自己的 `source`，且该链接也须列入顶层 `sources`。`comparison_group` 只有在基准版本、工具、推理设置和评测框架都一致时才能填写。
4. `specs.pricing` 是发布价。`price_history` 记录有日期和来源的标准文本 API 非缓存价，观测日期不等于调价生效日，也不能当作今天的价格。
5. 只在实际重新核对已填事实后更新 `verified_at`。部分核对时保留原日期，在 PR 说明已查字段与待确认项。来源链接可达并不能证明字段内容正确。
6. 语言能力须有对应型号的明确说明。将已确认的语言代码填入 `languages.codes`，把 `languages.source` 同时列入 `sources`。只有“多语言”介绍、训练语料、样例或评测结果时不推断具体支持范围。
7. 有分歧的规格留空，在 `review.zh` 和 `review.en` 写出适用版本、渠道与证据边界。新增或修改 `highlights` 时同步更新 `data/en.json` 中同一 ID 的译文，新增面向读者的中文术语在 `terms` 中补齐。日期、数字与引文沿用原始记录。

## 本地验证

```bash
bun install --frozen-lockfile
bun run build
bun run test
```

`bun run build` 校验全部 YAML、生成数据并检查类型。PR 会自动运行相同的构建和测试，但来源内容仍须人工审阅。需要检查链接时运行 `bun run audit:sources --limit=10` 抽查，或省略 `--limit` 检查全部来源；403 和超时只表示访问不确定。

页面运行在 GitHub Pages 的 `/model-chronicle/` 子路径。修改交互时请实际检查桌面和手机页面、键盘操作，以及复制链接后刷新能否恢复同一视图。
