// The cottage: a burrow under a grassy hill with a round door, and a room to live in. When somebody is inside, the hill
// lifts off and the walls towards the viewer sink.
import * as THREE from 'three/webgpu';
import { Builder, glowColor, lantern, crystals } from '../engine/builder.js';
import { Leaves, Sprites, turf, soil } from '../engine/foliage.js';
import { RAMP, RAMPS, SPRITE } from './textures.js';
import { HOUSE, HILL, hillY, rng, noise, lerp, smooth } from './layout.js';

const PI = Math.PI, T = 0.14; // wall thickness
const STONE = '#a59ca6', TIMBER = '#7a4a36', TIMBER_L = '#a26a45', PLASTER = '#f6e6c8', CREAM = '#fff3dc', TAN = '#efcf9c';
const { w: W, d: D, floor: F, top: h1, door: dx, doorW } = HOUSE, X = W / 2, Z = D / 2;
const DR = 0.7, DY = F + 0.66, OPEN = [-2.3, 1.65]; // the round door: radius, middle; and from where to where the hill is cut away in front
const hill = (x, z) => hillY(x + HOUSE.x, z + HOUSE.z);

export function buildHouse(sheet, art) {
  const house = new THREE.Group(); house.name = 'house'; house.position.set(HOUSE.x, 0, HOUSE.z);
  const r = rng(3), plants = [];
  const tones = ['#b8503f', '#c66249', '#a6453e', '#d07a56', '#93393c'], brick = ['#c4704c', '#b65f42', '#d48a5e', '#a9553c'];
  // greenery is placed in the world, not in the house, so that rain, snow and shadows find it
  const green = () => { const g = { leaves: new Leaves(RAMPS), sprites: new Sprites(sheet) }; plants.push(g); return g; };
  const finish = (b, g, name) => { const o = b.build(name); house.add(o); g.o = o; return o; };
  const grow = (g, x, y, z, id, size, o) => g.sprites.add(x + HOUSE.x, y, z + HOUSE.z, id, size, o);
  const round = (b, c, rad, thick, p, face, seg = 18) => b.add(new THREE.TorusGeometry(rad, thick, 5, seg), 'wood', c, { p, r: [0, face, 0] });

  // ---------------------------------------------------------------- walls. Inside `side`, x runs along the wall and z points outwards.
  const sides = [[0, [0, 0, Z], W], [PI / 2, [X, 0, 0], D], [PI, [0, 0, -Z], W], [-PI / 2, [-X, 0, 0], D]];
  const walls = sides.map(([face, at, len], f) => {
    const b = new Builder(), g = green(), L = len / 2; b.m.makeRotationY(face).setPosition(...at);
    if (f) { // under the hill: seen from inside only
      const top = 2.2, l = len - (f % 2 ? 2 * T : 0);
      b.box('plaster', PLASTER, [l, top - F, T], [0, (F + top) / 2, -T / 2]); b.box('wood', '#b07850', [l - 0.02, 0.62, 0.03], [0, F + 0.33, -T - 0.01], { turn: true }); b.box('wood', TIMBER_L, [l, 0.07, 0.07], [0, F + 0.66, -T - 0.02]);
      b.box('wood', TIMBER, [l + 0.04, 0.16, T + 0.12], [0, top, -T / 2 - 0.03]); for (const s of [-1, 1]) { b.box('wood', TIMBER, [0.14, top - F, 0.1], [s * (L - T - 0.05), (F + top) / 2, -T - 0.03], { turn: true }); b.box('wood', TIMBER, [0.1, 0.62, 0.08], [s * (L - T - 0.24), top - 0.24, -T - 0.03], { r: [0, 0, s * -0.8], turn: true }); }
      for (const [x, rad] of f === 1 ? [[-1.05, 0.27]] : f === 2 ? [[-1.05, 0.29], [1.05, 0.29]] : [[0.35, 0.27]]) { b.cyl('glow', glowColor('#ffc766', 1.5), rad, rad, 0.03, [x, 1.42, -T - 0.02], { r: [PI / 2, 0, 0], seg: 16 }); round(b, CREAM, rad + 0.03, 0.045, [x, 1.42, -T - 0.03], 0); b.box('wood', CREAM, [0.045, rad * 2, 0.04], [x, 1.42, -T - 0.04]); b.box('wood', CREAM, [rad * 2, 0.045, 0.04], [x, 1.42, -T - 0.04]); }
      b.m.identity(); return finish(b, g, 'wall' + f);
    }
    // the front: plaster cut to the line of the hill, with round holes
    const wins = [[-1.88, 1.12, 0.22], [0.97, 1.28, 0.33]], shape = new THREE.Shape(); shape.moveTo(-L, F); for (let i = 0; i <= 40; i++) { const x = lerp(-L, L, i / 40); shape.lineTo(x, Math.max(F + 0.1, hill(x, Z) - 0.05)); } shape.lineTo(L, F);
    const hole = (x, y, q) => { const h = new THREE.Path(); h.absarc(x, y, q, 0, PI * 2, true); shape.holes.push(h); }; hole(dx, DY + 0.05, DR - 0.01); for (const w of wins) hole(...w);
    b.add(new THREE.ExtrudeGeometry(shape, { depth: T, bevelEnabled: false, curveSegments: 20 }), 'plaster', TAN, { p: [0, 0, -T] });
    const ring = (x, y, q, n, size, z) => { for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2; b.box('stone', brick[Math.floor(r() * 4)], [size, (q * 2 * PI) / n * 1.02, 0.12], [x + Math.cos(a) * q, y + Math.sin(a) * q, z], { r: [0, 0, a] }); } };
    ring(dx, DY, DR + 0.1, 26, 0.17, 0.03); round(b, TIMBER, DR + 0.01, 0.045, [dx, DY, 0.03], 0, 28);
    for (const [x, y, q] of wins) { b.cyl('glow', glowColor('#ffc766', 1.55), q, q, 0.03, [x, y, -T / 2], { r: [PI / 2, 0, 0], seg: 18 }); for (const s of [-1, 1]) b.box('glow', glowColor('#fff0b0', 1.7), [q * 0.6, q * 0.5, 0.03], [x - q * 0.36, y + q * 0.36, -T / 2 + s * 0.004]); ring(x, y, q + 0.07, q > 0.3 ? 17 : 13, 0.12, 0.03); round(b, TIMBER, q, 0.03, [x, y, 0.03], 0); b.box('wood', TIMBER, [0.045, q * 2, 0.07], [x, y, 0]); b.box('wood', TIMBER, [q * 2, 0.045, 0.07], [x, y, 0]); }
    // timber: posts up to the turf, a sill, and a bent beam under the eave
    for (const x of [-1.52, 0.36, 1.58]) { const t = hill(x, Z) - 0.08; b.box('wood', TIMBER_L, [0.12, t - F, 0.1], [x, (F + t) / 2, 0.03], { turn: true }); }
    for (const [a, c] of [[OPEN[0], dx - DR - 0.15], [dx + DR + 0.15, OPEN[1] + 0.1]]) b.box('wood', TIMBER, [c - a, 0.13, 0.12], [(a + c) / 2, F + 0.05, 0.03]);
    for (let i = 0; i < 22; i++) { const x0 = lerp(OPEN[0], OPEN[1] + 0.1, i / 22), x1 = lerp(OPEN[0], OPEN[1] + 0.1, (i + 1) / 22); b.limb('wood', TIMBER, [x0, hill(x0, Z) - 0.13, 0.05], [x1, hill(x1, Z) - 0.13, 0.05], 0.06, 0.06, { seg: 5 }); }
    lantern(b, [dx + 0.98, 1.95, 0.24], 1.05); b.box('flat', '#46364a', [0.04, 0.04, 0.26], [dx + 0.98, 2.13, 0.12]);
    // a chair on the left, pots of flowers on the right: they stay when the wall sinks
    const y = new Builder(), yg = green(); y.m.makeTranslation(0, 0, Z);
    const seat = (s, p, c = '#a8683f', o) => y.box('wood', c, s, [-1.72 + p[0], p[1], 0.42 + p[2]], o); seat([0.42, 0.05, 0.4], [0, 0.32, 0]); seat([0.42, 0.07, 0.05], [0, 0.82, -0.22]); for (const s of [-1, 1]) { seat([0.05, 0.82, 0.05], [s * 0.19, 0.42, -0.2], '#8a5236', { turn: true }); seat([0.05, 0.52, 0.05], [s * 0.19, 0.24, 0.18], '#8a5236', { turn: true }); seat([0.06, 0.04, 0.42], [s * 0.19, 0.5, 0]); } for (const s of [-1, 0, 1]) seat([0.05, 0.42, 0.03], [s * 0.1, 0.58, -0.21]);
    for (const [x, z, q, ids] of [[0.52, 0.3, 0.17, [SPRITE.rose, SPRITE.daisy]], [0.95, 0.36, 0.21, [SPRITE.tulip, SPRITE.lavender]], [1.42, 0.3, 0.16, [SPRITE.buttercup, SPRITE.rose]]]) { y.cyl('flat', '#b8633f', q * 0.75, q, q * 1.6, [x, q * 0.8, z], { seg: 10 }); y.cyl('flat', '#cf7a50', q * 1.12, q * 1.12, 0.05, [x, q * 1.6, z], { seg: 10 }); y.cyl('flat', '#54392f', q * 0.95, q * 0.95, 0.02, [x, q * 1.63, z], { seg: 10 }); for (let i = 0; i < 5; i++) { const a = i * 2.4; grow(yg, x + Math.cos(a) * q * 0.55, q * 1.6, Z + z + Math.sin(a) * q * 0.55, ids[i % 2], 0.36 + r() * 0.08, { delay: 2.3, sway: 0.5 }); } }
    finish(y, yg, 'yard');
    b.m.identity(); return finish(b, g, 'wall0');
  });

  // ---------------------------------------------------------------- the hill: turf, retaining walls beside the front, side windows, chimney and a tree on top
  const b = new Builder(), rg = green(), NX = 56, NZ = 40, edge = (x) => { // how far forward the turf reaches
    const full = HILL.front * Math.max(0, 1 - Math.abs(x / HILL.a) ** HILL.p) ** (1 / HILL.p), k = smooth(0, 0.3, Math.max(OPEN[0] - x, x - OPEN[1])); return Math.min(full, lerp(Z + 0.14, full, k));
  }, tail = (x) => -HILL.back * Math.max(0, 1 - Math.abs(x / HILL.a) ** HILL.p) ** (1 / HILL.p);
  { const P = [], C = [], c = new THREE.Color(), at = (i, j) => { const x = HILL.a * Math.sin(((i / NX) - 0.5) * PI), t = j / NZ, z = lerp(tail(x), edge(x), 0.5 - 0.5 * Math.cos(t * PI)); return [x, Math.max(-0.05, hill(x, z) - 0.02), z]; };
    const tri = (...l) => { for (const [x, y, z] of l) { P.push(x + HOUSE.x, y, z + HOUSE.z); c.set(noise(x * 1.6 + 9, z * 1.6 + 4) > 0.5 ? '#4f9443' : '#3b7a42'); C.push(c.r, c.g, c.b); } };
    const wall = (p, q, low, mat, col) => { const g = new THREE.BufferGeometry(), v = [[p[0], low(p), p[2]], [q[0], low(q), q[2]], q, [p[0], low(p), p[2]], q, p]; g.setAttribute('position', new THREE.Float32BufferAttribute(v.flat(), 3)); g.computeVertexNormals(); b.add(g, mat, col); };
    for (let i = 0; i < NX; i++) { for (let j = 0; j < NZ; j++) { const A = at(i, j), B = at(i + 1, j), E2 = at(i + 1, j + 1), G2 = at(i, j + 1); tri(A, G2, E2); tri(A, E2, B); }
      const p = at(i, NZ), q = at(i + 1, NZ), mid = (p[0] + q[0]) / 2, away = Math.max(OPEN[0] - mid, mid - OPEN[1]); if (away < 0.02) wall(p, q, (v) => v[1] - 0.13, 'flat', '#6a4836'); else if (away < 0.36) wall(p, q, () => -0.05, 'stone', '#9a90a0'); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); rg.soil = soil(g); }
  { const tufts = [], step = 0.112; for (let z = -HILL.back; z < HILL.front; z += step) for (let x = -HILL.a; x < HILL.a; x += step) {
      const e = 0.01, y0 = hill(x, z); if (y0 <= 0.02) continue; const gx = (hill(x + e, z) - hill(x - e, z)) / (2 * e), gz = (hill(x, z + e) - hill(x, z - e)) / (2 * e), l = Math.hypot(gx, 1, gz), many = Math.min(6, l);
      for (let k = 0; k < many; k++) { if (k > many - 1 && r() > many - k) continue; const px = x + (r() - 0.5) * step * 1.3, pz = z + (r() - 0.5) * step * 1.3, y = hill(px, pz); if (y <= 0.02 || pz > edge(px) - 0.01 || r() < 0.12) continue; tufts.push([px + HOUSE.x, y, pz + HOUSE.z, -gx / l, 1 / l, -gz / l]);
        if (r() < 0.062 && y > 0.25) grow(rg, px, y + 0.02, pz, [SPRITE.daisy, SPRITE.buttercup, SPRITE.daisy, SPRITE.bluebell, SPRITE.buttercup, SPRITE.rose, SPRITE.lavender, SPRITE.tulip][Math.floor(r() * 8)], 0.34 + r() * 0.1, { delay: 2 + y * 0.2, sway: 0.6 }); } }
    rg.turf = turf(tufts, ['#2f6741', '#417f43', '#5a9d46', '#78b34c', '#9ccb5c']); }
  for (let x = OPEN[0] + 0.05; x < OPEN[1]; x += 0.16) grow(rg, x + (r() - 0.5) * 0.06, hill(x, Z + 0.15) + 0.03, Z + 0.155, r() > 0.5 ? SPRITE.drip : SPRITE.drip2, 0.26 + r() * 0.1, { hang: 1, along: [1, 0], sway: 0.4, delay: 2.2 });
  for (let i = 0; i < 2; i++) for (let j = 0; j < 15; j++) { const x = lerp(OPEN[0] + 0.12, OPEN[1] - 0.02, (j + (i ? 0.5 : 0.25)) / 15.2), y = hill(x, Z), s = (hill(x + 0.05, Z) - hill(x - 0.05, Z)) / 0.1; b.box('tile', tones[Math.floor(r() * r() * 5)], [0.29, 0.06, 0.24], [x, y - 0.08 - i * 0.035, Z + 0.14 + i * 0.12], { r: [0.26, 0, Math.atan(s)] }); } // a lip of clay tiles over the front
  const port = (p, face, q) => { b.m.makeRotationY(face).setPosition(...p); b.cyl('stone', brick[1], q + 0.12, q + 0.12, 0.46, [0, 0, 0], { r: [PI / 2, 0, 0], seg: 16 }); b.cyl('glow', glowColor('#ffc766', 1.55), q, q, 0.48, [0, 0, 0], { r: [PI / 2, 0, 0], seg: 16 }); round(b, CREAM, q, 0.035, [0, 0, 0.24], 0); b.box('wood', CREAM, [0.045, q * 2, 0.05], [0, 0, 0.245]); b.box('wood', CREAM, [q * 2, 0.045, 0.05], [0, 0, 0.245]); b.m.identity(); };
  port([2.53, 1.42, 1.05], PI / 2, 0.27); port([-2.5, 1.42, 0.35], -PI / 2, 0.27); for (const s of [-1, 1]) port([s * 1.05, 1.42, -1.94], PI, 0.29);
  const cx = 1.45, cz = -0.85; for (let i = 0; i < 5; i++) b.box('stone', brick[i % 4], [0.5 + (i === 4 ? 0.14 : 0), i === 4 ? 0.12 : 0.27, 0.5 + (i === 4 ? 0.14 : 0)], [cx, 3.18 + i * 0.26, cz]); for (const s of [-1, 1]) b.cyl('flat', '#c4694a', 0.1, 0.08, 0.22, [cx + s * 0.12, 4.42, cz], { seg: 8 });
  { const tx = -0.95, tz = -0.5, y = hill(tx, tz) - 0.05, L = (a, c, r0, r1, seg = 7) => b.limb('bark', '#8a6248', [tx + a[0], y + a[1], tz + a[2]], [tx + c[0], y + c[1], tz + c[2]], r0, r1, { seg });
    L([0, -0.1, 0], [0.1, 0.45, 0.03], 0.24, 0.17); L([0.1, 0.42, 0.03], [-0.02, 0.95, 0], 0.17, 0.13); for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.4; L([Math.cos(a) * 0.1, 0.12, Math.sin(a) * 0.1], [Math.cos(a) * 0.46, -0.14, Math.sin(a) * 0.46], 0.09, 0.03, 5); }
    for (const [x, h, z, s] of [[0, 1.75, 0, 0.7], [-0.78, 1.42, 0.12, 0.55], [0.8, 1.48, 0.1, 0.58], [0.1, 1.42, 0.68, 0.52], [-0.15, 1.45, -0.66, 0.52], [0.1, 2.15, 0, 0.5], [1.25, 1.3, -0.15, 0.36], [-1.2, 1.25, -0.1, 0.34]]) { L([0, 0.85, 0], [x * 0.75, h - 0.22, z * 0.75], 0.08, 0.04, 5); b.ball('flat', '#357a45', s * 0.62, [tx + x, y + h, tz + z], { s: [1, 0.8, 1] }); const o = { ramp: RAMP.bush, size: 0.38, density: 105, delay: 2.1 + h * 0.2, tone: (h - 1.6) * 0.09 }; rg.leaves.blob([tx + x + HOUSE.x, y + h, tz + z + HOUSE.z], [s, s * 0.72, s], o); rg.leaves.blob([tx + x + HOUSE.x, y + h, tz + z + HOUSE.z], [s * 0.76, s * 0.55, s * 0.76], { ...o, density: 80, tone: -0.2 }); } }
  const roof = finish(b, rg, 'hill');

  // ---------------------------------------------------------------- floor, steps and everything in the room
  const q = new Builder();
  q.box('stone', STONE, [W - 0.02, F + 0.44, D + 0.04], [0, F / 2 - 0.23, 0]);
  // barrel and firewood beside the hill
  q.cyl('wood', '#a86f48', 0.23, 0.23, 0.62, [2.83, 0.28, 1.53], { seg: 10, turn: true }); for (const h of [0.42, 0.14]) q.cyl('flat', '#5a5468', 0.25, 0.25, 0.06, [2.83, h, 1.53], { seg: 10 }); q.cyl('flat', '#3f9fb8', 0.19, 0.19, 0.02, [2.83, 0.6, 1.53], { seg: 10 });
  for (let i = 0; i < 3; i++) for (let j = 0; j < 6 - i; j++) { const p = [3.0, 0.1 + i * 0.17, -1.3 + j * 0.2 + i * 0.1]; q.cyl('bark', '#9a6848', 0.1, 0.1, 0.42, p, { r: [0, 0, PI / 2], seg: 7 }); q.cyl('flat', r() > 0.5 ? '#ecc792' : '#dcb07c', 0.078, 0.078, 0.44, p, { r: [0, 0, PI / 2], seg: 7 }); }
  for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) { const a = -Z + T + (i + 0.5) * ((D - 2 * T) / 12), l = (W - 2 * T) / 3; q.box('wood', ['#a8714a', '#b87f54', '#9c6743', '#b07850'][Math.floor(r() * 4)], [l - 0.02, 0.04, (D - 2 * T) / 12 - 0.015], [-X + T + (j + 0.5) * l, F - 0.005 + r() * 0.004, a]); }
  q.box('stone', '#b5adb4', [doorW, 0.05, T + 0.04], [dx, F, Z - T / 2]);
  q.box('stone', '#b5adb4', [1.4, 0.24, 0.42], [dx, 0.04, Z + 0.28]); q.box('stone', '#a8a0aa', [1.65, 0.16, 0.42], [dx, 0.0, Z + 0.62]);
  const y = F + 0.02; // of the floor
  const rugB = new Builder(), bedB = new Builder(); // can be exchanged for other colours
  // round rug with a gold ring, like the rings above the heroes
  rugB.cyl('flat', '#7c2438', 0.86, 0.86, 0.02, [-0.35, y + 0.012, 0.25], { seg: 8 }); rugB.cyl('flat', '#e0a13a', 0.76, 0.76, 0.02, [-0.35, y + 0.016, 0.25], { seg: 8 }); rugB.cyl('flat', '#9c3148', 0.68, 0.68, 0.02, [-0.35, y + 0.02, 0.25], { seg: 8 }); rugB.cyl('flat', '#e0a13a', 0.34, 0.34, 0.02, [-0.35, y + 0.024, 0.25], { seg: 8 }); rugB.cyl('flat', '#17647c', 0.26, 0.26, 0.02, [-0.35, y + 0.028, 0.25], { seg: 8 });
  // bed
  const bx = -X + T + 0.5, bz = -Z + T + 0.82;
  q.box('wood', '#8a5638', [0.94, 0.26, 1.6], [bx, y + 0.17, bz]); q.box('wood', TIMBER, [0.98, 0.86, 0.1], [bx, y + 0.43, bz - 0.8]); q.box('wood', TIMBER, [0.98, 0.5, 0.1], [bx, y + 0.25, bz + 0.8]);
  q.box('flat', '#fff4e2', [0.86, 0.14, 1.48], [bx, y + 0.36, bz]); bedB.box('flat', '#2f6fa8', [0.9, 0.16, 0.98], [bx, y + 0.38, bz + 0.25]); q.box('flat', '#e0a13a', [0.91, 0.165, 0.1], [bx, y + 0.38, bz - 0.2]); q.box('flat', '#ffffff', [0.6, 0.14, 0.3], [bx, y + 0.47, bz - 0.54], { r: [0.2, 0, 0] });
  // bookcase between the back windows, full of tomes
  const sz = -Z + T + 0.17;
  q.box('wood', '#7d4d34', [0.92, 1.72, 0.05], [0, y + 0.86, sz - 0.14]); for (const s of [-1, 1]) q.box('wood', '#8f5a3c', [0.07, 1.76, 0.32], [s * 0.46, y + 0.88, sz], { turn: true });
  for (let i = 0; i < 5; i++) {
    const sy = y + 0.05 + i * 0.42; q.box('wood', '#9c6644', [0.92, 0.05, 0.32], [0, sy, sz]); if (i === 4) continue;
    let bxx = -0.4; while (bxx < 0.36) { const w = 0.05 + r() * 0.05, h = 0.2 + r() * 0.12, tilt = r() > 0.88 ? 0.2 : 0; if (r() > 0.1) q.box('flat', ['#b8303c', '#157299', '#e0a13a', '#5e4a8c', '#2f8a5c', '#efe5d3', '#7c2130'][Math.floor(r() * 7)], [w, h, 0.2], [bxx + w / 2, sy + 0.03 + h / 2, sz + 0.02], { r: [0, 0, tilt] }); bxx += w + 0.008 + tilt * 0.3; }
  }
  crystals(q, [0.2, y + 1.76, sz], [0, 1, 0.1], ['#2fb6d8', '#4fe0f0', '#b5fbff'], 4, 0.3, r);
  // fireplace under the chimney
  const fx = X - T - 0.34, fz = cz;
  q.box('stone', '#8d8494', [0.66, 0.1, 1.1], [fx, y + 0.05, fz]); for (const s of [-1, 1]) q.box('stone', STONE, [0.56, 0.86, 0.22], [fx + 0.04, y + 0.48, fz + s * 0.4]);
  q.box('stone', STONE, [0.6, 0.24, 1.1], [fx + 0.03, y + 0.98, fz]); q.box('wood', TIMBER_L, [0.7, 0.08, 1.24], [fx, y + 1.13, fz]); q.box('stone', STONE, [0.42, h1 - F - 1.16, 0.72], [fx + 0.12, (y + 1.17 + h1) / 2, fz]); q.box('flat', '#2a1c22', [0.04, 0.8, 0.6], [fx + 0.27, y + 0.46, fz]);
  for (const s of [-1, 1]) q.cyl('bark', '#6a4636', 0.06, 0.06, 0.5, [fx - 0.02, y + 0.16, fz + s * 0.08], { r: [PI / 2, 0, s * 0.3], seg: 6 });
  for (const [a, c, h, col, k] of [[0, 0, 0.42, '#ff7a28', 1.8], [0.02, 0.12, 0.3, '#ff9a30', 1.8], [0.02, -0.12, 0.28, '#ff9a30', 1.8], [-0.05, 0.02, 0.24, '#ffe07a', 2]]) q.add(new THREE.ConeGeometry(0.085, h, 6), 'glow', glowColor(col, k), { p: [fx + a, y + 0.2 + h / 2, fz + c] });
  for (const [c, col] of [[-0.45, '#b46bff'], [-0.3, '#4fe0f0'], [0.42, '#ffb04a']]) { q.cyl('glow', glowColor(col, 1.2), 0.055, 0.04, 0.13, [fx - 0.1, y + 1.24, fz + c], { seg: 7 }); q.cyl('flat', '#c8b48c', 0.025, 0.025, 0.05, [fx - 0.1, y + 1.33, fz + c], { seg: 6 }); }
  // table, stools and supper
  const tx = 1.2, tz = 0.85;
  q.cyl('wood', '#b87f54', 0.42, 0.42, 0.07, [tx, y + 0.46, tz], { seg: 12 }); q.cyl('wood', TIMBER, 0.12, 0.07, 0.44, [tx, y + 0.22, tz], { seg: 7 });
  for (const [a, c] of [[-0.62, 0.05], [0.42, -0.6]]) { q.cyl('wood', '#a8714a', 0.17, 0.17, 0.06, [tx + a, y + 0.28, tz + c], { seg: 9 }); for (let i = 0; i < 3; i++) q.limb('wood', TIMBER, [tx + a + Math.cos(i * 2.1) * 0.13, y, tz + c + Math.sin(i * 2.1) * 0.13], [tx + a + Math.cos(i * 2.1) * 0.08, y + 0.26, tz + c + Math.sin(i * 2.1) * 0.08], 0.025, 0.025, { seg: 4 }); }
  q.box('flat', '#7c2130', [0.28, 0.05, 0.2], [tx - 0.1, y + 0.52, tz + 0.1], { r: [0, 0.4, 0] }); q.box('flat', '#fff4e2', [0.25, 0.03, 0.17], [tx - 0.1, y + 0.55, tz + 0.1], { r: [0, 0.4, 0] });
  q.cyl('flat', '#8a96a8', 0.07, 0.08, 0.12, [tx + 0.18, y + 0.56, tz - 0.02], { seg: 8 }); q.cyl('flat', '#fff4e2', 0.03, 0.03, 0.12, [tx, y + 0.56, tz - 0.2], { seg: 6 }); q.add(new THREE.ConeGeometry(0.03, 0.09, 5), 'glow', glowColor('#ffd070', 2.2), { p: [tx, y + 0.67, tz - 0.2] });
  // the storage chest by the front wall; its lid opens
  const lx = -1.75, lz = 1.32, box = new Builder(), top = new Builder();
  box.box('wood', '#8a5638', [0.78, 0.36, 0.46], [0, 0.19, 0]); for (const s of [-1, 1]) box.box('flat', '#e0a13a', [0.06, 0.38, 0.48], [s * 0.3, 0.195, 0]); box.box('flat', '#3a2430', [0.68, 0.02, 0.36], [0, 0.375, 0]);
  for (let i = 0; i < 14; i++) box.rock(i % 3 ? 'flat' : 'glow', i % 3 ? '#f0b83c' : glowColor('#ffd060', 1.3), 0.06, [(r() - 0.5) * 0.55, 0.37, (r() - 0.5) * 0.24], { r: [r() * 3, r() * 3, 0] });
  top.cyl('wood', '#9c6644', 0.23, 0.23, 0.78, [0, 0, -0.23], { r: [0, 0, PI / 2], seg: 12, s: [0.62, 1, 1] }); for (const s of [-1, 1]) top.cyl('flat', '#e0a13a', 0.24, 0.24, 0.06, [s * 0.3, 0, -0.23], { r: [0, 0, PI / 2], seg: 12, s: [0.62, 1, 1] }); top.box('flat', '#ffd45e', [0.12, 0.13, 0.05], [0, -0.03, -0.47]);
  const chest = box.build('chest'), lid = top.build('lid'); chest.position.set(lx, y, lz); lid.position.set(0, 0.38, 0.23); chest.add(lid); house.add(chest);
  const room = q.build('room'), rug = rugB.build('rug'), blanket = bedB.build('blanket'), pictures = []; house.add(room, rug, blanket);

  // the original 2D HyperLoot art as portraits
  [[art.art0, [-X + T + 0.03, 1.36, 1.2], PI / 2], [art.art2, [X - T - 0.03, 1.42, 0.05], -PI / 2]].forEach(([map, p, ry]) => {
    const f = new THREE.Group(); f.position.set(...p); f.rotation.y = ry; f.name = 'portrait';
    const fb = new Builder(); fb.box('wood', '#d79a32', [0.56, 0.74, 0.04], [0, 0, 0]); f.add(fb.build());
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.47, 0.65), new THREE.MeshLambertNodeMaterial({ map })); m.position.z = 0.024; m.receiveShadow = true; f.add(m); pictures.push(m);
    f.position.x += ry > 0 ? 0.03 : -0.03; walls[ry > 0 ? 3 : 1].add(f);
  });
  { // all the friends in one photo, above the bed
    const f = new THREE.Group(), fb = new Builder(); f.position.set(-X + T + 0.06, 1.42, -0.68); f.rotation.y = PI / 2; f.name = 'portrait'; fb.box('wood', '#d79a32', [1.08, 0.75, 0.04], [0, 0, 0]); f.add(fb.build());
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.99, 0.66), new THREE.MeshLambertNodeMaterial({ map: art.friends })); m.position.z = 0.024; m.receiveShadow = true; f.add(m); walls[3].add(f);
  }

  // ---------------------------------------------------------------- door, hinged on its left edge
  const d = new Builder(), q2 = DR - 0.02;
  d.cyl('wood', '#4fa75c', q2, q2, 0.08, [q2, q2, 0], { r: [PI / 2, 0, 0], seg: 28 });
  for (const e of [-1, 1]) { for (let i = -3; i <= 3; i++) { const x = i * 0.17, h = Math.sqrt(q2 * q2 - x * x) - 0.06; d.box('flat', '#35734a', [0.022, h * 2, 0.02], [q2 + x + 0.0, q2, e * 0.036]); } d.add(new THREE.TorusGeometry(q2 - 0.05, 0.035, 4, 28), 'wood', '#35734a', { p: [q2, q2, e * 0.04] }); d.ball('flat', '#ffcf5a', 0.075, [q2, q2, e * 0.08]); d.cyl('flat', '#d79a32', 0.1, 0.1, 0.02, [q2, q2, e * 0.05], { r: [PI / 2, 0, 0], seg: 10 }); }
  const door = d.build('door'), sill = DY - q2; door.position.set(dx - q2, sill, Z - T / 2); house.add(door);

  for (const g of plants) for (const k of ['leaves', 'sprites', 'turf', 'soil']) if (g[k] && (g[k].isMesh || g[k].n)) { const m = g[k].isMesh ? g[k] : g[k].build(); m.name = 'greenery'; m.position.set(-HOUSE.x, 0, -HOUSE.z); g.o.add(m); g.o.userData.green = [...(g.o.userData.green || []), m]; }

  // `open` 0..1 says how much the house is laid open; walls towards the viewer sink, the roof lifts off
  const now = [0, 0, 0, 0, 0, 0]; let doorA = 0, lidA = 0;
  const update = (dt, yaw, open, near) => {
    const k = 1 - Math.exp(-dt * 6);
    walls.forEach((o, f) => {
      const want = open * (Math.cos(sides[f][0] - yaw) > 0.12 ? 1 : 0); now[f] += (want - now[f]) * k; if (Math.abs(want - now[f]) < 0.002) now[f] = want;
      o.scale.y = lerp(1, 0.17, now[f]); if (f) o.visible = now[4] > 0.3 || open > 0 && now[4] > 0.15; (o.userData.green || []).forEach(g => { g.visible = now[f] < 0.06; });
    });
    now[4] += (open - now[4]) * k; if (Math.abs(open - now[4]) < 0.002) now[4] = open;
    const e = now[4]; roof.visible = e < 0.97; roof.position.y = e * 1.2; roof.scale.setScalar(Math.max(0.01, 1 - e * e));
    doorA += ((near ? 1 : 0) - doorA) * k; door.rotation.y = doorA * 1.75; door.scale.y = lerp(1, 0.17, now[0]); lidA += ((api.lid ? 1 : 0) - lidA) * k; lid.rotation.x = lidA * 1.3;
    return e;
  };
  const api = { house, walls, roof, door, room, rug, blanket, pictures, chest, lid: 0, moving: [...walls, roof, door, chest], update }; return api;
}
