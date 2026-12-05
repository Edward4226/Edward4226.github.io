import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as search from '../src/lib/search.mjs'
import { feedHtml } from '../src/lib/feed-html.mjs'
import { markdownToHtml } from 'satteri'
import { satteriHeadingIdsPlugin } from '@astrojs/markdown-satteri'
import { headingLinks } from '../src/lib/heading-links.mjs'

test('全角输入也能看到原文摘录，原文的字形与位置保持不变', () => {
  const body = `${'前文。'.repeat(60)}ADP 数据与工作。`
  assert.match(search.searchExcerpt(body, 'ＡＤＰ'), /ADP 数据/)
  assert.equal(typeof search.searchSegments, 'function', '结果需要安全的命中分段')
  const text = 'ﬁ 与 ＡＩ、AI；<script>原样显示</script>'
  const segments = search.searchSegments(text, 'fi ai')
  assert.equal(segments.map(segment => segment.text).join(''), text)
  assert.deepEqual(segments.filter(segment => segment.match).map(segment => segment.text), ['ﬁ','ＡＩ','AI'])
  assert.deepEqual(search.searchSegments('不匹配', ''), [{text:'不匹配',match:false}])
})

test('正式文章的章节有可直接访问的永久链接', () => {
  const html = readFileSync('dist/zh/blog/diploma-futures/index.html', 'utf8')
  assert.match(html, /class="section-link"[^>]*href="#|href="#[^"]+"[^>]*class="section-link"/)
})

test('增加章节链接不改变跨级同名标题的旧地址或目录文字', async () => {
  const source = '# Same\n\n## Same\n\n### Same\n\n#### Same\n\n## Same\n\n## 中文标题'
  const compile = hastPlugins => markdownToHtml(source, {hastPlugins,data:{astro:{frontmatter:{lang:'zh'}}}})
  const original = await compile([satteriHeadingIdsPlugin()])
  const updated = await compile([headingLinks,satteriHeadingIdsPlugin()])
  assert.deepEqual(updated.data.astro.headings, original.data.astro.headings)
  assert.equal(new Set(updated.data.astro.headings.map(heading => heading.slug)).size, 6)
  assert.match(updated.html, /aria-label="章节链接：Same"/)
})

test('中文 RSS 返回中文首页，边注离开网站样式后仍有编号', () => {
  const xml = readFileSync('dist/zh/rss.xml', 'utf8')
  assert.match(xml, /<link>https:\/\/edward4226.github.io\/zh\/<\/link>/)
  assert.match(xml, /&lt;sup&gt;\[1\]&lt;\/sup&gt;/)
  assert.match(xml, /注 1/)
  assert.match(xml, /ADP/)
})

test('RSS 里的图片和脚注链接可独立打开，清理交互代码时不丢失说明', () => {
  const html = feedHtml('<p>正文<span class="sidenote-ref"></span></p><aside class="sidenote">解释<strong>证据</strong></aside><img src="./chart.png" alt="趋势"><a href="#note">脚注</a><p id="note">说明</p><a href="javascript:alert(1)">链接</a><script>alert(1)</script><h2>标题<a class="section-link" href="#title"></a></h2>', 'https://example.com/zh/blog/essay/', 'zh')
  assert.match(html, /<sup>\[1\]<\/sup>/)
  assert.match(html, /注 1/)
  assert.match(html, /解释<strong>证据<\/strong>/)
  assert.match(html, /src="https:\/\/example.com\/zh\/blog\/essay\/chart.png"/)
  assert.match(html, /href="https:\/\/example.com\/zh\/blog\/essay\/#note"/)
  assert.doesNotMatch(html, /javascript:|<script|section-link/)
})
