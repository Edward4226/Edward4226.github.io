import { inFeed } from '@/lib/content-kinds.mjs'
import rss from '@astrojs/rss'
import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import { render } from 'astro:content'
import type { APIContext } from 'astro'
import { getPosts, postDescription, postSlug } from '@/lib/content'
import { type Lang, ui, homeHref, postHref } from '@/i18n'
import { feedHtml } from '@/lib/feed-html.mjs'

export async function createFeed(context: APIContext, lang: Lang, scope: 'all' | 'articles' | 'thoughts' = 'all') {
  const container = await AstroContainer.create()
  const posts = (await getPosts(lang)).filter(post => !post.data.draft && inFeed(post.data.kind, scope))
  const items = await Promise.all(posts.map(async post => {
    const link = new URL(`${postHref(lang, postSlug(post))}/`, context.site!).href
    const { Content } = await render(post)
    const html = await container.renderToString(Content)
    return {
      title:post.data.title, description:postDescription(post),
      pubDate:post.data.date, link, content:feedHtml(html, link, lang),
    }
  }))
  return rss({
    title:ui[lang].siteName + (scope === 'all' ? '' : scope === 'articles' ? (lang === 'zh' ? ' · 文章' : ' · Articles') : (lang === 'zh' ? ' · 随想' : ' · Thoughts')), description:ui[lang].description,
    site:new URL(homeHref(lang), context.site!),
    customData:`<language>${ui[lang].locale}</language>`,
    items,
  })
}
