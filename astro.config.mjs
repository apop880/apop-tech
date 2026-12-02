import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { satteri } from '@astrojs/markdown-satteri';
import { externalLinksPlugin } from './src/lib/external-links-plugin.ts';

export default defineConfig({
  site: 'https://apop.tech',
  output: 'static',
  trailingSlash: 'always',
  markdown: {
    processor: satteri({
      hastPlugins: [externalLinksPlugin({ siteOrigin: 'https://apop.tech' })],
    }),
  },
  integrations: [
    sitemap({
      filter: (page) => page !== 'https://apop.tech/success/',
    }),
  ],
});
