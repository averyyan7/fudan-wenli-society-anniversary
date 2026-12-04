# 日新星空可视化网页

## 主工程

- [`rixin-knowledge-starfield/dist/index.html`](../rixin-knowledge-starfield/dist/index.html)：日新知识星图。
- [`rixin-knowledge-starfield/dist/intro.html`](../rixin-knowledge-starfield/dist/intro.html)：星图开场页。
- [`rixin-knowledge-starfield/dist/building-preview.html`](../rixin-knowledge-starfield/dist/building-preview.html)：建筑模型预览。
- [`rixin-knowledge-starfield/dist/icon-preview.html`](../rixin-knowledge-starfield/dist/icon-preview.html)：板块图标预览。

## 在线同步与组件

- [`rixin-online-sync/.sites-checkout/dist/index.html`](../rixin-online-sync/.sites-checkout/dist/index.html)：在线同步副本。
- [`share card/index.html`](../share%20card/index.html)：分享卡片独立排版测试。

## 运行方法

在 `rixin-knowledge-starfield` 目录运行：

```powershell
python -m http.server 8765 --directory dist
```

然后打开 `http://127.0.0.1:8765/`。

## 资源位置说明

当前副本没有单独的 `icon replacement/` 目录，也没有保留旧版根目录下的 `日新星图-*`、`暮光-*`、`建筑-*` 和 `开场-*` 探索素材。现行网页资源位于 `rixin-knowledge-starfield/dist/assets/`、`dist/fonts/` 和 `dist/vendor/`；分享卡片资源位于 `share card/assets/`。
