# Agent handoff

## Project direction

- Keep this an Astro static site (`output: 'static'`) deployed to Netlify. No Strapi runtime, server adapter, comments, or analytics.
- Follow the field-notes design direction in `PLAN.md` in the sibling `apop-tech-sandbox/` folder: cool mist/ink palette, Public Sans for interface text, Source Serif 4 for long-form reading, date-led writing lists, restrained emphasis, and no generic card-grid or gradient treatment.
- Maintain responsive layouts, semantic HTML, visible keyboard focus, WCAG AA contrast, and `prefers-reduced-motion` support.

## Content and routes

- Blog entries are Astro content collection Markdown files in `src/content/blog/`. The filename is the canonical slug; preserve existing `/posts/{slug}/` URLs.
- Frontmatter is validated in `src/content.config.ts`. Keep `title`, `description`, `pubDate`, tags, and image alt text accurate. `cover` is an optimized local asset; `coverUrl` retains the public `/uploads/...` URL for metadata.
- `src/data/` contains migrated projects, services, résumé, smart-home, protocol, and tag data. These are build-time files, not API calls.
- `src/pages/posts/[...path].astro` generates article, topic, month, and pagination routes. `src/data/legacy-tag-page-counts.json` preserves two empty legacy tag-page URLs; don’t remove these without checking redirects.
- The migrated post text and several structured pages are old. Ask Alex to review time-sensitive résumé, services, About, and smart-home copy before production deploy.
- Contact and Services forms use Netlify Forms. Keep their form names and hidden `form-name` fields aligned with the Netlify configuration.

## Build and deployment

- Run `npm ci`, `npm run check`, and `npm run build` from this directory.
- Runtime targets are Node.js 24.22.1 LTS and npm 12.2.1 (`.nvmrc`, `package.json`, and `netlify.toml`).
- `public/` is copied as-is to `dist/`; blog cover images in `src/` are optimized by Astro.
- `astro.config.mjs` sets the production origin and trailing-slash policy. `@astrojs/sitemap` generates the sitemap; `public/robots.txt` points to it.
- No `.env` or API credentials are needed. Never copy the legacy `.env` files from the sandbox into this project.

## Migration provenance

The old Elder.js/Strapi source and completed export remain in `../apop-tech-sandbox/`. The initial migration deduplicated seven Markdown posts against their CMS versions and retained the one local-only post. Keep the sandbox as a reference; do not add its backend, exports, or `node_modules` to this project.
