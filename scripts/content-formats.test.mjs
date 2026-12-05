import test from 'node:test'
import assert from 'node:assert/strict'
import { readFilters, searchPosts } from '../src/lib/search.mjs'
import { kindLabel, inFeed, selectFeatured } from '../src/lib/content-kinds.mjs'

test('文章筛选包含长短作品，旧分类链接归入文章而不混入随想', () => {
  const posts = ['essay','note','signal'].map(kind => ({kind,lang:'zh',date:'2026-10-08',title:kind}))
  for (const kind of ['articles','essay','note']) {
    const filters = readFilters(new URL(`https://example.com/zh/blog?kind=${kind}`), 'zh')
    assert.equal(filters.kind, 'articles')
    assert.deepEqual(searchPosts(posts, filters).map(p => p.kind), ['essay','note'])
  }
  assert.equal(readFilters(new URL('https://example.com/zh/blog'), 'zh', 'articles').kind, 'articles')
  assert.equal(searchPosts(posts, {kind:'all',lang:'zh'}).length, 3)
  assert.deepEqual(searchPosts(posts, {kind:'signal',lang:'zh'}).map(p => p.kind), ['signal'])
})
test('文章推荐优先人工精选，而且不被高频随想占据', () => {
  const thought = {data:{kind:'signal',featured:true}}
  const essay = {data:{kind:'essay'}}
  const note = {data:{kind:'note',featured:true}}
  assert.equal(selectFeatured([thought,essay,note]), note)
  assert.equal(selectFeatured([thought,essay]), essay)
  assert.equal(selectFeatured([thought]), undefined)
})
test('文章订阅包含长文和随笔，随想单独订阅，全部保持兼容', () => {
  assert.deepEqual(['essay','note','signal'].filter(kind => inFeed(kind,'articles')), ['essay','note'])
  assert.deepEqual(['essay','note','signal'].filter(kind => inFeed(kind,'thoughts')), ['signal'])
  assert.ok(['essay','note','signal'].every(kind => inFeed(kind,'all')))
  assert.deepEqual(['essay','note','signal'].map(kind => kindLabel(kind,'zh')), ['文章','文章','随想'])
})

test('无标题随想的摘要保留正文内容，链接与强调不暴露 Markdown 标记', async () => {
  const {plainText} = await import('../src/lib/plain-text.mjs')
  assert.equal(plainText('一个 **判断**，来自[这篇文章](https://example.com)。\n\n下一句。'), '一个 判断，来自这篇文章。 下一句。')
})

test('写作入口允许无标题随想，限制暴论只用于随想，并拒绝覆盖草稿', async () => {
  const {mkdtemp,readFile,rm} = await import('node:fs/promises')
  const {tmpdir} = await import('node:os')
  const {join,resolve} = await import('node:path')
  const {spawnSync} = await import('node:child_process')
  const cwd = await mkdtemp(join(tmpdir(),'journal-authoring-'))
  const script = resolve('scripts/new-post.mjs')
  const run = args => spawnSync(process.execPath,[script,...args],{cwd,encoding:'utf8'})
  const args = ['--lang','zh','--slug','untitled-thought','--kind','signal','--tone','hot-take']
  try {
    assert.equal(run(args).status,0)
    const file = join(cwd,'src/content/blog/untitled-thought-zh/index.md')
    const draft = await readFile(file,'utf8')
    assert.match(draft,/draft: true/)
    assert.match(draft,/tone: "hot-take"/)
    assert.doesNotMatch(draft,/title:/)
    assert.notEqual(run(args).status,0)
    assert.equal(await readFile(file,'utf8'),draft)
    assert.notEqual(run(['--lang','zh','--slug','bad-note','--kind','note','--title','随笔','--tone','hot-take']).status,0)
  } finally { await rm(cwd,{recursive:true,force:true}) }
})
