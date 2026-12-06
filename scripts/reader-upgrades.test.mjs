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

test('专题不重复推荐作品，文章结尾按可用的相关作品展示', () => {
  const index = JSON.parse(readFileSync('dist/search.json', 'utf8'))
  for (const prefix of ['dist/zh', 'dist']) {
    const topic = readFileSync(`${prefix}/dossiers/education/index.html`, 'utf8')
    const headings = [...topic.matchAll(/<h[23]\b[^>]*>([\s\S]*?)<\/h[23]>/g)]
    const recommendations = headings.filter(match => match[1].includes('/blog/diploma-futures'))
    assert.equal(recommendations.length, 1, '同一篇文章在专题中只出现一个推荐位置')
    const article = readFileSync(`${prefix}/blog/diploma-futures/index.html`, 'utf8')
    const lang = prefix.endsWith('/zh') ? 'zh' : 'en'
    const current = index.find(post => post.lang === lang && post.url.endsWith('/blog/diploma-futures'))
    const related = index.filter(post => post.lang === lang && post.url !== current.url && ['essay','note'].includes(post.kind) && (post.topic === current.topic || post.tags.some(tag => current.tags.includes(tag))))
    if (related.length) assert.match(article, /class="continue-reading"/, '有相关作品时可继续读')
    else assert.doesNotMatch(article, /class="continue-reading"/, '没有其他相关作品时，文章有自己的结尾')
    const articleUrl = lang === 'zh' ? '/zh/blog/diploma-futures' : '/blog/diploma-futures'
    assert.equal([...topic.matchAll(/<a\b[^>]*href="([^"]+)"/g)].filter(match => match[1] === articleUrl).length, 1, '同一推荐只有一个键盘可达入口')
    assert.match(article, /class="article-tools"/, '读完后仍可分享和引用')
    assert.match(article, /href="\/(?:zh\/)?subscribe"/, '订阅入口仍可使用')
  }
})
