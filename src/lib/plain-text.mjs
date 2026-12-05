import MarkdownIt from 'markdown-it'
import sanitizeHtml from 'sanitize-html'
const markdown = new MarkdownIt({html:true})

export function plainText(body = '') {
  return markdown.utils.unescapeAll(sanitizeHtml(markdown.render(body), {allowedTags:[],allowedAttributes:{}})).replace(/\s+/g,' ').trim()
}
