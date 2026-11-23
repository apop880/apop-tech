import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: ({ image }) => z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    tags: z.array(z.string()).default([]),
    cover: image().optional(),
    coverUrl: z.string().optional(),
    coverAlt: z.string().optional(),
    hideCover: z.boolean().default(false),
    canonicalURL: z.string().optional(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { blog };
