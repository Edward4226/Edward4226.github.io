const normalized = value => String(value ?? '').normalize('NFKC').toLowerCase().trim()

export function searchPosts(posts, filters) {
  const terms = normalized(filters.q).split(/\s+/).filter(Boolean)
  return posts.flatMap(post => {
    if ((filters.lang && filters.lang !== 'all' && post.lang !== filters.lang) ||
        (filters.kind && filters.kind !== 'all' && (filters.kind === 'articles' ? !['essay','note'].includes(post.kind) : post.kind !== filters.kind)) ||
        (filters.year && post.year !== filters.year) ||
        (filters.topic && post.topic !== filters.topic) ||
        (filters.tag && !(post.tags ?? []).some(tag => normalized(tag) === normalized(filters.tag)))) return []
    const fields = [[post.title, 8], [post.description, 4], [(post.tags ?? []).join(' '), 3], [post.text, 1]]
      .map(([text, weight]) => [normalized(text), weight])
    let score = terms.length && fields[0][0] === normalized(filters.q) ? 100 : 0
    for (const term of terms) {
      const match = fields.find(([text]) => text.includes(term))
      if (!match) return []
      score += match[1]
    }
    return [{ post, score }]
  }).sort((a, b) => b.score - a.score || b.post.date.localeCompare(a.post.date))
    .map(({ post }) => post)
}

function matchRanges(text, query) {
  const terms = normalized(query).split(/\s+/).filter(Boolean)
  if (!terms.length) return []
  let searchable = ''
  const offsets = []
  for (const {segment, index} of new Intl.Segmenter(undefined, {granularity:'grapheme'}).segment(text)) {
    const value = segment.normalize('NFKC').toLowerCase()
    searchable += value
    for (let i = 0; i < value.length; i++) offsets.push([index, index + segment.length])
  }
  const ranges = []
  for (const term of terms) {
    let from = 0, index
    while ((index = searchable.indexOf(term, from)) !== -1) {
      ranges.push([offsets[index][0], offsets[index + term.length - 1][1]])
      from = index + term.length
    }
  }
  const merged = []
  for (const range of ranges.sort((a,b) => a[0] - b[0])) {
    const last = merged.at(-1)
    if (last && range[0] <= last[1]) last[1] = Math.max(last[1], range[1])
    else merged.push(range)
  }
  return merged
}

export function searchSegments(text, query) {
  const result = []
  let from = 0
  for (const [start, end] of matchRanges(text, query)) {
    if (start > from) result.push({text:text.slice(from, start),match:false})
    result.push({text:text.slice(start, end),match:true})
    from = end
  }
  if (from < text.length) result.push({text:text.slice(from),match:false})
  return result
}

export function searchExcerpt(text, query) {
  const ranges = matchRanges(text, query)
  if (!ranges.length) return ''
  const start = Math.max(0, ranges[0][0] - 32)
  return `${start ? '…' : ''}${text.slice(start, start + 140)}${start + 140 < text.length ? '…' : ''}`
}

export function readFilters(url, lang, defaultKind = '') {
  const params = url.searchParams
  const kinds = defaultKind === 'articles' ? ['articles','signal','all'] : ['articles','signal','all','project','topic','idea']
  return {
    q: params.get('q') ?? '',
    kind: ['essay','note'].includes(params.get('kind')) ? 'articles' : kinds.includes(params.get('kind')) ? params.get('kind') : defaultKind,
    year: /^\d{4}$/.test(params.get('year') ?? '') ? params.get('year') : '',
    topic: params.get('topic') ?? '',
    tag: params.get('tag') ?? '',
    lang: ['zh', 'en', 'all'].includes(params.get('language')) ? params.get('language') : lang,
  }
}

export function filterUrl(href, filters, lang) {
  const url = new URL(href)
  for (const [key, value] of Object.entries({ q:filters.q.trim(), kind:filters.kind, year:filters.year, topic:filters.topic, tag:filters.tag, language:filters.lang === lang ? '' : filters.lang })) {
    if (value) url.searchParams.set(key, value)
    else url.searchParams.delete(key)
  }
  return url.href
}
