export const name = 'Deeksha Tyagi';
export const description = 'Deeksha Tyagi studies history, writes essays and poems, and turns theories into pictures.';

// The menu, in order.
export const menu = [
  ['Deeksha', '/'],
  ['Essays', '/essays/'],
  ['Blog', '/blog/'],
  ['Library', '/library/'],
  ['Ideas', '/ideas/'],
  ['Board', '/board/'],
  ['Work', '/work/'],
  ['Contact', '/contact/'],
] as const;

// Turns "/essays/" into the right address wherever the site is hosted.
export const at = (path: string) => import.meta.env.BASE_URL.replace(/\/$/, '') + path;

// "Jun 2026" for a full date, "2025" for a bare year.
export const month = (d: Date | number) =>
  typeof d === 'number' ? String(d) : d.toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
export const time = (d: Date | number) => (typeof d === 'number' ? Date.UTC(d, 0, 1) : d.getTime());
