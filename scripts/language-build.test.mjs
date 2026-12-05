import test from "node:test"
import assert from "node:assert/strict"
import { readFileSync, existsSync, readdirSync } from "node:fs"
import { resolve, join } from "node:path"
const root = resolve(process.env.LANGUAGE_DIST || "dist")
const read = (p) => readFileSync(join(root, p), "utf8")
const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  )
test("404不声明不存在的其他语言页面", () => {
  assert.equal(/hreflang=/.test(read("404.html")), false)
})
test("语言切换在关于页保留当前页面", () => {
  for (const [file, target] of [
    ["about/index.html", "/zh/about"],
    ["zh/about/index.html", "/about"],
  ]) {
    const html = read(file)
    assert.ok(
      new RegExp(`<a[^>]*href="${target}"[^>]*data-language-switch`).test(
        html,
      ) ||
        new RegExp(`<a[^>]*data-language-switch[^>]*href="${target}"`).test(
          html,
        ),
      "提供实际对应页语言切换",
    )
  }
})
test("alternate只有一份且所有目标均有生成的HTML", () => {
  for (const file of walk(root).filter((p) => p.endsWith(".html"))) {
    const links = [
      ...readFileSync(file, "utf8").matchAll(
        /<link\b[^>]*hreflang="([^"]+)"[^>]*href="([^"]+)"[^>]*>/g,
      ),
    ]
    assert.equal(new Set(links.map((x) => x[1])).size, links.length, file)
    for (const [, lang, href] of links) {
      const path = new URL(href).pathname
      assert.ok(
        existsSync(
          join(root, path, path.endsWith(".html") ? "" : "index.html"),
        ),
        `${file}: ${lang} -> ${href}`,
      )
      const target = join(
        root,
        path,
        path.endsWith(".html") ? "" : "index.html",
      )
      const canonical = readFileSync(target, "utf8").match(
        /<link[^>]*rel="canonical"[^>]*href="([^"]+)"/,
      )?.[1]
      assert.equal(
        href,
        canonical,
        `${file}: alternate应与目标canonical完全一致`,
      )
    }
  }
})
test("所有语言切换目标真实可达，预览不输出alternate，404明确回首页", () => {
  for (const file of walk(root).filter((p) => p.endsWith(".html"))) {
    const html = readFileSync(file, "utf8")
    for (const [link] of html.matchAll(
      /<a\b[^>]*data-language-switch[^>]*>/g,
    )) {
      const href = link.match(/href="([^"]+)"/)?.[1]
      assert.ok(href, `${file}: 语言入口缺地址`)
      assert.ok(existsSync(join(root, href, "index.html")), `${file}: ${href}`)
    }
    if (file.includes("/preview/"))
      assert.equal(/hreflang=/.test(html), false, file)
  }
  assert.match(read("404.html"), /中文 · 首页/)
  for (const path of ["archive", "about", "thoughts"]) {
    for (const prefix of ["", "zh/"]) {
      const file = `${prefix}${path}/index.html`
      if (existsSync(join(root, file)))
        assert.ok(
          read(file).includes(`href="${prefix ? "/" : "/zh/"}${path}"`),
          file,
        )
    }
  }
})
