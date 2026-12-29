// The ground is an open book: two pages rise out of the gutter and fall away to the edges.

const GUTTER = 0.4; // how far across the screen the pages meet

// u runs 0..1 across the screen. Returns 0 at the crest of a page and 1 at the bottom of the gutter.
export function land(u) {
  const away = Math.abs(u - GUTTER);
  const rise = 1 - Math.exp(-away / 0.045);
  const fall = (away * (u < GUTTER ? 1.15 : 0.62)) ** 1.35;
  return 1 - rise * (1 - fall);
}

const n = (v) => Math.round(v * 10) / 10;

// The top edge of the pages in a 1000 by 100 box, pushed down by `drop` for the sheets underneath.
export function pageEdge(drop = 0, spread = 0) {
  let d = '';
  for (let i = 0; i <= 100; i++) {
    const u = i / 100;
    const y = 6.5 + land(u) * 48 + drop * (1 + spread * Math.abs(u - GUTTER));
    d += `${i ? 'L' : 'M'}${i * 10} ${n(y)}`;
  }
  return d;
}

// The same "random" numbers every time, so the meadow never changes between builds.
export function dice(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

// One strip of grass that repeats every `width` units. Everything grows from y = 100.
export function grass({ seed, width, count, tall, thick, lean = 12 }) {
  const roll = dice(seed);
  let d = '';
  for (let i = 0; i < count; i++) {
    const x = ((i + roll()) * width) / count;
    const h = tall[0] + roll() ** 1.6 * (tall[1] - tall[0]);
    const w = thick[0] + roll() * (thick[1] - thick[0]);
    const l = ((roll() - 0.5) * 2 * lean * h) / tall[1];
    d +=
      `M${n(x - w / 2)} 100Q${n(x - w / 3 + l * 0.15)} ${n(100 - h * 0.6)} ${n(x + l)} ${n(100 - h)}` +
      `Q${n(x + w / 2 + l * 0.25)} ${n(100 - h * 0.5)} ${n(x + w / 2)} 100Z`;
  }
  return d;
}

// Where each flower stands, how tall it is and what kind it is.
export function flowers({ seed, width, count, tall, size }) {
  const roll = dice(seed);
  return Array.from({ length: count }, (_, i) => {
    const x = ((i + 0.15 + roll() * 0.7) * width) / count;
    const h = tall[0] + roll() * (tall[1] - tall[0]);
    const lean = (roll() - 0.5) * 16;
    const kind = roll();
    const tint = roll();
    return {
      stem: `M${n(x)} 100Q${n(x)} ${n(100 - h * 0.55)} ${n(x + lean)} ${n(100 - h)}`,
      place: `translate(${n(x + lean)} ${n(100 - h)})rotate(${n(lean * 1.3)})scale(${n(size * (0.85 + roll() * 0.35) * 10) / 10})`,
      kind: kind < 0.55 ? 'open' : kind < 0.85 ? 'cup' : 'bud',
      tint: tint < 0.66 ? 'light' : tint < 0.86 ? 'mid' : 'dark',
    };
  });
}
