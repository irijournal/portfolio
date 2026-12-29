// The cutting table. Shows a photo, lets you tap the thing or draw around it, and hands back a sticker.
import { makeSticker, maskFromLine, openPhoto, ownMask, shrink } from './cut.js';

const table = document.querySelector('.table');
const hint = table.querySelector('.hint');
const frame = table.querySelector('.photo');
const pencil = frame.querySelector('svg');
const line = pencil.querySelector('path');
const stick = table.querySelector('[value=stick]');

const HOW = 'Tap the thing, or draw around it.';
const BY_HAND = 'Draw around the thing with your finger.';

let scissors = null; // fetched once, then shared by every photo
let fetched = 0;
let heard = () => {}; // who wants to know about the download
function fetchScissors() {
  scissors ??= import('./scissors.js')
    .then(({ getScissors }) => getScissors((share) => { fetched = share; heard(); }))
    .catch((error) => { scissors = null; fetched = 0; heard = () => {}; throw error; });
  return scissors;
}

const paint = () => new Promise((done) => requestAnimationFrame(() => setTimeout(done)));

// Gives back a canvas, or null if you changed your mind. Throws if the file isn't a picture.
export async function cutOut(file) {
  const photo = await openPhoto(file);
  const small = shrink(photo, 640);
  let result = null;
  let turn = 0; // goes up with every tap or line, so a slow answer can't overwrite a newer one
  let here = true;

  frame.style.setProperty('--ratio', photo.width / photo.height);
  frame.style.aspectRatio = `${photo.width} / ${photo.height}`;
  frame.replaceChildren(photo, pencil);
  photo.className = 'whole';

  const clear = () => {
    result?.sticker.remove();
    result = null;
    frame.classList.remove('cut');
    stick.disabled = true;
  };
  const lift = (mask) => {
    clear();
    result = mask && makeSticker(photo, mask);
    if (!result) return false;
    const { sticker, from } = result;
    sticker.className = 'piece';
    Object.assign(sticker.style, { left: `${from.x * 100}%`, top: `${from.y * 100}%`, width: `${from.w * 100}%`, height: `${from.h * 100}%` });
    pencil.before(sticker);
    frame.classList.add('cut');
    stick.disabled = false;
    return true;
  };

  async function tap(point) {
    const mine = ++turn;
    const latest = () => here && mine === turn;
    heard = () => latest() && (hint.textContent = `Fetching the scissors, ${Math.round(fetched * 99)}%. Or draw around the thing.`);
    if (fetched < 1) heard();
    try {
      const cut = await fetchScissors();
      if (!latest()) return;
      hint.textContent = 'Cutting…';
      await paint();
      if (!latest()) return;
      hint.textContent = lift(cut(small, point)) ? `Not quite? ${HOW}` : `Nothing there. ${HOW}`;
    } catch (error) {
      console.warn('The scissors did not load.', error);
      if (latest()) hint.textContent = BY_HAND;
    }
  }

  /* One finger: a short touch is a tap, a longer one is a line. */
  let points = null;
  const at = (event) => {
    const box = frame.getBoundingClientRect();
    const inside = (v) => Math.min(1, Math.max(0, v));
    return { x: inside((event.clientX - box.left) / box.width), y: inside((event.clientY - box.top) / box.height) };
  };
  const reach = () => {
    const xs = points.map((p) => p.x * frame.clientWidth);
    const ys = points.map((p) => p.y * frame.clientHeight);
    return Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  };
  const listening = new AbortController();
  const on = (name, act) => frame.addEventListener(name, act, { signal: listening.signal });
  on('pointerdown', (event) => {
    if (points || event.button) return;
    points = [at(event)];
    frame.setPointerCapture(event.pointerId);
  });
  on('pointermove', (event) => {
    if (!points) return;
    points.push(...(event.getCoalescedEvents?.() ?? [event]).map(at));
    if (reach() < 14) return;
    if (result) clear();
    line.setAttribute('d', points.map(({ x, y }, i) => `${i ? 'L' : 'M'}${(x * 100).toFixed(2)} ${(y * 100).toFixed(2)}`).join(''));
  });
  on('pointerup', () => {
    if (!points) return;
    if (reach() < 14) tap(points[0]);
    else {
      turn++;
      // Drop points that sit on top of each other, so the line comes out smooth.
      const gap = 6 / frame.clientWidth;
      const path = points.reduce((kept, p) => (Math.hypot(p.x - kept.at(-1).x, p.y - kept.at(-1).y) > gap ? [...kept, p] : kept), [points[0]]);
      hint.textContent = lift(maskFromLine(path, small.width, small.height)) ? `Not quite? ${HOW}` : HOW;
    }
    line.removeAttribute('d');
    points = null;
  });
  on('pointercancel', () => {
    line.removeAttribute('d');
    points = null;
  });

  table.returnValue = '';
  stick.disabled = true;
  table.showModal();
  const own = ownMask(photo);
  if (own && lift(own)) hint.textContent = 'It’s cut out already.';
  else tap({ x: 0.5, y: 0.5 }); // most photos have the thing in the middle

  await new Promise((done) => table.addEventListener('close', done, { once: true }));
  here = false;
  listening.abort();
  frame.classList.remove('cut');
  frame.replaceChildren(pencil);
  return table.returnValue === 'stick' && result ? result.sticker : null;
}
