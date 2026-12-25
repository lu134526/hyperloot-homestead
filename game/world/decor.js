// Things to buy and put up in the garden, and the guests they attract.
import * as THREE from 'three/webgpu';
import { Builder, glowColor } from '../engine/builder.js';
import { U } from '../engine/shared.js';
import { HOUSE, E, height, pathD, pathX, clamp, lerp } from './layout.js';
import { FISHING, TENDING, SWING, luck, koi } from './chores.js';
import { buildCherry } from './garden.js';
import { TREATS } from './feast.js';
import { buildPortal } from './portal.js';
import { rabbit } from './pets.js';
import { BOSSES, SPECIAL, makeMonster } from './monsters.js';
import { cat, catLife, butterfly, turn, Builder as Pet } from './critters.js';

const PI = Math.PI, R = Math.random, between = (a, b) => a + R() * (b - a);

// ---------------------------------------------------------------- who can turn up, for the collection
export const BIRDS = [
  { id: 'robin', name: 'Robin', a: '#8a6a58', b: '#f0703c' }, { id: 'bluebird', name: 'Bluebird', a: '#4f8fe0', b: '#f4d8c0' }, { id: 'canary', name: 'Canary', a: '#ffd84a', b: '#fff2b0' },
  { id: 'owl', name: 'Night Owl', a: '#7a5c50', b: '#e8d0a8', rare: 'Uncommon', night: true }, { id: 'phoenix', name: 'Baby Phoenix', a: '#ff5a3c', b: '#ffd45e', rare: 'Legendary', chance: 0.02 },
];
export const FLIES = [{ id: 'rosewing', name: 'Rosewing', a: '#ff9ac4', b: '#e85a94' }, { id: 'bluewing', name: 'Bluewing', a: '#8fc4ff', b: '#4f7ff0' }, { id: 'sunwing', name: 'Sunwing', a: '#ffe45e', b: '#ff9a3c' }];
export const GUESTS = [{ id: 'misty', name: 'Misty', a: '#a8b0c4', stripe: '#6f7890', hint: 'Loves a Cat House' }, { id: 'frosty', name: 'Frosty', a: '#f4f8ff', hint: 'Made of snow' }, { id: 'hedgehog', name: 'Hedgehog', a: '#8a6248', rare: 'Uncommon', hint: 'Cozy Lv 3, evenings' }, { id: 'fox', name: 'Fox', a: '#f08040', rare: 'Rare', hint: 'Cozy Lv 5, nights' }];
export const STARS = [{ id: 'bear', name: 'Little Bear', a: '#ffffff' }, { id: 'planet', name: 'Ringed Planet', a: '#ffc87a', rare: 'Uncommon', chance: 0.22 }, { id: 'shooting', name: 'Shooting Star', a: '#fff2b0', rare: 'Rare', chance: 0.12 }, { id: 'comet', name: 'Comet', a: '#8fe9ff', rare: 'Legendary', chance: 0.03 }];

// ---------------------------------------------------------------- the catalogue
// solid: circles [x, z, radius];  use: where the hero stands;  seat: [x, y, z, turn] and pose;  glow: [y, colour, power];  cost: what one of them takes, never coins;  pts: cozy points
const PLANT = (id, name, a, b, fly) => ({ id, name, tab: 'Garden', pts: 5, max: 1, cost: { grass: 80, veg: 20 }, note: 'Brings a butterfly', solid: [[-0.2, 0, 0.18], [0.2, 0, 0.18]], fly, build(q) {
  q.box('wood', '#a8643f', [0.84, 0.24, 0.38], [0, 0.12, 0]); q.box('wood', '#c4804e', [0.9, 0.05, 0.44], [0, 0.23, 0]); q.box('flat', '#54392f', [0.76, 0.04, 0.3], [0, 0.25, 0]);
  for (let i = 0; i < 11; i++) { const x = -0.33 + (i % 6) * 0.13 + (i > 5 ? 0.065 : 0), z = i > 5 ? 0.08 : -0.07, h = 0.2 + ((i * 7) % 5) * 0.035; q.limb('flat', '#4f9443', [x, 0.25, z], [x, 0.25 + h, z], 0.012, 0.012, { seg: 4 }); q.ball('flat', i % 3 ? a : b, 0.062, [x, 0.28 + h, z], { s: [1, 0.7, 1] }); q.ball('flat', '#ffe07a', 0.025, [x, 0.325 + h, z]); q.ball('flat', '#6bad48', 0.05, [x + 0.04, 0.29, z], { s: [1, 0.5, 0.6] }); }
} });
export const DECOR = [
  PLANT('roses', 'Rose Planter', '#ff8ab8', '#ffd6e4', 0), PLANT('bells', 'Bluebell Planter', '#6f9cf4', '#c4d8ff', 1), PLANT('suns', 'Sunny Planter', '#ffc83c', '#fff0a0', 2),
  { id: 'sakura', name: 'Cherry Tree', tab: 'Garden', pts: 0, max: 1, cost: {}, note: 'A second one for the garden, if you like', solid: [[0, 0, 0.2]], build(q, g) { g.add(buildCherry(q)); } },
  { id: 'birdhouse', name: 'Bird House', tab: 'Garden', pts: 8, max: 1, cost: { grass: 120, veg: 30 }, note: 'Birds come to visit', solid: [[0, 0, 0.1]], perch: [0, 1.27, 0.27], build(q) {
    q.limb('wood', '#8a5a40', [0, -0.05, 0], [0, 1.1, 0], 0.05, 0.04, { seg: 6 }); q.box('wood', '#6fb0b8', [0.34, 0.34, 0.3], [0, 1.28, 0]); q.box('flat', '#2a1d27', [0.11, 0.11, 0.02], [0, 1.33, 0.155]); q.box('wood', '#c4804e', [0.05, 0.03, 0.2], [0, 1.2, 0.22]);
    for (const s of [-1, 1]) q.box('flat', '#e0705a', [0.3, 0.05, 0.42], [s * 0.1, 1.52, 0], { r: [0, 0, -s * 0.72] });
  } },
  { id: 'bath', name: 'Bird Bath', tab: 'Garden', pts: 8, max: 1, cost: { grass: 120, fish: 15 }, note: 'More birds, more often', solid: [[0, 0, 0.26]], perch: [0.22, 0.66, 0], build(q) {
    q.cyl('stone', '#b8b0b8', 0.2, 0.16, 0.1, [0, 0.05, 0], { seg: 8 }); q.cyl('stone', '#c8c0c8', 0.09, 0.08, 0.5, [0, 0.32, 0], { seg: 8 }); q.cyl('stone', '#b8b0b8', 0.12, 0.32, 0.12, [0, 0.6, 0], { seg: 10 }); q.cyl('flat', '#5fd0dc', 0.27, 0.27, 0.02, [0, 0.655, 0], { seg: 10 });
  } },
  { id: 'cathouse', name: 'Cat House', tab: 'Garden', pts: 14, max: 1, cost: { grass: 300, fish: 40, eggs: 15 }, note: 'Misty the cat moves in', solid: [[0, 0, 0.32], [0, 0.52, 0.17]], build(q) {
    q.box('wood', '#e0b070', [0.66, 0.46, 0.52], [0, 0.25, 0]); q.box('flat', '#3a2630', [0.28, 0.32, 0.02], [0, 0.19, 0.265]); for (const s of [-1, 1]) { q.box('flat', '#5a7fc0', [0.5, 0.06, 0.66], [s * 0.18, 0.61, 0], { r: [0, 0, -s * 0.62] }); q.add(new THREE.ConeGeometry(0.08, 0.16, 4), 'flat', '#46689e', { p: [s * 0.2, 0.76, 0.2] }); }
    q.box('wood', '#fff3dc', [0.3, 0.1, 0.02], [0, 0.42, 0.27]); q.cyl('flat', '#e0705a', 0.24, 0.24, 0.04, [0, 0.03, 0.52], { seg: 10 });
  } },
  { id: 'beebox', name: 'Bee Box', tab: 'Garden', pts: 12, max: 1, cost: { grass: 250, veg: 60, comb: 12 }, note: 'Honeycombs grow 50% faster', solid: [[0, 0, 0.27]], build(q) {
    for (const x of [-1, 1]) for (const z of [-1, 1]) q.box('wood', '#8a5a40', [0.06, 0.2, 0.06], [x * 0.18, 0.08, z * 0.15]); q.box('wood', '#fff0cc', [0.5, 0.26, 0.42], [0, 0.3, 0]); q.box('wood', '#ffc84e', [0.48, 0.2, 0.4], [0, 0.54, 0]); q.box('wood', '#fff0cc', [0.48, 0.14, 0.4], [0, 0.71, 0]); q.box('flat', '#5f9fb4', [0.58, 0.05, 0.5], [0, 0.805, 0]);
    q.box('flat', '#33202a', [0.26, 0.045, 0.02], [0, 0.215, 0.212]); q.box('wood', '#c4804e', [0.36, 0.03, 0.14], [0, 0.175, 0.27]); for (const y of [0.54, 0.71]) q.box('flat', '#8a5420', [0.14, 0.03, 0.02], [0, y, 0.207]);
    for (const [x, y, z] of [[-0.09, 0.21, 0.29], [0.12, 0.36, 0.235], [0.17, 0.87, 0.1]]) { q.ball('flat', '#ffb81e', 0.036, [x, y, z], { s: [1.3, 0.9, 0.9] }); q.ball('flat', '#33222c', 0.022, [x + 0.045, y, z]); q.ball('flat', '#eef8ff', 0.026, [x - 0.005, y + 0.036, z], { s: [0.8, 0.4, 1.3] }); }
  } },
  { id: 'fire', name: 'Campfire', tab: 'Relax', pts: 10, max: 1, cost: { grass: 100, fish: 5 }, note: 'Sit by the fire and cook your meals', solid: [[0, 0, 0.36], [0, 0.86, 0.17], [-0.79, 0.34, 0.17], [0.79, 0.34, 0.17]], use: [0, 1.34], seat: [0, 0.33, 0.84, PI], more: [[-0.79, 0.34, -1.26, 0.53], [0.79, 0.34, 1.26, 0.53]], rest: 1.2, glow: [0.5, '#ff8a3c', 4.5], build(q, g) {
    for (let i = 0; i < 9; i++) q.rock('stone', i % 2 ? '#8f879c' : '#a79fae', 0.09, [Math.cos(i * 0.698) * 0.31, 0.04, Math.sin(i * 0.698) * 0.31], { r: [i, i * 2, 0] });
    for (let i = 0; i < 4; i++) q.limb('bark', '#6a4636', [Math.cos(i * 1.57) * 0.2, 0.03, Math.sin(i * 1.57) * 0.2], [0, 0.22, 0], 0.045, 0.035, { seg: 5 });
    // three stools cut from a trunk, each with a cushion, and flat stones to put the feet on
    [[0, 0.86, '#c8433f', '#f0c25a'], [-0.79, 0.34, '#4a63b0', '#dfe5ff'], [0.79, 0.34, '#7d5fc0', '#f3d9ff']].forEach(([x, z, c, c2], i) => {
      q.cyl('bark', '#8a5f45', 0.165, 0.19, 0.24, [x, 0.11, z], { seg: 10 }); q.cyl('flat', '#ecc792', 0.155, 0.155, 0.015, [x, 0.235, z], { seg: 12 }); for (let k = 0; k < 4; k++) { const a = k * 1.57 + i + 0.4; q.limb('bark', '#7a5240', [x + Math.cos(a) * 0.13, 0.09, z + Math.sin(a) * 0.13], [x + Math.cos(a) * 0.24, 0.0, z + Math.sin(a) * 0.24], 0.05, 0.02, { seg: 5 }); }
      q.ball('flat', c, 0.16, [x, 0.27, z], { s: [1.04, 0.32, 1.04] }); q.cyl('flat', c2, 0.166, 0.166, 0.018, [x, 0.268, z], { seg: 14 }); q.ball('flat', c2, 0.026, [x, 0.322, z], { s: [1, 0.5, 1] });
      const k = 0.52 / Math.hypot(x, z); q.rock('stone', i % 2 ? '#a79fae' : '#b8b0b8', 0.12, [x * k, 0.02, z * k], { s: [1.25, 0.22, 1], r: [0, i * 1.3, 0] });
    });
    const f = new Builder(); for (const [x, z, h, c, k] of [[0, 0, 0.5, '#ff7a28', 1.9], [0.09, 0.06, 0.34, '#ff9a30', 1.9], [-0.09, 0.03, 0.36, '#ff9a30', 1.9], [0, -0.08, 0.28, '#ffe07a', 2.2]]) f.add(new THREE.ConeGeometry(0.1, h, 6), 'glow', glowColor(c, k), { p: [x, 0.1 + h / 2, z] }); g.userData.flame = f.build('flame'); g.add(g.userData.flame);
  } },
  { id: 'tea', name: 'Tea Table', tab: 'Relax', pts: 12, max: 1, cost: { grass: 200, veg: 80, eggs: 15 }, note: 'A dry seat, even in the rain', solid: [[0, 0, 0.3], [0, 0.62, 0.16]], use: [0, 1.06], seat: [0, 0.31, 0.6, PI], rest: 1.25, build(q) {
    q.cyl('wood', '#b87f54', 0.34, 0.34, 0.05, [0, 0.4, 0], { seg: 12 }); q.limb('wood', '#8a5a40', [0, -0.05, 0], [0, 1.72, 0], 0.035, 0.03, { seg: 6 }); q.cyl('flat', '#fff3dc', 0.3, 0.3, 0.015, [0, 0.43, 0], { seg: 12 });
    for (let i = 0; i < 8; i++) for (const e of [0, 1]) q.add(flap(i, 0.98, 0.34, e), 'flat', e ? '#7a4a3a' : i % 2 ? '#fff3dc' : '#4f9f8c', { p: [0, 1.68, 0] }); q.ball('flat', '#ffd45e', 0.05, [0, 1.87, 0]);
    q.ball('flat', '#d8483f', 0.085, [-0.12, 0.52, 0.06]); q.limb('flat', '#d8483f', [-0.05, 0.5, 0.06], [0.02, 0.57, 0.06], 0.02, 0.014, { seg: 5 }); q.ball('flat', '#ffd45e', 0.02, [-0.12, 0.61, 0.06]); for (const [x, z] of [[0.12, 0.14], [0.02, -0.18]]) { q.cyl('flat', '#ffffff', 0.03, 0.045, 0.06, [x, 0.47, z], { seg: 8 }); q.cyl('flat', '#b87840', 0.036, 0.036, 0.01, [x, 0.5, z], { seg: 8 }); }
    q.cyl('wood', '#c4804e', 0.17, 0.17, 0.06, [0, 0.28, 0.62], { seg: 9 }); for (let i = 0; i < 3; i++) q.limb('wood', '#7a4a36', [Math.cos(i * 2.1) * 0.14, 0, 0.62 + Math.sin(i * 2.1) * 0.14], [Math.cos(i * 2.1) * 0.08, 0.27, 0.62 + Math.sin(i * 2.1) * 0.08], 0.022, 0.022, { seg: 4 });
  } },
  { id: 'hammock', name: 'Hammock', tab: 'Relax', pts: 14, max: 1, cost: { grass: 500, veg: 100 }, note: 'The best rest: stamina back 50% faster', solid: [[0, -0.98, 0.09], [0, 0.98, 0.09], [0, -0.45, 0.2], [0, 0, 0.22], [0, 0.45, 0.2]], use: [0.62, 0], seat: [0, 0.4, 0.5, 0], lie: true, rest: 1.5, build(q) {
    for (const s of [-1, 1]) { q.limb('wood', '#8a5a40', [0, -0.05, s * 1.0], [0, 1.02, s * 1.04], 0.06, 0.05, { seg: 6 }); for (const e of [-1, 0, 1]) q.limb('flat', '#fff3dc', [0, 0.92, s * 1.02], [e * 0.2, 0.62, s * 0.7], 0.01, 0.01, { seg: 4 }); }
    for (let i = 0; i < 12; i++) { const z = -0.7 + (i + 0.5) * (1.4 / 12), y = 0.3 + 0.32 * (z / 0.7) ** 2; for (const e of [-1, 0, 1]) q.box('flat', ['#e0705a', '#fff3dc', '#4f9f8c', '#fff3dc'][i % 4], [0.18, 0.025, 0.125], [e * 0.165, y + Math.abs(e) * 0.05, z], { r: [-Math.atan(0.64 * z / 0.49), 0, e * 0.4] }); }
  } },
  { id: 'scope', name: 'Telescope', tab: 'Relax', pts: 16, max: 1, cost: { fish: 60, eggs: 50, eth: 40 }, note: 'Clear nights: find stars for your collection', solid: [[0, 0, 0.22]], use: [0, 0.6], build(q) {
    for (let i = 0; i < 3; i++) q.limb('wood', '#8a5a40', [Math.cos(i * 2.094 + 0.5) * 0.26, -0.03, Math.sin(i * 2.094 + 0.5) * 0.26], [0, 0.78, 0], 0.025, 0.025, { seg: 5 }); q.ball('flat', '#ffcf5a', 0.05, [0, 0.8, 0]);
    q.limb('flat', '#35507c', [0, 0.72, 0.28], [0, 1.12, -0.42], 0.07, 0.09, { seg: 9 }); for (const k of [0.02, 0.5, 0.97]) { const y = lerp(0.72, 1.12, k), z = lerp(0.28, -0.42, k); q.cyl('flat', '#ffcf5a', 0.08 + k * 0.022, 0.08 + k * 0.022, 0.05, [0, y, z], { r: [-1.05, 0, 0], seg: 9 }); } q.limb('flat', '#2a2430', [0, 0.7, 0.32], [0, 0.66, 0.4], 0.035, 0.03, { seg: 7 });
  } },
  { id: 'snowman', name: 'Snowman', tab: 'Relax', pts: 4, max: 1, cost: {}, snow: true, note: 'Build one while snow lies. It melts later', solid: [[0, 0, 0.26]], use: [0, 0.68], build(q, g) {
    const part = (y, f) => { const p = new Pet(); f(p); const m = p.build(); m.position.y = y; g.add(m); return m; }, W = '#f4f8ff';
    g.userData.balls = [part(0, (p) => p.ball('flat', W, 0.27, [0, 0.22, 0], { detail: 2 })), part(0.4, (p) => { p.ball('flat', W, 0.2, [0, 0.15, 0], { detail: 2 }); for (const y of [0.1, 0.2]) p.ball('flat', '#2a2430', 0.022, [0, y, 0.19]); for (const s of [-1, 1]) p.limb('bark', '#6a4636', [s * 0.16, 0.18, 0], [s * 0.42, 0.34, 0.02], 0.016, 0.01, { seg: 4 }); }),
      part(0.7, (p) => { p.ball('flat', W, 0.15, [0, 0.12, 0], { detail: 2 }); p.add(new THREE.ConeGeometry(0.028, 0.16, 6), 'flat', '#f58a3c', { p: [0, 0.12, 0.21], r: [PI / 2, 0, 0] }); for (const s of [-1, 1]) p.ball('flat', '#2a2430', 0.02, [s * 0.055, 0.17, 0.13]); p.cyl('flat', '#d8483f', 0.15, 0.15, 0.06, [0, 0.0, 0], { seg: 10 }); p.box('flat', '#d8483f', [0.07, 0.2, 0.04], [0.09, -0.08, 0.15]); p.cyl('flat', '#35507c', 0.17, 0.17, 0.025, [0, 0.25, 0], { seg: 10 }); p.cyl('flat', '#35507c', 0.11, 0.1, 0.17, [0, 0.34, 0], { seg: 10 }); p.cyl('flat', '#ffcf5a', 0.113, 0.113, 0.04, [0, 0.28, 0], { seg: 10 }); })];
  } },
  { id: 'lantern', name: 'Stone Lantern', tab: 'Lights', pts: 6, max: 4, cost: { grass: 100 }, solid: [[0, 0, 0.17]], glow: [0.75, '#ffb45a', 3], build(q) {
    q.box('stone', '#a79fae', [0.32, 0.1, 0.32], [0, 0.04, 0]); q.cyl('stone', '#b8b0b8', 0.09, 0.07, 0.36, [0, 0.26, 0], { seg: 6 }); q.box('stone', '#a79fae', [0.28, 0.07, 0.28], [0, 0.46, 0]); q.box('glow', glowColor('#ffc766', 1.9), [0.17, 0.18, 0.17], [0, 0.58, 0]); for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) q.box('stone', '#8f879c', [0.045, 0.19, 0.045], [x * 0.095, 0.58, z * 0.095]); q.add(new THREE.ConeGeometry(0.29, 0.18, 4), 'stone', '#8f879c', { p: [0, 0.76, 0], r: [0, PI / 4, 0] }); q.ball('stone', '#a79fae', 0.045, [0, 0.87, 0]);
  } },
  { id: 'lights', name: 'String Lights', tab: 'Lights', pts: 10, max: 2, cost: { grass: 150, eggs: 15 }, solid: [[-0.95, 0, 0.08], [0.95, 0, 0.08]], glow: [1.2, '#ffc88a', 4], build(q) {
    for (const s of [-1, 1]) { q.limb('wood', '#8a5a40', [s * 0.95, -0.05, 0], [s * 0.95, 1.62, 0], 0.045, 0.035, { seg: 6 }); q.ball('flat', '#ffcf5a', 0.05, [s * 0.95, 1.65, 0]); }
    const y = (x) => 1.2 + 0.38 * (x / 0.95) ** 2; for (let i = 0; i < 10; i++) { const a = -0.95 + i * 0.19, c = a + 0.19; q.limb('flat', '#3a3040', [a, y(a), 0], [c, y(c), 0], 0.009, 0.009, { seg: 4 }); if (i) q.ball('glow', glowColor(['#ffd070', '#ff8a8a', '#8fe0ff', '#b8f08a'][i % 4], 1.9), 0.05, [a, y(a) - 0.06, 0]); }
  } },
  { id: 'honeylamp', name: 'Honey Lantern', tab: 'Lights', pts: 10, max: 2, cost: { grass: 80, comb: 10 }, solid: [[0, 0, 0.13]], glow: [0.8, '#ffb02e', 3.4], build(q) {
    q.cyl('stone', '#a79fae', 0.15, 0.12, 0.08, [0, 0.03, 0], { seg: 8 }); q.limb('wood', '#8a5a40', [-0.12, 0, 0], [-0.12, 1.12, 0], 0.04, 0.032, { seg: 6 }); q.limb('wood', '#8a5a40', [-0.15, 1.08, 0], [0.17, 1.12, 0], 0.03, 0.024, { seg: 6 }); q.limb('flat', '#3a3040', [0.12, 1.1, 0], [0.12, 0.96, 0], 0.01, 0.01, { seg: 4 });
    q.cyl('flat', '#b87f54', 0.1, 0.1, 0.05, [0.12, 0.94, 0], { seg: 6 }); q.cyl('glow', glowColor('#ffb42e', 1.9), 0.13, 0.13, 0.22, [0.12, 0.8, 0], { seg: 6 }); q.cyl('flat', '#d68a24', 0.145, 0.145, 0.035, [0.12, 0.69, 0], { seg: 6 }); q.cyl('flat', '#d68a24', 0.14, 0.14, 0.025, [0.12, 0.905, 0], { seg: 6 }); for (let i = 0; i < 6; i++) q.box('flat', '#d68a24', [0.018, 0.22, 0.018], [0.12 + Math.sin(i * PI / 3) * 0.13, 0.8, Math.cos(i * PI / 3) * 0.13]);
  } },
  { id: 'crystal', name: 'Crystal Lamp', tab: 'Lights', pts: 14, max: 2, cost: { eth: 60 }, solid: [[0, 0, 0.2]], glow: [0.6, '#8f9cff', 4], build(q) {
    for (let i = 0; i < 6; i++) q.rock('stone', i % 2 ? '#7f7892' : '#968ea6', 0.1, [Math.cos(i * 1.047) * 0.15, 0.04, Math.sin(i * 1.047) * 0.15], { r: [i, i * 2, 0] });
    for (const [x, z, h, r, a, b, c] of [[0, 0, 0.78, 0.13, 0, 0, '#8f9cff'], [0.13, 0.06, 0.46, 0.085, 0.1, -0.34, '#b4beff'], [-0.13, 0.05, 0.52, 0.085, 0.12, 0.32, '#7a86f0'], [0.01, -0.13, 0.42, 0.08, -0.32, 0, '#a8a0ff'], [0.02, 0.15, 0.3, 0.065, 0.36, -0.06, '#c8d0ff']]) q.add(new THREE.OctahedronGeometry(1), 'glow', glowColor(c, 1.35), { p: [x, 0.06 + h * 0.5, z], s: [r, h * 0.55, r], r: [a, 0.4, b] });
  } },
  { id: 'pumpkin', name: 'Pumpkin Lantern', tab: 'Festive', pts: 6, max: 2, months: [9], cost: { veg: 80 }, solid: [[0, 0, 0.23]], glow: [0.4, '#ff9a3c', 3], build(q) {
    for (let i = 0; i < 7; i++) { const a = (i * PI * 2) / 7; q.ball('flat', i % 2 ? '#ee8434' : '#f89a42', 0.16, [Math.cos(a) * 0.12, 0.2, Math.sin(a) * 0.12], { s: [1, 1.2, 1] }); } q.cyl('flat', '#5f8a42', 0.04, 0.025, 0.12, [0, 0.43, 0], { seg: 5 });
    for (const s of [-1, 1]) q.add(new THREE.ConeGeometry(0.045, 0.08, 3), 'glow', glowColor('#ffd040', 2.2), { p: [s * 0.08, 0.27, 0.262] }); for (let i = 0; i < 5; i++) q.box('glow', glowColor('#ffd040', 2.2), [0.042, 0.035, 0.02], [-0.09 + i * 0.045, 0.15 + Math.abs(i - 2) * 0.018, 0.272 - Math.abs(i - 2) * 0.01]);
  } },
  { id: 'tree', name: 'Holiday Tree', tab: 'Festive', pts: 12, max: 1, months: [11], cost: { grass: 400, eggs: 30 }, solid: [[0, 0, 0.36]], glow: [0.9, '#ffd08a', 4], build(q) {
    q.cyl('bark', '#7a4a36', 0.09, 0.08, 0.3, [0, 0.12, 0], { seg: 7 }); [[0.62, 0.6, 0.5], [0.5, 0.55, 0.88], [0.36, 0.5, 1.22]].forEach(([r, h, y], i) => q.add(new THREE.ConeGeometry(r, h, 9), 'flat', ['#2c6040', '#33704a', '#3b7a42'][i], { p: [0, y, 0] }));
    for (let i = 0; i < 22; i++) { const k = i / 22, a = i * 2.4, r = lerp(0.52, 0.12, k); q.ball('glow', glowColor(['#ffd070', '#ff6a6a', '#7ac8ff', '#c08aff'][i % 4], 1.7), 0.036, [Math.cos(a) * r, 0.34 + k * 0.98, Math.sin(a) * r]); } for (const t of [0, PI / 2]) q.add(new THREE.OctahedronGeometry(0.1), 'glow', glowColor('#ffe07a', 2.2), { p: [0, 1.54, 0], s: [0.6, 1.3, 0.6], r: [0, 0, t] });
    [['#d8483f', 0.45, 0.3], ['#4f7ff0', -0.42, 0.34], ['#ffc83c', 0.05, 0.56]].forEach(([c, x, z]) => { q.box('flat', c, [0.18, 0.15, 0.18], [x, 0.08, z]); q.box('flat', '#fff3dc', [0.19, 0.155, 0.04], [x, 0.08, z]); });
  } },
  { id: 'wishes', name: 'Wish Lanterns', tab: 'Festive', pts: 12, max: 1, months: [10], cost: { veg: 100, eggs: 40 }, note: 'Lanterns rise into the night', solid: [[0, 0, 0.26]], glow: [0.5, '#ffa04a', 3], build(q, g) {
    q.box('wood', '#8a5a40', [0.6, 0.1, 0.4], [0, 0.06, 0]); for (const s of [-1, 1]) q.box('wood', '#c4804e', [0.06, 0.3, 0.36], [s * 0.26, 0.2, 0]); const lamp = (b) => { b.cyl('glow', glowColor('#ffa84a', 1.7), 0.09, 0.13, 0.24, [0, 0.12, 0], { seg: 8 }); b.cyl('flat', '#c86a3a', 0.095, 0.095, 0.02, [0, 0, 0], { seg: 8 }); }; q.m.makeTranslation(0, 0.15, 0); lamp(q); q.m.identity();
    g.userData.risers = [0, 1, 2, 3].map(() => { const b = new Builder(); lamp(b); const m = b.build('riser'); m.visible = false; g.add(m); return m; });
  } },
  // part: a gift for having found that share of the collection
  { id: 'stoneowl', name: 'Wise Owl', tab: 'Collection', pts: 10, max: 1, cost: {}, part: 0.35, note: 'It has seen a lot, just like you', solid: [[0, 0, 0.22]], perch: [0, 1.03, 0], build(q) {
    q.box('stone', '#8f879c', [0.4, 0.12, 0.4], [0, 0.05, 0]); q.box('stone', '#a79fae', [0.32, 0.2, 0.32], [0, 0.2, 0]); q.ball('stone', '#b8b0b8', 0.2, [0, 0.52, 0], { s: [0.95, 1.25, 0.85] }); q.ball('stone', '#d4ccd4', 0.14, [0, 0.48, 0.07], { s: [0.9, 1.2, 0.8] }); q.ball('stone', '#b8b0b8', 0.17, [0, 0.82, 0], { s: [1.1, 0.95, 0.95] });
    for (const s of [-1, 1]) { q.ball('stone', '#968ea6', 0.12, [s * 0.18, 0.5, -0.02], { s: [0.45, 1.5, 0.9] }); q.add(new THREE.ConeGeometry(0.05, 0.13, 4), 'stone', '#968ea6', { p: [s * 0.12, 0.99, 0], r: [0, 0, -s * 0.35] }); q.ball('flat', '#fff3dc', 0.062, [s * 0.075, 0.84, 0.125]); q.ball('flat', '#ffc84a', 0.042, [s * 0.075, 0.84, 0.155]); q.ball('flat', '#221822', 0.022, [s * 0.075, 0.84, 0.185]); } q.add(new THREE.ConeGeometry(0.028, 0.07, 4), 'flat', '#e8963c', { p: [0, 0.785, 0.18], r: [PI * 0.8, 0, 0] });
  } },
  { id: 'goldcat', name: 'Golden Cat', tab: 'Collection', pts: 16, max: 1, cost: {}, part: 0.7, note: 'For a keen collector', solid: [[0, 0, 0.26]], build(q) {
    const c = '#ffc84a', d = '#e09a2a'; q.cyl('flat', '#a8434a', 0.3, 0.27, 0.1, [0, 0.05, 0], { seg: 12 }); q.cyl('flat', '#c8565c', 0.25, 0.28, 0.05, [0, 0.12, 0], { seg: 12 }); q.ball('flat', c, 0.21, [0, 0.35, 0], { s: [1, 1.15, 0.9] }); q.ball('flat', '#ffe29a', 0.13, [0, 0.33, 0.1], { s: [1, 1.15, 0.7] }); q.ball('flat', c, 0.18, [0, 0.68, 0.02], { s: [1.12, 0.92, 0.95] });
    for (const s of [-1, 1]) { q.add(new THREE.ConeGeometry(0.075, 0.15, 4), 'flat', c, { p: [s * 0.12, 0.86, 0.02] }); q.ball('flat', '#33222c', 0.022, [s * 0.075, 0.7, 0.18], { s: [1.2, 0.6, 1] }); q.ball('flat', d, 0.065, [s * 0.11, 0.18, 0.14]); } q.ball('flat', '#e8708a', 0.02, [0, 0.655, 0.195]); q.cyl('flat', '#d8483f', 0.145, 0.15, 0.045, [0, 0.545, 0.015], { seg: 12 }); q.ball('flat', '#fff0a8', 0.04, [0, 0.51, 0.165]);
    q.limb('flat', c, [0.17, 0.42, 0.06], [0.26, 0.66, 0.1], 0.05, 0.045, { seg: 7 }); q.ball('flat', '#ffe29a', 0.062, [0.265, 0.7, 0.105]); q.limb('flat', c, [-0.1, 0.42, 0.13], [-0.03, 0.29, 0.2], 0.045, 0.045, { seg: 7 }); q.limb('flat', d, [-0.12, 0.22, -0.14], [-0.28, 0.4, -0.16], 0.04, 0.03, { seg: 6 });
  } },
  { id: 'starfount', name: 'Star Fountain', tab: 'Collection', pts: 24, max: 1, cost: {}, part: 1, note: 'The whole collection. Thank you for playing!', solid: [[0, 0, 0.42]], glow: [0.9, '#9fdcff', 4.5], build(q) {
    q.cyl('stone', '#a79fae', 0.44, 0.46, 0.16, [0, 0.07, 0], { seg: 12 }); q.cyl('stone', '#c8c0c8', 0.47, 0.47, 0.05, [0, 0.17, 0], { seg: 12 }); q.cyl('flat', '#5fd0dc', 0.39, 0.39, 0.03, [0, 0.19, 0], { seg: 12 }); q.cyl('stone', '#b8b0b8', 0.08, 0.12, 0.4, [0, 0.36, 0], { seg: 8 }); q.cyl('stone', '#c8c0c8', 0.25, 0.1, 0.1, [0, 0.58, 0], { seg: 10 }); q.cyl('flat', '#7fe4ee', 0.21, 0.21, 0.02, [0, 0.632, 0], { seg: 10 });
    for (let i = 0; i < 6; i++) { const a = i * PI / 3; q.limb('flat', '#aef2f8', [Math.cos(a) * 0.23, 0.61, Math.sin(a) * 0.23], [Math.cos(a) * 0.31, 0.2, Math.sin(a) * 0.31], 0.014, 0.022, { seg: 4 }); } q.limb('stone', '#b8b0b8', [0, 0.62, 0], [0, 0.78, 0], 0.035, 0.03, { seg: 6 });
    for (const t of [0, PI / 2]) q.add(new THREE.OctahedronGeometry(0.17), 'glow', glowColor('#ffe07a', 2), { p: [0, 0.98, 0], s: [0.55, 1.3, 0.4], r: [0, 0, t] }); for (const t of [PI / 4, -PI / 4]) q.add(new THREE.OctahedronGeometry(0.1), 'glow', glowColor('#fff3c0', 1.8), { p: [0, 0.98, 0], s: [0.5, 1.3, 0.4], r: [0, 0, t] });
  } },
  // feats: a gift for so many achievements
  { id: 'trophy', name: 'Golden Trophy', tab: 'Collection', pts: 8, max: 1, cost: {}, feats: 3, note: 'For a good start', solid: [[0, 0, 0.24]], build(q) {
    const c = '#ffc84a', l = '#ffe29a'; q.box('stone', '#8f879c', [0.42, 0.12, 0.42], [0, 0.05, 0]); q.box('stone', '#a79fae', [0.32, 0.2, 0.32], [0, 0.2, 0]); q.box('flat', c, [0.18, 0.09, 0.02], [0, 0.2, 0.165]); q.cyl('flat', c, 0.09, 0.13, 0.06, [0, 0.33, 0], { seg: 14 }); q.cyl('flat', c, 0.035, 0.05, 0.14, [0, 0.42, 0], { seg: 10 });
    q.cyl('flat', c, 0.2, 0.08, 0.26, [0, 0.6, 0], { seg: 16 }); q.cyl('flat', l, 0.215, 0.215, 0.04, [0, 0.74, 0], { seg: 16 }); q.cyl('flat', '#b87a1c', 0.17, 0.17, 0.045, [0, 0.742, 0], { seg: 14 }); for (const s of [-1, 1]) q.add(new THREE.TorusGeometry(0.085, 0.02, 7, 16), 'flat', c, { p: [s * 0.2, 0.62, 0] }); q.add(new THREE.OctahedronGeometry(0.075), 'flat', '#fff3c0', { p: [0, 0.6, 0.15], s: [1, 1.2, 0.5] });
  } },
  { id: 'hopstone', name: 'Nibbles Statue', tab: 'Collection', pts: 12, max: 1, cost: {}, feats: 7, note: 'He is very proud of it', solid: [[0, 0, 0.27]], build(q, g) {
    q.cyl('stone', '#8f879c', 0.3, 0.27, 0.12, [0, 0.05, 0], { seg: 12 }); q.cyl('stone', '#a79fae', 0.25, 0.24, 0.16, [0, 0.19, 0], { seg: 12 }); q.cyl('flat', '#ffcf5a', 0.27, 0.27, 0.04, [0, 0.285, 0], { seg: 14 }); q.box('flat', '#ffcf5a', [0.18, 0.07, 0.02], [0, 0.19, 0.235]); for (const [a, c] of [[0.7, '#f58a3c'], [-0.7, '#f58a3c']]) q.add(new THREE.ConeGeometry(0.035, 0.2, 8), 'flat', c, { p: [Math.sin(a) * 0.3, 0.06, Math.cos(a) * 0.3], r: [PI / 2, 0, a] });
    const m = rabbit(); m.userData.loot.visible = false; m.scale.setScalar(0.85); m.position.y = 0.3; m.userData.ears.forEach((e, i) => { e.rotation.set(-0.25, 0, i ? -0.12 : 0.12); }); m.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); g.add(m);
  } },
  { id: 'minigate', name: 'Little Warp', tab: 'Collection', pts: 20, max: 1, cost: {}, feats: 11, note: 'Leads nowhere. Looks great', solid: [[-0.32, 0, 0.14], [0, 0, 0.14], [0.32, 0, 0.14]], glow: [0.7, '#a86bf0', 4], build(q, g) {
    q.box('stone', '#7d7694', [1.05, 0.1, 0.42], [0, 0.04, 0]); for (const s of [-1, 1]) { q.box('stone', '#a49dba', [0.15, 0.62, 0.18], [s * 0.4, 0.39, 0]); q.box('stone', '#8d86a2', [0.2, 0.09, 0.24], [s * 0.4, 0.13, 0]); for (const y of [0.3, 0.42, 0.54]) q.box('glow', glowColor('#b978ff', 1.5), [0.02, 0.06, 0.02], [s * 0.4, y, 0.092]); }
    for (let i = 0; i < 7; i++) { const p = (k) => [-Math.cos(k * PI / 7) * 0.4, 0.7 + Math.sin(k * PI / 7) * 0.4, 0]; q.limb('stone', i % 2 ? '#a49dba' : '#8d86a2', p(i), p(i + 1), 0.085, 0.085, { seg: 6 }); } q.add(new THREE.OctahedronGeometry(0.06), 'glow', glowColor('#8feaff', 1.6), { p: [0, 1.12, 0.09], s: [0.9, 1.3, 0.5] });
    const w = buildPortal(0, 0, 0, false); w.rotation.y = PI / 2; w.scale.setScalar(0.64); w.position.set(0, 0.09, 0.02); g.add(w); const v = buildPortal(0, 0, 0, false); v.rotation.y = -PI / 2; v.scale.setScalar(0.64); v.position.set(0, 0.09, -0.02); g.add(v);
  } },
  { id: 'tank', name: 'Koi Tank', tab: 'House', pts: 14, max: 1, inside: true, cost: { fish: 80 }, note: 'Shows the koi you have found', solid: [[0, -0.2, 0.2], [0, 0.2, 0.2]], build(q, g) {
    q.box('wood', '#7d4d34', [0.36, 0.42, 0.84], [0, 0.21, 0]); for (const z of [-0.2, 0.2]) q.box('wood', '#9c6644', [0.02, 0.3, 0.34], [0.185, 0.21, z]); q.box('flat', '#c2ab7c', [0.32, 0.05, 0.8], [0, 0.45, 0]); q.box('flat', '#2486a2', [0.02, 0.4, 0.8], [-0.16, 0.66, 0]);
    for (const [z, h] of [[-0.3, 0.24], [-0.24, 0.16], [0.3, 0.2]]) q.limb('flat', '#4f9443', [-0.08, 0.46, z], [-0.05, 0.46 + h, z + 0.03], 0.02, 0.008, { seg: 4 }); q.rock('stone', '#8f879c', 0.06, [-0.06, 0.48, 0.14], {}); for (const y of [0.45, 0.88]) for (const s of [-1, 1]) { q.box('flat', '#46364a', [0.03, 0.03, 0.86], [s * 0.165, y, 0]); q.box('flat', '#46364a', [0.35, 0.03, 0.03], [0, y, s * 0.415]); } for (const s of [-1, 1]) for (const e of [-1, 1]) q.box('flat', '#46364a', [0.025, 0.44, 0.025], [s * 0.165, 0.66, e * 0.415]);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.38, 0.8), new THREE.MeshBasicNodeMaterial({ color: '#7fe0f0', transparent: true, opacity: 0.22, depthWrite: false })); glass.position.y = 0.67; g.add(glass); g.userData.fish = [];
  } },
];
DECOR.push(...TREATS, ...[...BOSSES, ...SPECIAL].map((b) => ({ id: 'fig' + b.id, name: b.name + ' Statue', tab: 'Friends', friend: b.id, pts: b.id === 'skull' ? 12 : 6, max: 1, cost: {}, note: 'From a best friend', solid: [[0, 0, 0.27]], ...(b.id === 'skull' ? { glow: [0.8, '#4dff8a', 3] } : {}), build(q, g) { // the guest himself as a little figure
  const gold = b.id === 'skull'; q.cyl('stone', '#8f879c', 0.28, 0.26, 0.12, [0, 0.05, 0], { seg: 10 }); q.cyl('stone', '#a79fae', 0.23, 0.22, 0.16, [0, 0.19, 0], { seg: 10 }); q.cyl(gold ? 'flat' : 'stone', gold ? '#ffcf5a' : '#c8c0c8', 0.25, 0.25, 0.04, [0, 0.285, 0], { seg: 10 }); q.box('flat', '#ffcf5a', [0.18, 0.07, 0.02], [0, 0.19, 0.222]);
  const m = makeMonster(b.id); m.userData.pose?.(1); const box = new THREE.Box3().setFromObject(m), v = box.getSize(new THREE.Vector3()), k = Math.min(0.62 / v.y, 0.62 / Math.max(v.x, v.z)); m.scale.setScalar(k); m.position.y = 0.305 - Math.max(0, box.min.y) * k; m.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); g.add(m);
} })));
function flap(i, r, h, under) { // one eighth of a parasol, seen from above or from below
  const a = (i * PI) / 4, b = a + PI / 4, A = [Math.sin(a) * r, -h / 2, Math.cos(a) * r], B = [Math.sin(b) * r, -h / 2, Math.cos(b) * r], T = [0, h / 2, 0], g = new THREE.BufferGeometry(); if (under) for (const p of [A, B, T]) p[1] -= 0.012;
  g.setAttribute('position', new THREE.Float32BufferAttribute(under ? [...B, ...A, ...T] : [...A, ...B, ...T], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2)); g.computeVertexNormals(); return g;
}
export const defOf = (id) => DECOR.find((d) => d.id === id);

// colours of the house: what is swapped for what
const TONES = ['#b8503f', '#c66249', '#a6453e', '#d07a56', '#93393c', '#a8443c', '#bb5040', '#5e2d33'];
export const STYLES = {
  roof: { name: 'Roof', cost: 300, from: TONES, list: [['Red', '#b8503f'], ['Ocean', '#3f7fae', ['#3a74a4', '#4a8abc', '#336894', '#66a0c8', '#2c5880', '#316690', '#3d7cac', '#22405e']], ['Forest', '#4f8a5a', ['#467e52', '#589464', '#3d7049', '#74ac78', '#335f40', '#3a6e48', '#4c885a', '#254834']], ['Plum', '#8a5aa8', ['#7e5099', '#9264b0', '#70458a', '#a87cc4', '#5e3a76', '#6a4384', '#865aa4', '#40264f']], ['Night', '#4a4a66', ['#44445e', '#525270', '#3b3b54', '#66668a', '#323248', '#3a3a52', '#4c4c68', '#242434']]] },
  door: { name: 'Door', cost: 80, from: ['#4fa75c', '#35734a'], list: [['Green', '#4fa75c'], ['Cherry', '#c0483f', ['#c0483f', '#7c2f30']], ['Honey', '#e0a13a', ['#e0a13a', '#8a5a30']], ['Navy', '#3a5490', ['#3a5490', '#28365c']]] },
  fence: { name: 'Fence', cost: 80, from: ['#fbf2e2', '#ffffff', '#e2d3c4'], list: [['White', '#fbf2e2'], ['Oak', '#b0784c', ['#b0784c', '#c48a5a', '#8a5a40']], ['Mint', '#a4dcc4', ['#a4dcc4', '#c4eeda', '#84bca4']], ['Pink', '#f8b8cc', ['#f8b8cc', '#ffd6e2', '#d898b0']]] },
  rug: { name: 'Rug', cost: 120, from: ['#7c2438', '#9c3148', '#17647c'], list: [['Wine', '#9c3148'], ['Sea', '#2f7f9c', ['#1f5a74', '#2f7f9c', '#e8705a']], ['Moss', '#5a8a4a', ['#3d6636', '#5a8a4a', '#f0e0b0']], ['Violet', '#7a58b0', ['#553a84', '#7a58b0', '#4fe0f0']]] },
  blanket: { name: 'Blanket', cost: 80, from: ['#2f6fa8'], list: [['Blue', '#2f6fa8'], ['Rose', '#d8708c', ['#d8708c']], ['Leaf', '#5a9a5a', ['#5a9a5a']], ['Snow', '#e8ecf4', ['#e8ecf4']]] },
  art: { name: 'Pictures', cost: 60, list: [['A', '#d79a32'], ['B', '#d79a32'], ['C', '#d79a32']] },
};
const lin = (h) => new THREE.Color(h).toArray();
function dye(root, from, to) { // recolours a finished mesh; shades of a colour stay shades
  const F = from.map(lin), T = (to || from).map(lin);
  root.traverse((m) => {
    const c = m.geometry?.attributes.color; if (!c) return; const o = m.userData.paint ||= c.array.slice(), sum = (a, i = 0) => a[i] + a[i + 1] + a[i + 2];
    for (let i = 0; i < o.length; i += 3) { let best = -1, err = 0.006; const s = sum(o, i); F.forEach((f, n) => { const k = s / sum(f); if (k < 0.88 || k > 1.02) return; const e = Math.max(...f.map((v, j) => Math.abs(v * k - o[i + j]))) + Math.abs(1 - k) * 0.01; if (e < err) { err = e; best = n; } }); if (best >= 0) { const k = s / sum(F[best]); for (let j = 0; j < 3; j++) c.array[i + j] = T[best][j] * k; } }
    c.needsUpdate = true;
  });
}

// ---------------------------------------------------------------- animals that come by
function bird(k) {
  const g = new THREE.Group(), b = new Pet(), big = k.id === 'owl' ? 1.5 : 1; b.ball('flat', k.a, 0.085, [0, 0.09, 0], { s: [0.85, 0.9, 1.15] }); b.ball('flat', k.b, 0.06, [0, 0.075, 0.045]); b.ball('flat', k.a, 0.06, [0, 0.185, 0.05]); b.add(new THREE.ConeGeometry(0.018, 0.05, 4), 'flat', '#ffa42e', { p: [0, 0.18, 0.125], r: [PI / 2, 0, 0] }); for (const s of [-1, 1]) { b.ball('flat', '#221822', 0.011, [s * 0.04, 0.2, 0.09]); b.box('flat', '#ffa42e', [0.01, 0.03, 0.01], [s * 0.03, 0.01, 0]); } b.box('flat', k.id === 'phoenix' ? k.b : k.a, [0.06, 0.02, 0.13], [0, 0.1, -0.13], { r: [0.3, 0, 0] });
  if (k.id === 'phoenix') for (const [z, h] of [[0.02, 0.05], [0.06, 0.07], [0.1, 0.04]]) b.add(new THREE.ConeGeometry(0.018, h, 4), 'flat', k.b, { p: [0, 0.25, z - 0.02] }); if (k.id === 'owl') for (const s of [-1, 1]) { b.ball('flat', '#fff2c8', 0.026, [s * 0.03, 0.2, 0.095]); b.ball('flat', '#221822', 0.013, [s * 0.03, 0.2, 0.118]); }
  g.add(b.build()); g.userData.wings = [-1, 1].map((s) => { const w = new Pet(); w.box('flat', k.id === 'phoenix' ? k.b : k.a, [0.15, 0.015, 0.09], [s * 0.075, 0, 0]); const m = w.build(); m.position.set(s * 0.055, 0.12, 0); g.add(m); return m; }); g.scale.setScalar(big * 1.25); return g;
}
function hedgehog() { const g = new THREE.Group(), b = new Pet(); b.ball('flat', '#7a5844', 0.16, [0, 0.13, -0.02], { s: [0.95, 0.85, 1.15] }); for (let i = 0; i < 46; i++) { const y = 1 - (i / 46) * 1.1, a = i * 2.4, q = Math.sqrt(Math.max(0, 1 - y * y)), v = new THREE.Vector3(Math.cos(a) * q, y, Math.sin(a) * q); if (v.z > 0.6) continue; b.add(new THREE.ConeGeometry(0.018, 0.09, 4), 'flat', i % 2 ? '#5a4034' : '#9a7a60', { p: [v.x * 0.15, 0.13 + v.y * 0.135, -0.02 + v.z * 0.18], q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v) }); } b.ball('flat', '#e8c8a0', 0.085, [0, 0.1, 0.16], { s: [0.9, 0.85, 1.2] }); b.ball('flat', '#221822', 0.022, [0, 0.11, 0.265]); for (const s of [-1, 1]) { b.ball('flat', '#221822', 0.015, [s * 0.045, 0.14, 0.215]); b.box('flat', '#c89a78', [0.035, 0.05, 0.05], [s * 0.07, 0.02, 0.06]); } g.add(b.build()); return g; }
function fox() { const g = new THREE.Group(), b = new Pet(), c = '#f08040'; b.ball('flat', c, 0.16, [0, 0.26, 0], { s: [0.8, 0.85, 1.55] }); b.ball('flat', '#fff3dc', 0.09, [0, 0.23, 0.17]); b.ball('flat', c, 0.115, [0, 0.42, 0.27]); b.add(new THREE.ConeGeometry(0.06, 0.15, 6), 'flat', '#fff3dc', { p: [0, 0.39, 0.4], r: [PI / 2, 0, 0] }); b.ball('flat', '#221822', 0.02, [0, 0.39, 0.48]); for (const s of [-1, 1]) { b.add(new THREE.ConeGeometry(0.045, 0.12, 4), 'flat', '#5a3028', { p: [s * 0.065, 0.55, 0.25] }); b.ball('flat', '#221822', 0.015, [s * 0.05, 0.45, 0.36]); for (const z of [-0.13, 0.13]) b.box('flat', '#5a3028', [0.045, 0.18, 0.045], [s * 0.075, 0.08, z]); } g.add(b.build()); const t = new Pet(); t.ball('flat', c, 0.09, [0, 0.03, -0.14], { s: [0.9, 0.9, 1.9] }); t.ball('flat', '#fff3dc', 0.06, [0, 0.04, -0.29]); const tail = t.build(); tail.position.set(0, 0.3, -0.2); g.add(tail); g.userData.tail = tail; return g; }

// ---------------------------------------------------------------- everything that stands in the garden
export function makeDecor({ parent, free, route, setExtra, clearGrass, preview, cherry, home, cover, garden, art }) {
  const group = new THREE.Group(), items = [], seen = []; parent.add(group); // seen: guests that have just arrived, for whoever keeps the collection
  const world = (o, x, z) => [o.x + x * Math.cos(o.a) + z * Math.sin(o.a), o.z - x * Math.sin(o.a) + z * Math.cos(o.a)];
  const solids = (list) => list.flatMap((o) => o.def.solid.map(([x, z, r]) => [...world(o, x, z), r]));
  const ringSize = (def) => Math.max(...def.solid.map(([x, z, r]) => Math.hypot(x, z) + r)) + 0.06;
  const KEY = [...FISHING.map((f) => f.at), ...TENDING.map((f) => f.at), SWING.at, [-2.2, 0.75], [-1.9, 2.0], [-5.0, -4.82], [4.2, -5.0], [-4.7, -2.5]]; // the last three: the ways down, and the strip beside the house
  function make(id) { const def = defOf(id), g = new THREE.Group(), q = new Builder(); def.build(q, g); g.add(q.build(id)); return g; }
  function seat(o) { o.g.position.set(o.x, o.def.inside ? HOUSE.floor + 0.02 : height(o.x, o.z), o.z); o.g.rotation.y = o.a; if (o.cat) { const [x, z] = world(o, 0, 0.52); o.cat.position.set(x, height(x, z) + 0.06, z); o.cat.rotation.y = o.a + 0.3; } }
  const settle = () => { setExtra(solids(items)); clearGrass(solids(items.filter((o) => !o.def.inside))); cherry(items.find((o) => o.id === 'sakura') || null); };
  const stop = (o) => { for (const v of [air, flit]) if (v && v.item === o) { group.remove(v.g); if (v === air) air = null; else flit = null; } };
  function add(id, x, z, a = 0, k = 1) { const def = defOf(id); if (!def) return null; const o = { id, def, x, z, a, k, g: make(id) }; if (id === 'cathouse') { o.cat = cat('#a8b0c4', '#6f7890'); group.add(o.cat); } group.add(o.g); seat(o); items.push(o); settle(); return o; }
  function remove(o) { const i = items.indexOf(o); if (i < 0) return; stop(o); items.splice(i, 1); group.remove(o.g); if (o.cat) group.remove(o.cat); o.g.traverse((m) => m.geometry?.dispose()); settle(); }
  function move(o, x, z, a) { stop(o); Object.assign(o, { x, z, a }); seat(o); settle(); }
  // may it stand here? Everything has to stay within reach
  function fits(id, x, z, a, except = null) {
    const def = defOf(id), o = { def, x, z, a }, mine = solids([o]), others = solids(items.filter((i) => i !== except)); setExtra(others, false);
    let ok = mine.every(([p, q, r]) => free(p, q, r + 0.03) && Math.hypot(p - SWING.seat[0], (q - SWING.seat[1]) * 0.75) > r + 0.6 && !(Math.abs(p - HOUSE.x) < HOUSE.w / 2 + 0.35 + r && Math.abs(q - HOUSE.z) < HOUSE.d / 2 + 0.3 + r) && pathD(p, q) > r - 0.2 && KEY.every(([s, t]) => Math.hypot(p - s, q - t) > r + 0.3));
    if (ok) { setExtra([...others, ...mine]); ok = KEY.every((p) => route.reaches(...p)) && (!def.use || route.reaches(...world(o, ...def.use))) && items.every((i) => i === except || !i.def.use || route.reaches(...world(i, ...i.def.use))); }
    setExtra(solids(items)); return ok;
  }
  const find = (id) => items.find((o) => o.id === id && o.k >= 1);
  const spotOf = (o) => ({ at: world(o, ...o.def.use), face: o.a + PI });

  // ---- guests
  let air = null, nextAir = 25, flit = null, nextFlit = 20, walker = null, nextWalk = 60;
  const v = new THREE.Vector3(), w = new THREE.Vector3(); let level = 1, tankOf = '';
  function flyer(o, kind, g, stay) { group.add(g); g.visible = false; const side = R() < 0.5 ? -1 : 1; return { item: o, kind, g, stay, t: 0, from: new THREE.Vector3(o.x + side * between(5, 8), between(4, 5.5), o.z - between(3, 6)), phase: R() * 9 }; }
  function birds(time, dt, night, bad) {
    if (!air) { if ((nextAir -= dt) > 0) return; const list = items.filter((o) => o.def.perch); nextAir = between(70, 200) / Math.max(1, list.length); if (!list.length || bad) return; const k = night > 0.6 ? BIRDS.find((b) => b.night) : luck(BIRDS, BIRDS[Math.floor(R() * 3)]); air = flyer(list[Math.floor(R() * list.length)], k, bird(k), between(22, 50)); return; }
    const b = air, was = b.t; b.t += dt; const [x, z] = world(b.item, b.item.def.perch[0], b.item.def.perch[2]); v.set(x, b.item.g.position.y + b.item.def.perch[1], z); if (bad && b.t > 3 && b.t < b.stay) b.t = b.stay;
    const leave = b.t > b.stay, k = leave ? clamp((b.t - b.stay) / 3) : clamp(1 - b.t / 3), e = k * k, fly = k > 0; if (was < 3 && b.t >= 3) seen.push(b.kind);
    b.g.visible = true; b.g.position.copy(v).lerp(b.from, e); b.g.position.y += Math.sin(k * PI) * 0.5; const back = leave ? 1 : -1;
    b.g.rotation.y = fly ? Math.atan2((b.from.x - v.x) * back, (b.from.z - v.z) * back) : b.item.a + Math.round(Math.sin(time * 0.7 + b.phase) * 1.4) * 0.6; b.g.rotation.x = fly ? 0 : Math.max(0, Math.sin(time * 5 + b.phase)) * (Math.sin(time * 0.6 + b.phase) > 0.5 ? 0.6 : 0); if (!fly) b.g.position.y += Math.max(0, Math.sin(time * 9)) * (Math.sin(time * 0.43 + b.phase) > 0.85 ? 0.05 : 0);
    const flap = fly ? Math.sin(time * 26) * 1.0 : 1.35; b.g.userData.wings[0].rotation.z = flap; b.g.userData.wings[1].rotation.z = -flap; if (leave && k >= 1) { group.remove(b.g); air = null; }
  }
  function flutter(time, dt, night, bad) {
    if (!flit) { if ((nextFlit -= dt) > 0) return; nextFlit = between(60, 160); const list = items.filter((o) => o.def.fly !== undefined); if (!list.length || bad || night > 0.5) return; const o = list[Math.floor(R() * list.length)], k = FLIES[o.def.fly]; flit = flyer(o, k, butterfly(k.a, k.b), between(35, 70)); return; }
    const f = flit, was = f.t; f.t += dt; if (bad && f.t < f.stay) f.t = f.stay; const leave = f.t > f.stay, k = leave ? clamp((f.t - f.stay) / 5) : clamp(1 - f.t / 5), q = time * 0.9 + f.phase, rest = Math.sin(time * 0.35 + f.phase) > 0.4 && !k; if (was < 5 && f.t >= 5) seen.push(f.kind);
    v.set(f.item.x + Math.sin(q) * 0.5, f.item.g.position.y + 0.85 + Math.sin(q * 2.3) * 0.18, f.item.z + Math.cos(q * 0.8) * 0.45); if (rest) v.set(f.item.x, f.item.g.position.y + 0.62, f.item.z); w.copy(v).lerp(f.from, k * k); f.g.visible = true; const dx = w.x - f.g.position.x, dz = w.z - f.g.position.z; f.g.position.lerp(w, was ? 1 - Math.exp(-dt * 4) : 1); if (Math.hypot(dx, dz) > 0.02) f.g.rotation.y = turn(f.g.rotation.y, Math.atan2(dx, dz), 1 - Math.exp(-dt * 5));
    const a = Math.sin(time * (rest ? 3 : 15)) * 0.95 + 0.25; f.g.userData.wings[0].rotation.z = -a; f.g.userData.wings[1].rotation.z = a; if (leave && k >= 1) { group.remove(f.g); flit = null; }
  }
  function walk(time, dt, night, bad) {
    const gate = [pathX(E - 0.7), E - 0.7];
    if (!walker) { if ((nextWalk -= dt) > 0) return; nextWalk = between(150, 360); const can = []; if (level >= 3 && night > 0.25) can.push(GUESTS[2]); if (level >= 5 && night > 0.7) can.push(GUESTS[3]); if (!can.length || bad) return; const k = can[Math.floor(R() * can.length)], spots = [[-0.4, 3.0], [0.4, 0.85], [-2.6, 2.4], [3.4, -0.4], [-3.4, 0.7]], to = spots[Math.floor(R() * spots.length)], path = route(...gate, ...to); if (!path.length) return; walker = { k, g: k.id === 'fox' ? fox() : hedgehog(), x: gate[0], z: gate[1], a: PI, path, stay: between(18, 40), t: 0, grow: 0, home: false, speed: k.id === 'fox' ? 0.8 : 0.34 }; group.add(walker.g); return; }
    const o = walker; o.t += dt; let going = false; if (o.path.length) { const [x, z] = o.path[0], dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz), s = o.speed * dt; going = true; o.a = turn(o.a, Math.atan2(dx, dz), 1 - Math.exp(-dt * 6)); if (d <= s) { o.x = x; o.z = z; o.path.shift(); if (!o.path.length && !o.home) { seen.push(o.k); o.rest = 0; } } else { o.x += dx / d * s; o.z += dz / d * s; } }
    else if (!o.home) { if ((o.rest += dt) > o.stay || bad) { o.home = true; o.path = route(o.x, o.z, ...gate); } } else o.gone = true;
    o.grow = clamp(o.grow + (o.gone ? -dt : dt) * 1.5); if (o.gone && o.grow <= 0) { group.remove(o.g); walker = null; return; }
    o.g.position.set(o.x, height(o.x, o.z) + (going ? Math.abs(Math.sin(o.t * 9)) * 0.03 : 0), o.z); o.g.rotation.set(going ? 0 : Math.max(0, Math.sin(o.t * 2.2)) * 0.12, o.a + (going ? 0 : Math.sin(o.t * 0.8) * 0.4), going ? Math.sin(o.t * 9) * 0.05 : 0); o.g.scale.setScalar(Math.max(0.01, o.grow)); if (o.g.userData.tail) o.g.userData.tail.rotation.y = Math.sin(o.t * 3) * 0.35;
  }

  return {
    group, items, seen, make, add, remove, move, fits, show: (id, x, z, a) => preview(id ? solids([{ def: defOf(id), x, z, a }]) : null), // clears the grass for something that is still being placed
    find, spotOf, world, ringSize,
    set level(l) { level = l; },
    // what gives light, brightest first
    glows: () => items.filter((o) => o.def.glow && !(o.id === 'fire' && !o.lit)).sort((a, b) => b.def.glow[2] - a.def.glow[2]).map((o) => [o.x, o.g.position.y + o.def.glow[0], o.z, o.def.glow[1], o.def.glow[2]]),
    style(part, n) {
      const s = STYLES[part], to = s.list[n]?.[2]; if (part === 'art') { const names = [['art0', 'art2'], ['art1', 'art0'], ['art2', 'art1']][n] || ['art0', 'art2']; home.pictures.forEach((m, i) => { m.material.map = art[names[i]]; m.material.needsUpdate = true; }); return; }
      const on = { roof: [home.roof], door: [home.door], fence: [garden.userData.fence], rug: [home.rug], blanket: [home.blanket, cover] }[part]; for (const o of on) dye(o, s.from, to);
    },
    tank(kinds) { const o = items.find((i) => i.id === 'tank'), sign = kinds.map((k) => k.id).join(); if (!o || o.sign === sign) return; o.sign = sign; for (const f of o.g.userData.fish) o.g.remove(f.g); o.g.userData.fish = kinds.slice(0, 5).map((k, i) => { const g = koi(k.a, k.b); g.scale.setScalar(0.5 * (k.size || 1)); o.g.add(g); return { g, i }; }); },
    update(time, dt, age) {
      group.visible = age > 2.2; const night = U.night.value, bad = Math.max(U.rain.value, U.fall.value * 0.6) > 0.3;
      for (const o of [...items]) {
        const d = o.g.userData;
        if (d.flame) { o.lit = U.rain.value < 0.3; d.flame.visible = o.lit; d.flame.scale.set(1 + Math.sin(time * 11) * 0.08, 1 + Math.sin(time * 9.3) * 0.14 + Math.sin(time * 17) * 0.08, 1 + Math.cos(time * 12) * 0.08); }
        if (d.balls) { if (o.k >= 1 && U.snow.value < 0.12 && !(o.melt > 0)) o.melt = 1; if (o.melt > 0) { o.melt -= dt / 240; if (o.melt <= 0) { remove(o); o.gone = true; continue; } } const full = o.melt > 0 ? 0.35 + 0.65 * o.melt : 1; d.balls.forEach((m, i) => { const k = clamp(o.k * 3 - i); m.visible = k > 0.02; m.scale.setScalar(Math.max(0.01, k)); }); o.g.scale.set(1 + (1 - full) * 0.35, full, 1 + (1 - full) * 0.35); }
        if (d.risers) d.risers.forEach((m, i) => { const k = (time * 0.035 + i / 4) % 1, on = night > 0.6 && !bad; m.visible = on; m.position.set(Math.sin(k * 7 + i) * 0.4 + k * 1.4, 0.5 + k * 7, Math.cos(k * 5 + i * 2) * 0.35 - k); m.scale.setScalar(Math.min(1, k * 12, (1 - k) * 6)); });
        if (d.fish) for (const f of d.fish) { const q = time * (0.35 + f.i * 0.06) + f.i * 1.7; f.g.position.set(-0.02 + Math.sin(q * 1.3) * 0.05, 0.56 + (f.i % 4) * 0.075, Math.sin(q) * 0.27); f.g.rotation.y = Math.cos(q) > 0 ? 0 : PI; f.g.userData.tail.rotation.y = Math.sin(time * 6 + f.i) * 0.5; }
        if (o.cat) catLife(o.cat, time + 3, dt, U.rain.value > 0.12 || U.fall.value > 0.12);
      }
      birds(time, dt, night, bad); flutter(time, dt, night, bad); walk(time, dt, night, bad);
    },
    hurry() { nextAir = nextFlit = nextWalk = 0; }, // for tests
  };
}
