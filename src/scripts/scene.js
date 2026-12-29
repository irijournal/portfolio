import { draw, lerp } from '../lib/crane.js';
import { land } from '../lib/land.js';

const root = document.documentElement;
const scene = document.querySelector('.scene');
const still = matchMedia('(prefers-reduced-motion: reduce)');
const remember = (store, key, value) => { try { store.setItem(key, value); } catch { /* storage is off */ } };
const recall = (store, key) => { try { return store.getItem(key); } catch { return null; } };

/* ---------- Day and night ---------- */

const sun = scene.querySelector('.sun');

function setSky(sky) {
  root.dataset.sky = sky;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', getComputedStyle(root).getPropertyValue('--ground').trim());
  remember(localStorage, 'sky', sky);
}

// The new sky spreads out from the sun like light.
sun.addEventListener('click', () => {
  const flip = () => setSky(root.dataset.sky === 'night' ? 'day' : 'night');
  if (!document.startViewTransition || still.matches) return flip();

  const box = sun.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  root.dataset.flipping = '';
  const change = document.startViewTransition(flip);
  change.ready
    .then(() =>
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] },
        { duration: 800, easing: 'cubic-bezier(.6,0,.3,1)', pseudoElement: '::view-transition-new(root)' },
      ),
    )
    .catch(() => {});
  change.finished.finally(() => delete root.dataset.flipping);
});

/* ---------- The crane ---------- */

const bird = scene.querySelector('.crane');
const parts = Object.fromEntries([...bird.querySelectorAll('[data-part]')].map((el) => [el.dataset.part, el]));

const STRIDE = 46; // px covered by a foot while it is on the ground
const CYCLE = 1.4; // seconds for two steps
const DOWN = 0.62; // share of the cycle a foot spends on the ground

const smooth = (t) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
const glide = (now, to, dt, pace) => to + (now - to) * Math.exp(-dt / pace);

let width, scale;
function measure() {
  width = scene.clientWidth;
  scale = 0.84 * (parseFloat(getComputedStyle(scene).getPropertyValue('--k')) || 1);
}

const c = {
  x: 0, // px from the left edge
  dir: 1, // 1 faces right, -1 faces left
  turn: 1, // eases towards dir, so it turns round instead of flipping
  phase: 0,
  gait: 1, // 0 standing, 1 walking
  bow: 0, // 1 head at the ground
  mode: 'walk',
  time: 0, // seconds in this mode
  until: 5,
  from: 0,
};

function be(mode, until = Infinity) {
  c.mode = mode;
  c.time = 0;
  c.until = until;
}

function foot(phase) {
  const p = phase % 1;
  const half = lerp(8, STRIDE / 2, c.gait);
  if (p < DOWN) return { x: half * (1 - (2 * p) / DOWN), y: 0, fold: 0 };
  const t = (p - DOWN) / (1 - DOWN);
  const lift = Math.sin(Math.PI * t) * c.gait;
  return { x: half * (2 * smooth(t) - 1), y: -20 * lift, fold: lift ** 0.7 };
}

const path = () => 20 + (0.35 - land(Math.min(1, Math.max(0, c.x / width)))) * 7; // height of the path above the bottom edge

function place(pose, lift = 0) {
  const attrs = draw(pose);
  for (const [part, set] of Object.entries(attrs)) for (const [k, v] of Object.entries(set)) parts[part].setAttribute(k, v);
  const k = scale / 0.84;
  bird.style.transform = `translate(${(c.x - 110).toFixed(1)}px, ${(10 - path() * k - lift).toFixed(1)}px) scale(${(c.turn * scale).toFixed(3)}, ${scale})`;
}

function onGround(dt) {
  const walking = c.mode === 'walk';
  c.gait = glide(c.gait, walking && c.bow < 0.1 ? 1 : 0, dt, 0.22);
  c.bow = glide(c.bow, c.mode === 'feed' && c.gait < 0.15 ? 1 : 0, dt, 0.28);
  c.turn = glide(c.turn, c.dir, dt, 0.1);
  if (c.gait > 0.02) {
    c.phase += dt / CYCLE;
    c.x += ((c.dir * STRIDE * scale) / (DOWN * CYCLE)) * c.gait * dt;
  }

  // Off the edge of the page: wait a moment, then stroll back.
  if (walking && (c.dir > 0 ? c.x > width + 90 : c.x < -90)) {
    c.dir = c.turn = -c.dir;
    be('wait', 1.5);
  } else if (c.time > c.until) {
    if (!walking) be('walk', 4 + Math.random() * 6);
    else if (c.x > 60 && c.x < width - 60) {
      const roll = Math.random();
      if (roll < 0.6) be('feed', 2.6 + Math.random() * 2);
      else be('look', 1.6 + Math.random() * 2);
    }
  }

  // Birds hold their head still while the body moves under it, then push it forward.
  const step = (c.phase * 2) % 1;
  const push = (step < DOWN ? lerp(5, -5, step / DOWN) : lerp(-5, 5, smooth((step - DOWN) / (1 - DOWN)))) * c.gait;
  const peck = c.bow > 0.9 ? Math.max(0, Math.sin(c.time * 7)) * 5 : 0;
  const gaze = c.mode === 'look' ? smooth(c.time / 0.4) * smooth((c.until - c.time) / 0.4) : 0;
  const b = c.bow;
  place({
    y: Math.cos(c.phase * Math.PI * 4) * 1.1 * c.gait,
    pitch: 0.42 * b + Math.sin(c.phase * Math.PI * 4) * 0.012 * c.gait,
    head: [lerp(37, 64, b) + 22 * Math.sin(Math.PI * b) + push - gaze * 3, lerp(-96, 38, b) + peck - gaze * 4],
    bill: lerp(0.13, 1.2, b) - gaze * 0.28,
    bow: b,
    near: foot(c.phase),
    far: foot(c.phase + 0.5),
  });
}

const trail = (f, t) => ({ x: lerp(f.x, -76, t), y: lerp(f.y, -82, t), fold: t });

function takeOff() {
  const t = c.time;
  const crouch = Math.sin(Math.min(1, t / 0.3) * Math.PI) * 9;
  const air = Math.max(0, t - 0.24);
  const out = smooth(air / 0.45);
  const lift = (70 * air + 95 * air * air) * scale;
  c.x += c.dir * (60 + 190 * smooth(air / 0.9)) * scale * (air > 0 ? 1 : 0) * c.dt;
  bird.classList.toggle('flying', t > 0.12);
  const flap = Math.cos(t * 15);
  place(
    {
      y: crouch - flap * 4 * out,
      pitch: lerp(0.08, -0.3, smooth(air / 0.3)) + 0.22 * smooth((air - 0.4) / 0.8),
      head: [lerp(37, 88, out), lerp(-96, -44, out)],
      bill: lerp(0.13, -0.12, out),
      reach: out,
      near: trail({ x: 8, y: 0 }, out),
      far: trail({ x: -7, y: 0 }, smooth((air - 0.06) / 0.45)),
      wing: smooth((t - 0.1) / 0.16),
      flap: lerp(-0.75, 1, (flap + 1) / 2),
    },
    lift,
  );
  if (bird.getBoundingClientRect().bottom < -60 || c.x < -260 || c.x > width + 260 || t > 6) {
    c.dir = c.turn = Math.random() < 0.5 ? 1 : -1;
    bird.style.visibility = 'hidden';
    be('away', 2.4);
  }
}

// It always comes back.
function touchDown() {
  const GLIDE = 1.9;
  const u = Math.min(1, c.time / GLIDE);
  const near = smooth((u - 0.45) / 0.5); // how close to touching down
  const goal = c.dir > 0 ? width * 0.24 : width * 0.62;
  c.x = lerp(c.from, goal, 1 - (1 - u) ** 1.7);
  const lift = 260 * scale * (1 - u) ** 1.7;
  const settle = Math.max(0, c.time - GLIDE);
  const flap = u < 0.4 ? 0.55 + 0.1 * Math.sin(c.time * 4) : lerp(0.55, 0.45 + 0.55 * Math.cos(c.time * 20), near);
  const wing = 1 - smooth(settle / 0.3);
  bird.classList.toggle('flying', wing > 0.3);
  place(
    {
      y: Math.sin(Math.min(1, settle / 0.45) * Math.PI) * 7,
      pitch: lerp(0.02, -0.38, Math.sin(near * Math.PI) * 0.8),
      head: [lerp(88, 37, near), lerp(-36, -96, near)],
      bill: 0.13,
      reach: 1 - near,
      near: trail({ x: 8, y: 0 }, 1 - near),
      far: trail({ x: -7, y: 0 }, 1 - smooth((u - 0.52) / 0.48)),
      wing,
      flap,
    },
    lift,
  );
  if (settle > 0.5) {
    c.gait = c.bow = 0;
    c.phase = 0.2;
    be('look', 1.8);
  }
}

function frame(dt) {
  c.time += dt;
  c.dt = dt;
  if (c.mode === 'fly') takeOff();
  else if (c.mode === 'land') touchDown();
  else if (c.mode === 'away') {
    if (c.time > c.until) {
      c.from = c.dir > 0 ? -170 : width + 170;
      bird.style.visibility = '';
      be('land');
    }
  } else onGround(dt);
}

let last = 0;
let running = false;
let seen = true;
function tick(now) {
  if (!running) return;
  frame(Math.min(0.05, (now - last) / 1000 || 0));
  last = now;
  requestAnimationFrame(tick);
}
function update() {
  const go = !still.matches && !document.hidden && (seen || c.mode === 'fly');
  if (go && !running) { running = true; last = performance.now(); requestAnimationFrame(tick); }
  if (!go) running = false;
}

measure();
const saved = JSON.parse(recall(sessionStorage, 'crane') || 'null');
c.x = (saved?.at ?? 0.3) * width;
c.dir = c.turn = saved?.dir ?? 1;

addEventListener('resize', () => { const share = c.x / width; measure(); c.x = share * width; });
addEventListener('pagehide', () => remember(sessionStorage, 'crane', JSON.stringify({ at: Math.min(0.9, Math.max(0.1, c.x / width)), dir: c.dir })));
document.addEventListener('visibilitychange', update);
still.addEventListener('change', update);
new IntersectionObserver(([e]) => { seen = e.isIntersecting; update(); }).observe(scene);

bird.querySelector('.touch').addEventListener('click', () => {
  if (still.matches || ['fly', 'land', 'away'].includes(c.mode)) return;
  c.turn = c.dir;
  be('fly');
});

update();

// For testing: lets a script step the crane to an exact moment.
if (import.meta.env.DEV) Object.assign(window, { crane: { c, be, frame } });
