import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
const root=process.env.PREVIEW_DIST
const read=path=>readFileSync(join(root,path,'index.html'),'utf8')
const slugs=['reward-hacking','buyers-before-production','maps-producing-territory']
test('三篇无随想的选稿只提供实际存在的分区', {skip:!root},()=>{
  const html=read('zh/preview/reading')
  assert.doesNotMatch(html,/href="#thoughts"/,'没有随想时不能提供无目标的锚点')
  for(const slug of slugs) assert.ok(html.includes(`/zh/preview/reading/${slug}/`))
})
test('关于与首页入口来自实际选稿，避免旧作品断链', {skip:!root},()=>{
  const about=read('zh/about'),home=read('zh')
  assert.doesNotMatch(about,/\/preview\/reading\/ai-value-and-time\//)
  for(const slug of slugs) assert.ok(about.includes(`/zh/preview/reading/${slug}/`),slug)
  assert.match(home,/本地选稿预览[^<]*3 篇文章/)
  assert.doesNotMatch(home,/本地选稿预览[^<]*随想/)
})
test('每篇可按顺序前后阅读并回到本地选稿，末篇也能回看', {skip:!root},()=>{
  slugs.forEach((slug,index)=>{
    const html=read(`zh/preview/reading/${slug}`)
    assert.match(html,/aria-label="继续阅读"/)
    assert.ok(html.includes('href="/zh/preview/reading/"'))
    if(index>0) assert.ok(html.includes(`href="/zh/preview/reading/${slugs[index-1]}/"`),'上一篇')
    if(index<slugs.length-1) assert.ok(html.includes(`href="/zh/preview/reading/${slugs[index+1]}/"`),'下一篇')
    assert.match(html,/noindex/)
  })
})
