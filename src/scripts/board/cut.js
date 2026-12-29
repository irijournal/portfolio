// From a photo to a sticker with a white edge. This is plain canvas work: the photo never leaves the page.
// A "mask" here is any canvas whose see-through parts are the parts to throw away.

export function canvas(width, height) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(width));
  c.height = Math.max(1, Math.round(height));
  return c;
}

export function shrink(source, longest) {
  const width = source.naturalWidth || source.width;
  const height = source.naturalHeight || source.height;
  const k = Math.min(1, longest / Math.max(width, height));
  const c = canvas(width * k, height * k);
  const ctx = c.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, c.width, c.height);
  return c;
}

export async function openPhoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return shrink(img, 1600);
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Some pictures are cut out already, like the ones an iPhone lifts out of a photo.
export function ownMask(photo) {
  const small = shrink(photo, 640);
  const { data } = small.getContext('2d').getImageData(0, 0, small.width, small.height);
  let clear = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i] < 20) clear++;
  return clear > (data.length / 4) * 0.04 ? small : null;
}

// Label the connected patches of 1s in a grid.
function patches(grid, w, h) {
  const label = new Int32Array(w * h);
  const area = [0];
  const edge = [false];
  const stack = [];
  for (let start = 0; start < grid.length; start++) {
    if (!grid[start] || label[start]) continue;
    const id = area.length;
    area.push(0);
    edge.push(false);
    label[start] = id;
    stack.push(start);
    while (stack.length) {
      const i = stack.pop();
      const x = i % w;
      area[id]++;
      if (x === 0 || x === w - 1 || i < w || i >= w * (h - 1)) edge[id] = true;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
        if (j >= 0 && j < grid.length && grid[j] && !label[j]) {
          label[j] = id;
          stack.push(j);
        }
      }
    }
  }
  return { label, area, edge };
}

// The model gives a number from 0 to 1 for each pixel: how sure it is that this belongs to the thing.
// Keep the piece that was touched and anything nearly as big, drop the crumbs, fill the pinholes, smooth the edge.
export function maskFromModel(sure, w, h, touch) {
  const grid = new Uint8Array(w * h);
  for (let i = 0; i < grid.length; i++) grid[i] = sure[i] > 0.5 ? 1 : 0;
  const solid = patches(grid, w, h);
  const largest = Math.max(0, ...solid.area);
  if (largest < w * h * 0.002) return null;

  // A small patch under the finger next to a much bigger one means the tap just missed the thing.
  let under = solid.label[Math.min(h - 1, Math.floor(touch.y * h)) * w + Math.min(w - 1, Math.floor(touch.x * w))];
  if (solid.area[under] < largest * 0.2) under = solid.area.indexOf(largest);
  const main = solid.area[under];
  for (let i = 0; i < grid.length; i++) {
    const id = solid.label[i];
    grid[i] = id === under || solid.area[id] > main * 0.3 ? 0 : 1; // now 1 is background
  }
  const holes = patches(grid, w, h);
  let alpha = new Float32Array(w * h);
  for (let i = 0; i < grid.length; i++) {
    const id = holes.label[i];
    alpha[i] = !id || (!holes.edge[id] && holes.area[id] < main * 0.03) ? 1 : 0;
  }

  const r = Math.max(1, Math.round(Math.max(w, h) / 320));
  alpha = blur(blur(alpha, w, h, r), w, h, r);
  const c = canvas(w, h);
  const ctx = c.getContext('2d');
  const image = ctx.createImageData(w, h);
  for (let i = 0; i < alpha.length; i++) image.data[i * 4 + 3] = Math.min(255, Math.max(0, (alpha[i] - 0.28) * 2.3 * 255));
  ctx.putImageData(image, 0, 0);
  return c;
}

function blur(from, w, h, r) {
  const pass = (src, steps, lines, step, line) => {
    const out = new Float32Array(src.length);
    for (let l = 0; l < lines; l++) {
      const at = (s) => src[l * line + Math.min(steps - 1, Math.max(0, s)) * step];
      let sum = 0;
      for (let s = -r; s <= r; s++) sum += at(s);
      for (let s = 0; s < steps; s++) {
        out[l * line + s * step] = sum / (2 * r + 1);
        sum += at(s + r + 1) - at(s - r);
      }
    }
    return out;
  };
  return pass(pass(from, w, h, 1, w), h, w, w, 1);
}

// Cut by hand: the line that was drawn, closed and smoothed. Points run from 0 to 1 across the photo.
export function maskFromLine(points, w, h) {
  const c = canvas(w, h);
  const ctx = c.getContext('2d');
  const at = (i) => points[(i + points.length) % points.length];
  const half = (i) => [((at(i).x + at(i + 1).x) / 2) * w, ((at(i).y + at(i + 1).y) / 2) * h];
  ctx.beginPath();
  ctx.moveTo(...half(-1));
  for (let i = 0; i < points.length; i++) ctx.quadraticCurveTo(at(i).x * w, at(i).y * h, ...half(i));
  ctx.fill();
  return c;
}

function bounds(mask) {
  const { width: w, height: h } = mask;
  const { data } = mask.getContext('2d').getImageData(0, 0, w, h);
  let left = w, right = -1, top = h, bottom = -1;
  for (let y = 0, i = 3; y < h; y++) {
    for (let x = 0; x < w; x++, i += 4) {
      if (data[i] < 100) continue;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
    }
  }
  return right < left ? null : { x: left, y: top, w: right - left + 1, h: bottom - top + 1 };
}

// Returns the sticker, and where it was in the photo (from 0 to 1), so it can seem to peel off.
export function makeSticker(photo, mask, longest = 480) {
  const box = bounds(mask);
  if (!box || box.w * box.h < mask.width * mask.height * 0.0015) return null;
  const size = Math.max(box.w, box.h);
  const k = Math.min(longest / size, Math.max(photo.width / mask.width, 260 / size));
  const w = box.w * k;
  const h = box.h * k;
  const edge = 3 + Math.max(w, h) * 0.02;
  const pad = Math.ceil(edge + 12);
  const zoom = photo.width / mask.width;
  const layer = () => canvas(w + pad * 2, h + pad * 2);

  const thing = layer();
  let ctx = thing.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(photo, box.x * zoom, box.y * zoom, box.w * zoom, box.h * zoom, pad, pad, w, h);
  ctx.globalCompositeOperation = 'destination-in';
  ctx.drawImage(mask, box.x, box.y, box.w, box.h, pad, pad, w, h);

  const shape = layer();
  ctx = shape.getContext('2d');
  ctx.drawImage(mask, box.x, box.y, box.w, box.h, pad, pad, w, h);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, shape.width, shape.height);

  // The white edge: the same shape, stamped in a circle.
  const paper = layer();
  ctx = paper.getContext('2d');
  for (const [reach, stamps] of [[0, 1], [edge / 2, 16], [edge, 40]]) {
    for (let i = 0; i < stamps; i++) {
      const a = (i / stamps) * Math.PI * 2;
      ctx.drawImage(shape, Math.cos(a) * reach, Math.sin(a) * reach);
    }
  }

  const sticker = layer();
  ctx = sticker.getContext('2d');
  ctx.shadowColor = 'rgba(16, 44, 92, 0.38)';
  ctx.shadowBlur = 9;
  ctx.shadowOffsetY = 3;
  ctx.drawImage(paper, 0, 0);
  ctx.shadowColor = 'transparent';
  ctx.drawImage(thing, 0, 0);

  return {
    sticker,
    from: {
      x: (box.x - pad / k) / mask.width,
      y: (box.y - pad / k) / mask.height,
      w: sticker.width / k / mask.width,
      h: sticker.height / k / mask.height,
    },
  };
}
