import { getCollection, type CollectionEntry } from "astro:content"
import { plainText } from "./plain-text.mjs"
import { selectFeatured } from "./content-kinds.mjs"
import { type Lang, defaultLang, ui } from "@/i18n"

export const pageTitle = (title: string, lang: Lang = defaultLang) =>
  `${title} | ${ui[lang].siteName}`

export const postSlug = (post: CollectionEntry<"blog">) =>
  post.data.urlSlug ?? post.id

// Filename-safe, unique-per-entry key for the generated OG image (`/og/<key>.png`).
// The entry id already encodes language (e.g. `diploma-futures-zh`); strip the
// glob loader's trailing `/index` and flatten any path separators.
export const ogSlug = (post: CollectionEntry<"blog">) =>
  post.id.replace(/\/index$/, "").replace(/\//g, "-")

export async function getPosts(
  lang: Lang = defaultLang,
): Promise<CollectionEntry<"blog">[]> {
  const posts = await getCollection("blog", ({ data }) => !data.draft || import.meta.env.DEV)
  return posts
    .filter((post) => (post.data.lang ?? defaultLang) === lang)
    .sort((a, b) => b.data.date.getTime() - a.data.date.getTime())
}

export const readingMinutes = (post: CollectionEntry<"blog">) => {
  const body = post.body ?? ""
  return post.data.lang === "zh"
    ? Math.max(1, Math.round(body.length / 400))
    : Math.max(1, Math.round(body.trim().split(/\s+/).length / 220))
}

export const featuredPost = (posts: CollectionEntry<"blog">[]) =>
  selectFeatured(posts) as CollectionEntry<"blog"> | undefined

export const postDescription = (post: CollectionEntry<"blog">) =>
  post.data.description || [...plainText(post.body)].slice(0,140).join('')
