// Every picture on the board becomes a small file of its own.
import type { APIRoute, GetStaticPaths } from 'astro';
import sharp from 'sharp';
import { stickers, type Thing } from '../../lib/stickers';

export const getStaticPaths = (async () =>
  (await stickers()).filter((thing) => thing.src).map((thing) => ({ params: { id: thing.id }, props: thing }))) satisfies GetStaticPaths;

const bytes = (data: string) => Buffer.from(data.slice(data.indexOf(',') + 1), 'base64');

export const GET: APIRoute = async ({ props }) => {
  const { src, mask } = props as Required<Thing>;
  let picture = bytes(src);
  if (!src.startsWith('data:image/webp')) {
    let image = sharp(picture);
    if (mask) image = image.joinChannel(await sharp(bytes(mask)).extractChannel('alpha').png().toBuffer());
    picture = await image.webp({ quality: 88 }).toBuffer();
  }
  return new Response(new Uint8Array(picture), { headers: { 'Content-Type': 'image/webp' } });
};
