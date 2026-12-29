// Pick a part of a figure, in the picture or in the list, and both light up.
const still = matchMedia('(prefers-reduced-motion: reduce)');

for (const idea of document.querySelectorAll('.idea')) {
  const things = [...idea.querySelectorAll('[data-pick]')];
  if (!things.length) continue;

  const pulse = idea.querySelector('.pulse');
  const painting = idea.querySelector('[data-spots]');
  const spots = painting && JSON.parse(painting.dataset.spots);
  let now = 0;

  const pick = (i) => {
    if (i === now) return;
    now = i;
    for (const thing of things) {
      const on = Number(thing.dataset.pick) === i;
      thing.classList.toggle('on', on);
      thing.querySelector('button')?.setAttribute('aria-pressed', String(on));
    }
    if (spots) {
      for (const circle of painting.querySelectorAll('[data-spot]')) {
        const [x, y, r] = spots[i][circle.dataset.spot];
        circle.style.setProperty('cx', `${x}px`);
        circle.style.setProperty('cy', `${y}px`);
        circle.style.setProperty('r', `${r}px`);
      }
    }
    // The meaning spreads out from the words, like sound.
    if (pulse && i > 0 && !still.matches) {
      const reach = idea.querySelector(`.ring[data-pick="${i}"] circle`).r.baseVal.value / pulse.r.baseVal.value;
      pulse.animate([{ transform: 'scale(1)', opacity: 0.9 }, { transform: `scale(${reach})`, opacity: 0 }], { duration: 900, easing: 'ease-out' });
    }
  };

  const find = (event) => event.target.closest('[data-pick]');
  idea.addEventListener('click', (event) => {
    const thing = find(event);
    if (thing) return pick(Number(thing.dataset.pick));

    // Touch the painting itself to learn about that place.
    const frame = event.target.closest('.frame');
    if (!frame) return;
    const box = frame.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * 1000;
    const y = ((event.clientY - box.top) / box.width) * 1000;
    const near = spots.map((pair) => Math.min(...pair.map(([sx, sy, r]) => Math.hypot(sx - x, sy - y) / r)));
    pick(near.indexOf(Math.min(...near)));
  });
  idea.addEventListener('pointerover', (event) => {
    const thing = event.pointerType === 'mouse' && find(event);
    if (thing) pick(Number(thing.dataset.pick));
  });
}
