import { getPosts, postSlug } from "@/lib/content"
import { getDossiers } from "@/lib/dossiers"
import { postHref } from "@/i18n"
import { normalizeRoute, resolveLanguage } from "./language-routes.mjs"

async function collectRoutes() {
  const routes = Object.keys(import.meta.glob("../pages/**/*.astro"))
    .filter((path) => !path.includes("["))
    .map(
      (path) =>
        path
          .replace("../pages", "")
          .replace(/\.astro$/, "")
          .replace(/\/index$/, "") || "/",
    )
  for (const lang of ["en", "zh"] as const) {
    const prefix = lang === "zh" ? "/zh" : ""
    const posts = (await getPosts(lang)).filter((post) => !post.data.draft)
    routes.push(...posts.map((post) => postHref(lang, postSlug(post))))
    routes.push(
      ...(await getDossiers(lang)).map(
        (topic) => `${prefix}/dossiers/${topic.slug}`,
      ),
    )
    const pages = Math.max(
      1,
      Math.ceil(
        posts.filter((post) => post.data.kind === "signal").length / 20,
      ),
    )
    routes.push(
      ...Array.from(
        { length: pages },
        (_, i) => `${prefix}/thoughts${i ? `/${i + 1}` : ""}`,
      ),
    )
  }
  return new Set(routes.map(normalizeRoute))
}

let productionRoutes: Promise<Set<string>> | undefined
export async function languageFor(pathname: string) {
  // Production routes are fixed for the build; dev must see newly edited content.
  const routes = await (import.meta.env.PROD
    ? (productionRoutes ??= collectRoutes())
    : collectRoutes())
  return resolveLanguage(pathname, routes)
}
