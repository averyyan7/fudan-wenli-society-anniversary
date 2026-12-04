# 日新星空分享卡片：独立排版测试

## 2026-11-19 对照原稿修订

已对照 Downloads 中的《日新星空分享卡片 (2).svg》与《日新星空分享卡片 (3).svg》校正。短版采用 1500px 基准高度；长版采用 2250px 基准高度，正文超过容纳量时继续增长。标题以实际字体加载后的尺寸检查间距，并自动缩小；正文保持完整。

字体：标题思源宋体 900，说明文字思源宋体 300，正文华文仿宋。二维码说明颜色为 #e8e8e8，二维码指向日新知识库网站。

执行 `node render.cjs` 导出 PNG，宽度为 1080px。此命令使用本机 Edge 的独立后台进程，字体与图像嵌入页面，并阻断外部网页请求。输出到 `png-results/`，实际字体与边界检查记录在 `previews/render-report.json`。`render_tests.py` 仅保留为同一渲染命令的兼容入口。网页正文调用本机华文仿宋，导出时从 Windows 字体目录加载，不向网站发布该字体文件。

双击 `index.html` 即可查看（建议使用 Chrome/Edge）。HTML + CSS + 原生 JavaScript，无第三方依赖、无分享路由、无下载行为。

## 参考与尺寸

以提供的《日新星空分享卡片 (2).svg》和《日新星空分享卡片 (3).svg》为参考，采用统一的 810px 设计宽度、最小 1500px 高度；标题和来源信息固定在顶部，转发文案及真实二维码固定在底部。正文区域使用 CSS Grid 的可增长中间行，内容过长时只扩展中段。背景渐变拉伸铺满，保留上下固定区域的位置关系；屋檐从原稿内嵌图像提取。

## 集成接口（预留，不接分享路由）

导入 `share-card.css` 和 `share-card.js` 后：

```js
const element = createShareCard({
  sharedAt: '2026年11月11日',
  sharer: '某位成员',
  title: '条目标题',
  content: '正文内容\n\n第二段内容',
  repostedAt: '2026年11月19日'
});
container.append(element);
```

其中 `sharedAt` 和 `sharer` 必须直接来自被分享条目本身；它们不是本次点击分享的时间，也不是当前登录用户。若上游数据使用 `originalSharedAt`、`originalSharer` 或 `sourceEntry`，组件也会优先读取这些原始字段。`repostedAt` 仅用于底部“我在……读到了”的本次转发时间。

请确保 `share-card.css` 相对 `assets/` 的路径正确。只采用 `textContent` 插入外部输入，支持汉字/英文/标点自然换行及保留段落换行。日期格式可由上游处理。长标题自动缩小字级，标题极长的边界情况需在项目内进一步实测。

## 测试内容与限制

当前测试数据来自日新知识库中的三条真实条目：135 字短条目、512 字中条目和 4631 字长条目。分享人、原始日期和正文均从数据库读取；底部“我在……读到了”的日期是本次测试日期。二维码在浏览器中内嵌生成，指向 https://rixin-knowledge-starfield.rightpika23.chatgpt.site/index.html。
