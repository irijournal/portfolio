// The board: stickers and words that can be dragged, turned, resized and removed.
import { canvas, shrink } from './cut.js';
import { asFile, post, share, takePicture } from './send.js';
import { forget, load, save } from './store.js';
import { cutOut } from './table.js';
import { buttons, messages } from './text.js';

// The board's own units. It is always 4 by 5, so it looks the same on every screen.
const W = 1000;
const H = 1250;

const board = document.querySelector('.board');
const sheet = board.querySelector('.sheet');
const bin = board.querySelector('.bin');
const grip = board.querySelector('.grip');
const note = document.querySelector('.note');
const site = JSON.parse(document.querySelector('#site-board').textContent); // what everyone sees

let things = structuredClone(site.things); // from the bottom of the pile to the top
let picked = null;
let mine = false; // true once something has changed on this device
let owner = false; // the owner opens /board/#me once, and can then save the board for everyone
try {
  if (location.hash === '#me') localStorage.setItem('me', 'yes');
  owner = Boolean(localStorage.getItem('me'));
} catch { /* storage is off */ }

/* ---------- Drawing ---------- */

const elements = new Map();

function make(thing) {
  let el = document.getElementById(`thing-${thing.id}`); // the page may have come with it
  if (!el) {
    el = document.createElement('div');
    el.id = `thing-${thing.id}`;
    el.className = 'thing';
    if (thing.words) {
      el.classList.add('words', thing.paper);
      el.textContent = thing.words;
    } else {
      const img = new Image();
      img.src = thing.src;
      img.alt = '';
      img.draggable = false;
      el.append(img);
    }
    sheet.append(el);
  }
  el.tabIndex = 0;
  el.setAttribute('role', 'button');
  el.setAttribute('aria-label', thing.words ?? `Sticker${thing.alt ? `: ${thing.alt}` : ''}`);
  el.setAttribute('aria-describedby', 'keys');
  elements.set(thing.id, el);
  return el;
}

function place(thing) {
  const { style } = elements.get(thing.id);
  style.left = `${(thing.x / W) * 100}%`;
  style.top = `${(thing.y / H) * 100}%`;
  style.rotate = `${thing.turn}deg`;
  if (thing.words) style.fontSize = `${(thing.size / W) * 100}cqw`;
  else style.width = `${(thing.size / W) * 100}%`;
  if (thing === picked) placeTools();
}

function lay() {
  const here = new Set(things.map((thing) => thing.id));
  for (const [id, el] of elements) {
    if (here.has(id)) continue;
    el.remove();
    elements.delete(id);
  }
  things.forEach((thing, i) => {
    (elements.get(thing.id) ?? make(thing)).style.zIndex = i + 1;
    place(thing);
  });
}

// The two buttons sit on the corners of the picked thing, but never leave the board.
function placeTools() {
  if (!picked) return;
  const el = elements.get(picked.id);
  const { clientWidth: width, clientHeight: height } = sheet;
  const a = (picked.turn * Math.PI) / 180;
  const put = (tool, sx, sy) => {
    const x = (el.offsetWidth / 2) * sx;
    const y = (el.offsetHeight / 2) * sy;
    const left = (picked.x / W) * width + x * Math.cos(a) - y * Math.sin(a);
    const top = (picked.y / H) * height + x * Math.sin(a) + y * Math.cos(a);
    tool.style.left = `${Math.min(width - 16, Math.max(16, left))}px`;
    tool.style.top = `${Math.min(height - 16, Math.max(16, top))}px`;
  };
  put(bin, -1, -1);
  put(grip, 1, 1);
}
new ResizeObserver(placeTools).observe(sheet);

function pick(thing) {
  if (thing && thing !== things.at(-1)) {
    things = [...things.filter((other) => other !== thing), thing]; // comes to the top
    things.forEach((other, i) => (elements.get(other.id).style.zIndex = i + 1));
  }
  picked = thing;
  board.classList.toggle('picking', Boolean(thing));
  bin.hidden = grip.hidden = !thing;
  placeTools();
  if (!quiet) rest();
}

/* ---------- Remembering ---------- */

// Every change is saved straight away. If changes come faster than that, the last one wins.
let saving = false;
let again = false;
async function keep() {
  mine = true;
  sendIt.hidden = false;
  again = true;
  if (saving) return;
  saving = true;
  while (again && mine) {
    again = false;
    try {
      await save({ version: site.version, things });
    } catch {
      tell(messages.forgets);
    }
  }
  saving = false;
}

/* ---------- The line under the board ---------- */

let quiet; // set while a short message is showing
function tell(text, label, act) {
  clearTimeout(quiet);
  quiet = null;
  note.replaceChildren(text);
  if (!label) return;
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.addEventListener('click', act);
  note.append(' ', button);
}
function rest() {
  if (picked?.src && owner) tell(picked.alt ?? '', picked.alt ? 'Change what it says' : 'Say what this is', () => write(picked));
  else if (picked?.alt) tell(picked.alt); // some stickers can say what they are
  else tell(messages.calm, mine && buttons.startOver, startOver);
}
function tellForNow(...what) {
  tell(...what);
  quiet = setTimeout(rest, 10_000);
}

function startOver() {
  const before = things;
  things = structuredClone(site.things);
  mine = false;
  sendIt.hidden = true;
  forget().catch(() => {});
  pick(null);
  lay();
  tellForNow(messages.back, buttons.undo, () => {
    things = before;
    lay();
    keep();
    rest();
  });
}

function remove(thing) {
  const spot = things.indexOf(thing);
  pick(null);
  things = things.filter((other) => other !== thing);
  lay();
  keep();
  tellForNow(messages.removed, buttons.undo, () => {
    things.splice(spot, 0, thing);
    lay();
    keep();
    rest();
  });
}

/* ---------- Adding ---------- */

const about = (middle, spread) => middle + (Math.random() - 0.5) * 2 * spread;

function add(thing) {
  const fresh = { id: Math.random().toString(36).slice(2, 10), x: about(500, 130), y: about(600, 170), turn: about(0, 8), ...thing };
  things.push(fresh);
  lay();
  pick(fresh);
  keep();
  rest();
  const el = elements.get(fresh.id);
  el.classList.add('landing');
  el.addEventListener('animationend', () => el.classList.remove('landing'), { once: true });
  board.scrollIntoView({ block: 'nearest' });
}

async function addPhoto(file) {
  try {
    const sticker = await cutOut(file);
    if (!sticker) return;
    const ratio = sticker.height / sticker.width;
    add({ src: sticker.toDataURL('image/webp', 0.9), ratio, size: 420 / Math.max(1, ratio) }); // Safari writes PNG instead
  } catch (error) {
    console.warn(error);
    tellForNow(messages.notPicture);
  }
}

const photo = document.querySelector('#photo');
photo.addEventListener('change', () => {
  const [file] = photo.files;
  if (file) addPhoto(file);
  photo.value = '';
});
const pictureIn = (data) => [...data.files].find((file) => file.type.startsWith('image/'));
const busy = () => document.querySelector('dialog[open]');
addEventListener('paste', (event) => {
  const file = pictureIn(event.clipboardData);
  if (file && !busy()) addPhoto(file);
});
board.addEventListener('dragover', (event) => event.preventDefault());
board.addEventListener('drop', (event) => {
  event.preventDefault();
  const file = pictureIn(event.dataTransfer);
  if (file && !busy()) addPhoto(file);
});

const say = document.querySelector('.say');
const text = say.querySelector('textarea');
let describing = null; // the sticker the words are about, or nothing when they go on the board themselves
function write(thing) {
  describing = thing;
  text.value = thing?.alt ?? '';
  say.returnValue = '';
  say.showModal();
}
document.querySelector('.add-words').addEventListener('click', () => write(null));
say.addEventListener('close', () => {
  const words = text.value.trim();
  if (say.returnValue !== 'stick') return;
  if (describing) {
    describing.alt = words;
    make(describing);
    keep();
    rest();
    return;
  }
  if (!words) return;
  const last = things.findLast((thing) => thing.words);
  add({ words, paper: last?.paper === 'herb' ? 'white' : 'herb', size: 80 });
});

/* ---------- Moving ---------- */

const between = (v, low, high) => Math.min(high, Math.max(low, v));
const spot = (event) => {
  const box = sheet.getBoundingClientRect();
  return { x: ((event.clientX - box.left) / box.width) * W, y: ((event.clientY - box.top) / box.height) * H };
};
function resize(thing, size) {
  const [least, most] = thing.words ? [32, 260] : [80 / Math.max(1, thing.ratio), 1200 / Math.max(1, thing.ratio)];
  thing.size = between(size, least, most);
}
function move(thing, x, y) {
  thing.x = between(x, 0, W);
  thing.y = between(y, 0, H);
}
const angle = (from, to) => (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;
const far = (from, to) => Math.hypot(to.x - from.x, to.y - from.y);

// Stickers have see-through corners. Give the finger the one it can see, not the corner of the one above it.
const solid = new Map();
function covers(thing, at) {
  if (thing.words) return true;
  if (!solid.has(thing.id)) {
    const img = elements.get(thing.id).firstElementChild;
    if (!img.naturalWidth) return true;
    const small = shrink(img, 64);
    solid.set(thing.id, small.getContext('2d').getImageData(0, 0, small.width, small.height));
  }
  const { data, width, height } = solid.get(thing.id);
  const a = (-thing.turn * Math.PI) / 180;
  const dx = at.x - thing.x;
  const dy = at.y - thing.y;
  const x = Math.round(((dx * Math.cos(a) - dy * Math.sin(a)) / thing.size + 0.5) * width);
  const y = Math.round(((dx * Math.sin(a) + dy * Math.cos(a)) / (thing.size * thing.ratio) + 0.5) * height);
  for (let j = Math.max(0, y - 2); j <= Math.min(height - 1, y + 2); j++) {
    for (let i = Math.max(0, x - 2); i <= Math.min(width - 1, x + 2); i++) if (data[(j * width + i) * 4 + 3] > 120) return true;
  }
  return false;
}
function under(event) {
  const at = spot(event);
  const pile = document
    .elementsFromPoint(event.clientX, event.clientY)
    .map((el) => things.find((thing) => elements.get(thing.id) === el))
    .filter(Boolean);
  return pile.find((thing) => covers(thing, at)) ?? pile[0];
}
sheet.addEventListener('mousedown', (event) => event.preventDefault()); // pick() decides what gets the focus

// One finger drags. Two fingers resize and turn whatever is picked.
const fingers = new Map();
let start = null;
sheet.addEventListener('pointerdown', (event) => {
  if (event.button || fingers.size > 1) return;
  const now = spot(event);
  if (!fingers.size) {
    const thing = under(event);
    if (!thing && !picked) return;
    start = { ...now, thing, moved: false };
    if (thing) {
      pick(thing);
      elements.get(thing.id).focus({ preventScroll: true });
    }
  }
  fingers.set(event.pointerId, now);
  sheet.setPointerCapture(event.pointerId);
});
sheet.addEventListener('pointermove', (event) => {
  const was = fingers.get(event.pointerId);
  if (!was || !picked) return;
  const now = spot(event);
  if (!start.moved && far(start, now) * (sheet.clientWidth / W) < 4) return; // still just a tap
  start.moved = true;
  fingers.set(event.pointerId, now);
  if (fingers.size === 1) {
    if (start.thing) move(picked, picked.x + now.x - was.x, picked.y + now.y - was.y);
  } else {
    const [other] = [...fingers].filter(([id]) => id !== event.pointerId).map(([, at]) => at);
    const grow = far(other, now) / Math.max(1, far(other, was));
    const turn = angle(other, now) - angle(other, was);
    const size = picked.size;
    resize(picked, size * grow);
    const k = picked.size / size;
    const a = (turn * Math.PI) / 180;
    const dx = (picked.x - other.x) * k;
    const dy = (picked.y - other.y) * k;
    move(picked, other.x + dx * Math.cos(a) - dy * Math.sin(a), other.y + dx * Math.sin(a) + dy * Math.cos(a));
    picked.turn += turn;
  }
  place(picked);
});
function lift(event) {
  if (!fingers.delete(event.pointerId) || fingers.size) return;
  if (start.moved) {
    keep();
    rest();
  } else if (!start.thing) pick(null);
}
sheet.addEventListener('pointerup', lift);
sheet.addEventListener('pointercancel', lift);
document.addEventListener('pointerdown', (event) => {
  if (picked && !event.target.closest('.board, .adding')) pick(null);
});

// The corner handle does the same for one finger or a mouse.
grip.addEventListener('pointerdown', (event) => {
  grip.setPointerCapture(event.pointerId);
  const from = spot(event);
  const { size, turn } = picked;
  const turnHandle = (e) => {
    const now = spot(e);
    resize(picked, (size * far(picked, now)) / Math.max(20, far(picked, from)));
    picked.turn = turn + angle(picked, now) - angle(picked, from);
    place(picked);
  };
  const done = () => {
    grip.removeEventListener('pointermove', turnHandle);
    keep();
    rest();
  };
  grip.addEventListener('pointermove', turnHandle);
  grip.addEventListener('lostpointercapture', done, { once: true });
});
bin.addEventListener('click', () => picked && remove(picked));

sheet.addEventListener('focusin', (event) => {
  const thing = things.find((one) => elements.get(one.id) === event.target);
  if (thing && thing !== picked) pick(thing);
});
board.addEventListener('keydown', (event) => {
  if (!picked || event.metaKey || event.ctrlKey || event.altKey) return;
  const step = event.shiftKey ? 60 : 12;
  const thing = picked;
  const act = {
    ArrowLeft: () => move(thing, thing.x - step, thing.y),
    ArrowRight: () => move(thing, thing.x + step, thing.y),
    ArrowUp: () => move(thing, thing.x, thing.y - step),
    ArrowDown: () => move(thing, thing.x, thing.y + step),
    '+': () => resize(thing, thing.size * 1.06),
    '=': () => resize(thing, thing.size * 1.06),
    '-': () => resize(thing, thing.size / 1.06),
    '[': () => (thing.turn -= 4),
    ']': () => (thing.turn += 4),
  }[event.key];
  if (act) {
    act();
    place(thing);
    keep();
  } else if (event.key === 'Delete' || event.key === 'Backspace') {
    remove(thing);
    note.querySelector('button')?.focus();
  } else if (event.key === 'Escape') pick(null);
  else return;
  event.preventDefault();
});

/* ---------- Sending: one picture of the whole board ---------- */

// It goes to the owner by email, if there is a mailbox (see README.md). If not, the phone's own
// share menu opens (Mail, WhatsApp, Save), or the picture is saved.
const sendIt = document.querySelector('.send-it');
const sending = document.querySelector('.send');
const picture = sending.querySelector('img');
const what = sending.querySelector('p');
const from = sending.querySelector('input');
const [go, stop] = sending.querySelectorAll('button');
const hello = what.textContent;
const { to } = sending.dataset;
let leaving = null; // set while a picture is on its way
if (!to && !navigator.canShare?.({ files: [asFile('data:image/jpeg;base64,')] })) go.textContent = buttons.save;

sendIt.addEventListener('click', async () => {
  pick(null);
  what.textContent = hello;
  picture.src = await takePicture(things, elements, sheet);
  sending.showModal();
});
stop.addEventListener('click', () => sending.close());
sending.addEventListener('close', () => leaving?.abort());
sending.querySelector('form').addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!to) {
    if (await share(asFile(picture.src))) sending.close();
    return;
  }
  leaving = new AbortController();
  const slow = setTimeout(() => (what.textContent = messages.wait), 4000);
  const late = setTimeout(() => leaving.abort(), 180_000);
  go.disabled = true;
  go.textContent = messages.sending;
  const sent = await post(to, picture.src, from.value.trim(), leaving.signal);
  clearTimeout(slow);
  clearTimeout(late);
  leaving = null;
  go.disabled = false;
  go.textContent = buttons.send;

  if (sent) {
    sendIt.hidden = true; // until something changes again
    sending.close();
    tellForNow(messages.sent);
  } else if (!sending.open) tellForNow(messages.stopped);
  else what.textContent = messages.failed;
});

/* ---------- Publishing: only for the owner ---------- */

document.querySelector('.publish').hidden = !owner;

async function pack({ site: _, ...thing }) {
  if (thing.words) return thing;
  if (!thing.src.startsWith('data:image/png')) {
    if (thing.src.startsWith('data:')) return thing;
    const blob = await (await fetch(thing.src)).blob();
    const src = await new Promise((done) => {
      const reader = new FileReader();
      reader.onload = () => done(reader.result);
      reader.readAsDataURL(blob);
    });
    return { ...thing, src };
  }
  // Safari can only write PNG, which is heavy for photos. Send the colours as JPEG and the outline apart.
  const img = new Image();
  img.src = thing.src;
  await img.decode();
  const c = canvas(img.naturalWidth, img.naturalHeight);
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillRect(0, 0, c.width, c.height);
  const mask = c.toDataURL('image/png');
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = 'rgb(16, 44, 92)'; // the shadow's colour, so its edge stays clean
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(img, 0, 0);
  return { ...thing, src: c.toDataURL('image/jpeg', 0.88), mask };
}
document.querySelector('.publish').addEventListener('click', async () => {
  const file = new Blob([JSON.stringify({ things: await Promise.all(things.map(pack)) })], { type: 'application/json' });
  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: 'board.json' });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
  tell('Saved as board.json. In Pages CMS, open Board, and choose this file under Stickers.');
});

/* ---------- Start ---------- */

const saved = await load().catch(() => null);
if (saved) {
  mine = true;
  sendIt.hidden = false;
  if (saved.version === site.version) things = saved.things;
  else {
    // The published board has changed since. Take the new one, and put this device's own additions back on top.
    const published = new Set(site.things.map((thing) => thing.id));
    things.push(...saved.things.filter((thing) => !thing.site && !published.has(thing.id)));
  }
}
// The page comes with everyone's stickers. Take off the ones that were removed on this device.
for (const el of sheet.querySelectorAll('.thing')) if (!things.some((thing) => el.id === `thing-${thing.id}`)) el.remove();
lay();
rest();
board.classList.add('ready');
