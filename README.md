# apop.tech

Personal website rebuilt with Astro and local Markdown/data files. The site is generated as static HTML and deploys to Netlify; the production build does not contact Strapi.

## Development

Requires Node.js 22.12 or later.

```sh
npm ci
npm run dev
```

Before opening a pull request or deploying:

```sh
npm run check
npm run build
```

Netlify uses `npm run build` and publishes `dist/` (`netlify.toml`).

## Content

- Blog posts live in `src/content/blog/`; each filename is the post slug.
- Structured page data is in `src/data/`.
- Images are served from `public/uploads/` and `public/images/`; optimized cover copies live beside the Markdown collection in `src/content/blog/_assets/`.

The first migration includes 22 published Strapi posts and one Markdown-only post. Some résumé, services, and smart-home details date to 2021–2022 and should be reviewed before production launch. The legacy source/export archive is preserved in the sibling `apop-tech-sandbox/` folder.

There is no runtime CMS, commenting system, or analytics. Contact forms use Netlify Forms.
