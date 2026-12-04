# 社庆 HTML 项目

## 1. 我们的日新宇宙（日新可视化短片）

主入口：[`宇宙策展/动画原型/index.html`](../宇宙策展/动画原型/index.html)

相关材料：

- [`宇宙策展/动画原型/使用说明.md`](../宇宙策展/动画原型/使用说明.md)：播放、全屏和修改说明。
- [`宇宙策展/已确认/分镜与脱敏说明.md`](../宇宙策展/已确认/分镜与脱敏说明.md)：180 秒分镜和隐私处理。
- [`宇宙策展/已确认/`](../宇宙策展/已确认/)：已确认的上屏素材与溯源。
- [`宇宙策展/数据分析与策展报告.md`](../宇宙策展/数据分析与策展报告.md)：数据范围、分析依据和缺口。
- [`宇宙策展/动画原型/`](../宇宙策展/动画原型/)：HTML、CSS、JavaScript、字体和预览图。

使用方法：直接用 Edge 或 Chrome 打开 `index.html`；无需联网或启动服务器。

## 2. PPT 乱讲大赛

主入口：[`rixin-knowledge-starfield/dist/contest/index.html`](../rixin-knowledge-starfield/dist/contest/index.html)

相关材料：

- [`rixin-knowledge-starfield/比赛现场说明.md`](../rixin-knowledge-starfield/比赛现场说明.md)：现场操作、快捷键和赛前确认。
- [`rixin-knowledge-starfield/dist/contest/config.js`](../rixin-knowledge-starfield/dist/contest/config.js)：参赛者、预设材料、投票链接等配置。
- [`rixin-knowledge-starfield/dist/contest/materials.js`](../rixin-knowledge-starfield/dist/contest/materials.js)：比赛材料包。
- [`rixin-knowledge-starfield/build_contest_data.py`](../rixin-knowledge-starfield/build_contest_data.py)：重新生成比赛材料的脚本。

启动方法：在 `rixin-knowledge-starfield` 目录运行 `python -m http.server 8765 --directory dist`，再打开 `http://127.0.0.1:8765/contest/index.html`。
