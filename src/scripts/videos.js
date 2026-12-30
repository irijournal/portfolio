// A sky of videos without an edge. Drag it, scroll it, or use the arrow keys. The nearest video is the largest.
const field = document.querySelector('.field');
const list = field?.querySelector('ul');
const videos = list ? [...list.children] : [];
const player = document.querySelector('.player');
const still = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- Where everything hangs ---------- */

// Column c, row r. Each column starts half a row lower than the last, like a honeycomb.
let wide, across, down, reach, middle, land;
const spot = (c, r) => ({ x: c * across, y: (r + c / 2) * down });

// Neighbours are different videos, as soon as there are three.
const HOP = Math.max(2, Math.round(videos.length * 0.382));
const which = (c, r) => (((r + c * HOP) % videos.length) + videos.length) % videos.length;

function measure() {
  const free = field.clientHeight - 78 * parseFloat(getComputedStyle(field).getPropertyValue('--k')); // above the meadow
  wide = Math.round(Math.max(170, Math.min(380, field.clientWidth * 0.66, (free - 90) * 1.7)));
  field.style.setProperty('--w', `${wide}px`);
  across = wide * 0.89;
  down = (wide * 9) / 16 + 128;
  reach = down * 1.05;
  middle = { x: field.clientWidth / 2, y: Math.max((wide * 9) / 32 + 30, free / 2 - 42) };
  land = free - 6;
}

/* ---------- Drawing ---------- */

const at = { x: 0, y: 0 }; // the point of the sky that is in the middle of the screen
const goal = { x: 0, y: 0 }; // where it is going
const speed = { x: 0, y: 0 }; // px per second, after a finger lets go
let lag = 0; // seconds it takes to come near the goal
let running = false;
let finger = null;

const tiles = new Map();
const SMALL = 0.58;
const smooth = (t) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };

function hang(c, r) {
  const tile = document.createElement('div');
  tile.className = 'tile';
  tile.append(videos[which(c, r)].firstElementChild.cloneNode(true));
  tile.firstElementChild.tabIndex = -1;
  sky.append(tile);
  return tile;
}

function draw() {
  const above = (wide * 9) / 32;
  const seen = new Set();
  let near = null;
  for (let c = Math.ceil((at.x - middle.x - wide / 2) / across); c * across < at.x - middle.x + field.clientWidth + wide / 2; c++) {
    const top = at.y - middle.y - above - 100; // 100 is for the words under a picture
    for (let r = Math.ceil(top / down - c / 2); (r + c / 2) * down < at.y - middle.y + land + above * SMALL; r++) {
      const key = `${c},${r}`;
      const { x, y } = spot(c, r);
      const far = Math.hypot(x - at.x, y - at.y);
      if (!tiles.has(key)) tiles.set(key, hang(c, r));
      seen.add(key);
      const tile = tiles.get(key);
      const size = 1 - (1 - SMALL) * smooth(far / reach);
      const [left, high] = [middle.x + x - at.x - wide / 2, middle.y + y - at.y - above].map((px) => (running ? px.toFixed(2) : Math.round(px)));
      tile.style.transform = `translate(${left}px, ${high}px) scale(${size.toFixed(4)})`;
      tile.style.setProperty('--near', (1 - 0.36 * smooth(far / reach)).toFixed(3));
      if (!near || far < near.far) near = { far, tile };
    }
  }
  for (const [key, tile] of tiles) {
    tile.classList.toggle('near', tile === near.tile);
    if (!seen.has(key)) { tile.remove(); tiles.delete(key); }
  }
}

/* ---------- Moving ---------- */

let last = 0;
function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  for (const way of ['x', 'y']) {
    goal[way] += speed[way] * dt;
    speed[way] *= Math.exp(-dt / 0.32);
    at[way] += (goal[way] - at[way]) * (lag ? 1 - Math.exp(-dt / lag) : 1);
  }
  if (Math.hypot(speed.x, speed.y) < 8) speed.x = speed.y = 0;
  if (!speed.x && !speed.y && Math.hypot(goal.x - at.x, goal.y - at.y) < 0.2) Object.assign(at, goal);
  running = Boolean(finger || speed.x || speed.y || at.x !== goal.x || at.y !== goal.y);
  draw();
  if (running) requestAnimationFrame(tick);
}
function move(slowness = 0) {
  lag = still.matches ? 0 : slowness;
  if (running) return;
  running = true;
  last = performance.now();
  requestAnimationFrame(tick);
}
const stop = () => { speed.x = speed.y = 0; Object.assign(goal, at); };

let dragged = -1000; // when the last drag ended, because a click comes right after it
field?.addEventListener('pointerdown', (event) => {
  if (finger || event.button) return;
  stop();
  const { clientX: x, clientY: y, timeStamp: time } = event;
  finger = { id: event.pointerId, x, y, trail: [{ x, y, time }], moving: false };
});
field?.addEventListener('pointermove', (event) => {
  if (event.pointerId !== finger?.id) return;
  const { clientX: x, clientY: y, timeStamp: time } = event;
  if (!finger.moving) {
    if (Math.hypot(x - finger.x, y - finger.y) < 6) return; // still a tap
    finger.moving = true;
    field.setPointerCapture(finger.id);
    field.classList.add('held');
  }
  goal.x -= x - finger.x;
  goal.y -= y - finger.y;
  Object.assign(finger, { x, y });
  finger.trail = [...finger.trail, { x, y, time }].slice(-5);
  move();
});
function letGo(event) {
  if (event.pointerId !== finger?.id) return;
  const { trail, moving } = finger;
  finger = null;
  field.classList.remove('held');
  if (!moving) return;
  dragged = event.timeStamp;
  // The last few places the finger was say how fast it went, unless it rested before it let go.
  const first = trail[0];
  if (event.type === 'pointercancel' || still.matches || event.timeStamp - trail.at(-1).time > 100) return;
  const passed = Math.max(16, event.timeStamp - first.time) / 1000;
  speed.x = (first.x - event.clientX) / passed;
  speed.y = (first.y - event.clientY) / passed;
  move();
}
field?.addEventListener('pointerup', letGo);
field?.addEventListener('pointercancel', letGo);
field?.addEventListener('dragstart', (event) => event.preventDefault());

field?.addEventListener('wheel', (event) => {
  if (event.ctrlKey) return; // zooming the page
  event.preventDefault();
  const step = event.deltaMode ? 32 : 1;
  const sideways = event.shiftKey && !event.deltaX;
  goal.x += (sideways ? event.deltaY : event.deltaX) * step;
  goal.y += (sideways ? 0 : event.deltaY) * step;
  speed.x = speed.y = 0;
  move(0.07);
}, { passive: false });

const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
document.addEventListener('keydown', (event) => {
  const way = ARROWS[event.key];
  if (!field || !way || player.open || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.target !== document.body && !field.contains(event.target)) return;
  event.preventDefault();
  speed.x = speed.y = 0;
  goal.x += way[0] * across;
  goal.y += way[1] * down;
  move(0.13);
});

// Tab goes through the list, and the sky brings each video to the middle.
list?.addEventListener('focusin', (event) => {
  if (!event.target.matches(':focus-visible')) return;
  const wanted = videos.indexOf(event.target.closest('li'));
  const here = Math.round(goal.x / across);
  let best = null;
  for (let c = here - 3; c <= here + 3; c++) {
    const row = Math.round(goal.y / down - c / 2);
    for (let r = row - videos.length; r <= row + videos.length; r++) {
      if (which(c, r) !== wanted) continue;
      const place = spot(c, r);
      const far = Math.hypot(place.x - goal.x, place.y - goal.y);
      if (!best || far < best.far) best = { ...place, far };
    }
  }
  speed.x = speed.y = 0;
  Object.assign(goal, { x: best.x, y: best.y });
  field.scrollTo(0, 0);
  move(0.16);
});

/* ---------- Playing ---------- */

const screen = player?.querySelector('.screen');
const YOUTUBE = 'https://www.youtube-nocookie.com'; // YouTube without its cookies

function play(link) {
  const tile = link.closest('.tile') ?? field.querySelector('.near');
  const picture = tile.querySelector('.still');
  const title = link.querySelector('.title').textContent;
  player.querySelector('h2').textContent = title;
  player.querySelector('.soft').textContent = link.querySelector('.by')?.textContent ?? '';
  player.querySelector('a').href = link.href;
  screen.style.backgroundImage = `url("${picture.querySelector('img')?.src ?? ''}")`;

  const frame = document.createElement('iframe');
  const options = { autoplay: 1, playsinline: 1, rel: 0, enablejsapi: 1, origin: location.origin, ...(link.dataset.start && { start: link.dataset.start }) };
  frame.title = title;
  frame.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  frame.src = `${YOUTUBE}/embed/${link.dataset.play}?${new URLSearchParams(options)}`;
  // Phones ignore "autoplay" in the address, but they listen to this.
  frame.addEventListener('load', () => frame.contentWindow?.postMessage('{"event":"command","func":"playVideo","args":[]}', YOUTUBE));
  screen.replaceChildren(frame);

  const from = picture.getBoundingClientRect();
  player.showModal();
  const to = screen.getBoundingClientRect();
  if (still.matches) return;
  screen.animate([{ transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width})` }, { transform: 'none' }], { duration: 340, easing: 'cubic-bezier(.2, .8, .2, 1)' });
  player.querySelector('.below').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 340 });
}
player?.addEventListener('close', () => screen.replaceChildren());
player?.addEventListener('click', (event) => { if (event.target === player) player.close(); });

field?.addEventListener('click', (event) => {
  if (event.timeStamp - dragged < 80) return event.preventDefault();
  const link = event.target.closest('a');
  if (!link?.dataset.play || event.metaKey || event.ctrlKey || event.shiftKey) return;
  event.preventDefault();
  play(link);
});

/* ---------- Start ---------- */

const sky = document.createElement('div');
sky.setAttribute('aria-hidden', 'true');
if (videos.length) {
  field.append(sky);
  measure();
  // It drifts in from the side, so you can see that it moves.
  if (!still.matches) Object.assign(at, { x: across * 0.5, y: down * -0.22 });
  draw();
  move(0.28);
  new ResizeObserver(() => { measure(); draw(); }).observe(field);
}
