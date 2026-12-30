// Netlify runs this before and after it builds the site. It decides whether a save goes live now, or together with
// a later one, and keeps count of the updates. The numbers, and the reason for them, are in netlify.toml.
import { execFileSync } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { setTimeout as sleep } from 'node:timers/promises';

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;
const NOW = 'netlify/now.json'; // saved by "Go live now" in Pages CMS
const SITE = ['src', 'public', 'package.json', 'package-lock.json', 'astro.config.mjs', 'tsconfig.json', 'netlify.toml'];
const { BRANCH, CACHED_COMMIT_REF, COMMIT_REF, CONTEXT, REPOSITORY_URL, URL: address } = process.env;

const date = (time) => new Date(time).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });

// Git's answer, or undefined if it has none.
function git(...words) {
  try {
    const env = { ...process.env, GIT_TERMINAL_PROMPT: '0' };
    return execFileSync('git', words, { encoding: 'utf8', env, timeout: 20000, stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return undefined;
  }
}

// When the site was updated in the last 30 days, oldest first. The site itself has the list, at /updates.txt.
async function updates() {
  try {
    const answer = await fetch(`${address}/updates.txt`, { signal: AbortSignal.timeout(20000) });
    const lines = answer.ok ? (await answer.text()).split('\n') : [];
    return lines.map((line) => Date.parse(line)).filter((time) => time > Date.now() - 30 * DAY);
  } catch {
    return [];
  }
}

export async function onPreBuild({ inputs: { quiet, quick, spread, most }, utils: { build } }) {
  if (CONTEXT !== 'production') return;
  // These two are the same for the very first update, and after "Clear cache and deploy site" on Netlify.
  if (!CACHED_COMMIT_REF || CACHED_COMMIT_REF === COMMIT_REF) return;

  const changed = git('diff', '--name-only', CACHED_COMMIT_REF, COMMIT_REF, '--', ...SITE, NOW);
  if (changed === '') build.cancelBuild('Nothing on the site has changed.');
  const now = changed?.split('\n').includes(NOW);

  const times = await updates();
  if (times.length >= most) {
    const free = times.at(-most) + 30 * DAY;
    build.cancelBuild(`All ${most} updates of these 30 days are used up. This goes live with the first save after ${date(free)}.`);
  }
  if (!now && times.length >= quick && times.at(-1) + spread * DAY > Date.now()) {
    const next = times.at(-1) + spread * DAY;
    build.cancelBuild(`There were ${times.length} updates in 30 days. This goes live with the first save after ${date(next)}, or with "Go live now" in Pages CMS.`);
  }

  const saved = Number(git('log', '-1', '--format=%ct')) * 1000;
  while (true) {
    const newest = git('ls-remote', REPOSITORY_URL, `refs/heads/${BRANCH}`)?.split('\t')[0];
    if (newest && newest !== COMMIT_REF) build.cancelBuild('There is a newer save. This one goes live together with it.');
    const left = saved + quiet * MINUTE - Date.now();
    if (now || !(left > 0)) return;
    console.log(`Waiting for more saves, for ${Math.ceil(left / 1000)} seconds.`);
    await sleep(Math.min(left, MINUTE / 4));
  }
}

export async function onPostBuild({ constants: { PUBLISH_DIR }, inputs: { most }, utils: { status } }) {
  if (CONTEXT !== 'production') return;
  const times = [...(await updates()), Date.now()];
  await writeFile(`${PUBLISH_DIR}/updates.txt`, times.map((time) => `${new Date(time).toISOString()}\n`).join(''));
  status.show({ summary: `Update ${times.length} of ${most} in 30 days.` });
}
