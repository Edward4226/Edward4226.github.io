# 「枢机」

Edward 的个人刊物：写 AI、工作方式，以及变化中的人。

以文章推荐为主的中英双语个人网站，包含长短文章、独立随想、全文搜索与专题导读。

- 线上地址:https://edward4226.github.io
- 技术栈:[Astro](https://astro.build) 静态站,基于 [astro-erudite](https://github.com/jktrn/astro-erudite)(MIT)二次开发
- 设计:衬线正文与清晰的信息层级；深色、纸张、浅色三种阅读外观，首次访问默认深色，浏览器保存读者的选择
- 写一篇文章:在 `src/content/blog/<slug>/index.md` 新建 Markdown,frontmatter 含 `title / description / date / tags / authors / dataAsOf`,推送到 main 即自动部署

## 本地开发

```sh
npm ci
npm run dev    # http://localhost:4321
npm run check  # 构建并检查正式产物，输出在 dist/
```

当前编辑与发布说明见 [EDITORIAL.md](EDITORIAL.md)。Node.js 22.12以上可运行 `npm ci`、`npm run dev`、`npm run build`；npm工作流使用package-lock.json。原仓库bun.lock保留为历史依赖记录，更新依赖时采用一种包管理器。
