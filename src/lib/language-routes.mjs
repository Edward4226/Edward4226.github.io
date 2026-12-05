export const normalizeRoute = (path) => path.replace(/\/+$/, "") || "/"
export function resolveLanguage(pathname, routes) {
  const path = normalizeRoute(pathname)
  const zh = path === "/zh" || path.startsWith("/zh/")
  const otherLang = zh ? "en" : "zh"
  const fallback = zh ? "/" : "/zh/"
  const target = zh ? path.slice(3) || "/" : path === "/" ? "/zh" : `/zh${path}`
  const privatePage =
    /^\/(?:zh\/)?preview(?:\/|$)/.test(path) &&
    !/^\/(?:zh\/)?preview\/formats$/.test(path)
  const translated =
    routes.has(path) &&
    !privatePage &&
    !/^\/404(?:\.html)?$/.test(path) &&
    routes.has(target)
  return {
    otherLang,
    href: translated ? (target === "/zh" ? "/zh/" : target) : fallback,
    translated,
  }
}
