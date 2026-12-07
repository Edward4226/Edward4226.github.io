import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {spawnSync} from 'node:child_process'

const script = resolve('scripts/reading-preview.test.mjs')
const paths = ['zh/index.html','search.json','zh/rss.xml','zh/rss/articles.xml','zh/rss/thoughts.xml','sitemap-0.xml']
async function fixture(run) {
  const cwd = await mkdtemp(join(tmpdir(),'preview-isolation-'))
  const put = async (path,content) => {
    const file = join(cwd,'dist',path)
    await mkdir(join(file,'..'),{recursive:true})
    await writeFile(file,content)
  }
  try {
    for (const path of paths) await put(path,'')
    const env = {...process.env}
    delete env.NODE_TEST_CONTEXT
    await run({put,check:()=>spawnSync(process.execPath,['--test',script],{cwd,env,encoding:'utf8'})})
  } finally { await rm(cwd,{recursive:true,force:true}) }
}

test('作者正式发表原有选题时，预览隔离检查允许其永久地址', async () => {
  await fixture(async ({put,check}) => {
    for (const path of paths) await put(path,'/zh/blog/buyers-before-production /zh/blog/choice-and-inventory 一篇讨论本地选稿的正式文章')
    const result = check()
    assert.equal(result.status,0,result.stdout+result.stderr)
  })
})

test('合成私稿的预览页面和各分发入口仍会被隔离检查拒绝', async () => {
  await fixture(async ({put,check}) => {
    await put('zh/preview/reading/synthetic-private/index.html','SYNTHETIC_PRIVATE_BODY')
    assert.notEqual(check().status,0,'预览页面不能进入正式产物')
  })
  for (const path of paths) {
    await fixture(async ({put,check}) => {
      await put(path,'/zh/preview/reading/synthetic-private/ 本地选稿')
      assert.notEqual(check().status,0,`${path} 不能分发私稿入口`)
    })
  }
})
