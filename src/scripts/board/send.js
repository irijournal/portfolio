// Makes one picture of the whole board, and sends it on. Nothing leaves this device before Send is pressed.
import { canvas } from './cut.js';

const WIDE = 1200;
const TALL = 1500;

export async function takePicture(things, elements, sheet) {
  await Promise.all([...sheet.querySelectorAll('img')].map((img) => img.decode().catch(() => {})));
  const c = canvas(WIDE, TALL);
  const ctx = c.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = getComputedStyle(sheet).backgroundColor;
  ctx.fillRect(0, 0, WIDE, TALL);

  for (const thing of things) {
    const el = elements.get(thing.id);
    ctx.save();
    ctx.translate((thing.x / 1000) * WIDE, (thing.y / 1250) * TALL);
    ctx.rotate((thing.turn * Math.PI) / 180);
    if (thing.words) drawWords(ctx, el, WIDE / sheet.clientWidth);
    else {
      const img = el.firstElementChild;
      const w = (thing.size / 1000) * WIDE;
      if (img.naturalWidth) ctx.drawImage(img, -w / 2, (-w * thing.ratio) / 2, w, w * thing.ratio);
    }
    ctx.restore();
  }
  return c.toDataURL('image/jpeg', 0.9);
}

// The same strip of paper as on the page, with the lines broken in the same places.
function drawWords(ctx, el, zoom) {
  const style = getComputedStyle(el);
  const em = parseFloat(style.fontSize) * zoom;
  const px = (value) => parseFloat(value) * zoom || 0;
  const left = -px(el.offsetWidth) / 2;
  const top = -px(el.offsetHeight) / 2;

  ctx.shadowColor = 'rgba(16, 44, 92, 0.34)';
  ctx.shadowOffsetY = em * 0.05;
  ctx.shadowBlur = em * 0.14;
  ctx.fillStyle = style.backgroundColor;
  ctx.fillRect(left, top, -left * 2, -top * 2);
  ctx.shadowColor = 'transparent';

  ctx.font = `${style.fontWeight} ${em}px ${style.fontFamily}`;
  ctx.letterSpacing = `${px(style.letterSpacing)}px`;
  ctx.fillStyle = style.color;
  const line = px(style.lineHeight);
  const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = ctx.measureText('x');
  linesOf(el).forEach((text, i) => {
    ctx.fillText(text, left + px(style.paddingLeft), top + px(style.paddingTop) + line * i + (line - up - down) / 2 + up);
  });
}

// Ask the browser where it broke the lines, on a copy that isn't turned.
function linesOf(el) {
  const copy = el.cloneNode(true);
  copy.removeAttribute('id');
  copy.style.rotate = '0deg';
  copy.style.visibility = 'hidden';
  el.after(copy);
  const node = copy.firstChild;
  const range = document.createRange();
  const lines = [];
  let i = 0;
  for (const paragraph of node.data.split('\n')) {
    lines.push('');
    let last = null;
    for (const letter of paragraph) {
      range.setStart(node, i);
      range.setEnd(node, (i += letter.length));
      const box = [...range.getClientRects()].findLast((one) => one.width);
      if (box && last && box.top > last.top + last.height / 2) lines.push('');
      if (box) last = box;
      lines[lines.length - 1] += letter;
    }
    i++; // the line break itself
  }
  copy.remove();
  return lines;
}

export function asFile(picture) {
  const bytes = Uint8Array.from(atob(picture.split(',')[1]), (letter) => letter.charCodeAt(0));
  return new File([bytes], 'board.jpg', { type: 'image/jpeg' });
}

// Opens the phone's share menu, or saves the picture where there is none. Answers false if it was closed again.
export async function share(file) {
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return true;
    } catch (error) {
      if (error.name === 'AbortError') return false;
      console.warn(error);
    }
  }
  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: file.name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
  return true;
}

// Hands the picture to FormSubmit, which emails it on. Answers whether it was taken.
// This is its address for ordinary forms: the one for scripts (/ajax/) quietly leaves files out of the email.
export async function post(to, picture, from, signal) {
  const here = location.origin + location.pathname; // FormSubmit comes back here once it has taken the letter
  const letter = new FormData();
  letter.append('_next', here);
  letter.append('_captcha', 'false');
  letter.append('_subject', `${from || 'Someone'} made something on your board`);
  letter.append('name', from || 'Someone');
  letter.append('attachment', asFile(picture));
  try {
    const response = await fetch(to, { method: 'POST', body: letter, signal });
    return response.ok && response.url === here;
  } catch (error) {
    console.warn(error);
    return false;
  }
}
