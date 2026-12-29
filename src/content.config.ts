import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Blog posts and new pages are files of their own. Everything else is in src/data (see src/lib/content.ts).
const files = (folder: string) => glob({ base: `./src/content/${folder}`, pattern: '**/*.md' });

export const collections = {
  blog: defineCollection({
    loader: files('blog'),
    schema: z.object({ title: z.coerce.string(), date: z.coerce.date(), draft: z.boolean().default(false), description: z.string().optional() }),
  }),
  pages: defineCollection({
    loader: files('pages'),
    schema: z.object({ title: z.coerce.string(), menu: z.boolean().default(false), description: z.string().optional() }),
  }),
};
