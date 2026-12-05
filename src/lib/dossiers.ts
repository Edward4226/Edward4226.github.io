import { getPosts } from "@/lib/content"
import type { Lang } from "@/i18n"

export const dossierCatalog = [
  {
    slug: "education",
    zh: { title: "教育与承诺", description: "文凭、技能与工作之间，哪些承诺仍然成立？", intro: "我们曾经把读书、获得文凭与找到好工作连成一条路。这里从这条路上的具体变化出发，讨论教育的价值，以及技术变化之后，人还能依靠什么。" },
    en: { title: "Education and its promises", description: "Which promises still hold between credentials, skills, and work?", intro: "Studying, earning a diploma, and finding a good job once seemed to form a dependable path. These pieces examine how that path is changing, what education provides, and what people can still rely on." },
  },
  {
    slug: "intelligence-and-people",
    zh: { title: "AI 与人的处境", description: "当智能成为一种服务，人的能力与选择会怎样变化？", intro: "从具体的产品、工作和生活经验出发，观察 AI 怎样改变人的选择，哪些变化已经发生，哪些仍然只是设想。" },
    en: { title: "Intelligence and people", description: "How do our abilities and choices change when intelligence becomes a service?", intro: "Observations from products, work, and everyday life: how AI changes our choices, what has already happened, and what remains a possibility." },
  },
  {
    slug: "agents-and-work",
    zh: { title: "Agent 与工作方式", description: "从提出请求到确认结果，工作怎样真正完成？", intro: "把 Agent 放进实际任务里，讨论目标怎样说清、过程怎样组织，以及结果怎样验收。沿着这些具体问题，理解工作方式的变化。" },
    en: { title: "Agents and work", description: "From asking to verifying: how does work actually get done?", intro: "Agents in practical tasks: specifying goals, organizing the work, and checking the results. These questions help make sense of changing ways of working." },
  },
] as const

export function dossierFor(value?: string) {
  // Keep published names compatible while new entries can use stable IDs.
  return dossierCatalog.find(topic => topic.slug === value || topic.zh.title.replaceAll(' ', '') === value?.replaceAll(' ', '') || topic.en.title === value)
}

export const dossierHref = (lang: Lang, slug: string) => `${lang === "zh" ? "/zh" : ""}/dossiers/${slug}`

export async function getDossiers(lang: Lang) {
  const posts = await getPosts(lang)
  return dossierCatalog.map(topic => {
    const related = posts.filter(post => dossierFor(post.data.dossier)?.slug === topic.slug)
    const included = related.filter(post => post.data.kind !== 'signal')
    const thoughts = related.filter(post => post.data.kind === 'signal')
    const readingOrder = [...included].sort((a, b) => (a.data.order ?? Infinity) - (b.data.order ?? Infinity) || a.data.date.getTime() - b.data.date.getTime())
    return { slug: topic.slug, ...topic[lang], posts: included, thoughts, readingOrder }
  }).filter(topic => topic.posts.length + topic.thoughts.length > 0)
}
