// The pictures that YouTube has for the videos, kept here as small files.
import type { APIRoute, GetStaticPaths } from 'astro';
import { videos } from '../../lib/videos';

export const getStaticPaths = (async () =>
  (await videos()).filter(({ still }) => still).map(({ id, still }) => ({ params: { id }, props: { still } }))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) => new Response(new Uint8Array(props.still), { headers: { 'Content-Type': 'image/webp' } });
