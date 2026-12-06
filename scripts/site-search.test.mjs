import test from 'node:test'
import assert from 'node:assert/strict'
import { readFilters, searchPosts } from '../src/lib/search.mjs'

test('an exact project title wins over a newer article that only mentions it', () => {
  const entries = [
    {title:'Session OS notes',description:'Session OS',text:'Session OS',kind:'essay',lang:'zh',date:'2026-12-06'},
    {title:'Session OS',description:'Resume work',text:'',kind:'project',lang:'zh',date:''},
    {title:'Session OS',description:'Resume work',text:'',kind:'project',lang:'en',date:''},
  ]
  assert.equal(searchPosts(entries,{q:'Session OS',lang:'zh',kind:'all'})[0].kind,'project')
  assert.deepEqual(searchPosts(entries,{q:'Session OS',lang:'zh',kind:'articles'}).map(p=>p.kind),['essay'])
})

import { readFileSync } from 'node:fs'
test('public site search finds projects, active topics and anchored ideas in the current language', () => {
  const index = JSON.parse(readFileSync('dist/search.json', 'utf8'))
  const results = searchPosts(index,{q:'Session OS',lang:'zh',kind:'all'})
  assert.equal(results[0]?.url,'/zh/projects/session-os')
  assert.ok(results.every(entry=>entry.lang==='zh'))
  assert.equal(searchPosts(index,{q:'HOLONA',lang:'zh',kind:'project'})[0]?.url,'/zh/about#project-yuanshu')
  assert.equal(searchPosts(index,{q:'枢机',lang:'zh',kind:'project'})[0]?.url,'/zh/about#project-journal')
  assert.equal(searchPosts(index,{q:'HOLONA',lang:'en',kind:'project'})[0]?.url,'/about#project-yuanshu')
  for (const lang of ['zh','en']) {
    const prefix = lang === 'zh' ? '/zh' : ''
    for (const url of [`${prefix}/projects/session-os`,`${prefix}/about#project-yuanshu`,`${prefix}/about#project-journal`]) {
      assert.equal(index.filter(entry=>entry.kind==='project' && entry.lang===lang && entry.url===url).length,1)
    }
  }

  const idea = index.find(entry=>entry.lang==='zh' && entry.url==='/zh/ideas/#maps-producing-territory')
  assert.ok(idea)
  assert.equal(searchPosts(index,{q:idea.title,lang:'zh',kind:'all'})[0].url,idea.url)
  assert.ok(index.some(entry=>entry.kind==='topic' && entry.url==='/zh/dossiers/education'))
  assert.ok(!index.some(entry=>entry.url.includes('/preview/')))
  const html = readFileSync('dist/zh/search/index.html','utf8')
  assert.ok(html.includes('data-url="/zh/projects/session-os"'))
  assert.ok(html.includes('data-url="/zh/ideas/#maps-producing-territory"'))
  const writing = readFileSync('dist/zh/blog/index.html','utf8')
  assert.ok(!writing.includes('data-url="/zh/projects/session-os"'))
})

test('article-list links fall back from site-only types while site search preserves them', () => {
  for (const kind of ['project','topic','idea']) {
    assert.equal(readFilters(new URL(`https://example.com/zh/blog/?kind=${kind}`),'zh','articles').kind,'articles')
    assert.equal(readFilters(new URL(`https://example.com/zh/search/?kind=${kind}`),'zh','all').kind,kind)
  }
})
