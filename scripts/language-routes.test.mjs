import test from "node:test"
import assert from "node:assert/strict"
import { resolveLanguage } from "../src/lib/language-routes.mjs"
import { readFileSync } from "node:fs"
import { runInNewContext } from "node:vm"
import { transformSync } from "esbuild"

function ideasPage(hash = "", target = "/ideas") {
  const listeners = {}
  const links = [target, target].map(href => ({ href: `https://example.com${href}` }))
  const ideas = ["maps-producing-territory", "words-and-intent"].map(id => ({
    id, open: false, listeners: {},
    closest: () => true,
    scrollIntoView() {},
    addEventListener(event, callback) { this.listeners[event] = callback },
  }))
  const document = {
    getElementById: id => ideas.find(idea => idea.id === id),
    querySelectorAll: selector => selector.includes("language-switch") ? links : ideas,
  }
  const location = { hash, href: `https://example.com/zh/ideas/${hash}` }
  const source = readFileSync(new URL("../src/components/Ideas.astro", import.meta.url), "utf8").match(/<script>([\s\S]*?)<\/script>/)[1]
  runInNewContext(transformSync(source, { loader: "ts" }).code, { document, location, URL, HTMLDetailsElement: Object, window: { addEventListener: (event, callback) => { listeners[event] = callback } } })
  return { ideas, links, listeners, location }
}

test("选题深链接切换语言时，页头和页尾都直达相同选题", () => {
  const page = ideasPage("#maps-producing-territory")
  assert.equal(page.ideas[0].open, true)
  assert.ok(page.links.every(link => link.href.endsWith("/ideas#maps-producing-territory")))
})

test("展开另一选题后，切换语言跟随刚打开的条目，收起后清除旧状态", () => {
  const page = ideasPage()
  assert.ok(page.links.every(link => link.href.endsWith("/ideas")))
  const idea = page.ideas[1]
  idea.open = true
  idea.listeners.toggle?.()
  assert.ok(page.links.every(link => link.href.endsWith("#words-and-intent")))
  idea.open = false
  idea.listeners.toggle?.()
  assert.ok(page.links.every(link => link.href.endsWith("/ideas")))
})

test("未知选题锚点不会传到另一语言页面", () => {
  const page = ideasPage("#missing-idea")
  assert.ok(page.links.every(link => link.href.endsWith("/ideas")))
})

test("英文切回中文也保留选题，回首页的入口不携带选题", () => {
  const page = ideasPage("#words-and-intent", "/zh/ideas")
  assert.ok(page.links.every(link => link.href.endsWith("/zh/ideas#words-and-intent")))
  const fallback = ideasPage("#words-and-intent", "/zh/")
  assert.ok(fallback.links.every(link => link.href === "https://example.com/zh/"))
})

test("在选题间使用深链接跳转后，切换语言跟随最新目标", () => {
  const page = ideasPage("#words-and-intent")
  page.location.hash = "#maps-producing-territory"
  page.listeners.hashchange()
  assert.ok(page.links.every(link => link.href.endsWith("#maps-producing-territory")))
})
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
