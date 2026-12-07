import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'

const script = path.resolve('scripts/check-build.mjs')
const page = content => `<html data-theme="dark"><main id="main">${content}</main></html>`
async function fixture(run) {
  const root = await mkdtemp(path.join(tmpdir(), 'draft-check-'))
  const put = async (name, body) => {
    const file = path.join(root, name)
    await mkdir(path.dirname(file), { recursive: true })
    await writeFile(file, body)
  }
  try {
    await put('src/content/blog/diploma-futures-zh/index.md', '---\nlang: zh\nurlSlug: diploma-futures\n---\n')
    await put('src/content/blog/translation-en/index.md', '---\nlang: en\nurlSlug: learning-with-ai\ndraft: true\n---\nPrivate synthetic draft.')
    await put('dist/index.html', page(''))
    await put('dist/robots.txt', 'Sitemap: https://edward4226.github.io/sitemap-index.xml')
    const check = () => spawnSync(process.execPath, [script], { cwd: root, encoding: 'utf8' })
    await run({ put, check })
  } finally { await rm(root, { recursive: true, force: true }) }
}

test('公开选题、已发表中文版和更长网址不会被同名英文草稿拦截', async () => {
  await fixture(async ({ put, check }) => {
    await put('dist/search.json', JSON.stringify([
      { url: '/zh/blog/learning-with-ai' },
      { url: '/ideas/#learning-with-ai' },
      { url: '/blog/learning-with-ai-followup' },
      { url: 'https://example.org/blog/learning-with-ai' },
      { url: '//example.org/blog/learning-with-ai' },
      { url: '/ideas/#/blog/learning-with-ai' },
    ]))
    await put('dist/zh/blog/learning-with-ai.md', 'Published Chinese source.')
    await put('dist/og/translation-en-followup.png', 'different image')
    const result = check()
    assert.equal(result.status, 0, result.stdout + result.stderr)
  })
})

for (const [name, file, content] of [
  ['HTML 路由', 'dist/blog/learning-with-ai/index.html', page('Private')],
  ['Markdown 路由', 'dist/blog/learning-with-ai.md', 'Private'],
  ['按内容 ID 命名的分享图', 'dist/og/translation-en.png', 'image'],
  ['搜索条目', 'dist/search.json', JSON.stringify([{ url: '/blog/learning-with-ai' }])],
  ['带斜杠的 RSS 地址', 'dist/rss.xml', '<link>https://edward4226.github.io/blog/learning-with-ai/</link>'],
  ['语言链接', 'dist/search.json', JSON.stringify({ href: 'https://edward4226.github.io/blog/learning-with-ai#section' })],
  ['协议相对站内链接', 'dist/search.json', JSON.stringify({ href: '//edward4226.github.io/blog/learning-with-ai' })],
  ['分享图引用', 'dist/search.json', JSON.stringify({ image: '/og/translation-en.png' })],
]) {
  test(`草稿实际进入${name}时发布检查失败`, async () => {
    await fixture(async ({ put, check }) => {
      await put(file, content)
      const result = check()
      assert.notEqual(result.status, 0)
      assert.match(result.stdout, /草稿出现在正式产物/)
    })
  })
}

test('嵌套内容路径的分享图使用逐段小写化的实际内容 ID', async () => {
  await fixture(async ({ put, check }) => {
    await put('src/content/blog/Nested/Upper Case.md', '---\nlang: zh\nurlSlug: nested-draft\ndraft: true\n---\nSynthetic nested draft.')
    await put('dist/og/nested-upper-case.png', 'image')
    const result = check()
    assert.notEqual(result.status, 0)
    assert.match(result.stdout, /草稿出现在正式产物：og\/nested-upper-case.png/)
  })
})
