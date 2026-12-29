export const name = 'Deeksha Tyagi';
export const description = 'Deeksha Tyagi studies history, writes essays and poems, and turns theories into pictures.';

// Where the board's Send button delivers: the web app address you get from tools/board-mail.gs (see README.md).
// Never put an email address here, because this file is public. While it is empty, Send opens the visitor's own
// share menu instead (Mail, WhatsApp, Save).
export const mailbox = '';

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
