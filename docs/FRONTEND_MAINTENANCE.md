# 前端维护

## 编辑入口

- `index.html`：页面模板和样式；动态数据通过 `{{ … }}` 绑定。
- `src/design/application.js`：页面状态、键盘事件、路由同步与展示层组合。由 `bootstrap.ts` 以原文注入 `data-dc-script`，交给运行时编译。
- `public/graph-v2/chronicle.js`：模型适配、同条件基准规则。
- `chronicle-vm.js`：公共筛选、导航和时间轴视图。
- `chronicle-inspect.js`：趋势、架构图与型号详情。
- `chronicle-timeline.js`：日历年窗口、系列与版本分组、旧链接迁移；不修改前后代关系。
- `chronicle-visibility.js`：个人隐藏 ID 的规范化、本地存储、隐藏与恢复；不修改数据或分享链接。
- `chronicle-ext.js`：开源追赶、能力成本与生命周期。
- `chronicle-ext2.js`：搜索和多模型对比。
- `chronicle-route.js`：默认路由状态、可分享链接的解析与序列化。
- `chronicle-forecast.js`：按继任链的首次宣布日统计最近最多 5 个有效间隔，计算中位数和四分位窗口。首页仅画尚未结束的窗口，参考日已过时不画单日标记。窗口已过或依据不足时仅解释原因。筛选只作用于链尾，不改动样本和模型数据。
- `price-chart.js`：价格图的 React/SVG 组件。SVG 数字属性不能直接放未解析的模板表达式，否则浏览器在运行时接管之前就会报错。

上述应用文件是仓库维护的源码。执行 `bun run format:ui` 格式化，`bun run format:check` 检查；固定 Prettier 版本，避免每次编辑生成大量样式差异。HTML 保持一个入口以兼容导出运行时；状态逻辑已从 HTML 拆出。

## 中英文与首屏

两种语言共用 `index.html`。Vite 以 `en/index.html` 作为英文入口，`scripts/english-home.ts` 翻译模板的文本和无障碍属性。修改模板时保留绑定，动态文案在对应视图中按文档语言生成。译文来自构建产物，不依赖在线服务。静态资料页与 RSS 由 `build-pages.ts` 和 `build-discovery.ts` 生成。引用访问说明及对应段落见 `src/lib/source-notice.ts`。

`public/graph-v2/locale.js` 使用当前查询和片段更新语言切换链接。访客明确选择的语言存在 `model-chronicle.locale`。启动时仅对直接进入无查询、无片段的默认首页应用偏好。深链优先，禁用存储时仍可手动切换。

时间轴先绘制前 12 行，向下滚动追加 24 行。历史、旧系列及版本的分享链接会先展开到目标行。底部按钮、键盘 End 和页面内查找可加载全部行。筛选、搜索、计数和导出仍使用完整数据。修改后在两种语言下核对窄屏、滚动、键盘焦点、链接还原、试算和导出。

## 资料页与工具

- `scripts/build-pages.ts`：型号页、面包屑、引用、来源与 sitemap；`scripts/build-discovery.ts`：厂商/系列/专题/对比页及两份 RSS。
- `public/graph-v2/catalog-tools.js`：交互搜索与静态工具共用的检索、筛选、费用计算、选中模型 CSV。
- `public/graph-v2/catalog-page.js`：静态页的筛选、试算与引用复制，数据加载失败时保留原有静态目录。
- `vite.config.ts`：首页元数据；`public/social-card.png`：默认分享图。

交互与静态工具的脚本链接都带内容指纹。首页预加载与筛选和试算共用的 `dataset/models.json`，数据 URL 带内容指纹。修改时检查预加载和实际请求的 URL 一致，且入口脚本不内嵌整份数据。页面应明确显示数据加载失败，并清除失效的试算结果。

手动核对时至少覆盖桌面和窄屏。选中一个月份并刷新，跨搜索选择四个型号并带入对比和费用页，切换计价依据后检查缺价提示。趋势图用键盘聚焦数据点并进入详情，分别核对有组和无组的基准。检查长时间轴与生命周期图滚动时日期轴仍可见，筛选与对比可以从复制的链接恢复。

首页加载提示在 `index.html` 中；正式界面在应用状态 ready 后显示，脚本加载失败由 `bootstrap.ts` 更新同一提示。不要在加载期间插入另一套静态资料页。字体链接放在 head 中，避免交互界面挂载时才开始加载。

加载期间用纯 CSS 时间轴节点动画，文字状态保留给屏幕阅读器；ready 后移除动画并淡入界面，不人为延迟启动。字体样式通过 media 切换异步启用，避免外部字体请求阻塞动画首帧。遵循系统的减少动态效果设置。脚本失败时切换到 error 状态，停止并隐藏动画，显示错误文字和资料页入口。

## 导出运行时边界

`support.js` 与 `vendor/` 是第三方文件，格式化命令不包含它们。`support.js` 中提到的 `dc-runtime/src` 未随设计包提供，当前仓库不能重建这个运行时。不要把它当成可再生成的本地构建产物，也不要伪造上游源码。其来源及许可限制见 [第三方说明](../THIRD_PARTY_NOTICES.md)。升级时需取得新的完整导出包，比较行为后整体替换。

## 验证

运行 `bun run build`、`bun run test:unit`、`bun run format:check`。单独跑测试可用 `bun run test`，它会先生成所需数据与静态页；CI 在 build 后使用 test:unit，避免重复生成。

浏览器检查首页、搜索、对比、详情直达与刷新，以及手机宽度。价格图分别检查多条、单条与无观测数据；控制台区分页面错误、外部字体网络失败和浏览器扩展日志。不要仅凭 HTTP 200 判断界面通过。

本地隐藏验证应在结束后通过“全部恢复”清理测试偏好。脚本内容指纹由 Vite 构建生成并用于 bootstrap 的版本查询参数，浏览器更新时不会混用缓存中的旧模块。
