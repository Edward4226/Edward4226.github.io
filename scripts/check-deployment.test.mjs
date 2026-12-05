import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, writeFile, readFile, rm, cp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import http from 'node:http'
const implementation = await import('./check-deployment.mjs').catch(() => ({}))

test('部署验收拒绝旧缓存、错误类型和软404，并允许有限传播延迟', async () => {
  assert.equal(typeof implementation.prepareDeployment, 'function', '需要与本次发布绑定的页面标记')
  const dir = await mkdtemp(path.join(tmpdir(), 'deployment-check-'))
  const types = new Map()
  const put = async (url, body, type) => {
    const file = path.join(dir, url.endsWith('/') ? url + 'index.html' : url)
    await mkdir(path.dirname(file), { recursive: true }); await writeFile(file, body); types.set(url, type)
  }
  for (const prefix of ['', '/zh']) {
    const lang = prefix ? 'zh-CN' : 'en-US'
    await put(prefix + '/', `<html lang="${lang}"><main id="main"><h1>home</h1></main></html>`, 'text/html')
    await put(prefix + '/archive/', `<html lang="${lang}"><main id="main"><h2 id="year-2026">2026</h2></main></html>`, 'text/html')
    await put(prefix + '/blog/diploma-futures/', `<html lang="${lang}"><main id="main"><prose-content>essay</prose-content></main></html>`, 'text/html')
    await put(prefix + '/rss.xml', `<rss><channel><language>${lang}</language><item><link>https://example.com${prefix}/blog/published/</link></item></channel></rss>`, 'application/xml')
  }
  await implementation.prepareDeployment(dir, 'release-new')
  let mode = 'ok', retries = 0, requests = []
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost'); requests.push(url.pathname)
    try {
      let body = await readFile(path.join(dir, url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname), 'utf8')
      if (url.pathname === '/zh/') {
        if (mode === 'stale' || (mode === 'propagating' && retries++ === 0)) body = body.replaceAll('release-new', 'release-old')
        if (mode === 'missing-marker') body = body.replace('id="main"', 'id="other"')
      }
      res.setHeader('content-type', mode === 'wrong-type' && url.pathname === '/rss.xml' ? 'text/html' : types.get(url.pathname) || 'application/json')
      res.end(body)
    } catch {
      res.statusCode = mode === 'soft404' ? 200 : 404; res.end('not found')
    }
  })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const base = `http://127.0.0.1:${server.address().port}/`
  const check = options => implementation.checkDeployment(base, 'release-new', { attempts: 1, delayMs: 0, timeoutMs: 1000, ...options })
  try {
    assert.equal((await check()).checks, 10)
    for (mode of ['stale', 'missing-marker', 'wrong-type', 'soft404']) await assert.rejects(check(), /Deployment verification failed/, mode)
    mode = 'propagating'; retries = 0
    assert.equal((await check({ attempts: 2 })).attempt, 2)
    mode = 'stale'; requests = []
    await assert.rejects(check({ attempts: 2 }), /Deployment verification failed/)
    assert.equal(requests.filter(url => url === '/zh/').length, 2, '失败必须在指定次数后停止')
  } finally {
    server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); await rm(dir, { recursive: true, force: true })
  }
})

test('当前真实构建在独立副本上通过双语入口和旧永久链接验收', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'deployment-dist-'))
  const server = http.createServer(async (req, res) => {
    const route = new URL(req.url, 'http://local').pathname
    try {
      const body = await readFile(path.join(dir, route.endsWith('/') ? route + 'index.html' : route))
      res.setHeader('content-type', route.endsWith('.xml') ? 'application/xml' : 'text/html')
      res.end(body)
    } catch { res.statusCode = 404; res.end('not found') }
  })
  try {
    await cp('dist', dir, { recursive: true })
    const checks = await implementation.prepareDeployment(dir, 'real-dist-rehearsal')
    assert.equal(checks.length, 8)
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
    const result = await implementation.checkDeployment(`http://127.0.0.1:${server.address().port}/`, 'real-dist-rehearsal', { attempts: 1 })
    assert.equal(result.checks, 10)
  } finally {
    server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); await rm(dir, { recursive: true, force: true })
  }
})
