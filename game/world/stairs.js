// Two flights of steps that cling to the rim of the island: stone ones down to the crystal cave, wooden ones down to the mine.
import * as THREE from 'three/webgpu';
import { Builder, glowColor, lantern, crystals } from '../engine/builder.js';
import { buildPortal } from './portal.js';
import { S, E, GEODE_Y, MINE_Y, rng, lerp } from './layout.js';

const PI = Math.PI, OUT = 0.42, N = 14; // OUT: how far from the wall one walks
// s runs along the wall, downwards;  o points away from it.  top: where the landing is;  from, to: the steps;  end: of the platform;  y: its height
export const WAYS = {
  cave: { s: -4.82, from: -4.42, to: -0.8, end: 1.95, stand: 0.5, y: -3.3, face: PI / 2, yaw: -1.25, place: (s, o) => [-S - o, s], back: (x, z) => [z, -S - x], sign: [-E, -4.82] },
  mine: { s: -4.2, from: -3.8, to: -0.2, end: 2.15, stand: 1.0, y: MINE_Y + 0.02, face: 0, yaw: PI - 0.45, place: (s, o) => [-s, -S - o], back: (x, z) => [-x, -S - z], sign: [4.2, -E] },
};
for (const w of Object.values(WAYS)) { w.top = w.place(w.s, -0.75); w.landing = w.place(w.s, OUT); w.at = w.place(w.stand, OUT); }

const level = (w, s) => (s <= w.from ? 0.02 : s >= w.to ? w.y : (Math.floor(((s - w.from) / (w.to - w.from)) * N) + 1) / N * w.y);
// on which of the two somebody is, or null; `room`: how far from the edges of the steps to stay
export function wayAt(x, z, room = 0) {
  for (const id in WAYS) { const w = WAYS[id], [s, o] = w.back(x, z); if (o > -0.3 && o < 0.78 - room && s > w.s - 0.42 + room && s < w.end - room && (o > 0.1 || Math.abs(s - w.s) < 0.42 - room)) return id; }
  return null;
}
export const wayY = (id, x, z) => level(WAYS[id], WAYS[id].back(x, z)[0]);

// Where a ray from the camera meets the outside of the block: 'cave', 'mine', 'burrow' or null
export function sideHit(ray) {
  const { origin: a, direction: d } = ray, y = (t) => a.y + d.y * t;
  if (d.x > 0) { const t = (-S - 0.3 - a.x) / d.x, s = a.z + d.z * t; if (near(WAYS.cave, s, y(t), 1.75)) return 'cave'; }
  if (d.z > 0) { const t = (-S - 0.3 - a.z) / d.z, s = -(a.x + d.x * t); if (near(WAYS.mine, s, y(t), 1.3)) return 'mine'; }
  if (d.z < 0) { const t = (S - a.z) / d.z, x = a.x + d.x * t; if (x > -2.8 && x < 0.1 && y(t) > -3 && y(t) < -1.2) return 'burrow'; }
  return null;
}
const near = (w, s, y, half) => (Math.abs(s - w.stand) < half && y > -4.1 && y < -1) || (s > w.s - 0.5 && s < w.end && y < 0.9 && Math.abs(y - level(w, s) - 0.25) < 0.75);

// the route of the garden, continued over the rim
export function withStairs(route) {
  const down = (w, x, z) => { const [s] = w.back(x, z); return [w.landing, w.place(Math.min(w.end - 0.3, Math.max(w.s, s)), OUT)]; };
  const way = (x0, z0, x1, z1) => {
    const a = wayAt(x0, z0), b = wayAt(x1, z1); if (!a && !b) return route(x0, z0, x1, z1);
    if (a && a === b) return down(WAYS[b], x1, z1).slice(1);
    const p = a ? [WAYS[a].landing, WAYS[a].top] : [], from = a ? WAYS[a].top : [x0, z0];
    return b ? [...p, ...route(...from, ...WAYS[b].top), WAYS[b].top, ...down(WAYS[b], x1, z1)] : [...p, ...route(...from, x1, z1)];
  };
  return Object.assign(way, { refresh: route.refresh, reaches: route.reaches });
}

// stones on which a bunny gets from its burrow up to the vegetables
export const HOPS = [[-2.2, -2.72, S + 0.12], [-2.95, -2.35, S + 0.2], [-3.4, -1.8, S + 0.2], [-2.95, -1.25, S + 0.2], [-2.5, -0.72, S + 0.2]];

export function buildStairs() {
  const b = new Builder(), r = rng(303);
  for (const id in WAYS) {
    const w = WAYS[id], stone = id === 'cave', at = (s, o, y) => { const [x, z] = w.place(s, o); return [x, y, z]; }, size = (l, h, d) => (stone ? [d, h, l] : [l, h, d]);
    const tone = stone ? ['#8d86a2', '#7d7694', '#9a93ae'] : ['#b57c50', '#c48a5a', '#a8714a'], mat = stone ? 'stone' : 'wood', run = (w.to - w.from) / N;
    const slab = (s0, s1, top, c, h = 0.14) => b.box(mat, c, size(s1 - s0, h, 0.92), at((s0 + s1) / 2, 0.34, top - h / 2));

    slab(w.s - 0.42, w.from + 0.03, 0.02, tone[0], 0.16);
    for (let i = 0; i < N; i++) {
      const s = w.from + i * run, top = ((i + 1) / N) * w.y; slab(s - 0.03, s + run + 0.02, top, tone[i % 3]);
      if (stone) { b.box('stone', '#5f5878', size(run + 0.02, 0.3, 0.7), at(s + run / 2, 0.24, top - 0.28)); if (i % 2) b.rock('stone', '#544d6c', 0.2 + r() * 0.07, at(s + run / 2, 0.16, top - 0.52), { r: [r() * 3, r() * 3, 0] }); }
      else if (i % 3 === 1) b.limb('wood', '#7a4a36', at(s + run / 2, 0.72, top - 0.12), at(s + run / 2, -0.02, top - 0.82), 0.045, 0.045, { seg: 5 });
    }
    // the platform
    if (stone) {
      slab(w.to - 0.02, w.end, w.y, '#8d86a2', 0.2); b.box('stone', '#5f5878', size(2.5, 0.3, 0.7), at(0.55, 0.22, w.y - 0.33)); b.box('stone', '#7d7694', size(1.7, 0.2, 1.1), at(w.stand, -0.5, w.y - 0.1));
      for (let i = 0; i < 9; i++) b.add(new THREE.ConeGeometry(0.17 + r() * 0.12, 0.45 + r() * 0.35, 5), 'stone', i % 2 ? '#544d6c' : '#6a6286', { p: at(lerp(-0.6, 1.75, i / 8), 0.28 + r() * 0.15, w.y - 0.62), r: [PI, r() * 3, 0] });
      // the arch of the dungeon; the whirl in it is portal.js
      const o = -0.42, arch = (t) => at(w.stand - Math.cos(t) * 0.62, o, w.y + 1.0 + Math.sin(t) * 0.62);
      b.box('stone', '#2f2a48', size(1.2, 1.55, 0.1), at(w.stand, o - 0.12, w.y + 0.78)); for (const e of [-1, 1]) { b.box('stone', '#a49dba', size(0.24, 1.05, 0.26), at(w.stand + e * 0.62, o, w.y + 0.52)); b.box('stone', '#8d86a2', size(0.32, 0.14, 0.34), at(w.stand + e * 0.62, o, w.y + 0.07)); }
      for (let i = 0; i < 7; i++) b.limb('stone', i % 2 ? '#a49dba' : '#8d86a2', arch((i / 7) * PI), arch(((i + 1) / 7) * PI), 0.13, 0.13, { seg: 6 });
      const top = at(w.stand, o + 0.02, w.y + 1.79); b.rock('stone', '#b8b0cc', 0.17, top, { s: [0.9, 1.1, 1], r: [0, 0.4, 0] }); b.add(new THREE.OctahedronGeometry(0.085), 'glow', glowColor('#8feaff', 1.6), { p: at(w.stand, o + 0.17, w.y + 1.79), s: [0.5, 1.3, 0.9] });
      for (const e of [-1, 1]) for (const [y, h, d] of [[0.28, 0.1, 0], [0.45, 0.05, 0.035], [0.45, 0.05, -0.035], [0.62, 0.1, 0], [0.8, 0.045, 0.03], [0.8, 0.045, -0.03]]) b.box('glow', glowColor('#b978ff', 1.5), size(0.03, h, 0.02), at(w.stand + e * 0.62 + d, o + 0.135, w.y + y));
      crystals(b, at(1.75, 0.45, w.y), [-0.2, 1, 0.2], ['#7a3fd0', '#a86bf0', '#e8c8ff'], 5, 0.42, r); crystals(b, at(-0.45, 0.02, w.y), [-0.3, 1, 0], ['#2fb6d8', '#4fe0f0', '#b5fbff'], 4, 0.34, r);
    } else {
      for (let i = 0; i < 6; i++) slab(w.to + i * (w.end - w.to) / 6, w.to + (i + 0.94) * (w.end - w.to) / 6, w.y, tone[i % 3], 0.12);
      for (const s of [0.1, 1.0, 1.9]) b.limb('wood', '#7a4a36', at(s, 0.7, w.y - 0.1), at(s, 0, w.y - 0.55), 0.05, 0.05, { seg: 5 });
      b.cyl('wood', '#96613f', 0.15, 0.17, 0.3, at(0.02, 0.1, w.y + 0.15), { seg: 9 }); b.cyl('flat', '#4e4860', 0.175, 0.175, 0.03, at(0.02, 0.1, w.y + 0.22), { seg: 9 });
    }
    // a rail on the open side
    const posts = [[w.s - 0.36, 0.02], [w.from, 0.02]]; for (let i = 2; i < N; i += 3) posts.push([w.from + (i + 0.5) * run, level(w, w.from + (i + 0.5) * run)]); posts.push([w.to + 0.12, w.y], [w.end - 0.08, w.y]);
    const P = (i, k) => at(posts[i][0], 0.74, posts[i][1] + k);
    posts.forEach(([, y], i) => { b.limb(stone ? 'stone' : 'wood', stone ? '#6e6788' : '#7a4a36', P(i, -0.1), P(i, 0.5), 0.05, 0.042, { seg: 6 }); if (stone && i % 2) b.add(new THREE.OctahedronGeometry(0.075), 'glow', glowColor(i % 4 === 1 ? '#a86bf0' : '#4fe0f0', 1.4), { p: P(i, 0.62), s: [0.8, 1.4, 0.8] }); if (!stone && i % 3 === 1) lantern(b, P(i, 0.62), 0.8); });
    for (let i = 1; i < posts.length; i++) { const p = P(i - 1, 0.44), q = P(i, 0.44), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.07, (p[2] + q[2]) / 2]; for (const [u, v] of [[p, m], [m, q]]) b.limb('flat', stone ? '#c8a24a' : '#e0c08a', u, v, 0.018, 0.018, { seg: 4 }); }
    b.limb('flat', stone ? '#c8a24a' : '#e0c08a', P(0, 0.44), at(w.s - 0.36, 0, 0.46), 0.018, 0.018, { seg: 4 });

    // gate and sign in the garden
    const g = -(S - E); for (const e of [-1, 1]) { b.box('wood', '#8a5a40', [0.13, 1.45, 0.13], at(w.s + e * 0.48, g, 0.68), { turn: true }); b.box('flat', stone ? '#a86bf0' : '#f0b83c', [0.18, 0.07, 0.18], at(w.s + e * 0.48, g, 1.43)); }
    b.box('wood', '#a8714a', size(1.16, 0.1, 0.1), at(w.s, g, 1.3)); b.box('wood', '#e8cfa4', size(0.46, 0.34, 0.06), at(w.s, g, 1.05)); for (const e of [-1, 1]) b.limb('flat', '#4a3a3a', at(w.s + e * 0.15, g, 1.2), at(w.s + e * 0.15, g, 1.27), 0.012, 0.012, { seg: 4 });
    for (const f of [-1, 1]) {
      if (stone) b.add(new THREE.OctahedronGeometry(0.11), 'glow', glowColor('#a25cf0', 1.25), { p: at(w.s, g + f * 0.035, 1.05), s: [0.25, 1.2, 0.7] });
      else { b.limb('flat', '#7a4a36', at(w.s - 0.1, g + f * 0.045, 0.95), at(w.s + 0.08, g + f * 0.045, 1.13), 0.017, 0.017, { seg: 4 }); b.limb('flat', '#5f6478', at(w.s - 0.05, g + f * 0.05, 1.16), at(w.s + 0.13, g + f * 0.05, 1.02), 0.024, 0.024, { seg: 4 }); }
    }
  }
  for (const [x, y, z] of HOPS.slice(1)) { b.rock('stone', '#a08a96', 0.24, [x, y - 0.13, S + 0.08], { s: [1.25, 0.55, 1.15], r: [0, x * 3, 0] }); b.ball('flat', '#6bad48', 0.15, [x - 0.05, y - 0.03, S + 0.12], { s: [1.2, 0.25, 0.9] }); }
  const g = b.build('stairs'), [px, pz] = WAYS.cave.place(WAYS.cave.stand, -0.36); g.add(buildPortal(px, WAYS.cave.y, pz)); return g;
}
