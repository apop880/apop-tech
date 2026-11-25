# apop.tech

Personal website rebuilt with Astro and local Markdown/data files. The site is generated as static HTML and deploys to Netlify.

## Development

The project targets Node.js 24.22.1 LTS and npm 12.2.1. `.nvmrc`, `package.json`, and `netlify.toml` pin these versions for local and Netlify builds. With nvm, run `nvm install` and `nvm use`, then install npm 12 with `npm install --global npm@12.2.1` if needed.

```sh
npm ci
npm run dev
```

Before deploying:

```sh
npm run check
npm run build
```

Netlify uses `npm run build` and publishes `dist/` (`netlify.toml`).

## Content

- Blog posts live in `src/content/blog/`; each filename is the post slug.
- Structured page data is in `src/data/`.
- Images are served from `public/uploads/` and `public/images/`; optimized cover copies live beside the Markdown collection in `src/content/blog/_assets/`.

### Writing new posts

Run the local writing studio to draft or edit posts in a browser with a frontmatter form, rich-text-to-Markdown editor, link picker, and drag-and-drop cover/inline image uploads:

```sh
npm run write
```

- Starts a local-only editor at `http://127.0.0.1:4322/` (never included in `dist/`).
- Saves Markdown files directly to `src/content/blog/{slug}.md`.
- Uploads inline images to `public/uploads/` and cover images to both `src/content/blog/_assets/` (Astro optimization) and `public/uploads/` (Open Graph metadata).
- Posts saved with `draft: true` appear in `npm run dev` for local preview and are excluded from `npm run build`.

The contact form uses Netlify Forms, and analytics is cookieless Umami Cloud proxied through `/_a/` (set the website ID in `src/lib/site.ts`).
