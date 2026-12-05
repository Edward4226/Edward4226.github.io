import GithubSlugger from 'github-slugger'
import { h } from 'hastscript'
import { defineHastPlugin } from 'satteri'

export function headingLinks() {
  const slugger = new GithubSlugger()
  return defineHastPlugin({
    name:'heading-links',
    element: {
      filter:['h1','h2','h3','h4','h5','h6'],
      visit(node, ctx) {
        const text = ctx.textContent(node)
        const slug = node.properties.id || slugger.slug(text)
        ctx.setProperty(node, 'id', slug)
        if (!['h2','h3'].includes(node.tagName)) return
        const zh = ctx.data.astro?.frontmatter?.lang === 'zh'
        ctx.appendChild(node, h('a', {
          className:'section-link', href:`#${slug}`,
          ariaLabel:`${zh ? '章节链接' : 'Link to section'}：${text}`,
        }))
      },
    },
  })
}
