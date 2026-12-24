// Kilativ, a thin green dwarf in a big cape who works for food. He digs Etherite on a ledge next to the mine,
// and in between he comes up to help in the garden (main.js knows the jobs), or to play: he follows the hero about, teases the hens, takes the swing and dances.
import * as THREE from 'three/webgpu';
import { crystals, lantern } from '../engine/builder.js';
import { Builder, turn } from './critters.js';
import { WAYS } from './stairs.js';
import { SWING } from './chores.js';
import { DANCES, moves } from './dance.js';
import { rng, smooth, clamp, lerp, pathX, pathD, S } from './layout.js';

const PI = Math.PI, R = Math.random, between = (a, b) => a + R() * (b - a), { sin, cos, abs } = Math;
const w = WAYS.mine, SPOT = 2.62, DIG = -PI / 2, SHOW = w.yaw; // DIG: towards his crystals;  SHOW: towards the camera
export const EACH = 150; // seconds he needs for one Etherite
const SHIFT = 300, SIZE = 0.98, WALK = 0.85, RUN = 1.9; // SHIFT: seconds of digging between two breaks
const SKIN = '#7fa650', SKIN2 = '#688c42', HAIR = '#7d5a38', HAIR2 = '#946c44', LIP = '#a9603f', CAPE = '#35304a', RED = '#c9283a', COAT = '#3f3a55', SHIRT = '#f2efe6', GOLD = '#ffc84a';

const floor2 = Math.floor;
function shell(b, r0, r1, h, a, l, y, c, inside) { // a bent piece of cloth: one colour outside, another one inside
  const g = new THREE.CylinderGeometry(r0, r1, h, 7, 1, true, a, l), v = g.toNonIndexed(), q = v.attributes.position; b.add(g, 'flat', c, { p: [0, y, 0] });
  for (let i = 0; i < q.count; i += 3) { const p = [q.getX(i), q.getY(i), q.getZ(i)]; q.setXYZ(i, q.getX(i + 1), q.getY(i + 1), q.getZ(i + 1)); q.setXYZ(i + 1, ...p); }
  for (let i = 0; i < q.count; i++) q.setXYZ(i, q.getX(i) * 0.97, q.getY(i), q.getZ(i) * 0.97); v.computeVertexNormals(); b.add(v, 'flat', inside, { p: [0, y, 0] });
}

const HIP = 0.34, THIGH = 0.15, SHIN = 0.13;
function model() { // a thin fellow with a long face: high forehead, big ears, long nose, thin lips
  const g = new THREE.Group(), rig = new THREE.Group(), top = new THREE.Group(); g.add(rig); top.position.y = HIP; rig.add(top); // top: everything above the hips
  const part = (x, y, z, make, to = top) => { const b = new Builder(); make(b); const m = b.build(); m.position.set(x, y, z); to.add(m); return m; }, joint = (x, y, z, to) => { const j = new THREE.Group(); j.position.set(x, y, z); to.add(j); return j; };
  const leg = (s) => {
    const hip = joint(s * 0.068, HIP, 0, rig), knee = joint(0, -THIGH, 0, hip); part(0, 0, 0, (b) => { b.limb('flat', '#4a4560', [0, 0.01, 0], [0, -THIGH, 0], 0.062, 0.05); }, hip);
    part(0, 0, 0, (b) => { b.limb('flat', '#4a4560', [0, 0, 0], [0, -0.07, 0], 0.05, 0.047); b.limb('flat', '#5a3c2c', [0, -0.06, 0], [0, -0.14, 0], 0.055, 0.052); b.cyl('flat', '#7a5238', 0.06, 0.06, 0.025, [0, -0.06, 0], { seg: 8 }); }, knee); const foot = joint(0, -SHIN, 0, knee); part(0, 0, 0, (b) => { b.box('flat', '#5a3c2c', [0.092, 0.06, 0.18], [0, -0.03, 0.035]); }, foot); return { s, hip, knee, foot };
  };
  const legs = [leg(1), leg(-1)];
  part(0, 0, 0, (b) => {
    b.cyl('flat', COAT, 0.11, 0.142, 0.24, [0, 0.105, 0], { seg: 12, s: [1, 1, 0.82] }); b.ball('flat', COAT, 0.142, [0, 0.222, 0], { s: [1, 0.42, 0.82], detail: 2 }); b.ball('flat', SHIRT, 0.1, [0, 0.17, 0.05], { s: [0.75, 1.15, 0.8] }); // coat and shirt
    b.cyl('flat', '#5a3a26', 0.12, 0.12, 0.036, [0, 0.0, 0], { seg: 12 }); b.box('flat', GOLD, [0.06, 0.048, 0.025], [0, 0.0, 0.115]); b.limb('flat', SKIN2, [0, 0.27, 0], [0, 0.37, 0.012], 0.05, 0.048, { seg: 8 }); // belt and neck
    for (const [y, x] of [[0.262, 0.06], [0.225, 0.05], [0.188, 0.04], [0.152, 0.032]]) b.box('flat', '#ffffff', [x * 2, 0.042, 0.04], [0, y, 0.11 + (0.262 - y) * 0.18], { r: [-0.2, 0, 0] }); // frills
    b.ball('flat', GOLD, 0.034, [0, 0.262, 0.138], { s: [1, 1.15, 0.5] }); b.add(new THREE.OctahedronGeometry(0.021), 'glow', '#9fb0ff', { p: [0, 0.262, 0.156], s: [0.8, 1.3, 0.5] }); // the brooch
    shell(b, 0.225, 0.115, 0.15, PI - 1.7, 3.4, 0.345, CAPE, RED); // the collar
  });
  const cape = [1, -1].map((s) => part(0, 0.28, -0.015, (b) => shell(b, 0.115, 0.235, 0.47, s > 0 ? PI - 1.6 : PI, 1.6, -0.235, CAPE, RED)));
  const head = part(0, 0.345, 0.015, (b) => {
    b.ball('flat', SKIN, 0.166, [0, 0.29, -0.012], { s: [0.86, 1.04, 0.96], detail: 2 }); b.ball('flat', SKIN, 0.122, [0, 0.14, 0.022], { s: [0.93, 1.05, 0.92], detail: 2 }); b.ball('flat', SKIN, 0.066, [0, 0.052, 0.068], { s: [1.12, 0.72, 0.82], detail: 2 }); // skull, jaw, chin
    for (const s of [-1, 1]) {
      b.ball('flat', SKIN, 0.055, [s * 0.075, 0.172, 0.066], { s: [0.98, 0.6, 0.84], r: [0, 0, s * 0.35], detail: 2 }); b.ball('flat', SKIN2, 0.034, [s * 0.082, 0.118, 0.072], { s: [0.5, 1.1, 0.62], r: [0, 0, s * -0.25], detail: 2 }); // cheekbones, and the hollows below
      b.ball('flat', SKIN, 0.058, [s * 0.152, 0.205, -0.012], { s: [0.42, 1.18, 0.86], r: [0, s * -0.45, s * -0.16] }); b.ball('flat', SKIN2, 0.036, [s * 0.164, 0.207, 0.006], { s: [0.34, 1.15, 0.72], r: [0, s * -0.45, s * -0.16] }); b.ball('flat', SKIN, 0.02, [s * 0.142, 0.157, -0.004]); // ears that stick out
      b.limb('flat', SKIN, [s * 0.02, 0.272, 0.124], [s * 0.092, 0.27, 0.096], 0.017, 0.008, { seg: 6 }); b.ball('flat', SKIN2, 0.018, [s * 0.02, 0.158, 0.146], { s: [1, 0.8, 1] }); // brow bones, sides of the nose
    }
    b.limb('flat', SKIN, [0, 0.275, 0.122], [0, 0.172, 0.168], 0.02, 0.026, { seg: 7 }); b.limb('flat', SKIN, [0, 0.25, 0.112], [0, 0.165, 0.135], 0.022, 0.034, { seg: 7 }); b.ball('flat', SKIN, 0.026, [0, 0.165, 0.166], { s: [1, 0.86, 1] }); // a long, straight nose
    b.limb('flat', LIP, [-0.05, 0.1, 0.112], [0, 0.103, 0.134], 0.009, 0.0125, { seg: 5 }); b.limb('flat', LIP, [0, 0.103, 0.134], [0.054, 0.109, 0.11], 0.0125, 0.008, { seg: 5 }); b.ball('flat', LIP, 0.035, [0, 0.087, 0.117], { s: [1.05, 0.34, 0.5] }); b.box('flat', '#6b2f22', [0.074, 0.006, 0.02], [0.002, 0.095, 0.124]); // thin lips and half a smile
    b.ball('flat', HAIR, 0.166, [0, 0.33, -0.042], { s: [0.9, 0.97, 0.94], detail: 2 }); for (const s of [-1, 1]) b.ball('flat', HAIR, 0.05, [s * 0.112, 0.29, 0.012], { s: [0.62, 1.15, 0.8], detail: 2 }); // short at the sides
    for (let i = 0; i < 7; i++) { const x = (i - 3) * 0.034, y = 0.448 - abs(i - 3) ** 1.6 * 0.0075; b.add(new THREE.ConeGeometry(0.031, 0.075, 4), 'flat', i % 2 ? HAIR : HAIR2, { p: [x, y, 0.072 - abs(i - 3) * 0.009], r: [0.75, 0, -0.55 - x * 2] }); } // the front is brushed up and to one side
    for (let i = 0; i < 6; i++) b.add(new THREE.ConeGeometry(0.04, 0.06, 4), 'flat', i % 2 ? HAIR2 : HAIR, { p: [((i % 3) - 1) * 0.062, 0.482 - abs((i % 3) - 1) * 0.022, -0.005 - floor2(i / 3) * 0.075], r: [0.2 - floor2(i / 3) * 0.5, 0, -0.35] });
  });
  const EY = 0.222, EZ = 0.108, eyes = part(0, EY, EZ, (b) => { for (const s of [-1, 1]) { b.ball('flat', '#fbfdf4', 0.042, [s * 0.057, 0, 0], { s: [1.12, 0.86, 0.72], detail: 2 }); b.ball('flat', '#5b9fd6', 0.0235, [s * 0.054, -0.002, 0.022], { s: [1, 1, 0.5], detail: 2 }); b.ball('flat', '#15141f', 0.0125, [s * 0.054, -0.002, 0.0325], { s: [1, 1, 0.5] }); b.ball('flat', '#ffffff', 0.005, [s * 0.054 + 0.008, 0.008, 0.038]); } }, head);
  const lids = part(0, EY, EZ, (b) => { for (const s of [-1, 1]) b.add(new THREE.SphereGeometry(0.0465, 12, 5, 0, PI * 2, 0, PI / 2), 'flat', SKIN2, { p: [s * 0.057, 0, 0], s: [1.12, 0.9, 0.8] }); }, head); part(0, EY, EZ, (b) => { for (const s of [-1, 1]) b.ball('flat', SKIN2, 0.04, [s * 0.057, -0.018, -0.006], { s: [1.1, 0.75, 0.72] }); }, head); // sleepy lids, and rings below the eyes
  const brows = part(0, 0.283, 0.13, (b) => { for (const s of [-1, 1]) b.limb('flat', HAIR, [s * 0.026, 0.0, 0.01], [s * 0.096, s > 0 ? 0.011 : 0.002, -0.018], 0.0085, 0.006, { seg: 4 }); }, head);
  const helmet = part(0, 0, 0, (b) => { b.cyl('flat', '#ffc23c', 0.172, 0.13, 0.12, [0, 0.46, -0.03], { seg: 12, r: [-0.1, 0, 0] }); b.cyl('flat', '#e0982a', 0.2, 0.2, 0.02, [0, 0.4, -0.02], { seg: 12, r: [-0.1, 0, 0] }); b.cyl('flat', '#5f6478', 0.04, 0.04, 0.05, [0, 0.455, 0.135], { seg: 8, r: [PI / 2, 0, 0] }); b.ball('glow', '#fff0b0', 0.032, [0, 0.455, 0.158], { s: [1, 1, 0.5] }); }, head); // at work only
  const arm = (s) => {
    const sh = joint(s * 0.15, 0.255, 0, top), el = joint(0, -0.125, 0, sh), wr = joint(0, -0.115, 0, el); part(0, 0, 0, (b) => b.limb('flat', COAT, [0, 0.005, 0], [0, -0.125, 0], 0.05, 0.041), sh);
    part(0, 0, 0, (b) => { b.limb('flat', COAT, [0, 0, 0], [0, -0.085, 0], 0.041, 0.039); b.cyl('flat', '#ffffff', 0.048, 0.042, 0.034, [0, -0.1, 0], { seg: 8 }); }, el); part(0, 0, 0, (b) => { b.box('flat', SKIN, [0.03, 0.062, 0.056], [0, -0.034, 0]); b.box('flat', SKIN, [0.022, 0.045, 0.05], [0, -0.075, 0]); b.box('flat', SKIN, [0.02, 0.018, 0.04], [0, -0.03, 0.036], { r: [0.5, 0, 0] }); }, wr); return { s, sh, el, wr }; // flat hands with a thumb
  };
  const left = arm(1), right = arm(-1), tool = part(0, -0.045, 0, (b) => { b.limb('flat', '#8a5a34', [0, 0, -0.14], [0, 0, 0.4], 0.018, 0.02, { seg: 5 }); for (const e of [-1, 1]) b.limb('flat', '#b4bcca', [0, 0, 0.37], [0, e * 0.19, 0.3], 0.033, 0.01, { seg: 5 }); }, right.wr);
  const sickle = part(0, -0.045, 0, (b) => { b.limb('flat', '#8a5a34', [0, 0, -0.05], [0, 0, 0.16], 0.018, 0.018, { seg: 5 }); let p = [0, 0, 0.16]; for (let i = 1; i <= 7; i++) { const a = i / 7 * 2.7, q = [0.19 - cos(a) * 0.19, 0, 0.17 + sin(a) * 0.2]; b.limb('flat', '#c9d2e0', p, q, 0.021 - i * 0.002, 0.019 - i * 0.002, { seg: 4 }); p = q; } }, right.wr);
  const meal = part(0, 0.4, 0.25, (b) => { b.limb('flat', '#ff9a3c', [0, 0.01, -0.02], [0.02, -0.03, 0.13], 0.036, 0.01, { seg: 7 }); for (const x of [-0.03, 0, 0.03]) b.limb('flat', '#6bad48', [0, 0.01, -0.03], [x, 0.05, -0.11], 0.012, 0.006, { seg: 4 }); }); // a carrot
  g.scale.setScalar(SIZE); return { g, rig, top, legs, cape, head, eyes, lids, brows, helmet, right, left, tool, sickle, meal };
}

export function makeDwarf({ route, free, floorAt, indoors, swing, hens }) {
  const group = new THREE.Group(), at = (s, o, y) => { const [x, z] = w.place(s, o); return [x, w.y + y, z]; }, r = rng(77), b = new Builder(); b.dry = false;
  for (let i = 0; i < 3; i++) b.box('wood', ['#c48a5a', '#b57c50', '#a8714a'][i], [0.37, 0.12, 0.92], at(2.36 + i * 0.4, 0.34, -0.06 - (i === 2 ? 0.02 : 0)), { r: [0, 0, i === 1 ? 0.03 : 0] });
  for (const s of [2.4, 3.15]) b.limb('wood', '#7a4a36', at(s, 0.7, -0.12), at(s, 0, -0.57), 0.05, 0.05, { seg: 5 });
  b.limb('wood', '#7a4a36', at(3.28, 0.74, -0.1), at(3.28, 0.74, 0.5), 0.05, 0.042, { seg: 6 }); lantern(b, at(3.28, 0.74, 0.62), 0.8);
  for (const [s, o, y, k, c] of [[3.2, 0.06, 0.16, 0.3, '#5d5570'], [3.32, 0.24, 0.05, 0.2, '#6b627e'], [3.12, 0.0, 0.5, 0.24, '#665d78']]) b.rock('stone', c, k, at(s, o, y), { r: [s, o * 9, y] });
  crystals(b, at(3.16, 0.2, 0.18), [0.5, 1, -0.5], ['#5a62e0', '#8f9cff', '#dfe5ff'], 5, 0.34, r);
  b.ball('flat', '#a8845a', 0.14, at(2.16, 0.16, 0.12), { s: [1, 0.95, 0.9] }); b.cyl('flat', '#8a6a44', 0.06, 0.08, 0.06, at(2.16, 0.16, 0.26), { seg: 8 }); for (const [s, o] of [[2.12, 0.17], [2.19, 0.13]]) b.add(new THREE.OctahedronGeometry(0.05), 'glow', '#8f9cff', { p: at(s, o, 0.31) }); // his sack
  group.add(b.build('ledge'));

  const m = model(), { g } = m, spot = at(SPOT, 0.4, 0), events = [], todo = []; group.add(g);
  let t = 0, eat = 0, glad = 0, beat = 0, step = null, ph = 0, v = 0, perch = 0, shift = between(60, SHIFT), idle = 8, last = '', flap = 0, twirl = 0, shift2 = 0;
  const end = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);

  const ground = (x, z) => { const [s, o] = w.back(x, z); return o > 0.02 && s > 0 ? w.y : floorAt(x, z); }; // his ledge goes on where the platform ends
  const open = (x, z) => free(x, z) && !indoors(x, z) && abs(x) < S - 0.7 && abs(z) < S - 0.7;
  const away = () => { for (let i = 0; i < 40; i++) { const x = between(-S + 0.9, S - 0.9), z = between(-S + 0.9, S - 0.9); if (open(x, z)) return [x, z]; } return [1.1, 0.95]; };
  const near = (x, z, d) => { for (let i = 0; i < 20; i++) { const a = R() * 6.28, p = x + sin(a) * d, q = z + cos(a) * d; if (open(p, q)) return [p, q]; } return null; };
  const seen = (x, z) => !(z > 2.6 && z < 5.2 && abs(x - pathX(z)) < 1) && [0.35, 0.7, 1.05, 1.4].every((d) => free(x + sin(o.yaw) * d, z + cos(o.yaw) * d, 0.12)); // nothing between him and the camera, not even the arch over the path
  const stand = (x, z, d) => { let best = null, top = 1e9; for (let i = 0; i < 24; i++) { const a = i / 24 * PI * 2, p = x + sin(a) * d, q = z + cos(a) * d; if (!open(p, q)) continue; const n = Math.max(0, pathD(p, q)) * 0.4 + abs(cos(a - o.yaw)) * 1.2 + (seen(p, q) ? 0 : 2) + R() * 0.1; if (n < top) { top = n; best = [p, q]; } } return best; }; // side by side with somebody, as seen from the camera
  const floorSpot = () => { for (let i = 0; i < 20; i++) { const z = between(1.1, 2.6), x = pathX(z); if (open(x, z) && seen(x, z) && stand(x, z, 0.9)) return [x, z]; } return away(); }; // the path is where he can be seen best
  const later = (...l) => todo.push(...l), clear = () => { step?.task?.stop?.(); todo.length = 0; step = null; };
  function walk(to) { // up the steps from his ledge if need be
    const list = o.up ? [] : [w.place(1.95, 0.6), w.place(-0.1, 0.6)], from = o.up ? [o.x, o.z] : w.place(-0.1, 0.42); o.up = true; return [...list, ...route(...from, ...to)];
  }
  function home() { if (!o.up) return; later({ go: w.place(-0.1, 0.42) }, { p: w.place(-0.1, 0.6) }, { p: w.place(1.95, 0.6) }, { p: w.place(SPOT, 0.4) }, { landed: true }); }
  const hero = () => { const h = o.hero; return h && open(h.x, h.z) ? h : null; };
  const PLAYS = {
    badger() { later({ go: floorSpot() }, { dance: 'badger' }); },
    shuffle() { later({ go: floorSpot() }, { dance: 'shuffle' }); },
    hero() { const h = hero(), p = h && stand(h.x, h.z, 0.8); if (!p) return PLAYS[R() < 0.5 ? 'badger' : 'shuffle'](); later({ go: p, v: RUN }, { say: 'boo' }, { look: 2.5 }, { ask: true }, { dance: R() < 0.5 ? 'badger' : 'shuffle' }); },
    hens() { for (let i = 0; i < 3; i++) { const h = hens[Math.floor(R() * hens.length)], p = near(h.x, h.z, 0.55); if (p) later({ go: p, v: RUN, bat: true }, { tease: h }, { wait: 0.9 }); } later({ cheer: true }, { wait: 2 }); },
    bat() { later({ say: 'bat' }); for (let i = 0; i < 4; i++) later({ go: away(), v: RUN, bat: true }); later({ wait: 2 }); },
    swing() { later({ go: SWING.at }, { swing: between(22, 40) }); },
  };
  function play(name) { const l = ['badger', 'shuffle', 'hero', 'hero', 'hens', 'bat', 'swing', 'swing'].filter((k) => k !== last && !(k === 'swing' && o.taken)); last = name || l[Math.floor(R() * l.length)]; PLAYS[last](); if (!name) later({ sit: between(10, 24) }); }

  let helped = 0, quota = 5, games = 0, treat = false;
  function next() { // food in his belly: some digging, a few jobs in the garden, and a bit of fun every now and then
    const fed = o.pal.food > 0, mine = fed && o.digs && !o.full, t = fed && o.help?.();
    if (o.up && mine && (helped >= quota + o.lean || !t && games >= 2)) { helped = games = 0; quota = 4 + Math.floor(R() * 4); shift = SHIFT; home(); return; }
    if (t && !(helped && helped % 4 === 0 && !treat)) { helped++; treat = false; later({ go: t.at, paid: true }, { task: t, paid: true }, { wait: between(4, 9) }); return; }
    games++; treat = true; play();
  }
  const o = {
    digs: true, lean: 0, help: null, get task() { return step?.task || null; }, stop() { clear(); idle = 0.5; }, hand(v) { g.updateWorldMatrix(true, true); return m.right.wr.getWorldPosition(v); },
    group, g, events, up: false, x: spot[0], y: spot[1], z: spot[2], a: SHOW, pal: { food: 0, dug: 0, made: 0 }, full: false, hit: at(3.1, 0.25, 0.4), hero: null, yaw: 0.8, taken: false, riding: 0, dancing: null, pause: 0,
    busy: () => o.pal.food > 0 && !o.full && o.digs, atWork: () => !o.up && !step && !todo.length,
    feed() { eat = 3.2; helped = games = 0; if (o.up && !step?.paid && perch === 0) { clear(); idle = 0.5; } }, cheer() { glad = 1.4; }, hail() { if (!o.dancing && perch === 0) o.pause = 7; }, play(name) { clear(); play(name); },
    stand, seen,
    // comes to the hero and dances with him. where: 'here' leaves him on his ledge
    invite(where) { clear(); o.pause = 0; const h = hero(), p = where !== 'here' && (h && seen(h.x, h.z) && stand(h.x, h.z, 0.9) || floorSpot()), kind = o.lastDance === 'badger' ? 'shuffle' : 'badger'; if (p) later({ go: p, v: RUN }); later({ ask: true }, { dance: kind }); if (p) later({ sit: 12 }); shift = Math.min(shift, 0); },
    update(time, dt) {
      const ease = (k) => 1 - Math.exp(-dt * k); eat = Math.max(0, eat - dt); glad = Math.max(0, glad - dt); v = 0; let bat = false, dance = null, sit = false, wantSwing = false, face = null;
      const work = o.atWork() && o.busy() && eat <= 0 && shift > 0;
      if (work) { o.pal.food = Math.max(0, o.pal.food - dt); shift -= dt; if ((o.pal.dug += dt) >= EACH - 0.01) { o.pal.dug = Math.max(0, o.pal.dug - EACH); events.push('ore'); } if (!o.pal.food) events.push('done'); t += dt; idle = 2; }
      let task = null; if (step?.paid && eat <= 0 && o.pause <= 0 && o.pal.food > 0 && !(o.pal.food = Math.max(0, o.pal.food - dt))) events.push('done');
      // ---- what to do next
      if (o.pause > 0) { o.pause -= dt; if (o.hero) face = Math.atan2(o.hero.x - o.x, o.hero.z - o.z); if (!o.up) face = SHOW; }
      else if (eat <= 0 && !work) {
        if (!step) {
          const n = todo.shift();
          if (!n) { if ((idle -= dt) <= 0) { idle = 1; next(); } }
          else if (n.go) todo.unshift(...walk(n.go).map((p) => ({ p, v: n.v, bat: n.bat, paid: n.paid })));
          else if (n.p) step = { ...n, from: [o.x, o.z], t: 0, d: Math.max(0.05, Math.hypot(n.p[0] - o.x, n.p[1] - o.z) / (n.v || WALK)) };
          else if (n.task) step = n;
          else if (n.landed) { o.up = false; o.x = spot[0]; o.z = spot[2]; if (shift <= 0) shift = SHIFT; }
          else if (n.dance) { step = { ...n, t: 0, for: DANCES[n.dance] }; o.lastDance = n.dance; events.push('dance'); }
          else if (n.swing) { if (!o.taken) step = { ...n, t: 0 }; }
          else if (n.wait || n.sit || n.look) step = { ...n, t: 0, for: n.wait || n.sit || n.look }, n.sit && events.push('sat');
          else if (n.tease) { const h = n.tease; if (h.air < 0 && !h.held) { h.flee = 2.5; h.wait = 0.01; h.peck = 0; events.push('cluck'); } }
          else if (n.cheer) o.cheer(); else if (n.say) events.push(n.say); else if (n.ask) events.push('ask');
        }
        const s = step; if (s) {
          s.t += dt; if (s.task) { task = s.task; if (task.tick(dt)) step = null; face = task.face ?? null; }
          else if (s.p) { const k = clamp(s.t / s.d); o.x = lerp(s.from[0], s.p[0], k); o.z = lerp(s.from[1], s.p[1], k); if (s.d > 0.06) face = Math.atan2(s.p[0] - s.from[0], s.p[1] - s.from[1]); v = s.v || WALK; bat = !!s.bat; if (k >= 1) step = null; }
          else if (s.dance) { dance = s; face = o.up ? o.yaw : SHOW; if (s.t > s.for) { step = null; o.cheer(); } }
          else if (s.swing) { wantSwing = s.t < s.swing && !o.taken; if (!wantSwing && perch === 0) step = null; }
          else { sit = !!s.sit; face = s.look && o.hero ? Math.atan2(o.hero.x - o.x, o.hero.z - o.z) : o.yaw; if (s.t > s.for) step = null; }
        }
      }
      o.dancing = dance && { kind: dance.dance, t: dance.t };
      // ---- the body
      const cycle = t % 11.5, dig = work && glad <= 0 && cycle < 8, q = cycle / 1.6 % 1, up = q < 0.6 ? smooth(0, 0.55, q) : 1 - smooth(0.6, 0.75, q), n = Math.floor(t / 11.5) * 5 + Math.min(5, Math.floor(cycle / 1.6 + 0.28)); if (dig && n > beat) events.push('hit'); beat = n;
      if (!o.up && !step && face === null) face = dig ? DIG : SHOW + (work ? 0 : sin(time * 0.35) * 0.35); if (face !== null) o.a = turn(o.a, face, ease(v ? 11 : 7));
      const floor = ground(o.x, o.z); o.y += (floor - o.y) * ease(14); const br = sin(time * 2.2), hop = glad > 0 ? abs(sin(glad * 9)) * 0.12 : 0;
      let lift = hop, lean = 0, roll = 0, spin = 0, side = 0, wing = 0, hx = br * 0.02, hy = 0, hz = 0, down = null, aL = [0.04, 0.12, -0.18, 0, 0], aR = aL, lL = [0, 0.03, 0, 0], lR = lL; ph += dt * (v > 1.2 ? 15 : 10) * (v ? 1 : 0); flap += ((bat ? 1 : 0) - flap) * ease(8);
      if (v) { const c = sin(ph), q2 = cos(ph); lL = [-c * 0.62, 0.02, 0.12 + 0.75 * Math.max(0, q2), 0]; lR = [c * 0.62, 0.02, 0.12 + 0.75 * Math.max(0, -q2), 0]; lift += abs(q2) * 0.02; roll = c * 0.05; lean = v > 1.2 ? 0.22 : 0.06; if (bat) { const f = sin(ph * 0.8) * 0.35; aL = aR = [0, 1.7 + f, 0, 0.15, 0]; } else { aL = [c * 0.55, 0.12, -0.35, 0, 0]; aR = [-c * 0.55, 0.12, -0.35, 0, 0]; } }
      else if (dance) { const p = moves(dance.dance, dance.t); aL = p.slice(0, 5); aR = p.slice(5, 10); lL = p.slice(10, 14); lR = p.slice(14, 18); [lean, roll, hx, hy, hz, spin] = p.slice(18, 24); lift += p[24]; side = p[25]; }
      else if (task) {
        const p = task.p || 0, shake = sin(time * 16) * 0.05; if (task.look === 'mow') { aR = [-0.72, 0.35 + p * 0.75, -0.25, p * 0.3, 0]; aL = [-0.45, 0.25, -0.75, -0.2, 0]; lean = 0.34; spin = -p * 0.55; hx = 0.1; lL = lR = [-0.5, 0.14, 0.85, 0]; }
        else if (task.look === 'pick') { aL = aR = [-0.95 - p * 0.35, 0.02, -0.35 + p * 0.25, 0, 0]; lean = 0.4 + p * 0.25; hx = 0.1; lL = lR = [-0.75, 0.1, 1.2, 0]; }
        else if (task.look === 'water') { aR = aL = [-1.25 + shake, 0.05, -0.35, 0, 0]; lean = 0.12; hx = 0.15; }
        else if (task.look === 'float') { aL = aR = [-1.75 + shake, 0.4, -0.15, 0, 0.3]; lean = -0.08; hx = -0.12; wing = 0.7; }
        else if (task.look === 'fish') { aR = [-0.85 - p * 0.75, -0.02, -0.55, -0.1, 0]; aL = [-0.75 - p * 0.75, -0.18, -0.75, -0.3, 0]; lean = 0.06 - p * 0.18; hx = 0.12 - p * 0.2; }
        else { hx = 0.15; }
      }
      else if (eat > 0) { const c = abs(sin(eat * 6)); aL = [-0.85 - c * 0.2, 0.05, -1.55, -0.3, 0]; hx = 0.18 + c * 0.1; m.meal.position.y = 0.4 + c * 0.04; }
      else if (dig) { aR = [-0.45 - up * 1.7, 0.06, -0.25 - up * 0.3, 0, 0]; aL = [-0.6 - up * 1.3, -0.3, -0.3, 0, 0]; lean = 0.18 - up * 0.2; hx = 0.05 - up * 0.2; lL = lR = [-0.12, 0.12, 0.2, 0]; }
      else if (glad > 0) { aL = aR = [0, 2.55, 0, 0.25, 0]; hx = -0.15; }
      else if (work) { aL = [-1.75, 0.25 + sin(time * 7) * 0.1, -1.7, -0.5, 0]; hx = -0.05; hz = 0.08; } // wipes his brow
      else if (sit) { down = HIP - 0.1; lL = lR = [-1.42, 0.14, 0.12, 0]; aL = aR = [0.5, 0.3, 0, 0, 0]; lean = -0.12; hy = sin(time * 0.5) * 0.5; hx = 0.1 + sin(time * 0.8) * 0.06; wing = 0.25; }
      else if (o.pause > 0) { aL = [0, 2.1, 0, 0.5 + sin(time * 9) * 0.4, 0.2]; hz = 0.1; } // waves
      else { if (o.pal.food <= 0) aL = [-0.35, 0.3, -1.35, -0.75 + sin(time * 2.6) * 0.2, 0]; hx = 0.05 + sin(time * 0.8) * 0.06; hy = sin(time * 0.5) * 0.3; hz = sin(time * 0.6) * 0.06; } // rubs his empty belly
      m.meal.visible = eat > 0; m.tool.visible = m.helmet.visible = !o.up && !dance; m.sickle.visible = task?.look === 'mow';
      perch = clamp(perch + (wantSwing ? 1 : -1) * dt / 0.7); o.riding = smooth(0, 1, perch); if (perch > 0) { const rock = sin(time * 2.2); lL = lR = [-1.4, 0.06, 1.15 - rock * 0.4, 0]; aL = aR = [-0.95, 0.5, -1.15, 0, 0]; lean = rock * 0.1; hx = -rock * 0.12; hy = 0; wing = 0.25 + rock * 0.2; down = 0; }
      const kk = dig ? 1 : ease(dance ? 30 : 16), put = (p, x, y, z) => { const e = p.rotation; e.set(e.x + (x - e.x) * kk, e.y + (y - e.y) * kk, e.z + (z - e.z) * kk); };
      for (const [a, p] of [[m.left, aL], [m.right, aR]]) { put(a.sh, p[0], 0, a.s * p[1]); put(a.el, p[2], 0, a.s * p[3]); put(a.wr, 0, 0, a.s * p[4]); wing = Math.max(wing, (p[1] - 0.3) * 0.5); }
      let drop = 1; m.legs.forEach((l, i) => { const p = i ? lR : lL; put(l.hip, p[0], 0, l.s * p[1]); put(l.knee, p[2], 0, l.s * p[3]); const h = l.hip.rotation, n2 = l.knee.rotation; l.foot.rotation.set(clamp(-(h.x + n2.x), -0.5, 0.5), 0, clamp(-(h.z + n2.z), -0.5, 0.5)); drop = Math.min(drop, THIGH * (1 - cos(h.x) * cos(h.z)) + SHIN * (1 - cos(h.x + n2.x) * cos(h.z + n2.z))); }); // however he bends his knees, one foot stays on the ground
      m.rig.position.y += (-(down ?? drop) - m.rig.position.y) * (down === null ? 1 : kk); put(m.top, lean, 0, roll); put(m.head, hx, hy, hz); shift2 += (side - shift2) * ease(dance ? 30 : 8); twirl = dance || task ? twirl + (spin - twirl) * ease(20) : twirl * (1 - ease(8));
      const stir = sin(time * 3) * 0.03 + (v ? abs(sin(ph)) * 0.08 : 0); m.cape.forEach((c, i) => put(c, v ? 0.16 + (v > 1.2 ? 0.3 : 0) : Math.max(0, stir) - Math.min(0, lean) + 0.03, 0, (i ? -1 : 1) * (Math.min(1.1, wing) + stir)));
      g.position.set(o.x + cos(o.a) * shift2, o.y + lift, o.z - sin(o.a) * shift2); g.rotation.set(0, o.a + twirl, 0);
      if (perch > 0) { swing.updateWorldMatrix(true, false); end.set(0, -1.9 - (HIP - 0.06) * SIZE, 0.02); swing.localToWorld(end); qb.copy(swing.quaternion).multiply(qa.setFromAxisAngle(UP, SWING.face)); qa.copy(g.quaternion); g.quaternion.copy(qa).slerp(qb, o.riding); g.position.lerp(end, o.riding); g.position.y += sin(o.riding * PI) * 0.25; }
      const wide = glad > 0 || eat > 0 || bat || o.pause > 0, blink = time % 3.7 < 0.13; m.lids.rotation.x = blink ? 1.5 : wide ? -0.3 : dance ? 0.0 : 0.22; m.brows.position.y = 0.283 + (wide ? 0.018 : dance ? sin(dance.t * 8) * 0.012 + 0.01 : 0);
    },
  };
  o.pos = g.position; g.position.set(...spot); return o;
}
