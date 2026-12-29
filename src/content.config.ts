import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { load } from 'js-yaml';

// The lists in src/data are plain YAML. Astro wants an id on every item, so number them here.
const list = (path: string) =>
  file(path, {
    parser: (text) =>
      (load(text) as Record<string, unknown>[]).map((item, i) => ({ id: String(i).padStart(3, '0'), ...item })),
  });

// A full date (2026-06-12) or just a year (2025).
const when = z.union([z.number(), z.coerce.date()]);

export const collections = {
  blog: defineCollection({
    loader: glob({ base: './src/content/blog', pattern: '**/*.md' }),
    schema: z.object({ title: z.string(), date: z.coerce.date(), draft: z.boolean().default(false) }),
  }),

  links: defineCollection({
    loader: list('src/data/links.yaml'),
    schema: z.object({ name: z.string(), link: z.string() }),
  }),

  essays: defineCollection({
    loader: list('src/data/essays.yaml'),
    schema: z.object({ title: z.string(), where: z.string(), date: when, link: z.string().optional() }),
  }),

  library: defineCollection({
    loader: list('src/data/library.yaml'),
    schema: z.object({
      shelf: z.string(),
      books: z.array(
        z.object({
          title: z.string(),
          spine: z.string().optional(),
          by: z.string().optional(),
          about: z.string().optional(),
          note: z.string().optional(),
        }),
      ),
    }),
  }),

  work: defineCollection({
    loader: list('src/data/work.yaml'),
    schema: z.object({
      section: z.string(),
      items: z.array(z.object({ what: z.string(), detail: z.string().optional(), link: z.string().optional() })),
    }),
  }),

  ideas: defineCollection({
    loader: list('src/data/ideas.yaml'),
    schema: ({ image }) => {
      const base = { title: z.string(), source: z.string().optional() };
      const part = { name: z.string(), term: z.string().optional(), note: z.string() };
      return z.discriminatedUnion('kind', [
        z.object({ ...base, kind: z.literal('rings'), centre: z.string(), gloss: z.string(), parts: z.array(z.object(part)) }),
        z.object({ ...base, kind: z.literal('spiral'), parts: z.array(z.object(part)) }),
        z.object({
          ...base,
          kind: z.literal('painting'),
          image: image(),
          alt: z.string(),
          parts: z.array(z.object({ ...part, at: z.array(z.tuple([z.number(), z.number(), z.number()])) })),
        }),
        z.object({
          ...base,
          kind: z.literal('matrix'),
          columns: z.array(z.string()),
          rows: z.array(z.array(z.union([z.string(), z.object({ text: z.string(), dot: z.string() })]))),
        }),
      ]);
    },
  }),
};
