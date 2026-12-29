// Every word on the site lives in src/data, one file per page, and is edited in Pages CMS (see .pages.yml).
// Pages CMS leaves empty fields out of the file, so here a missing text becomes '' and a missing list [].
import { z } from 'astro/zod';
import blogFile from '../data/blog.json';
import boardFile from '../data/board.json';
import contactFile from '../data/contact.json';
import essaysFile from '../data/essays.json';
import homeFile from '../data/home.json';
import ideasFile from '../data/ideas.json';
import libraryFile from '../data/library.json';
import siteFile from '../data/site.json';
import workFile from '../data/work.json';

const text = z.string().trim().default('');
const list = <Shape extends z.ZodRawShape>(shape: Shape) => z.array(z.object(shape)).default([]);
const page = { title: text, intro: text, description: text };

export const home = z.object({ title: text, lead: text, description: text }).parse(homeFile);

export const essays = z
  .object({ ...page, essays: list({ title: text, where: text, date: text, yearOnly: z.boolean().default(false), link: text }) })
  .parse(essaysFile);

export const blog = z.object({ ...page, empty: text }).parse(blogFile);

export const library = z
  .object({ ...page, shelves: list({ name: text, books: list({ title: text, spine: text, by: text, about: text, note: text }) }) })
  .parse(libraryFile);

export const ideas = z
  .object({
    ...page,
    ideas: list({
      kind: text, title: text, source: text,
      parts: list({ name: text, term: text, note: text, circle: text, second: text }),
      centre: text, gloss: text, // rings
      image: text, alt: text, // painting
      table: text,
    }),
  })
  .parse(ideasFile);

export const board = z
  .object({ ...page, stickers: text, mailbox: text, buttons: z.record(z.string(), z.string()), messages: z.record(z.string(), z.string()) })
  .parse(boardFile);

export const work = z
  .object({ ...page, sections: list({ name: text, items: list({ what: text, detail: text, link: text }) }) })
  .parse(workFile);

export const contact = z.object({ ...page, heading: text, links: list({ name: text, link: text }) }).parse(contactFile);

export const site = z
  .object({
    name: text,
    menu: list({ label: text, link: text }),
    share: text,
    icon: text,
    colours: z.object({ background: text, green: text, blue: text, light: text, dark: text }),
    lost: z.object({ title: text, link: text }),
  })
  .parse(siteFile);
