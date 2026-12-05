import { glob } from "astro/loaders"
import { defineCollection, reference } from "astro:content"
import { z } from "astro/zod"

const authors = defineCollection({
  loader: glob({
    pattern: "**/[^_]*.md",
    base: "./src/content/authors",
  }),
  schema: z.object({
    name: z.string(),
    pronouns: z.string().optional(),
    avatar: z.url().or(z.string().startsWith("/")),
    bio: z.string().optional(),
    bioEn: z.string().optional(),
    mail: z.email().optional(),
    socials: z.record(z.string(), z.url()).optional(),
  }),
})

const blog = defineCollection({
  loader: glob({
    pattern: "**/[^_]*.md",
    base: "./src/content/blog",
  }),
  schema: ({ image }) =>
    z.object({
      title: z.string().default(""),
      description: z.string().default(""),
      date: z.coerce.date(),
      order: z.number().optional(),
      featured: z.boolean().default(false),
      recommendation: z.string().optional(),
      tags: z.array(z.string()).optional(),
      authors: z.array(reference("authors")),
      image: image().optional(),
      draft: z.boolean().optional(),
      dataAsOf: z.string().optional(),
      lang: z.enum(["en", "zh"]).default("en"),
      urlSlug: z.string().optional(),
      kind: z.enum(["essay", "note", "signal"]).default("essay"),
      tone: z.enum(["hot-take"]).optional(),
      dossier: z.string().optional(),
      updated: z.coerce.date().optional(),
      sources: z.array(z.object({ title: z.string(), url: z.url() })).optional(),
      revisions: z.array(z.object({ date: z.coerce.date(), note: z.string() })).optional(),
      changeMyMind: z.string().optional(),
    }).superRefine((data, ctx) => {
      if (data.kind !== 'signal' && !data.title.trim()) ctx.addIssue({code:'custom',path:['title'],message:'文章需要标题'})
      if (data.tone && data.kind !== 'signal') ctx.addIssue({code:'custom',path:['tone'],message:'暴论标记仅用于随想'})
    }).transform(data => ({
      ...data,
      title: data.title.trim() || `${data.lang === 'zh' ? '随想' : 'Thought'} · ${data.date.toISOString().slice(0,10)}`,
    })),
})

const projects = defineCollection({
  loader: glob({
    pattern: "**/[^_]*.md",
    base: "./src/content/projects",
  }),
  schema: ({ image }) =>
    z.object({
      name: z.string(),
      description: z.string(),
      link: z.url(),
      tags: z.array(z.string()).optional(),
      image: image().optional(),
      startDate: z.coerce.date().optional(),
      endDate: z.coerce.date().optional(),
    }),
})

const readingPreview = defineCollection({
  loader: process.env.BLOG_READING_PREVIEW_DIR
    ? glob({pattern:'**/*.md',base:process.env.BLOG_READING_PREVIEW_DIR})
    : async () => [],
  schema: z.object({
    title:z.string(),
    layout:z.enum(['essay','note','thought']),
    label:z.string(),
    sourceTitle:z.string(),
    sourceFile:z.string(),
    sourceNote:z.string(),
    characters:z.number(),
    order:z.number(),
    lang:z.literal('zh'),
  }),
})

export const collections = { blog, authors, projects, readingPreview }
