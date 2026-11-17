# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary:** readers who arrive for first-hand writing about software, data work, and home automation — often via search or a shared link, and often reading one long post.
- **Secondary:** peers and developers who want to see how Alex approaches systems and projects.
- **Secondary:** prospective clients evaluating Alex for web design and development work.
- **Secondary:** recruiters and colleagues checking the résumé and professional background.

All three audiences matter, with writing leading. A visitor succeeds by reading something useful, then optionally moving to the résumé, services, or contact page.

## Product Purpose

apop.tech is Alex Popoutsis's personal site: a durable public index of his writing and projects, plus a low-key professional presence. It exists so that notes and tutorials stay readable and linkable for years without depending on a runtime CMS, and so that anyone evaluating Alex professionally can find accurate background and a way to get in touch.

## Positioning

The site is a working practitioner's field notes, not a content farm: the same person writes about data integration at work and home automation at home, and the archive preserves that first-hand record across a decade of posts. A neighboring tutorial site could copy the topics but not the continuity of one person's actual systems and the preserved URLs that make old posts still worth citing.

## Operating Context

- Solo operator. Alex writes posts as Markdown files and edits structured page data as local JSON; there is no editorial team or CMS workflow.
- Content is migrated from an earlier Elder.js + Strapi site; the legacy source and completed export remain in the sibling `apop-tech-sandbox/` folder for reference only.
- Publishing happens by committing to the repository and deploying a static build to Netlify. There is no runtime CMS, commenting system, analytics, or server rendering.
- Readers often land on a single article from search, so article pages and their metadata carry most of the discovery load.
- The site is also shown in professional contexts — a link from a résumé, a message to a prospective client — where accuracy of the résumé and services copy matters.

## Capabilities and Constraints

- Astro static site (`output: 'static'`) deployed to Netlify; Node.js 24.22.1 LTS and npm 12.2.1 are pinned in `.nvmrc`, `package.json`, and `netlify.toml`.
- Blog entries are an Astro content collection in `src/content/blog/`; the filename is the canonical slug and existing `/posts/{slug}/` URLs must be preserved.
- `/posts/` also generates topic, month, and pagination routes. `src/data/legacy-tag-page-counts.json` preserves two empty legacy tag-page URLs; they must not be removed without checking redirects.
- Structured page data lives in `src/data/` (résumé, services, tags) and is read at build time, not fetched at runtime.
- Site pages: home, writing archive, article pages, résumé, services, contact, success, and 404.
- Contact and services forms use Netlify Forms; their form names and hidden `form-name` fields must stay aligned with the Netlify configuration.
- Freelance services are now narrowed to **web design and development** only. Home/small-business automation and networking/computer support are no longer current offerings.
- The migrated résumé and services copy dates to 2021–2022. Alex is refreshing it now; until that lands, treat those pages as unverified and do not publish new or extended claims from them.
- No analytics, comments, runtime CMS, or Netlify server adapter. Do not add them.
- Open decision: whether the retired automation and networking service descriptions remain on the site as historical content or are removed entirely.
- Open decision: the exact current services copy (scope, process, pricing language) is not yet written.

## Brand Commitments

- The site is published under Alex Popoutsis's own name and first-person voice.
- Established voice: plain, understated, and practical — "technology should be useful rather than complicated." Avoid hype, growth-marketing tone, and invented authority.
- Public contact address is `contact@apop.tech`; GitHub, LinkedIn, and Twitter links are established in `src/lib/site.ts`.
- No logo system or formal brand guidelines exist beyond the name and voice.

## Evidence on Hand

- 23 published posts in `src/content/blog/` (22 migrated from the CMS plus one Markdown-only post), with real dates, descriptions, tags, and cover images.
- A real portrait at `public/images/alex2.jpg` and post imagery under `public/uploads/` and `src/content/blog/_assets/`.
- Historical employment, education, skills, and recognition data in `src/data/resume.json`; service descriptions in `src/data/services.json`; topic names in `src/data/tags.json`.
- No testimonials, client logos, case studies, press mentions, traffic figures, or performance benchmarks exist. Future work must not fabricate them.

## Product Principles

1. Writing leads. The archive is the product's center of gravity; every other destination supports it.
2. First-hand and specific beats generic advice. Publish what Alex actually built, tried, or learned.
3. Preserve what already works: durable URLs, real dates, original slugs, and the migrated archive.
4. Keep the machinery boring. Static output, build-time data, and no runtime services that can rot.
5. Say only what is true today. When a fact is stale or unconfirmed, flag it rather than polishing it.

## Accessibility & Inclusion

The site must meet WCAG AA contrast, use semantic HTML with visible keyboard focus, and respect `prefers-reduced-motion`. Layouts must hold up on small screens with navigation that does not hide primary destinations.
