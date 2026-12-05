import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { randomUUID } from 'node:crypto'
import { setTimeout as delay } from 'node:timers/promises'

const marker = release => `<!-- deployment-check:${release} -->`
const fileFor = (dist, route) => path.join(dist, route.endsWith('/') ? route + 'index.html' : route)
const checksFor = release => [['', 'en'], ['/zh', 'zh']].flatMap(([prefix, lang]) => [
  { route: prefix + '/', type: 'html', kind: 'home', lang, release },
  { route: prefix + '/archive/', type: 'html', kind: 'archive', lang, release },
  { route: prefix + '/blog/diploma-futures/', type: 'html', kind: 'post', lang, release },
  { route: prefix + '/rss.xml', type: 'xml', kind: 'feed', lang, release },
])
function releaseId(value) {
  if (!/^[a-zA-Z0-9-]{1,160}$/.test(value ?? '')) throw new Error('A safe, unique release ID is required')
  return value
}
function validate(body, check) {
  if (!body.includes(marker(check.release))) throw new Error(`${check.route}: stale or missing release marker`)
  const patterns = check.type === 'xml'
    ? [/<rss\b/, /<channel>/, new RegExp(`<language>${check.lang}(?:-[^<]+)?</language>`), /<item>/]
    : [new RegExp(`<html[^>]+lang="${check.lang}(?:-[^"]+)?"`), /id="main"/, check.kind === 'archive' ? /id="year-\d{4}"/ : check.kind === 'post' ? /<prose-content\b/ : /<h1\b/]
  if (patterns.some(pattern => !pattern.test(body))) throw new Error(`${check.route}: missing page content markers`)
}

// Stamp only the smoke-test targets; comments do not change rendered prose or RSS items.
export async function prepareDeployment(dist, release) {
  releaseId(release)
  const checks = checksFor(release)
  for (const check of checks) {
    const file = fileFor(dist, check.route)
    const body = (await readFile(file, 'utf8')).replace(/\n?<!-- deployment-check:[a-zA-Z0-9-]+ -->/g, '') + '\n' + marker(release)
    validate(body, check)
    await writeFile(file, body)
  }
  return checks
}

export async function checkDeployment(baseUrl, release, { attempts = 3, delayMs = 5000, timeoutMs = 8000 } = {}) {
  releaseId(release)
  if (!Number.isInteger(attempts) || attempts < 1 || attempts > 3 || delayMs < 0 || delayMs > 5000 || timeoutMs < 1 || timeoutMs > 8000) throw new Error('Invalid retry bounds')
  const base = new URL(baseUrl.endsWith('/') ? baseUrl : baseUrl + '/')
  const fetchPage = async route => {
    const url = new URL(route.replace(/^\//, ''), base)
    url.searchParams.set('deployment-check', `${release}-${randomUUID()}`)
    const response = await fetch(url, { redirect: 'manual', headers: { 'Cache-Control': 'no-cache', Pragma: 'no-cache' }, signal: AbortSignal.timeout(timeoutMs) })
    return { status: response.status, type: response.headers.get('content-type') || '', body: await response.text() }
  }
  let errors = []
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const results = await Promise.allSettled(checksFor(release).map(async check => {
        const result = await fetchPage(check.route)
        const type = check.type === 'xml' ? /^(?:application\/(?:rss\+xml|xml)|text\/xml)\b/i : /^text\/html\b/i
        if (result.status !== 200 || !type.test(result.type)) throw new Error(`${check.route}: status ${result.status}, type ${result.type}`)
        validate(result.body, check)
      }).concat(['/', '/zh/'].map(async prefix => {
        const route = `${prefix}missing-deployment-check-${randomUUID()}/`
        const result = await fetchPage(route)
        if (result.status !== 404) throw new Error(`${route}: expected real 404, got ${result.status}`)
      })))
      errors = results.filter(result => result.status === 'rejected').map(result => result.reason.message)
      if (!errors.length) return { release, attempt, checks: results.length }
    } catch (error) { errors = [error.message] }
    console.error(`Deployment check ${attempt}/${attempts}: ${errors.join('; ')}`)
    if (attempt < attempts) await delay(delayMs)
  }
  throw new Error(`Deployment verification failed: ${errors.join('; ')}`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    const [mode, target, release] = process.argv.slice(2)
    if (mode === 'prepare') await prepareDeployment(target, release)
    else if (mode === 'verify') console.log(JSON.stringify(await checkDeployment(target, release)))
    else throw new Error('Usage: node scripts/check-deployment.mjs prepare DIST RELEASE | verify BASE_URL RELEASE')
  } catch (error) { console.error(error.message); process.exitCode = 1 }
}
