// The videos from Pages CMS, with what YouTube knows about them: the name, who made it, and a picture.
// YouTube is asked while the site is being built, so a visitor’s phone meets it only when they press play.
import { getImage } from 'astro:assets';
import sharp from 'sharp';
import { videos as page } from './content';
import { picture } from './pictures';
import { at } from './site';

const YOUTUBE = /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|(?:embed|live|shorts|v)\/))([\w-]{11})/;

// Gives nothing if there is no answer, so the site is built all the same.
async function ask(address: string) {
  for (const pause of [0, 1500]) {
    await new Promise((go) => setTimeout(go, pause));
    try {
      const answer = await fetch(address, { signal: AbortSignal.timeout(8000) });
      if (answer.status < 500 && answer.status !== 429) return answer;
    } catch { /* once more */ }
  }
}

async function thumbnail(id: string) {
  for (const size of ['maxresdefault', 'sddefault', 'hqdefault']) {
    const answer = await ask(`https://i.ytimg.com/vi/${id}/${size}.jpg`);
    if (!answer?.ok) continue;
    try {
      return await sharp(await answer.arrayBuffer()).resize(800, 450).webp({ quality: 80 }).toBuffer();
    } catch { /* not a picture */ }
  }
}

// "1m30s", "90s" and "90" are the same moment.
const seconds = (time = '') => [...time.matchAll(/(\d+)([hms]?)/g)].reduce((sum, [, n, unit]) => sum + Number(n) * ({ h: 3600, m: 60 }[unit] ?? 1), 0);

async function meet(video: (typeof page.videos)[number]) {
  const link = at(video.link);
  const id = link.match(YOUTUBE)?.[1];
  const own = await picture(video.picture);
  const [said, still] = id
    ? await Promise.all([ask(`https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=${id}`), own ? undefined : thumbnail(id)])
    : [];
  if (id && !said) console.warn(`YouTube did not answer about ${link}.`);
  const known = said?.ok ? await said.json().catch(() => ({})) : {};

  let src = '';
  if (own) src = (await getImage({ src: own, width: 800, height: 450, fit: 'cover', format: 'webp', quality: 80 })).src;
  else if (still) src = at(`/videos/${id}.webp`);
  else if (id && !said) src = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

  return {
    id, link, still, src,
    plays: Boolean(id && (!said || said.ok)), // some may only be watched on YouTube itself
    start: seconds(link.match(/[?&](?:t|start)=([\dhms]+)/)?.[1]),
    title: video.title || known.title || '',
    by: video.by || known.author_name || '',
  };
}

let met: Promise<Awaited<ReturnType<typeof meet>>[]> | undefined;
export const videos = () =>
  (met ??= Promise.all(page.videos.filter(({ link }) => link).map(meet)).then((all) => all.filter(({ id }, i) => !id || all.findIndex((other) => other.id === id) === i)));
