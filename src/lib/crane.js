// The crane is a puppet. Give draw() a pose and it returns the SVG attributes for each part.
// Units are px at scale 1. The origin is on the ground, right under the hip, and it faces right.

const TIBIA = 33;
const TARSUS = 41;
const HIP = 69;

export const lerp = (a, b, t) => a + (b - a) * t;
const n = (v) => Math.round(v * 10) / 10;
const xy = (x, y) => `${n(x)} ${n(y)}`;

export const STAND = {
  y: 0, //                     hip height, down is positive
  pitch: 0, //                 body tilt in radians, beak down is positive
  head: [37, -96], //          measured from the hip
  bill: 0.13, //               beak angle in radians
  bow: 0, //                   1 when the head is down at the ground
  reach: 0, //                 1 when the neck is stretched out in flight
  near: { x: 8, y: 0, fold: 0 }, // feet, measured from the ground under the hip
  far: { x: -7, y: 0, fold: 0 },
  wing: 0, //                  0 folded, 1 open
  flap: 1, //                  1 wing up, -1 wing down
};

// A two-bone leg. A bird's visible "knee" is really its ankle, so it bends backwards.
function leg(hx, hy, foot) {
  const d = Math.min(Math.hypot(foot.x - hx, foot.y - hy), TIBIA + TARSUS - 0.05);
  const cos = (TIBIA ** 2 + d ** 2 - TARSUS ** 2) / (2 * TIBIA * d);
  const angle = Math.atan2(foot.y - hy, foot.x - hx) + Math.acos(Math.min(1, Math.max(-1, cos)));
  const ux = Math.cos(angle);
  const uy = Math.sin(angle);
  const kx = hx + TIBIA * ux;
  const ky = hy + TIBIA * uy;

  // Toes spread on the ground and close in the air.
  const toe = (x, y) => `M${xy(foot.x, foot.y)}l${xy(x, y)}`;
  const f = foot.fold;
  const bone =
    `M${xy(hx, hy)}L${xy(kx, ky)}L${xy(foot.x, foot.y)}` +
    toe(lerp(13, -3, f), lerp(1.2, 12, f)) +
    toe(lerp(9, -7, f), lerp(3.4, 10, f)) +
    toe(lerp(-5, 1, f), lerp(0.6, 10, f));

  const p = (along, across) => xy(hx + ux * along - uy * across, hy + uy * along + ux * across);
  const thigh = `M${p(-10, 10)}Q${p(10, 9)} ${p(19, 1.3)}L${p(19, -1.3)}Q${p(8, -7)} ${p(-10, -10)}Z`;
  return { bone, thigh, knee: { cx: n(kx), cy: n(ky) } };
}

// The neck is a tube along a curve, thick at the chest and thin at the head.
function tube(a, b, c, d, from, to) {
  const left = [];
  const right = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const m = 1 - t;
    const on = (k) => m ** 3 * a[k] + 3 * m * m * t * b[k] + 3 * m * t * t * c[k] + t ** 3 * d[k];
    const slope = (k) => m * m * (b[k] - a[k]) + 2 * m * t * (c[k] - b[k]) + t * t * (d[k] - c[k]);
    const l = Math.hypot(slope(0), slope(1)) || 1;
    const w = lerp(from, to, 1 - m ** 2.4) / l;
    left.push(xy(on(0) + slope(1) * w, on(1) - slope(0) * w));
    right.unshift(xy(on(0) - slope(1) * w, on(1) + slope(0) * w));
  }
  return `M${left.join('L')}L${right.join('L')}Z`;
}

export function draw(pose) {
  const p = { ...STAND, ...pose };
  const hip = p.y - HIP;
  const cos = Math.cos(p.pitch);
  const sin = Math.sin(p.pitch);
  const onBody = (x, y) => [x * cos - y * sin, x * sin + y * cos + hip];
  const head = [p.head[0], p.head[1] + hip];

  // The neck leaves the chest forwards, then swings up, down or straight ahead into the head.
  const up = [onBody(49, -30), [head[0] - 16, head[1] + 30]];
  const down = [onBody(48, -26), [head[0] - 9, head[1] - 34]];
  const ahead = [onBody(38, -26), [head[0] - 22, head[1] + 3]];
  const bend = (i) => [0, 1].map((k) => lerp(lerp(up[i][k], down[i][k], p.bow), ahead[i][k], p.reach));

  const near = leg(1, hip - 1, p.near);
  const far = leg(-3, hip - 2, p.far);
  const body = { transform: `translate(0 ${n(hip)})rotate(${n(p.pitch * 57.3)})` };
  const open = `scale(${n(p.wing * 10) / 10} ${Math.round(p.wing * p.flap * 100) / 100})`;

  return {
    farLeg: { d: far.bone },
    farThigh: { d: far.thigh },
    nearLeg: { d: near.bone },
    knee: near.knee,
    nearThigh: { d: near.thigh },
    neck: { d: tube(onBody(18, -18), bend(0), bend(1), head, 12, 2.7) },
    behind: body,
    body,
    front: body,
    farWing: { transform: `translate(8 -27)${open}rotate(8)` },
    nearWing: { transform: `translate(2 -26)${open}` },
    head: { transform: `translate(${xy(...head)})rotate(${n(p.bill * 57.3)})` },
  };
}
