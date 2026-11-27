# Agent handoff

## Project direction

- Keep this an Astro static site (`output: 'static'`) deployed to Netlify. No Strapi runtime, server adapter, or comments. The only analytics is Umami Cloud, cookieless and proxied first-party.
- Follow the "Field Journal" design system in `DESIGN.md`, which supersedes the earlier cool-mist / Public Sans direction in the sandbox `PLAN.md`: warm chalk paper ground, harbor ink for structure, brick for attention, signal wheat for marking; Archivo for headings, navigation, labels, and dates; Source Serif 4 for anything read in sentences; date-led writing lists with fixed date columns; square corners and unblurred offset shadows; and no card grids, gradients, or fourth accent hue.
- Maintain responsive layouts, semantic HTML, visible keyboard focus, WCAG AA contrast, and `prefers-reduced-motion` support.

## Content and routes

- Blog entries are Astro content collection Markdown files in `src/content/blog/`. The filename is the canonical slug; preserve existing `/posts/{slug}/` URLs.
- Frontmatter is validated in `src/content.config.ts`. Keep `title`, `description`, `pubDate`, tags, and image alt text accurate. `cover` is an optimized local asset; `coverUrl` retains the public `/uploads/...` URL for metadata.
- `src/data/` contains migrated résumé and tag data. These are build-time files, not API calls.
- `src/pages/posts/index.astro` renders all posts in one year-grouped list (`netlify.toml` 301-redirects legacy `/posts/1/`–`/posts/4/` to `/posts/`). `src/pages/posts/[...path].astro` generates article, topic, month, and topic/month pagination routes. Legacy empty tag URLs (`/posts/elder-js/`, `/posts/home-assistant/1/`, `/posts/web-development/1/`) are preserved via non-forced 301 redirects in `netlify.toml`.
- The migrated post text and several structured pages are old. Ask Alex to review time-sensitive résumé and About copy before production deploy.
- Analytics: `src/layouts/BaseLayout.astro` loads Umami Cloud only in production builds and only when `analytics.umamiWebsiteId` is set in `src/lib/site.ts`. `netlify.toml` rewrites `/_a/js/script.js` and `/_a/api/send` to Umami; the base path there and in `site.ts` must match. `/privacy/` documents the setup.
- The Services page was removed in November 2026 while Alex is not taking freelance work. `/services/` 301-redirects to `/`, and `src/data/services.json` is gone; don’t reintroduce the section without Alex’s go-ahead.
- The contact form uses Netlify Forms. Keep its form name and hidden `form-name` field aligned with the Netlify configuration.

## Build and deployment

- Run `npm ci`, `npm run check`, and `npm run build` from this directory.
- Runtime targets are Node.js 24.22.1 LTS and npm 12.2.1 (`.nvmrc`, `package.json`, and `netlify.toml`).
- `public/` is copied as-is to `dist/`; blog cover images in `src/` are optimized by Astro.
- `astro.config.mjs` sets the production origin and trailing-slash policy. `@astrojs/sitemap` generates the sitemap; `public/robots.txt` points to it.
- No `.env` or API credentials are needed. Never copy the legacy `.env` files from the sandbox into this project.

## Migration provenance

The old Elder.js/Strapi source and completed export remain in `../apop-tech-sandbox/`. The initial migration deduplicated seven Markdown posts against their CMS versions and retained the one local-only post. Keep the sandbox as a reference; do not add its backend, exports, or `node_modules` to this project.
