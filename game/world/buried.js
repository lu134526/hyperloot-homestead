// What has been lost in the ground: real things that stick half out of the four sides, each in a hollow of loose earth.
import * as THREE from 'three/webgpu';
import { glowColor, crystals } from '../engine/builder.js';
import { faceTurn } from '../engine/block.js';
import { Builder, field, front, mixed } from './pets.js';
import { S, rng } from './layout.js';

const PI = Math.PI, GOLD = '#f0b83c', GOLD_L = '#ffd970', IRON = '#c9cede', DARK = '#8b8fa6', WOOD = '#8a5638', WOOD_L = '#a8703f';
// [what, face, along it, height, turned, size], clear of the hollows and of the stairs. sideTexture darkens the earth there
export const BURIED = [
  ['chest', 0, 2.2, -2.35, 0.2, 1.1], ['sword', 0, 4.0, -1.75, -0.75, 1.1], ['potion', 0, 0.85, -1.45, 0.45, 1], ['gem', 0, 4.55, -3.2, 0.2, 1.1], ['skull', 0, -4.2, -1.75, -0.25, 1], ['urn', 0, -3.9, -3.2, 0.75, 1.05], ['gold', 0, 0.95, -3.45, 0, 1],
  ['sword', 1, 0.35, -2.35, 0.7, 1.15], ['chest', 1, 2.6, -1.8, -0.22, 1.1], ['urn', 1, 1.75, -3.35, -0.7, 1.05], ['gem', 1, 4.3, -2.85, -0.2, 1.15], ['potion', 1, 4.7, -1.45, -0.4, 1], ['gold', 1, 3.3, -3.65, 0.5, 0.9], ['skull', 1, -5.05, -2.7, 0.2, 0.95],
  ['skull', 2, 3.3, -1.7, 0.25, 1], ['gem', 2, 4.75, -1.0, 0, 0.95], ['chest', 2, 3.4, -3.3, 0.2, 1.05],
  ['potion', 3, 3.1, -1.5, -0.4, 1], ['sword', 3, 4.5, -2.4, 0.8, 1.1], ['gold', 3, 3.1, -3.4, 0, 1.05], ['skull', 3, 4.9, -3.6, -0.2, 0.9],
];

const coin = (b, x, y, z, r) => { b.cyl('flat', GOLD, 0.06, 0.06, 0.022, [x, y, z], { r, seg: 14 }); b.cyl('flat', GOLD_L, 0.043, 0.043, 0.027, [x, y, z], { r, seg: 12 }); };
const lathe = (b, mat, c, pts, o = {}) => b.add(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 16), mat, c, o);
// x to the right, y up, z out of the wall; the wall is at 0
const MAKE = {
  chest(b, r) {
    b.box('wood', WOOD, [0.6, 0.3, 0.4], [0, -0.08, 0.02]); for (const y of [-0.16, 0]) b.box('flat', '#5e3828', [0.605, 0.012, 0.405], [0, y, 0.02]);
    const lid = { p: [0, 0.075, -0.17], r: [-0.42, 0, 0] }, q = new THREE.Matrix4().compose(new THREE.Vector3(...lid.p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...lid.r)), new THREE.Vector3(1, 1, 1)), m = b.m.clone(); // it stands a little open
    for (let i = 0; i < 9; i++) coin(b, -0.22 + i * 0.055, 0.08 + (i % 3) * 0.02, 0.1 + (i % 2) * 0.05, [0.5 + r() * 0.8, 0, r() - 0.5]);
    b.add(new THREE.OctahedronGeometry(0.05), 'glow', glowColor('#4fe0f0', 1.1), { p: [0.11, 0.13, 0.13], r: [0.3, 0.5, 0.2] });
    b.m.multiply(q); b.add(new THREE.CylinderGeometry(0.2, 0.2, 0.61, 14, 1, false, 0, PI).rotateZ(PI / 2).rotateX(0), 'wood', WOOD_L, { p: [0, 0.01, 0.19], r: [0, 0, 0] });
    for (const x of [-0.22, 0.22]) b.add(new THREE.CylinderGeometry(0.212, 0.212, 0.06, 14, 1, false, 0, PI).rotateZ(PI / 2), 'flat', GOLD, { p: [x, 0.01, 0.19] }); b.box('flat', GOLD, [0.63, 0.035, 0.42], [0, 0.0, 0.19]); b.m.copy(m);
    for (const x of [-0.22, 0.22]) b.box('flat', GOLD, [0.06, 0.31, 0.42], [x, -0.08, 0.02]); b.box('flat', GOLD, [0.62, 0.035, 0.42], [0, 0.055, 0.02]); b.box('flat', GOLD_L, [0.11, 0.13, 0.03], [0, 0, 0.235]); b.box('flat', '#3a2430', [0.025, 0.05, 0.012], [0, -0.01, 0.252]);
  },
  sword(b) {
    const blade = new THREE.CylinderGeometry(0.075, 0.075, 0.62, 4); b.add(blade, 'flat', IRON, { p: [0, 0.22, 0.05], s: [1, 1, 0.34] }); b.add(new THREE.ConeGeometry(0.075, 0.16, 4), 'flat', IRON, { p: [0, 0.605, 0.05], s: [1, 1, 0.34] }); b.box('flat', DARK, [0.018, 0.5, 0.055], [0, 0.18, 0.05]);
    b.limb('flat', GOLD, [-0.2, -0.13, 0.06], [0.2, -0.13, 0.06], 0.036, 0.036, { seg: 8 }); for (const s of [-1, 1]) b.ball('flat', GOLD_L, 0.05, [s * 0.21, -0.12, 0.06], { detail: 2 }); b.ball('flat', '#d8403c', 0.04, [0, -0.13, 0.095], { s: [1, 1, 0.6], detail: 2 });
    b.limb('flat', '#6a3a30', [0, -0.14, 0.05], [0, -0.36, 0.05], 0.034, 0.03, { seg: 8 }); for (const y of [-0.2, -0.26, -0.32]) b.cyl('flat', '#a8643f', 0.037, 0.037, 0.018, [0, y, 0.05], { seg: 8, r: [0, 0, 0.25] }); b.ball('flat', GOLD, 0.055, [0, -0.4, 0.05], { detail: 2 });
  },
  skull(b) {
    const f = field([[0, 0.05, 0, 0.18, 0.165, 0.175], [0, -0.09, 0.07, 0.105, 0.075, 0.09]], 0.07); b.skin(f, [0, 0, 0], (x, y) => mixed('#efe4cf', '#b9a58e', Math.max(0, 0.4 - (y + 0.12) * 3)), { w: 32, h: 24 });
    for (const s of [-1, 1]) b.ball('flat', '#2a1d2c', 0.05, [s * 0.072, 0.015, front(f, s * 0.072, 0.015) - 0.012], { s: [1, 1.15, 0.55], detail: 2 }); b.add(new THREE.ConeGeometry(0.024, 0.045, 3), 'flat', '#2a1d2c', { p: [0, -0.052, front(f, 0, -0.052)], s: [1, 1, 0.5] });
    for (const x of [-0.045, -0.015, 0.015, 0.045]) b.box('flat', '#fbf4e4', [0.026, 0.045, 0.02], [x, -0.125, front(f, x, -0.11)]); b.box('flat', '#8f7c6c', [0.012, 0.09, 0.01], [0.075, 0.145, front(f, 0.075, 0.145)], { r: [-0.6, 0, 0.5] });
  },
  potion(b) {
    lathe(b, 'flat', '#e0483a', [[0, -0.2], [0.12, -0.19], [0.165, -0.11], [0.16, -0.03], [0.11, 0.045], [0.05, 0.075]], { p: [0, 0, 0.05] }); lathe(b, 'flat', '#d6ecf0', [[0.05, 0.07], [0.046, 0.16], [0.066, 0.17], [0.066, 0.195], [0.04, 0.2]], { p: [0, 0, 0.05] });
    b.cyl('flat', '#a2704a', 0.04, 0.048, 0.08, [0, 0.225, 0.05], { seg: 10 }); b.ball('flat', '#ffb0a0', 0.035, [-0.075, -0.045, 0.175], { s: [0.6, 1.5, 0.4], r: [0, -0.4, 0.3], detail: 2 }); b.cyl('flat', GOLD, 0.057, 0.057, 0.022, [0, 0.085, 0.05], { seg: 14 });
  },
  urn(b, r) {
    lathe(b, 'flat', '#b9674a', [[0, -0.26], [0.09, -0.26], [0.19, -0.1], [0.185, 0.03], [0.1, 0.13], [0.09, 0.17], [0.135, 0.21], [0.11, 0.21], [0.07, 0.15]], { p: [0, 0, 0.03] }); b.cyl('flat', '#e8c08a', 0.193, 0.193, 0.03, [0, -0.07, 0.03], { seg: 18 }); b.cyl('flat', '#7d3f35', 0.19, 0.188, 0.018, [0, -0.02, 0.03], { seg: 18 });
    for (let i = 0; i < 10; i++) coin(b, (r() - 0.5) * 0.24, 0.23 + r() * 0.16, 0.06 + r() * 0.1, [r() * 3, r(), r() * 3]);
  },
  gem(b, r) {
    crystals(b, [0, -0.1, -0.06], [0, 0.45, 1], ['#7a3fd0', '#a86bf0', '#e8c8ff'], 6, 0.42, r); for (let i = 0; i < 6; i++) b.rock('stone', '#6a6290', 0.09, [Math.cos(i * 1.05) * 0.21, -0.06 + Math.sin(i * 1.05) * 0.18, 0], { r: [r() * 3, r() * 3, 0] });
  },
  gold(b, r) {
    b.rock('stone', '#6f6892', 0.22, [0, 0, -0.03], { r: [0.4, 0.9, 0.2], s: [1.25, 0.9, 0.8] }); for (let i = 0; i < 8; i++) { const a = i * 2.4, q = 0.05 + 0.055 * Math.sqrt(i) * 1.1; b.rock('flat', i % 3 ? GOLD : GOLD_L, 0.05 + r() * 0.025, [Math.cos(a) * q * 1.2, Math.sin(a) * q * 0.9, 0.13 - q * 0.25], { r: [r() * 3, r() * 3, 0] }); }
  },
};

export function buildBuried() {
  const b = new Builder(), r = rng(311), m = new THREE.Matrix4(); b.dry = false;
  for (const [what, f, s, y, a, k] of BURIED) {
    const base = faceTurn(f).multiply(m.makeTranslation(s, y, S)); b.m.copy(base).multiply(new THREE.Matrix4().makeRotationZ(a)).scale(new THREE.Vector3(k, k, k)); MAKE[what](b, r);
    b.m.copy(base); const [w, h] = { chest: [0.36, 0.22], sword: [0.2, 0.12], skull: [0.2, 0.17], potion: [0.19, 0.18], urn: [0.22, 0.2], gem: [0.26, 0.22], gold: [0.28, 0.2] }[what], deep = y < -2.6, tones = deep ? ['#4c457e', '#5b5482', '#3b3566'] : ['#85564f', '#9a6a58', '#6f4748'];
    const n = 11; for (let i = 0; i < n; i++) { const t = PI + (i + 0.5) / n * PI, q = 0.95 + r() * 0.35, z = 0.05 + r() * 0.05; b.rock(deep ? 'stone' : 'flat', tones[i % 3], 0.055 + r() * 0.06, [Math.cos(t) * w * k * q * 1.1, Math.sin(t) * h * k * q, z], { r: [r() * 3, r() * 3, r() * 3], s: [1.25, 0.85, 1] }); } // clods that still hold it from below
    for (let i = 0; i < 4; i++) { const t = r() * PI; b.rock(deep ? 'stone' : 'flat', tones[i % 3], 0.035 + r() * 0.035, [Math.cos(t) * w * k * 1.35, Math.sin(t) * h * k * 1.35, 0.01], { r: [r() * 3, r() * 3, 0] }); }
  }
  // small crystals along the cracks of the dark rock
  for (const [f, s, y, c] of [[0, 3.2, -3.55, 0], [0, -5.0, -3.5, 1], [0, 5.2, -2.3, 1], [1, 5.2, -3.6, 0], [1, 1.0, -3.0, 1], [2, 5.2, -3.5, 0], [2, -5.2, -3.3, 1], [3, 5.3, -2.9, 1], [3, 3.9, -3.5, 0]]) { b.m.copy(faceTurn(f)); crystals(b, [s, y, S - 0.04], [r() - 0.5, 0.5, 1], c ? ['#2f8fd8', '#4fe0f0', '#d8fbff'] : ['#6a35b8', '#a86bf0', '#ecd4ff'], 4, 0.24, r); }
  b.m.identity(); return b.build('buried');
}
