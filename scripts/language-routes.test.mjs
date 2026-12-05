import test from "node:test"
import assert from "node:assert/strict"
import { resolveLanguage } from "../src/lib/language-routes.mjs"
const routes = new Set([
  "/archive",
  "/zh/archive",
  "/",
  "/zh",
  "/about",
  "/zh/about",
  "/blog/paired",
  "/zh/blog/paired",
  "/zh/blog/solo",
  "/dossiers/education",
  "/zh/dossiers/education",
  "/zh/dossiers/agents",
  "/thoughts",
  "/zh/thoughts",
  "/zh/thoughts/2",
])
test("语言入口保留真正存在的对应静态页和译文", () => {
  for (const path of [
    "/zh/archive/",
    "/zh/about/",
    "/zh/blog/paired/",
    "/zh/dossiers/education/",
    "/zh/thoughts/",
  ]) {
    const result = resolveLanguage(path, routes)
    assert.equal(result.href, path.replace("/zh", "").replace(/\/$/, "") || "/")
    assert.equal(result.translated, true)
  }
})
test("单语文章、专题与分页不能制造不存在的对语页面", () => {
  for (const path of [
    "/zh/blog/solo",
    "/zh/dossiers/agents",
    "/zh/thoughts/2",
  ]) {
    assert.deepEqual(resolveLanguage(path, routes), {
      otherLang: "en",
      href: "/",
      translated: false,
    })
  }
})
test("404和私有预览只能回对语首页，不声明译文", () => {
  for (const path of ["/404", "/404.html", "/zh/preview/reading/solo"]) {
    const result = resolveLanguage(
      path,
      new Set([...routes, "/zh/preview/formats"]),
    )
    assert.equal(result.translated, false)
    assert.equal(result.href, result.otherLang === "en" ? "/" : "/zh/")
  }
})

test("真实存在的双语格式对照可切换，但元数据由预览页排除", () => {
  assert.equal(
    resolveLanguage(
      "/preview/formats",
      new Set(["/preview/formats", "/zh/preview/formats"]),
    ).href,
    "/zh/preview/formats",
  )
})
