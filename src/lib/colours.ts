// The five colours from Site settings in Pages CMS, and every other shade on the site, mixed from them.
import { site } from './content';

const { background, green, blue, light, dark } = site.colours;
const white = '#ffffff';
const black = '#000000';

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

// mix(green, 72, blue) is 72% green, and the rest is blue.
function mix(one: string, share: number, other: string) {
  const b = rgb(other);
  return '#' + rgb(one).map((a, i) => Math.round((a * share + b[i] * (100 - share)) / 100).toString(16).padStart(2, '0')).join('');
}

const always = {
  'moon-tint': background, 'sunny-herb': green, 'blue-harbor': blue, 'ice-blue': light, 'deep-harbor': dark,
  'pale-cover': mix(background, 71, light),
  'deep-cover': mix(dark, 74, black),
};
const day = {
  ground: background, ink: dark, soft: blue, sun: blue,
  page: mix(background, 71, light), sheet: mix(light, 78, background),
  'grass-1': mix(green, 66, white), 'grass-2': green, 'grass-3': mix(green, 72, blue), 'grass-4': mix(blue, 61, green), stem: mix(green, 69, dark),
  'petal-1': light, 'petal-2': mix(light, 68, blue), 'petal-3': blue,
  'crane-body': light, 'crane-shade': mix(light, 51, blue), 'crane-wing': blue, 'crane-leg': dark, 'crane-leg-far': blue,
};
const night: typeof day = {
  ground: dark, ink: background, soft: mix(light, 79, white), sun: background,
  page: blue, sheet: mix(light, 51, blue),
  'grass-1': mix(blue, 85, green), 'grass-2': mix(blue, 68, green), 'grass-3': mix(green, 57, blue), 'grass-4': mix(green, 78, blue), stem: mix(green, 63, blue),
  'petal-1': mix(background, 65, light), 'petal-2': light, 'petal-3': light,
  'crane-body': mix(light, 59, background), 'crane-shade': light, 'crane-wing': mix(light, 68, blue), 'crane-leg': light, 'crane-leg-far': mix(light, 51, blue),
};

const names = (shades: Record<string, string>) => Object.entries(shades).map(([name, shade]) => `--${name}:${shade}`).join(';');

export const ground = { day: day.ground, night: night.ground };
export const css = `:root{${names({ ...always, ...day })}}:root[data-sky='night']{${names(night)}}dialog::backdrop{background:${dark}8c}`;
