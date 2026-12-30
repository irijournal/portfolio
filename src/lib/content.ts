// Every word on the site lives in src/data, and is edited in Pages CMS (see .pages.yml).
// A page is one file there. Books, shelves and videos are a file each, so a new one is quick to add.
// Pages CMS leaves empty fields out of the file, or writes null, so here an empty text becomes '' and a missing list [].
import { z } from 'astro/zod';
import blogFile from '../data/blog.json';
import boardFile from '../data/board.json';
import contactFile from '../data/contact.json';
import essaysFile from '../data/essays.json';
import homeFile from '../data/home.json';
import ideasFile from '../data/ideas.json';
import libraryFile from '../data/library.json';
import siteFile from '../data/site.json';
import videosFile from '../data/videos.json';
import workFile from '../data/work.json';

const text = z.string().trim().nullish().transform((words) => words ?? '');
const list = <Shape extends z.ZodRawShape>(shape: Shape) => z.array(z.object(shape)).default([]);
const page = { title: text, intro: text, description: text };

// The files of a folder. Pages CMS names a new file after the moment it was made, so the newest comes last,
// unless it has a number for its place.
function folder<Shape extends z.ZodRawShape>(files: Record<string, unknown>, shape: Shape) {
  const place = (path: string) => z.object({ place: z.number().nullish() }).parse(files[path]).place ?? 1e9;
  const paths = Object.keys(files).sort().sort((a, b) => place(a) - place(b));
  return paths.map((path) => ({ id: path.replace(/.*\/|\.json$/g, ''), ...z.object(shape).parse(files[path]) }));
}

export const home = z.object({ title: text, lead: text, description: text }).parse(homeFile);

export const essays = z
  .object({ ...page, essays: list({ title: text, where: text, date: text, yearOnly: z.boolean().default(false), link: text }) })
  .parse(essaysFile);

export const blog = z.object({ ...page, empty: text }).parse(blogFile);

const shelves = folder(import.meta.glob('../data/shelves/*.json', { eager: true, import: 'default' }), { name: text });
const books = folder(import.meta.glob('../data/books/*.json', { eager: true, import: 'default' }), {
  title: text, cover: text, side: text, by: text, shelf: text, about: text, note: text, spine: text,
}).map((book) => ({ ...book, shelf: shelves.find(({ id }) => book.shelf.endsWith(`/${id}.json`)) }));

export const library = {
  ...z.object(page).parse(libraryFile),
  // A book without a shelf still gets to stand somewhere, on a last one without a name.
  shelves: [...shelves, undefined]
    .map((shelf) => ({ name: shelf?.name, books: books.filter((book) => book.shelf === shelf) }))
    .filter((shelf) => shelf.books.length),
};

export const videos = {
  ...z.object({ ...page, buttons: z.record(z.string(), z.string()) }).parse(videosFile),
  videos: folder(import.meta.glob('../data/videos/*.json', { eager: true, import: 'default' }), { link: text, title: text, by: text, picture: text }),
};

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
    credit: text,
    share: text,
    icon: text,
    colours: z.object({ background: text, green: text, blue: text, light: text, dark: text }),
    lost: z.object({ title: text, link: text }),
  })
  .parse(siteFile);
