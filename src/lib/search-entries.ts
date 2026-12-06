import { getCollection } from 'astro:content'
import { postHref } from '@/i18n'
import { plainText } from './plain-text.mjs'
import { postDescription, postSlug } from './content'
import { dossierCatalog, dossierFor, dossierHref } from './dossiers'
import ideas from './ideas.json'
import { getProjects } from './projects'

export async function getSearchEntries() {
  const posts = await getCollection('blog', ({ data }) => !data.draft)
  const entries = posts.map(post => ({
    title: post.data.title,
    description: postDescription(post),
    url: postHref(post.data.lang, postSlug(post)),
    date: post.data.date.toISOString(),
    year: String(post.data.date.getUTCFullYear()),
    kind: post.data.kind as string,
    lang: post.data.lang,
    topic: dossierFor(post.data.dossier)?.slug ?? '',
    tags: post.data.tags ?? [],
    text: plainText(post.body),
  }))
  for (const lang of ['zh', 'en'] as const) {
    const prefix = lang === 'zh' ? '/zh' : ''
    for (const project of getProjects(lang)) {
      entries.push({
        title: project.id === 'session-os' ? 'Session OS' : project.name,
        description: project.intro,
        url: project.id === 'session-os' ? project.link : `${prefix}/about#project-${project.id}`,
        date: '', year: '', kind: 'project', lang, topic: '', tags: [],
        text: [project.name, project.status, project.stage, project.focus, project.result].filter(Boolean).join(' '),
      })
    }
    for (const topic of dossierCatalog) {
      if (!posts.some(post => post.data.lang === lang && dossierFor(post.data.dossier)?.slug === topic.slug)) continue
      entries.push({
        ...topic[lang], url: dossierHref(lang, topic.slug), date: '', year: '',
        kind: 'topic', lang, topic: topic.slug, tags: [], text: topic[lang].intro,
      })
    }
    for (const idea of [...ideas.essays, ...ideas.explorations]) {
      const copy = idea[lang]
      entries.push({
        title: copy.title, description: copy.question,
        url: `${prefix}/ideas/#${idea.id}`, date: '', year: '',
        kind: 'idea', lang, topic: '', tags: [],
        text: ['angle' in copy ? copy.angle : '', 'outline' in copy ? copy.outline.join(' ') : '', 'missing' in copy ? copy.missing : ''].join(' '),
      })
    }
  }
  return entries
}
