import { defineConfig } from "astro/config"
import sitemap from "@astrojs/sitemap"
import { satteri } from "@astrojs/markdown-satteri"
import {
  blockExpressiveCode,
  inlineExpressiveCode,
} from "./src/lib/expressive-code"
import { temmlMath } from "./src/lib/math"
import { calloutDirective } from "./src/lib/callout"
import { wideDirective } from "./src/lib/wide"
import { externalLinks } from "./src/lib/external-links"
import { headingNamespace } from "./src/lib/heading-namespace"
import { headingLinks } from "./src/lib/heading-links.mjs"
import { literalInlineDirectives } from "./src/lib/literal-inline-directives.mjs"

export default defineConfig({
  // Preserve the existing inline spacing when upgrading from Astro 6.
  compressHTML: true,
  devToolbar: { enabled: false },
  site: "https://edward4226.github.io",
  prefetch: { prefetchAll: true },
  i18n: {
    defaultLocale: "en",
    locales: ["en", "zh"],
    routing: { prefixDefaultLocale: false },
  },
  integrations: [sitemap({ filter: page => !new URL(page).pathname.includes("/preview/") })],
  markdown: {
    syntaxHighlight: false,
    processor: satteri({
      features: { directive: true, math: true },
      mdastPlugins: [literalInlineDirectives, calloutDirective, wideDirective, inlineExpressiveCode, temmlMath],
      hastPlugins: [externalLinks, blockExpressiveCode, headingNamespace, headingLinks],
    }),
  },
})
