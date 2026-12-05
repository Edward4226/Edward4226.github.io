import sanitizeHtml from 'sanitize-html'

export function feedHtml(html, articleUrl, lang) {
  let reference = 0, note = 0
  // Feed readers do not load the CSS counters used for notes on the website.
  const readable = html.replace(/<span\b[^>]*class=["'][^"']*\bsidenote-ref\b[^"']*["'][^>]*><\/span>/g, () => `<sup>[${++reference}]</sup>`)
    .replace(/<aside\b[^>]*class=["'][^"']*\bsidenote\b[^"']*["'][^>]*>([\s\S]*?)<\/aside>/g,
      (_, body) => `<blockquote><p><strong>${lang === 'zh' ? '注' : 'Note'} ${++note}</strong></p>${body}</blockquote>`)
  const absolute = value => {
    try { return new URL(value, articleUrl).href } catch { return value }
  }
  return sanitizeHtml(readable, {
    allowedTags:[...sanitizeHtml.defaults.allowedTags, 'img', 'sup', 'sub'],
    allowedAttributes:{...sanitizeHtml.defaults.allowedAttributes, a:['href','name','id','class','title'], '*':['id']},
    transformTags:{
      a: (tagName, attribs) => ({tagName,attribs:{...attribs,...(attribs.href ? {href:absolute(attribs.href)} : {})}}),
      img: (tagName, attribs) => ({tagName,attribs:{...attribs,...(attribs.src ? {src:absolute(attribs.src)} : {})}}),
      summary: 'p',
    },
    exclusiveFilter: frame => frame.tag === 'a' && (frame.attribs.class ?? '').split(/\s+/).includes('section-link'),
  })
}
