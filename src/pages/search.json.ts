import { getCollection } from 'astro:content'
import { plainText } from '@/lib/plain-text.mjs'
import { postHref } from '@/i18n'
import { postDescription, postSlug } from '@/lib/content'
import { dossierFor } from '@/lib/dossiers'

export async function GET() {
  const posts = await getCollection('blog', ({ data }) => !data.draft)
  const index = posts.map(post => ({
    title: post.data.title,
    description: postDescription(post),
    url: postHref(post.data.lang, postSlug(post)),
    date: post.data.date.toISOString(),
    year: String(post.data.date.getUTCFullYear()),
    kind: post.data.kind,
    lang: post.data.lang,
    topic: dossierFor(post.data.dossier)?.slug ?? '',
    tags: post.data.tags ?? [],
    text: plainText(post.body),
  }))
  return new Response(JSON.stringify(index), { headers: { 'Content-Type': 'application/json; charset=utf-8' } })
}
