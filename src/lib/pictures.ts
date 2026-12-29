// Pictures uploaded in Pages CMS are kept in src/uploads, and the CMS calls them "/uploads/photo.jpg".
import type { ImageMetadata } from 'astro';

const files = import.meta.glob<ImageMetadata>('../uploads/**/*.{avif,gif,jpeg,jpg,png,webp}', { import: 'default' });

// Gives nothing if the picture has been deleted, so the page can do without it.
export const picture = (path: string) => files[`..${decodeURI(path)}`]?.();
