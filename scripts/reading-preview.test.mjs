import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'

test('普通构建不生成本地选稿页，也不把其入口或内容加入正式分发', () => {
  assert.equal(existsSync('dist/zh/preview/reading'),false,'本地未发布稿必须显式启用才能生成')
  for(const path of ['dist/zh/index.html','dist/search.json','dist/zh/rss.xml','dist/zh/rss/articles.xml','dist/zh/rss/thoughts.xml','dist/sitemap-0.xml']) {
    const content = readFileSync(path,'utf8')
    assert.doesNotMatch(content,/\/preview\/reading|本地选稿|\/blog\/(?:buyers-before-production|choice-and-inventory)(?:[\/".?#]|$)/)
  }
})
