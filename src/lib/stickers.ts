// The stickers everyone sees. "Save for everyone" on the board makes one file of them, and that file is uploaded in Pages CMS.
import { z } from 'astro/zod';
import { board } from './content';

const text = z.string().optional();
const number = z.number();
const thing = z.object({
  id: z.string(), x: number, y: number, size: number, turn: number,
  src: text, mask: text, ratio: number.optional(), alt: text, // a picture
  words: text, paper: text, // or a few words
});
export type Thing = z.infer<typeof thing>;

const files = import.meta.glob<string>('../uploads/**/*.json', { query: '?raw', import: 'default' });

export async function stickers(): Promise<Thing[]> {
  try {
    const file = await files[`..${decodeURI(board.stickers)}`]();
    return z.object({ things: z.array(thing) }).parse(JSON.parse(file)).things;
  } catch {
    console.warn(`No stickers on the board: "${board.stickers}" is missing, or isn’t a board file.`);
    return [];
  }
}
