import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'

test('首次访问从纯黑开始，中英文页面都能切回旧暗灰和纸张', () => {
  for (const path of ['dist/index.html', 'dist/zh/index.html']) {
    const page = readFileSync(path, 'utf8')
    assert.match(page, /<html\b[^>]*data-theme="dark"/)
    const color = page.match(/<meta\b[^>]*name="theme-color"[^>]*content="([^"]+)"/)?.[1]
    assert.ok(['#000000', '#000'].includes(color), '首次绘制的浏览器底色应是纯黑')
    const selector = page.match(/<select\b[^>]*id="reading-theme"[^>]*>([\s\S]*?)<\/select>/)?.[1]
    assert.ok(selector)
    assert.deepEqual([...selector.matchAll(/<option\b[^>]*value="([^"]+)"/g)].map(match => match[1]), ['dark', 'gray', 'paper'])
  }
})

test('按年份浏览时，公开文章与随想完整归档，项目和选题留在各自页面', () => {
  const index = JSON.parse(readFileSync('dist/search.json', 'utf8'))
  for (const lang of ['zh', 'en']) {
    const folder = lang === 'zh' ? 'dist/zh' : 'dist'
    assert.ok(existsSync(folder + '/archive/index.html'), lang + ' 需要可直接访问的静态归档')
    const html = readFileSync(folder + '/archive/index.html', 'utf8')
    const rows = [...html.matchAll(/<li\b[^>]*data-archive-row[^>]*>([\s\S]*?)<\/li>/g)]
    const urls = rows.map(row => row[1].match(/href="([^"]+)"/)?.[1])
    const posts = index.filter(post => post.lang === lang && ['essay','note','signal'].includes(post.kind))
    assert.deepEqual(urls.toSorted(), posts.map(post => post.url).toSorted())
    for (const entry of index.filter(entry => !['essay','note','signal'].includes(entry.kind))) {
      assert.ok(!urls.includes(entry.url), '项目、专题和选题不进入年份文章归档')
    }
    for (const year of new Set(posts.map(post => post.year))) {
      assert.ok(html.includes('id="year-' + year + '"'))
    }
  }
})

test('读者能用只出现在正文里的词找回已公开文章', () => {
  assert.ok(existsSync('dist/search.json'), '正式产物需要全文搜索索引')
  const index = JSON.parse(readFileSync('dist/search.json', 'utf8'))
  const essay = index.find(post => post.url === '/zh/blog/diploma-futures')
  assert.ok(essay, '中文文章有稳定的搜索结果地址')
  assert.match(essay.text, /ADP/i, '正文中的 ADP 应可搜索')
  assert.doesNotMatch(essay.text, /<aside|<span/, '结果片段不暴露HTML标签')
  assert.equal(essay.topic, 'education', '专题筛选使用跨语言稳定标识')
  assert.ok(index.some(post => post.lang === 'en'), '译文也可以检索')
  assert.equal(new Set(index.map(post => post.url)).size, index.length)
})

test('组合条件缩小结果，正文命中可找到原句，标题命中优先', async () => {
  assert.ok(existsSync('src/lib/search.mjs'), '需要可验证的检索行为')
  const { searchPosts, searchExcerpt, readFilters, filterUrl } = await import('../src/lib/search.mjs')
  const posts = [
    { url:'/zh/blog/body',title:'正文匹配',description:'摘要',text:'这篇文章讨论 ADP 数据与年轻人的工作。',tags:[],lang:'zh',topic:'education',year:'2026',kind:'essay',date:'2026-06-01' },
    { url:'/zh/blog/title',title:'ADP 研究',description:'摘要',text:'工作',tags:[],lang:'zh',topic:'education',year:'2025',kind:'essay',date:'2025-01-01' },
    { url:'/blog/en',title:'ADP report',description:'',text:'work',tags:[],lang:'en',topic:'education',year:'2026',kind:'essay',date:'2026-01-01' },
  ]
  assert.deepEqual(searchPosts(posts, {q:'ADP',lang:'zh'}).map(p => p.url), ['/zh/blog/title','/zh/blog/body'])
  assert.deepEqual(searchPosts(posts, {q:'adp 工作',lang:'zh',year:'2026',topic:'education',kind:'essay'}).map(p => p.url), ['/zh/blog/body'])
  assert.equal(searchPosts(posts, {q:'不存在',lang:'zh'}).length, 0)
  assert.match(searchExcerpt(posts[0].text, 'ADP'), /ADP 数据/)
  const filters = {q:'ADP 工作',lang:'en',topic:'education',year:'2026',kind:'articles',tag:''}
  assert.deepEqual(readFilters(new URL(filterUrl('https://example.com/zh/blog', filters, 'zh')), 'zh'), filters)
  assert.equal(readFilters(new URL('https://example.com/zh/blog?kind=unknown&language=xx'), 'zh').lang, 'zh')
})

test('标签只匹配完整标签，能与其他条件组合并保留在可分享的地址里', async () => {
  const { searchPosts, readFilters, filterUrl } = await import('../src/lib/search.mjs')
  const posts = [
    {title:'工作',text:'',tags:['AI'],lang:'zh',date:'2026-01-01'},
    {title:'AI 工作',text:'AI',tags:['AI Agent'],lang:'zh',date:'2026-01-02'},
    {title:'工作',text:'AI',tags:[],lang:'zh',date:'2026-01-03'},
    {title:'Work',text:'',tags:['AI'],lang:'en',date:'2026-01-04'},
  ]
  assert.deepEqual(searchPosts(posts, {tag:'ａｉ',q:'工作',lang:'zh'}), [posts[0]])
  const filters = {q:'工作',tag:'AI',kind:'',topic:'',year:'',lang:'zh'}
  const url = filterUrl('https://example.com/zh/blog', filters, 'zh')
  assert.equal(new URL(url).searchParams.get('tag'), 'AI')
  assert.deepEqual(readFilters(new URL(url), 'zh'), filters)
  assert.equal(new URL(filterUrl(url, {...filters,tag:''}, 'zh')).searchParams.has('tag'), false)
})

test('长段落和向上回读不丢失目录位置，页末选中最后一节', async () => {
  assert.ok(existsSync('src/lib/reading.mjs'), '目录需要稳定的位置判断')
  const { activeHeadingIndex } = await import('../src/lib/reading.mjs')
  assert.equal(activeHeadingIndex([], 100, false), -1)
  assert.equal(activeHeadingIndex([200, 1000, 2200], 100, false), 0)
  assert.equal(activeHeadingIndex([-1300, -500, 700], 100, false), 1)
  assert.equal(activeHeadingIndex([-200, 600, 1800], 100, false), 0)
  assert.equal(activeHeadingIndex([-1600, -800, 400], 100, true), 2)
})

test('选题主题入口带读者到对应问题，原有深链接与双语内容保持可达', () => {
  const output = process.env.BLOG_IDEAS_TEST_DIR || 'dist'
  const topics = ['ai-collaboration', 'ai-business', 'rules-and-reality', 'expression-and-practice']
  const originalIds = ['value-beyond-attention', 'learning-with-ai', 'trust-and-explanation', 'words-and-intent', 'recording-thoughts', 'measuring-learning', 'judgment-in-instructions', 'application-value', 'rules-make-games', 'argued-hot-takes', 'a-personal-voice', 'humor-and-contrast', 'images-of-the-unknown', 'technology-and-organizations', 'everyday-design']
  const ideas = JSON.parse(readFileSync('src/lib/ideas.json', 'utf8'))
  for (const [lang, path] of [['zh', 'zh/ideas/index.html'], ['en', 'ideas/index.html']]) {
    const html = readFileSync(`${output}/${path}`, 'utf8')
    for (const id of ['essays', 'explorations', ...originalIds]) assert.ok(html.includes(`id="${id}"`), `${lang} 保留 #${id}`)
    for (const topic of topics) {
      assert.ok(html.includes(`href="#essays-${topic}"`), `${lang} 有直接主题入口 ${topic}`)
      const group = html.match(new RegExp(`<section[^>]*id="essays-${topic}"[\\s\\S]*?</section>`))?.[0]
      assert.ok(group, `${lang} 入口指向实际长文分组 ${topic}`)
      for (const idea of [...ideas.essays, ...ideas.explorations].filter(idea => idea.topic === topic)) {
        assert.ok(group.includes(`id="${idea.id}"`), `${lang} 在主题下找到 ${idea.id}`)
        assert.match(group, new RegExp(`<details\\b(?![^>]*\\bopen\\b)[^>]*id="${idea.id}"`), `${lang} 默认收起 ${idea.id} 的笔记`)
        assert.ok(group.includes(idea[lang].question), `${lang} 显示对应语言的问题`)
      }
    }
    for (const idea of ideas.explorations) assert.ok(html.includes(idea[lang].question), `${lang} 保留探索题 ${idea.id}`)
  }
})
