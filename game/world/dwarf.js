// Kilativ, a thin green dwarf in a big cape who works for food. He digs Etherite on a ledge next to the mine,
// and in between he comes up to help in the garden (main.js knows the jobs), or to play: he follows the hero about, teases the hens, takes the swing and dances.
import * as THREE from 'three/webgpu';
import { crystals } from '../engine/builder.js';
import { Builder, turn } from './critters.js';
import { WAYS } from './stairs.js';
import { makeCabin, NOOK } from './cabin.js';
import { U } from '../engine/shared.js';
import { SWING } from './chores.js';
import { DANCES, moves } from './dance.js';
import { rng, smooth, clamp, lerp, pathX, pathD, S } from './layout.js';

const PI = Math.PI, R = Math.random, between = (a, b) => a + R() * (b - a), { sin, cos, abs } = Math;
const w = WAYS.mine, SPOT = 2.62, DIG = -PI / 2, SHOW = w.yaw; // DIG: towards his crystals;  SHOW: towards the camera
export const EACH = 150; // seconds he needs for one Etherite
const SHIFT = 300, SIZE = 0.68, WALK = 0.85, RUN = 1.9; // SHIFT: seconds of digging between two breaks
const SKIN = '#86a03a', SKIN2 = '#6f882d', INK = '#1d2410', HAIR = '#4f3a1e', HAIR2 = '#664b28', LIP = '#d2672c', CAPE = '#211d29', RED = '#c30d1f', COAT = '#2a2633', SHIRT = '#f4f1ea', GOLD = '#e2ab3c';

const floor2 = Math.floor;
function shell(b, r0, r1, h, a, l, y, c, inside) { // a bent piece of cloth: one colour outside, another one inside
  const g = new THREE.CylinderGeometry(r0, r1, h, 7, 1, true, a, l), v = g.toNonIndexed(), q = v.attributes.position; b.add(g, 'flat', c, { p: [0, y, 0] });
  for (let i = 0; i < q.count; i += 3) { const p = [q.getX(i), q.getY(i), q.getZ(i)]; q.setXYZ(i, q.getX(i + 1), q.getY(i + 1), q.getZ(i + 1)); q.setXYZ(i + 1, ...p); }
  for (let i = 0; i < q.count; i++) q.setXYZ(i, q.getX(i) * 0.97, q.getY(i), q.getZ(i) * 0.97); v.computeVertexNormals(); b.add(v, 'flat', inside, { p: [0, y, 0] });
}

// ---- his head: one smooth shape, and everything on it is laid on its surface
const FORM = [[0, .112, .12, .075], [.1, .134, .146, .115], [.22, .146, .134, .15], [.34, .146, .13, .165], [.47, .14, .12, .16]];
function ring(y) { let i = 0; while (i < 3 && y > FORM[i + 1][0]) i++; const a = FORM[i], b = FORM[i + 1], k = smooth(a[0], b[0], y), t = clamp(abs(y - .232) / .234), c = Math.sqrt(1 - t ** 3.4); return [1, 2, 3].map((j) => lerp(a[j], b[j], k) * c); }
const skin = (a, y, o = 0) => { const [x, f, k] = ring(y), c = cos(a); return [(x + o) * sin(a), y, ((c > 0 ? f : k) + o) * c]; }; // a: 0 in front;  o: how far above the skin
const EYE = [.062, .222, .094], bump = (x, y) => { const q = 1 - ((abs(x) - EYE[0]) / .08) ** 2 - ((y - EYE[1]) / .07) ** 2; return q > 0 ? .086 + .046 * Math.sqrt(q) : -1; };
const on = (x, y, o = .002) => { const w = ring(y)[0], p = skin(Math.asin(clamp(x / w, -1, 1)), y, o); p[2] = Math.max(p[2], bump(x, y) + o); return p; };
function sheet(b, P, nu, nv, c, inside) { // a surface through P(u, v), and its lining if it has one
  const q = [], ix = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) q.push(...P(i / nu, j / nv)); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, d = a + nu + 1; ix.push(a, a + 1, d + 1, a, d + 1, d); }
  const make = (l, k) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q.map((n, i) => i % 3 === 1 ? n : n * k), 3)); g.setIndex(l); g.computeVertexNormals(); return g; };
  b.add(make(ix, 1), 'flat', c); if (inside) b.add(make(ix.map((_, i) => ix[i - i % 3 + 2 - i % 3]), .975), 'flat', inside);
}
function strand(b, c, pts, r, { taper = .25, seg = 18, side = 6 } = {}) { // a soft line that gets thinner towards its ends
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(curve, seg, r, side), q = g.attributes.position; for (let i = 0; i <= seg; i++) { const m = curve.getPointAt(i / seg), k = taper + (1 - taper) * sin(i / seg * PI) ** .5; for (let j = 0; j <= side; j++) { const n = i * (side + 1) + j; q.setXYZ(n, m.x + (q.getX(n) - m.x) * k, m.y + (q.getY(n) - m.y) * k, m.z + (q.getZ(n) - m.z) * k); } } b.add(g, 'flat', c);
}
const arc = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n)), ink = (b, f, r = .0036, n = 8) => strand(b, INK, arc(n, f), r);

const HIP = 0.34, THIGH = 0.15, SHIN = 0.13, NECK = 0.372;
function model() { // a thin fellow with sleepy bulging eyes, wide orange lips, short brown hair and a high collar
  const g = new THREE.Group(), rig = new THREE.Group(), top = new THREE.Group(); g.add(rig); top.position.y = HIP; rig.add(top); // top: everything above the hips
  const part = (x, y, z, make, to = top) => { const b = new Builder(); make(b); const m = b.build(); m.position.set(x, y, z); to.add(m); return m; }, joint = (x, y, z, to) => { const j = new THREE.Group(); j.position.set(x, y, z); to.add(j); return j; };
  const leg = (s) => {
    const hip = joint(s * 0.068, HIP, 0, rig), knee = joint(0, -THIGH, 0, hip); part(0, 0, 0, (b) => { b.limb('flat', '#4a4560', [0, 0.01, 0], [0, -THIGH, 0], 0.062, 0.05); }, hip);
    part(0, 0, 0, (b) => { b.limb('flat', '#4a4560', [0, 0, 0], [0, -0.07, 0], 0.05, 0.047); b.limb('flat', '#5a3c2c', [0, -0.06, 0], [0, -0.14, 0], 0.055, 0.052); b.cyl('flat', '#7a5238', 0.06, 0.06, 0.025, [0, -0.06, 0], { seg: 8 }); }, knee); const foot = joint(0, -SHIN, 0, knee); part(0, 0, 0, (b) => { b.box('flat', '#5a3c2c', [0.092, 0.06, 0.18], [0, -0.03, 0.035]); }, foot); return { s, hip, knee, foot };
  };
  const legs = [leg(1), leg(-1)];
  part(0, 0, 0, (b) => {
    b.cyl('flat', COAT, 0.11, 0.142, 0.24, [0, 0.105, 0], { seg: 12, s: [1, 1, 0.82] }); b.ball('flat', COAT, 0.142, [0, 0.222, 0], { s: [1, 0.42, 0.82], detail: 2 }); b.ball('flat', SHIRT, 0.1, [0, 0.17, 0.05], { s: [0.75, 1.15, 0.8] }); // coat and shirt
    b.cyl('flat', '#5a3a26', 0.12, 0.12, 0.036, [0, 0.0, 0], { seg: 12 }); b.box('flat', GOLD, [0.06, 0.048, 0.025], [0, 0.0, 0.115]); b.limb('flat', SKIN2, [0, 0.25, -0.005], [0, 0.42, 0.012], 0.062, 0.066, { seg: 12 }); // belt and neck
    for (const [y, x] of [[0.262, 0.06], [0.225, 0.05], [0.188, 0.04], [0.152, 0.032]]) b.box('flat', '#ffffff', [x * 2, 0.042, 0.04], [0, y, 0.11 + (0.262 - y) * 0.18], { r: [-0.2, 0, 0] }); // frills
    const chain = (s) => arc(8, (k) => [s * (.08 * (1 - k * k) ** .8 + .004), .318 - .108 * k, -.01 + .163 * smooth(0, .62, k)]); for (const s of [-1, 1]) strand(b, GOLD, chain(s), .0075, { taper: .8 });
    b.cyl('flat', GOLD, .046, .046, .02, [0, .172, .15], { seg: 20, r: [PI / 2 - .12, 0, 0] }); b.cyl('flat', '#2b2118', .037, .037, .02, [0, .172, .1525], { seg: 20, r: [PI / 2 - .12, 0, 0] }); for (const [y, h, d] of [[.181, .034, 1], [.158, .02, -1]]) b.add(new THREE.ConeGeometry(.0165, h, 4), 'flat', '#ffd36a', { p: [0, y, .164], r: [d > 0 ? 0 : PI, 0, 0], s: [1, 1, .45] }); // a gold chain and his coin
    const C = (u, v) => { const k = u * 2 - 1, th = k * 2.25, tip = Math.exp(-(((abs(k) - .74) / .2) ** 2)), q = .122 + (.085 + .085 * tip) * v ** 1.15; return [-q * sin(th), .262 + (.125 + .055 * tip - .05 * smooth(.8, 1, abs(k))) * v, -q * cos(th) * (.9 + .1 * v) - .005]; }; sheet(b, C, 30, 5, CAPE, RED); // the high collar, drawn out to two points
  });
  const cape = [1, -1].map((s) => part(0, 0.28, -0.015, (b) => shell(b, 0.115, 0.235, 0.47, s > 0 ? PI - 1.6 : PI, 1.6, -0.235, CAPE, RED)));
  const head = part(0, NECK, 0.015, (b) => {
    sheet(b, (u, v) => skin((u - .5) * PI * 2, .232 - .2339 * cos(PI * v)), 40, 26, SKIN);
    for (const s of [-1, 1]) {
      b.ball('flat', SKIN, 1, [s * EYE[0], EYE[1], .086], { s: [.082, .07, .046], detail: 3 }); // the eyes stand out of his face
      const E = (x, y, z = 0) => [s * (.146 + x), .2 + y, -.022 - x * .5 + z]; b.ball('flat', SKIN, 1, E(.018, 0), { s: [.026, .07, .044], r: [0, s * -.45, s * -.14], detail: 3 }); b.ball('flat', SKIN2, 1, E(.024, .002, .012), { s: [.021, .05, .03], r: [0, s * -.45, s * -.14], detail: 2 });
      strand(b, SKIN, [E(.004, .045, .03), E(.022, .069, .018), E(.044, .05, 0), E(.044, .005, -.006), E(.028, -.045, .006), E(.006, -.058, .02)], .0125, { taper: .7 }); ink(b, (k) => { const a = -1.1 + k * 3.6; return E(.022 + cos(a) * .016, .008 + sin(a) * .032, .042); }, .0036); // ears
      ink(b, (k) => on(s * (.012 + .046 * k), .14 - .008 * sin(k * PI) - .01 * k, .002), .0032); ink(b, (k) => on(s * (.03 + .088 * k), .161 - .012 * sin(k * PI), .002), .0032); // rings below the eyes
      ink(b, (k) => on(s * (.118 + .008 * sin(k * PI)), .13 - .035 * k + (s > 0 ? .012 : 0), .002), .0036); // laugh lines
    }
    ink(b, (k) => on(-.034 + .068 * k, .045 + .008 * sin(k * PI), .002), .0034); // the chin
    // hair: cut short, jagged at the edge, with a few points hanging into the forehead
    const line = (a) => { a = abs(a); const y = a < .28 ? .362 + a * .08 : a < .95 ? .384 + .02 * smooth(.28, .6, a) : a < 1.35 ? lerp(.404, .222, smooth(.95, 1.3, a)) : a < 1.62 ? .222 : lerp(.272, .125, smooth(1.62, 2.5, a)); return y; };
    sheet(b, (u, v) => { const a = (u - .5) * PI * 2, i = Math.round(u * 72), y0 = line(a) - (i % 2 ? .02 : 0), y = lerp(y0, .4665, sin(v * PI / 2)); return skin(a, y, .004 + .014 * smooth(0, .25, v)); }, 72, 12, HAIR);
    b.ball('flat', HAIR, 1, [0, .452, -.01], { s: [.09, .03, .1], detail: 2 }); const r = rng(41), lock = (a, y, da, dy, k = .024, c = HAIR) => { const p = skin(a, y, .006), q = skin(a + da, Math.min(.462, y + dy), .024); b.limb('flat', c, p, q, k, .001, { seg: 5 }); };
    for (let i = 0; i < 9; i++) { const a = (i - 4) * .17; lock(a, line(a) + .05, .08, -.066 - r() * .02, .026, i % 2 ? HAIR2 : HAIR); } // the fringe
    for (let i = 0; i < 46; i++) { const a = (r() - .5) * PI * 2, y = lerp(line(a) + .03, .452, r() ** .7); lock(a, y, (r() - .3) * .3, abs(a) < 1 ? -.03 : -.05, .02 + r() * .008, r() < .5 ? HAIR2 : HAIR); }
    for (let i = 0; i < 13; i++) { const a = i / 13 * PI * 2, q = .03 + r() * .05, x = sin(a) * q, z = cos(a) * q - .01; b.limb('flat', i % 2 ? HAIR2 : HAIR, [x, .455, z], [x * 1.7 + .022, .478 + r() * .018, z * 1.5 + .012], .028, .001, { seg: 5 }); } // the crown stands up a little
  });
  const [, EY, EZ] = EYE, eyes = part(0, EY, EZ, (b) => { for (const s of [-1, 1]) { b.ball('flat', INK, 1, [s * EYE[0], -.001, -.004], { s: [.0685, .053, .046], detail: 3 }); b.ball('flat', '#fbfcf8', 1, [s * EYE[0], 0, 0], { s: [.064, .049, .0465], detail: 3 }); } }, head);
  const gaze = part(0, EY, EZ, (b) => { for (const s of [-1, 1]) { const x = s * .056; b.ball('flat', '#2a3540', 1, [x, 0, .0375], { s: [.028, .028, .009], detail: 2 }); b.ball('flat', '#7d9bb2', 1, [x, 0, .0395], { s: [.025, .025, .009], detail: 2 }); b.ball('flat', '#11141a', 1, [x, 0, .0455], { s: [.0095, .0095, .005], detail: 2 }); b.ball('flat', '#ffffff', .0036, [x + .006, .007, .05]); } }, head); // what he looks at
  const lids = part(0, EY, EZ, (b) => { for (const s of [-1, 1]) { b.add(new THREE.SphereGeometry(1, 20, 8, 0, PI * 2, 0, PI / 2), 'flat', SKIN2, { p: [s * EYE[0], 0, 0], s: [.0705, .0555, .0545] }); strand(b, INK, arc(12, (k) => { const a = (k - .5) * PI * .98; return [s * EYE[0] + sin(a) * .0705, 0, cos(a) * .055]; }), .0042, { taper: .6 }); } }, head); // sleepy lids
  const brows = part(0, EY, 0, (b) => { for (const s of [-1, 1]) { ink(b, (k) => { const p = on(s * (.006 + .128 * k), EY + .06 + .012 * sin(k * PI) - .012 * k, .003); p[1] -= EY; return p; }, .0042); ink(b, (k) => { const p = on(s * (.014 + .1 * k), EY + .08 + .018 * sin(k * PI) - .004 * k, .002); p[1] -= EY; return p; }, .0036); } }, head); // the folds above them
  const lips = part(0, .098, 0, (b) => { // two broad lips and a crooked smile
    const mid = (k) => .009 * k * k + .009 * k, lip = (c, r, up, w, back) => strand(b, c, arc(14, (q) => { const k = q * 2 - 1, y = mid(k) + up * (1 - .35 * k * k), p = on(k * w, .098 + y, .004 - back); return [p[0], y, p[2]]; }), r, { taper: .55, seg: 26, side: 10 });
    lip(INK, .0215, .0145, .106, .005); lip(INK, .0215, -.0165, .1, .005); lip(LIP, .0178, .0145, .103, 0); lip(LIP, .0178, -.0165, .097, 0); strand(b, INK, arc(14, (q) => { const k = q * 2 - 1, y = mid(k) - .001, p = on(k * .1, .098 + y, .0165); return [p[0], y, p[2]]; }), .0034, { seg: 26 });
  }, head);
  const helmet = part(0, 0, 0, (b) => { b.cyl('flat', '#ffc23c', 0.172, 0.13, 0.12, [0, 0.46, -0.03], { seg: 12, r: [-0.1, 0, 0] }); b.cyl('flat', '#e0982a', 0.2, 0.2, 0.02, [0, 0.4, -0.02], { seg: 12, r: [-0.1, 0, 0] }); b.cyl('flat', '#5f6478', 0.04, 0.04, 0.05, [0, 0.455, 0.135], { seg: 8, r: [PI / 2, 0, 0] }); b.ball('glow', '#fff0b0', 0.032, [0, 0.455, 0.158], { s: [1, 1, 0.5] }); }, head); // at work only
  const arm = (s) => {
    const sh = joint(s * 0.15, 0.255, 0, top), el = joint(0, -0.125, 0, sh), wr = joint(0, -0.115, 0, el); part(0, 0, 0, (b) => b.limb('flat', COAT, [0, 0.005, 0], [0, -0.125, 0], 0.05, 0.041), sh);
    part(0, 0, 0, (b) => { b.limb('flat', COAT, [0, 0, 0], [0, -0.085, 0], 0.041, 0.039); b.cyl('flat', '#ffffff', 0.048, 0.042, 0.034, [0, -0.1, 0], { seg: 8 }); }, el); part(0, 0, 0, (b) => { b.box('flat', SKIN, [0.03, 0.062, 0.056], [0, -0.034, 0]); b.box('flat', SKIN, [0.022, 0.045, 0.05], [0, -0.075, 0]); b.box('flat', SKIN, [0.02, 0.018, 0.04], [0, -0.03, 0.036], { r: [0.5, 0, 0] }); }, wr); return { s, sh, el, wr }; // flat hands with a thumb
  };
  const left = arm(1), right = arm(-1), tool = part(0, -0.045, 0, (b) => { b.limb('flat', '#8a5a34', [0, 0, -0.14], [0, 0, 0.4], 0.018, 0.02, { seg: 5 }); for (const e of [-1, 1]) b.limb('flat', '#b4bcca', [0, 0, 0.37], [0, e * 0.19, 0.3], 0.033, 0.01, { seg: 5 }); }, right.wr);
  const sickle = part(0, -0.045, 0, (b) => { b.limb('flat', '#8a5a34', [0, 0, -0.05], [0, 0, 0.16], 0.018, 0.018, { seg: 5 }); let p = [0, 0, 0.16]; for (let i = 1; i <= 7; i++) { const a = i / 7 * 2.7, q = [0.19 - cos(a) * 0.19, 0, 0.17 + sin(a) * 0.2]; b.limb('flat', '#c9d2e0', p, q, 0.021 - i * 0.002, 0.019 - i * 0.002, { seg: 4 }); p = q; } }, right.wr);
  const meal = part(0, 0.46, 0.27, (b) => { b.limb('flat', '#ff9a3c', [0, 0.01, -0.02], [0.02, -0.03, 0.13], 0.036, 0.01, { seg: 7 }); for (const x of [-0.03, 0, 0.03]) b.limb('flat', '#6bad48', [0, 0.01, -0.03], [x, 0.05, -0.11], 0.012, 0.006, { seg: 4 }); }); // a carrot
  g.scale.setScalar(SIZE); return { g, rig, top, legs, cape, head, eyes, gaze, lids, brows, lips, helmet, right, left, tool, sickle, meal };
}

// arms: [shoulder forwards (minus), outwards, elbow forwards (minus), outwards, wrist];  legs: [hip forwards (minus), outwards, knee back, knee outwards].  L is his left
const wave = (t, f) => sin(t * f), upTo = (a, b, t) => smooth(a, b, t);
const stride = (c, q, size, knee, base = .1) => ({ l: [-c * size - base * .5, .02, base + knee * Math.max(0, q), 0], r: [c * size - base * .5, .02, base + knee * Math.max(0, -q), 0] });
const GAITS = { // c and q: sine and cosine of his step
  stroll: { rate: 8.8, pose: (c, q) => ({ ...stride(c, q, .6, .8), L: [c * .6, .12, -.4 - Math.max(0, -c) * .35, 0, .1], R: [-c * .6, .12, -.4 - Math.max(0, c) * .35, 0, .1], lift: abs(q) * .03, roll: c * .07, side: c * .022, twist: c * .2, lean: .05, hx: abs(c) * .07 - .02, hy: -c * .14, hz: -c * .06 }) },
  strut: { rate: 8, pose: (c, q) => ({ ...stride(c, q, .68, 1.05), L: [-.62, .5, -2.05, -.75, 0], R: [-c * .85, .2, -.3, .1, .25], lift: abs(q) * .045, roll: c * .12, side: c * .04, twist: c * .16, lean: -.13, hx: -.1 + abs(c) * .05, hy: -c * .1, hz: c * .08 }) }, // chest out, a hand on his collar
  skip: { rate: 8.4, pose: (c, q) => ({ ...stride(c, q, .62, 1.35), L: [c * 1.15, .3, -.3, 0, .2], R: [-c * 1.15, .3, -.3, 0, .2], lift: Math.max(0, abs(q) - .25) * .17, roll: c * .1, twist: c * .22, lean: .04, hx: -.08, hz: c * .16, wing: .25 }) },
  sneak: { rate: 7.6, pose: (c, q, t) => ({ ...stride(c, q, .55, .95, .55), L: [-2.05, .16, -.85, -.95, 0], R: [-.9 - c * .15, .35, -1.3, 0, -.5], lift: 0, roll: c * .05, lean: .34, twist: c * .08, hx: -.22, hy: wave(t, 2.1) * .6, wing: .15 }) }, // his cape before his face, looking left and right
  run: { rate: 14.5, pose: (c, q) => ({ ...stride(c, q, .88, 1.45), L: [c * .95, .16, -1.45, 0, 0], R: [-c * .95, .16, -1.45, 0, 0], lift: abs(q) * .055, roll: c * .07, twist: c * .26, lean: .3, hx: -.16, hy: -c * .18, wing: .3 }) },
  bat: { rate: 13, pose: (c, q, t) => { const f = wave(t, 9) * .38, b = wave(t, 2.3) * .24; return { ...stride(c, q, .75, 1.3), L: [0, 1.6 + f + b, 0, .2 + f * .5, f * .6], R: [0, 1.6 + f - b, 0, .2 + f * .5, f * .6], lift: abs(q) * .07, roll: b, lean: .3, hx: -.25, hz: -b * .6 }; } },
}, WALKS = ['stroll', 'stroll', 'strut', 'strut', 'skip', 'sneak'];
const REST = () => ({ L: [.04, .14, -.24, 0, 0], R: [.04, .14, -.24, 0, 0], l: [0, .03, 0, 0], r: [0, .03, 0, 0] });
const HABITS = { // [how long, the pose t seconds into it]
  look: [3.6, (t) => ({ L: [-2.6, .2, -.6, -.62, -.4], R: [.25, .5, -1.1, -.6, 0], lean: .16, twist: wave(t, 1.75) * .3, hy: wave(t, 1.75) * .65, hx: -.05, gaze: wave(t, 1.75), wide: true })], // a hand over his eyes
  collar: [2.8, (t) => { const k = abs(wave(t, 5.5)); return { L: [-1.15 - k * .15, .45, -2.05, -.55, 0], R: [-1.15 - k * .15, .45, -2.05, -.55, 0], lean: -.1, lift: k * .008, hx: -.14, hy: wave(t, 2.6) * .35, hz: wave(t, 5.5) * .07, r: [-.1, .14, .1, 0] }; }], // sets his collar right
  coin: [3.8, (t) => { const up = upTo(2.5, 2.9, t); return { R: [-.95 - up * .35, .04, -1.75 - up * .1, -.62 + wave(t, 12) * .12 * (1 - up), 0], L: [-.8, .08, -1.65, -.62, 0], hx: .36 - up * .25, hz: .1, lean: .06, gaze: -.2, low: 1 - up, wide: up > .5 }; }], // rubs his coin, then holds it up
  cape: [3.2, (t) => { const k = upTo(.75, 1.05, t), h = upTo(2.6, 2.9, t); return { L: [-.1 * k, 1.75 - k * 1.2, -.2 * k, 0, 0], R: [-2.05 * k * (1 - h), 1.75 - k * 1.6 + h * .4, -.85 * k, -.95 * k, 0], lean: -.16 + k * .32, twist: -.45 * k + h * .3, hx: .12 * k, hy: .4 * k, wide: true, wing: 1 - k * .6, l: [-.25 * k, .22, .3 * k, 0], r: [.1, .16, .15 * k, 0] }; }], // the count and his cape
  scratch: [2.6, (t) => ({ R: [-2.75, .4, -.75, -.3 + wave(t, 19) * .14, -.3], hz: .2, hx: .02, hy: -.15, gaze: .6, low: -1, roll: .05, r: [-.12, .1, .2, 0] })],
  yawn: [3.4, (t) => { const k = upTo(0, .9, t) - upTo(2.3, 3, t); return { L: [-.25 * k, .14 + 2.35 * k, -.5 * k, .25 * k, 0], R: [-.25 * k, .14 + 2.5 * k, -.9 * k, .1 * k, 0], lean: -.22 * k, roll: wave(t, 2) * .1 * k, hx: -.34 * k, shut: k > .5, gape: k, lift: 0 }; }],
  tap: [3.8, (t) => ({ L: [-.72, .16, -1.55, -1.05, 0], R: [-.62, .16, -1.4, -1.05, 0], hy: wave(t, 1.6) * .4, hz: .1, roll: -.05, side: .02, toe: Math.max(0, wave(t, 11)) * .55, lean: -.05 })], // arms folded, one foot tapping
  sway: [3.6, (t) => { const c = wave(t, 5.2), k = abs(wave(t, 5.2)); return { L: [-.7 + c * .3, .35, -1.35, -.1, 0], R: [-.7 - c * .3, .35, -1.35, -.1, 0], roll: c * .13, side: c * .05, twist: c * .22, hz: -c * .16, hx: k * .1, l: [-.22 - Math.max(0, c) * .2, .08, .4 + Math.max(0, c) * .35, 0], r: [-.22 - Math.max(0, -c) * .2, .08, .4 + Math.max(0, -c) * .35, 0] }; }], // a tune in his head
  bow: [2, (t) => { const k = upTo(0, .45, t) - upTo(1.35, 1.8, t); return { R: [-.75 * k, .2, -1.65 * k, -1.0 * k, 0], L: [.35 * k, .2 + 1.05 * k, -.1, .2 * k, 0], lean: .8 * k, hx: .1 * k, l: [-.3 * k, .04, .25 * k, 0], r: [.45 * k, .1, .25 * k, 0], wing: .5 * k }; }],
}, HAB = Object.keys(HABITS).filter((k) => k !== 'bow');

export function makeDwarf({ route, free, floorAt, indoors, swing, hens }) {
  const group = new THREE.Group(), at = (s, o, y) => { const [x, z] = w.place(s, o); return [x, w.y + y, z]; }, r = rng(77), b = new Builder(); b.dry = false;
  for (let i = 0; i < 3; i++) b.box('wood', ['#c48a5a', '#b57c50', '#a8714a'][i], [0.37, 0.12, 0.92], at(2.36 + i * 0.4, 0.34, -0.06 - (i === 2 ? 0.02 : 0)), { r: [0, 0, i === 1 ? 0.03 : 0] });
  for (const s of [2.4, 3.15]) b.limb('wood', '#7a4a36', at(s, 0.7, -0.12), at(s, 0, -0.57), 0.05, 0.05, { seg: 5 });
  for (const [s, o, y, k, c] of [[3.2, 0.06, 0.16, 0.3, '#5d5570'], [3.32, 0.24, 0.05, 0.2, '#6b627e'], [3.12, 0.0, 0.5, 0.24, '#665d78']]) b.rock('stone', c, k, at(s, o, y), { r: [s, o * 9, y] });
  crystals(b, at(3.16, 0.2, 0.18), [0.5, 1, -0.5], ['#5a62e0', '#8f9cff', '#dfe5ff'], 5, 0.34, r);
  b.ball('flat', '#a8845a', 0.14, at(2.16, 0.16, 0.12), { s: [1, 0.95, 0.9] }); b.cyl('flat', '#8a6a44', 0.06, 0.08, 0.06, at(2.16, 0.16, 0.26), { seg: 8 }); for (const [s, o] of [[2.12, 0.17], [2.19, 0.13]]) b.add(new THREE.OctahedronGeometry(0.05), 'glow', '#8f9cff', { p: at(s, o, 0.31) }); // his sack
  group.add(b.build('ledge')); const cabin = makeCabin(); group.add(cabin.group);

  const m = model(), { g } = m, spot = at(SPOT, 0.4, 0), events = [], todo = []; group.add(g);
  let t = 0, eat = 0, glad = 0, beat = 0, step = null, ph = 0, v = 0, perch = 0, shift = between(60, SHIFT), idle = 8, last = '', flap = 0, twirl = 0, shift2 = 0, habit = null, calm = 2, lastHabit = '', was = SHOW, air = 0, sq = 0, sqv = 0, look2 = 0, lookAt = 0, glance = 0, bank = 0;
  const spring = (p, x, y, z, w, d, dt) => { const q = p.userData.v ||= [0, 0, 0], e = p.rotation, n = Math.max(1, Math.ceil(dt / .016)), h = dt / n; for (let i = 0; i < n; i++) ['x', 'y', 'z'].forEach((k, j) => { q[j] += (((j ? j > 1 ? z : y : x) - e[k]) * w * w - q[j] * 2 * d * w) * h; e[k] += q[j] * h; }); }; // a joint that swings a little past its goal and comes back
  const end = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);

  // on the swing: his hands on the ropes
  const hT = new THREE.Vector3(), hD = new THREE.Vector3(), hP = new THREE.Vector3(), hF = new THREE.Vector3(), hX = new THREE.Vector3(), hY = new THREE.Vector3(), hZ = new THREE.Vector3(), hM = new THREE.Matrix4(), X1 = new THREE.Vector3(1, 0, 0), LA = 0.125, LB = 0.175;
  function hold(a) {
    a.sh.getWorldPosition(hT); swing.worldToLocal(hT); hT.set((hT.x > 0 ? 1 : -1) * 0.27, hT.y + 0.07, 0); swing.localToWorld(hT); a.sh.parent.worldToLocal(hT); hD.copy(hT).sub(a.sh.position); const l = clamp(hD.length(), 0.08, LA + LB - 0.004); hD.normalize();
    hP.set(a.s * 0.6, -0.7, -0.4).addScaledVector(hD, -hP.dot(hD)).normalize(); const u = (LA * LA - LB * LB + l * l) / 2 / l, e = Math.sqrt(Math.max(0, LA * LA - u * u)); hP.multiplyScalar(e).addScaledVector(hD, u); hF.copy(hD).multiplyScalar(l).sub(hP).normalize();
    hY.copy(hP).normalize().negate(); const c = -hF.dot(hY); hZ.copy(hF).addScaledVector(hY, c); if (hZ.lengthSq() < 1e-6) hZ.set(0, 0, 1).addScaledVector(hY, -hY.z); hZ.normalize(); qa.setFromRotationMatrix(hM.makeBasis(hX.crossVectors(hY, hZ), hY, hZ)); a.sh.quaternion.slerp(qa, o.riding); a.el.quaternion.slerp(qa.setFromAxisAngle(X1, -Math.acos(clamp(c, -1, 1))), o.riding);
  }

  const ground = (x, z) => { const [s, o] = w.back(x, z); return o > 0.02 && s > 0 ? w.y : floorAt(x, z); }; // his ledge goes on where the platform ends
  const open = (x, z) => free(x, z) && !indoors(x, z) && abs(x) < S - 0.7 && abs(z) < S - 0.7;
  const away = () => { for (let i = 0; i < 40; i++) { const x = between(-S + 0.9, S - 0.9), z = between(-S + 0.9, S - 0.9); if (open(x, z)) return [x, z]; } return [1.1, 0.95]; };
  const near = (x, z, d) => { for (let i = 0; i < 20; i++) { const a = R() * 6.28, p = x + sin(a) * d, q = z + cos(a) * d; if (open(p, q)) return [p, q]; } return null; };
  const seen = (x, z) => !(z > 2.6 && z < 5.2 && abs(x - pathX(z)) < 1) && [0.35, 0.7, 1.05, 1.4].every((d) => free(x + sin(o.yaw) * d, z + cos(o.yaw) * d, 0.12)); // nothing between him and the camera, not even the arch over the path
  const stand = (x, z, d) => { let best = null, top = 1e9; for (let i = 0; i < 24; i++) { const a = i / 24 * PI * 2, p = x + sin(a) * d, q = z + cos(a) * d; if (!open(p, q)) continue; const n = Math.max(0, pathD(p, q)) * 0.4 + abs(cos(a - o.yaw)) * 1.2 + (seen(p, q) ? 0 : 2) + R() * 0.1; if (n < top) { top = n; best = [p, q]; } } return best; }; // side by side with somebody, as seen from the camera
  const floorSpot = () => { for (let i = 0; i < 20; i++) { const z = between(1.1, 2.6), x = pathX(z); if (open(x, z) && seen(x, z) && stand(x, z, 0.9)) return [x, z]; } return away(); }; // the path is where he can be seen best
  const later = (...l) => todo.push(...l), clear = () => { step?.task?.stop?.(); todo.length = 0; step = null; if (o.inn) wake(); };
  const nook = () => !o.up && w.back(o.x, o.z)[0] > NOOK.from, wake = () => { o.inn = false; [o.x, o.z] = NOOK.porch; o.a = w.yaw; cabin.open = true; }, out = () => (nook() ? [...(w.back(o.x, o.z)[0] > 3.7 ? [NOOK.way[1]] : []), NOOK.way[0], w.place(SPOT, 0.5)] : []); // his house, and the way from there back to the ledge
  function walk(to) { // up the steps from his ledge if need be
    const list = o.up ? [] : [...out(), w.place(1.95, 0.6), w.place(-0.1, 0.6)], from = o.up ? [o.x, o.z] : w.place(-0.1, 0.42); o.up = true; return [...list, ...route(...from, ...to)];
  }
  function home() { if (!o.up) return; later({ go: w.place(-0.1, 0.42) }, { p: w.place(-0.1, 0.6) }, { p: w.place(1.95, 0.6) }, { p: w.place(SPOT, 0.4) }, { landed: true }); }
  const hero = () => { const h = o.hero; return h && open(h.x, h.z) ? h : null; };
  const PLAYS = {
    badger() { later({ go: floorSpot() }, { dance: 'badger' }); },
    shuffle() { later({ go: floorSpot() }, { dance: 'shuffle' }); },
    hero() { const h = hero(), p = h && stand(h.x, h.z, 0.8); if (!p) return PLAYS[R() < 0.5 ? 'badger' : 'shuffle'](); later({ go: p, v: RUN }, { say: 'boo' }, { look: 2.5 }, { ask: true }, { dance: R() < 0.5 ? 'badger' : 'shuffle' }); },
    hens() { for (let i = 0; i < 3; i++) { const h = hens[Math.floor(R() * hens.length)], p = near(h.x, h.z, 0.55); if (p) later({ go: p, v: RUN, bat: true }, { tease: h }, { wait: 0.9 }); } later({ cheer: true }, { wait: 2 }); },
    bat() { later({ say: 'bat' }); for (let i = 0; i < 4; i++) later({ go: away(), v: RUN, bat: true }); later({ wait: 2 }); },
    fire() { const s = o.hearth?.(); if (!s) return PLAYS.shuffle(); later({ go: s.at }, { p: s.seat, hop: true }, { sit: between(28, 45), face: s.face, up: 0.27 }, { p: s.at, hop: true }, { wait: 1 }); }, // on a stool by the campfire
    push(wild) { const [x, z] = SWING.seat, at = [x, z - 1.04], s = o.up && Math.hypot(at[0] - o.x, at[1] - o.z) > 1.5 ? RUN * 0.8 : WALK; later({ go: at, v: s }, { p: at, v: WALK }, { say: 'push' }, { push: wild ? 2 : 5 + Math.floor(R() * 4), wild: wild || clock - thrown > 200 && R() < 0.4 }, { cheer: true }, { wait: 2 }); }, // behind the hero on the swing
    swing() { later({ go: SWING.at }, { swing: between(22, 40) }); },
  };
  let clock = 0, thrown = -999; const sway = swing.userData.sway ||= {}; function play(name, arg) { const l = ['badger', 'shuffle', 'hero', 'hero', 'hens', 'bat', 'swing', 'swing'].filter((k) => k !== last && !(k === 'swing' && o.taken)); if (!name && last !== 'fire' && o.hearth?.() && R() < (o.hero?.seat === 'fire' ? 0.75 : U.night.value > 0.5 ? 0.4 : 0.12)) name = 'fire'; if (!name && last !== 'push' && o.seated && R() < 0.6) name = 'push'; last = name || l[Math.floor(R() * l.length)]; PLAYS[last](arg); if (!name) later({ sit: between(10, 24) }); }

  let naps = 0; function nap() { // into his house, and out again
    home(); if (nook()) later({ back: true }); later({ p: NOOK.way[0] }, { p: NOOK.way[1] }, { door: true }, { p: NOOK.porch }, { wait: 0.4 }, { p: NOOK.bed }, { nap: between(45, 75) }, { rise: true }, { wait: 1.6 }, { back: true }); naps = 1;
  }
  let helped = 0, quota = 5, games = 0, treat = false;
  function next() {
    if (nook()) { later({ back: true }); return; } if (!naps && !o.up && R() < (U.night.value > 0.6 ? 0.85 : 0.45)) { nap(); return; } naps = 0; // food in his belly: some digging, a few jobs in the garden, and a bit of fun every now and then
    const fed = o.pal.food > 0, mine = fed && o.digs && !o.full, t = fed && o.help?.();
    if (o.up && mine && (helped >= quota + o.lean || !t && games >= 2)) { helped = games = 0; quota = 4 + Math.floor(R() * 4); shift = SHIFT; home(); return; }
    if (t && !(helped && helped % 4 === 0 && !treat)) { helped++; treat = false; later({ go: t.at, paid: true }, { task: t, paid: true }, { wait: between(4, 9) }); return; }
    games++; treat = true; play();
  }
  const o = {
    digs: true, lean: 0, help: null, get task() { return step?.task || null; }, stop() { clear(); idle = 0.5; }, hand(v) { g.updateWorldMatrix(true, true); return m.right.wr.getWorldPosition(v); },
    group, g, events, head: m.head, helmet: m.helmet, up: false, x: spot[0], y: spot[1], z: spot[2], a: SHOW, pal: { food: 0, dug: 0, made: 0 }, full: false, hit: at(3.1, 0.25, 0.4), hero: null, yaw: 0.8, taken: false, riding: 0, dancing: null, pause: 0,
    busy: () => o.pal.food > 0 && !o.full && o.digs, atWork: () => !o.up && !step && !todo.length && !nook(), inn: false, cabin, nap() { clear(); o.pause = 0; nap(); },
    feed() { if (o.inn) clear(); eat = 3.2; helped = games = 0; if (o.up && !step?.paid && perch === 0) { clear(); idle = 0.5; } }, cheer() { glad = 1.4; }, hail() { if (o.inn) clear(); if (!o.dancing && perch === 0) o.pause = 7; }, play(name, arg) { clear(); play(name, arg); }, seated: false,
    get ready() { return o.up && !o.inn && !step?.task && !step?.push && !todo.some((n) => n.push) && !o.dancing && perch === 0 && o.pause <= 0 && eat <= 0 && open(o.x, o.z); }, // has time to push the swing
    stand, seen,
    // comes to the hero and dances with him. where: 'here' leaves him on his ledge
    invite(where) { clear(); o.pause = 0; const h = hero(), p = where !== 'here' && (h && seen(h.x, h.z) && stand(h.x, h.z, 0.9) || floorSpot()), kind = o.lastDance === 'badger' ? 'shuffle' : 'badger'; if (p) later({ go: p, v: RUN }); later({ ask: true }, { dance: kind }); if (p) later({ sit: 12 }); shift = Math.min(shift, 0); },
    update(time, dt) {
      const ease = (k) => 1 - Math.exp(-dt * k); eat = Math.max(0, eat - dt); glad = Math.max(0, glad - dt); v = 0; clock += dt; let shoving = null, bat = false, gait = 'stroll', dance = null, sit = false, raise = 0, wantSwing = false, face = null;
      const work = o.atWork() && o.busy() && eat <= 0 && shift > 0;
      if (work) { o.pal.food = Math.max(0, o.pal.food - dt); shift -= dt; if ((o.pal.dug += dt) >= EACH - 0.01) { o.pal.dug = Math.max(0, o.pal.dug - EACH); events.push('ore'); } if (!o.pal.food) events.push('done'); t += dt; idle = 2; }
      let task = null; if (step?.paid && eat <= 0 && o.pause <= 0 && o.pal.food > 0 && !(o.pal.food = Math.max(0, o.pal.food - dt))) events.push('done');
      // ---- what to do next
      if (o.pause > 0) { o.pause -= dt; if (o.hero) face = Math.atan2(o.hero.x - o.x, o.hero.z - o.z); if (!o.up) face = SHOW; }
      else if (eat <= 0 && !work) {
        if (!step) {
          const n = todo.shift();
          if (!n) { if ((idle -= dt) <= 0) { idle = 1; next(); } }
          else if (n.go) { const gait = n.v ? 'run' : WALKS[Math.floor(R() * WALKS.length)]; todo.unshift(...walk(n.go).map((p) => ({ p, v: n.v, bat: n.bat, paid: n.paid, gait }))); }
          else if (n.p) step = { ...n, from: [o.x, o.z], t: 0, d: Math.max(0.05, Math.hypot(n.p[0] - o.x, n.p[1] - o.z) / (n.v || WALK)) };
          else if (n.task) step = n;
          else if (n.door) cabin.open = true; else if (n.nap) { cabin.open = false; o.inn = true; events.push('nap'); step = { ...n, t: 0, for: n.nap }; } else if (n.rise) { wake(); events.push('rise'); }
          else if (n.back) { cabin.open = false; todo.unshift(...out().map((p) => ({ p })), { landed: true }); }
          else if (n.landed) { o.up = false; o.x = spot[0]; o.z = spot[2]; if (shift <= 0) shift = SHIFT; }
          else if (n.dance) { step = { ...n, t: 0, for: DANCES[n.dance] }; o.lastDance = n.dance; events.push('dance'); }
          else if (n.swing) { if (!o.taken) step = { ...n, t: 0 }; }
          else if (n.wait || n.sit || n.look) step = { ...n, t: 0, for: n.wait || n.sit || n.look }, n.sit && events.push(n.up ? 'warm' : 'sat');
          else if (n.tease) { const h = n.tease; if (h.air < 0 && !h.held) { h.flee = 2.5; h.wait = 0.01; h.peck = 0; events.push('cluck'); } }
          else if (n.push) step = { ...n, t: 0, n: 0 }; else if (n.chase) { const h = o.hero, p = h && stand(h.x, h.z, 0.85); if (p) todo.unshift({ go: p, v: RUN }); }
          else if (n.cheer) o.cheer(); else if (n.say) events.push(n.say); else if (n.ask) events.push('ask');
        }
        const s = step; if (s) {
          s.t += dt; if (s.task) { task = s.task; if (task.tick(dt)) step = null; face = task.face ?? null; }
          else if (s.p) { const k = clamp(s.t / s.d); o.x = lerp(s.from[0], s.p[0], k); o.z = lerp(s.from[1], s.p[1], k); if (s.d > 0.06) face = Math.atan2(s.p[0] - s.from[0], s.p[1] - s.from[1]); v = s.v || WALK; gait = s.bat ? 'bat' : s.gait || 'stroll'; bat = !!s.bat; if (k >= 1) step = null; }
          else if (s.dance) { dance = s; face = o.up ? o.yaw : SHOW; if (s.t > s.for) { step = null; o.cheer(); } }
          else if (s.nap) { if (Math.floor(s.t / 4) !== Math.floor((s.t - dt) / 4)) events.push('zzz'); if (s.t > s.for) step = null; }
          else if (s.push) { // his hands meet the swing where it turns round at the back
            face = SWING.face; const q = sway.at / PI / 2 - 0.27, k = Math.floor(q); if (!o.taken) { step = null; if (s.gone) { todo.length = 0; later({ say: 'oops' }, { wait: 0.9 }, { chase: true }, { say: 'sorry' }, { look: 4 }); } } else if (o.seated) { if (s.k !== undefined && k > s.k && !s.gone) { s.n++; if (s.wild && s.n >= Math.min(s.push, 4)) { s.gone = true; thrown = clock; sway.push = 0.75; sway.wild = true; events.push('shove'); } else if (s.n > s.push) step = null; else { sway.push = Math.min(0.09, sway.push + 0.04); events.push('nudge'); } } s.k = k; s.last = s.wild && s.n + 1 >= Math.min(s.push, 4); }
          }
          else if (s.swing) { wantSwing = s.t < s.swing && !o.taken; if (!wantSwing && perch === 0) step = null; }
          else { sit = !!s.sit; raise = s.up || 0; face = s.face !== undefined ? s.face : s.look && o.hero ? Math.atan2(o.hero.x - o.x, o.hero.z - o.z) : o.yaw; if (s.t > s.for) step = null; }
        }
      }
      o.dancing = dance && { kind: dance.dance, t: dance.t };
      // ---- the body
      const cycle = t % 11.5, dig = work && glad <= 0 && cycle < 8, q = cycle / 1.6 % 1, up = q < 0.6 ? smooth(0, 0.55, q) : 1 - smooth(0.6, 0.75, q), n = Math.floor(t / 11.5) * 5 + Math.min(5, Math.floor(cycle / 1.6 + 0.28)); if (dig && n > beat) events.push('hit'); beat = n;
      if (!o.up && !step && face === null) face = dig ? DIG : SHOW + (work ? 0 : sin(time * 0.35) * 0.35); if (face !== null) o.a = turn(o.a, face, ease(v ? 11 : 7));
      const floor = ground(o.x, o.z) + raise; o.y += (floor - o.y) * ease(14); const br = sin(time * 2.2), hop = glad > 0 ? abs(sin(glad * 9)) * 0.17 : 0;
      let twist = 0, gz = null, low = 0, wide2 = false, shut = false, gape = 0, toe = 0, lift = hop, lean = 0, roll = 0, spin = 0, side = 0, wing = 0, hx = br * 0.02, hy = 0, hz = 0, down = null, aL = [0.04, 0.12, -0.18, 0, 0], aR = aL, lL = [0, 0.03, 0, 0], lR = lL; if (v) ph += dt * GAITS[gait].rate * 1.3; const take = (p) => { const q = REST(); aL = p.L || q.L; aR = p.R || q.R; lL = p.l || q.l; lR = p.r || q.r; lean = p.lean || 0; roll = p.roll || 0; hx = p.hx || 0; hy = p.hy || 0; hz = p.hz || 0; twist = p.twist || 0; lift = hop + (p.lift || 0); side = p.side || 0; wing = p.wing || 0; gz = p.gaze ?? null; low = p.low || 0; wide2 = !!p.wide; shut = !!p.shut; gape = p.gape || 0; toe = p.toe || 0; }; flap += ((bat ? 1 : 0) - flap) * ease(8);
      if (v) take(GAITS[gait].pose(sin(ph), cos(ph), time));
      else if (dance) { const p = moves(dance.dance, dance.t); aL = p.slice(0, 5); aR = p.slice(5, 10); lL = p.slice(10, 14); lR = p.slice(14, 18); [lean, roll, hx, hy, hz, spin] = p.slice(18, 24); lift += p[24]; side = p[25]; }
      else if (task) {
        const p = task.p || 0, shake = sin(time * 16) * 0.05; if (task.look === 'mow') { const c = sin(time * 3.6); aR = [-0.72, 0.35 + p * 0.85, -0.25, p * 0.35, 0]; aL = [-0.45 + p * 0.25, 0.25 - p * 0.15, -0.75, -0.2, 0]; lean = 0.36 + abs(p) * 0.06; spin = -p * 0.6; twist = -p * 0.35; roll = p * 0.1; side = p * 0.05; hx = 0.05; hy = p * 0.3; lL = [-0.5 - p * 0.22, 0.16, 0.85 + p * 0.25, 0]; lR = [-0.5 + p * 0.22, 0.16, 0.85 - p * 0.25, 0]; low = 0.6; }
        else if (task.look === 'pick') { const tug = Math.max(0, p - 0.55) * sin(time * 24) * 0.25; aL = [-0.95 - p * 0.45, 0.06, -0.35 + p * 0.25 + tug, 0, 0]; aR = [-1.05 - (1 - p) * 0.35, 0.06, -0.3 + tug, 0, 0]; lean = 0.42 + p * 0.27; roll = (p - 0.5) * 0.12; twist = (p - 0.5) * 0.3; hx = 0.1 - (1 - p) * 0.25; hy = sin(time * 1.3) * 0.15; lL = [-0.95, 0.14, 1.45, 0]; lR = [-0.6 - p * 0.15, 0.12, 1.15 + p * 0.2, 0]; low = 0.8; } // one knee lower, one hand after the other
        else if (task.look === 'water') { const c = sin(time * 2.4); aR = [-1.3 + shake, 0.1 + c * 0.25, -0.35, c * 0.2, -0.3]; aL = [-1.3 - shake, 0.1 - c * 0.25, -0.35, -c * 0.2, -0.3]; lean = 0.14; twist = c * 0.3; roll = c * 0.06; side = c * 0.03; hx = 0.15; hy = c * 0.12; low = 0.7; }
        else if (task.look === 'float') { const a = time * 3.2; aL = [-1.75 + sin(a) * 0.28, 0.4 + cos(a) * 0.2, -0.3 - cos(a) * 0.2, 0, 0.3]; aR = [-1.75 - sin(a) * 0.28, 0.4 + cos(a) * 0.2, -0.3 + cos(a) * 0.2, 0, 0.3]; lean = -0.1; roll = sin(a * 0.5) * 0.08; hx = -0.16; hz = sin(a * 0.5) * 0.12; wing = 0.75 + sin(a) * 0.1; lL = [-0.3, 0.12, 0.3, 0]; lR = [0.25, 0.1, 0.12, 0]; wide2 = true; } // a spell, both hands stirring the air
        else if (task.look === 'fish') { const b = sin(time * 1.7); aR = [-0.85 - p * 0.95, -0.02, -0.55 - b * 0.06, -0.1, 0]; aL = [-0.75 - p * 0.95, -0.18, -0.75 - b * 0.06, -0.3, 0]; lean = 0.08 - p * 0.34 + b * 0.02; roll = b * 0.035; twist = -p * 0.25; hx = 0.14 - p * 0.3; hy = b * 0.1; lL = [-0.15 - p * 0.35, 0.1, 0.2 + p * 0.4, 0]; lR = [0.1 + p * 0.25, 0.12, 0.1 + p * 0.2, 0]; wide2 = p > 0.3; low = 0.5; }
        else { hx = 0.15; }
      }
      else if (eat > 0) { const c = abs(sin(eat * 7)); aL = [-1.2 - c * 0.12, 0.08, -1.6, -0.42, 0]; aR = [-1.1 - c * 0.12, 0.08, -1.6, -0.42, 0]; lift += c * 0.012; roll = sin(eat * 7) * 0.05; hx = 0.06 + c * 0.12; hz = sin(eat * 3.5) * 0.12; gape = c * 0.7; low = 0.5; m.meal.position.y = 0.45 + c * 0.03; }
      else if (dig) { const hit = q > 0.72 ? Math.exp(-(q - 0.72) * 13) : 0, big = Math.floor(cycle / 1.6) % 3 === 2 ? 1.18 : 1, u = up * big; aR = [-0.45 - u * 1.75, 0.06 + u * 0.12, -0.25 - u * 0.55 + hit * 0.2, 0, 0]; aL = [-0.6 - u * 1.35, -0.3, -0.3 - u * 0.4, 0, 0]; lean = 0.34 - u * 0.5 + hit * 0.1; twist = -u * 0.38 + hit * 0.12; side = -u * 0.03; hx = 0.02 - u * 0.12 + hit * 0.16; hy = u * 0.22; lL = [-0.42 + u * 0.25, 0.16, 0.6 - u * 0.4, 0]; lR = [0.18 - u * 0.1, 0.16, 0.38 - u * 0.2, 0]; low = 0.3; wide2 = up > 0.85 && big > 1; } // winds up from the hips, comes down with his whole weight
      else if (glad > 0) { const c = sin(glad * 9), k = c > 0 ? 1 : 0; aL = [-0.3, 2.65 - k * 0.7, -0.7 * k, 0.2, 0]; aR = [-0.3, 1.95 + k * 0.7, -0.7 * (1 - k), 0.2, 0]; lL = [-0.75 * k * abs(c), 0.12, 1.25 * k * abs(c), 0]; lR = [-0.75 * (1 - k) * abs(c), 0.12, 1.25 * (1 - k) * abs(c), 0]; roll = c * 0.1; hx = -0.2; hz = c * 0.12; gape = 0.5; }
      else if (work) { const c = cycle - 8, k = Math.floor(t / 11.5) % 4; // a short breather, another one each time
        if (k === 0) take({ L: [-2.6, .16 + sin(time * 7) * .14, -.6, -.5, -.4], R: [-.1, .2, -.3, 0, 0], hx: -.08, hz: .1, lean: -.06, shut: c < 1.6 }); // wipes his brow
        else if (k === 1) take({ R: [-.55, .35, -.7, -.2, 0], L: [.2, .55, -1.1, -.7, 0], lean: .1, roll: -.12, side: -.04, hy: sin(c * 1.8) * .5, r: [-.3, .02, .3, 0], gaze: sin(c * 1.8) }); // leans on his pick
        else if (k === 2) { const e = smooth(0, .8, c) - smooth(2.5, 3.2, c); take({ L: [.4 * e, .5 * e + .1, -1.1 * e, -.7 * e, 0], R: [-.2, .9 * e, -.4, 0, 0], lean: -.3 * e, twist: sin(c * 3.4) * .22 * e, hx: -.22 * e, shut: e > .6 }); } // his poor back
        else take(HABITS.coin[1](c)); }
      else if (step?.push) { let d = sway.at / PI / 2 - 0.25; d -= Math.round(d); const e = o.seated ? smooth(-0.07, 0.06, d) * (1 - smooth(0.16, 0.36, d)) : 0, b = o.seated ? smooth(-0.34, -0.14, d) * (1 - smooth(-0.07, 0.03, d)) : 0, m2 = step.last || step.gone ? 1.7 : 1; take({ L: [-1.0 - e * 0.45, 0.06, -0.95 - b * 0.7 + e * 0.9, -0.1, -0.7], R: [-1.0 - e * 0.45, 0.06, -0.95 - b * 0.7 + e * 0.9, -0.1, -0.7], lean: 0.08 - b * 0.22 * m2 + e * 0.3 * m2, hx: -0.1 - e * 0.1, l: [-0.25 - e * 0.35, 0.08, 0.3 + e * 0.35, 0], r: [0.25 + e * 0.25, 0.08, 0.2 + b * 0.3, 0], wide: e > 0.3 || step.last, wing: 0.15 + e * 0.5 * m2, gape: step.last ? e : 0 }); if (step.last || step.gone) { roll = sin(time * 14) * 0.04 * b; } } // hands forward, his whole weight behind them
      else if (sit) { const c = sin(time * 2.1), e = sin(time * 0.37); down = HIP - 0.1; lL = [-1.42 + Math.max(0, c) * 0.12, 0.14 + e * 0.05, 0.12 + Math.max(0, -c) * 0.12, 0]; lR = [-1.42 + Math.max(0, -c) * 0.12, 0.14 - e * 0.05, 0.12 + Math.max(0, c) * 0.12, 0]; aL = [0.55, 0.32, 0, 0, 0]; aR = e > 0.55 ? [-1.1, 0.12, -1.65, -0.45, 0] : [0.55, 0.32, 0, 0, 0]; lean = -0.14 + (e > 0.55 ? 0.16 : 0); roll = e * 0.06; hy = sin(time * 0.5) * 0.5; hx = 0.06 + sin(time * 0.8) * 0.08; hz = c * 0.07; wing = 0.25; toe = Math.max(0, c) * 0.4; } // toes wag; now and then his chin in his hand
      else if (o.pause > 0) { if (o.pause > 5) take(HABITS.bow[1](7 - o.pause)); else if (o.pause > 3) take({ L: [-.3, 2.35, -.2, .35 + sin(time * 11) * .45, sin(time * 11) * .2], roll: -.07, side: .02, hz: .14, hx: -.06, lift: abs(sin(time * 5.5)) * .02, wide: true }); else { const c = sin(time * 3.1), k = Math.max(0, sin(time * 1.55)); take({ L: [-.7 - k * .4, .3 + k * .3, -1.2 + c * .25, .1, -.3], R: [-.6 + k * .2, .25, -1.25 - c * .25, 0, -.3], twist: c * .1, hx: abs(c) * .1, hz: c * .08 }); } } // a bow, a wave, and then he talks with his hands
      else { // waiting: his weight goes from one leg to the other, and every few seconds he finds something to do
        if (!habit && (calm -= dt) <= 0) { const l = HAB.filter((k) => k !== lastHabit), k = lastHabit = l[Math.floor(R() * l.length)]; habit = { k, t: 0 }; }
        const c = sin(time * 0.9), hip = c * 0.03; take({ L: [.05 + br * .02, .15 + br * .015, -.28, 0, .05], R: [.05 + br * .02, .15 + br * .015, -.28, 0, .05], roll: -c * .04, side: hip, l: [-.06 * Math.max(0, -c), .03 + hip, .16 * Math.max(0, -c), 0], r: [-.06 * Math.max(0, c), .03 - hip, .16 * Math.max(0, c), 0], hx: .03 + br * .025, hz: c * .05, twist: sin(time * .43) * .08 }); if (o.pal.food <= 0 && !habit) { aL = [-0.42, 0.3, -1.45, -0.8 + sin(time * 2.6) * 0.2, 0]; lean = 0.1; hx = 0.16; }
        if (habit) { habit.t += dt; const [n2, f] = HABITS[habit.k]; if (habit.t >= n2) { habit = null; calm = between(2, 6); } else take(f(habit.t)); }
        const h = o.hero; if (h && !habit) { let d = Math.hypot(h.x - o.x, h.z - o.z), a = Math.atan2(h.x - o.x, h.z - o.z) - o.a; a -= Math.round(a / PI / 2) * PI * 2; if (d < 3 && abs(a) < 1.7) { hy += clamp(a * .7, -.75, .75); gz = clamp(a, -1, 1); } else hy += sin(time * .5) * .3; } // follows the hero with his eyes
      }
      if (v || dance || task || work || sit || step?.push || eat > 0 || glad > 0) { if (habit) { habit = null; calm = between(1.5, 4); } }
      cabin.asleep = o.inn; g.visible = !o.inn; cabin.update(time, dt); m.meal.visible = eat > 0; m.tool.visible = m.helmet.visible = !o.up && !dance; m.sickle.visible = task?.look === 'mow';
      perch = clamp(perch + (wantSwing ? 1 : -1) * dt / 0.7); o.riding = smooth(0, 1, perch); if (perch > 0) { const rock = sin(time * 2.2); lL = lR = [-1.4, 0.06, 1.15 - rock * 0.4, 0]; aL = aR = [-0.95, 0.5, -1.15, 0, 0]; lean = rock * 0.1; hx = -rock * 0.12; hy = 0; wing = 0.25 + rock * 0.2; down = 0; }
      const kk = dig ? 1 : ease(dance ? 30 : 20), bend = (p, x, y, z, w, d) => dance || perch > 0 ? put(p, x, y, z) : spring(p, x, y, z, w, d, dt), put = (p, x, y, z) => { const e = p.rotation; e.set(e.x + (x - e.x) * kk, e.y + (y - e.y) * kk, e.z + (z - e.z) * kk); };
      for (const [a, p] of [[m.left, aL], [m.right, aR]]) { const w2 = dig ? 34 : v > 1.2 ? 24 : 17, d2 = dig ? .8 : .58; bend(a.sh, p[0], 0, a.s * p[1], w2, d2); bend(a.el, p[2], 0, a.s * p[3], w2 * .88, d2); bend(a.wr, dig ? 0 : p[0] * -.12, 0, a.s * p[4], w2 * .75, .5); wing = Math.max(wing, (p[1] - 0.3) * 0.5); }
      let drop = 1; m.legs.forEach((l, i) => { const p = i ? lR : lL; put(l.hip, p[0], 0, l.s * p[1]); put(l.knee, p[2], 0, l.s * p[3]); const h = l.hip.rotation, n2 = l.knee.rotation; l.foot.rotation.set(clamp(-(h.x + n2.x), -0.5, 0.5) + (v ? Math.max(0, h.x) * 0.55 - Math.max(0, -h.x - 0.35) * 0.5 : 0) - (i ? toe : 0), 0, clamp(-(h.z + n2.z), -0.5, 0.5)); drop = Math.min(drop, THIGH * (1 - cos(h.x) * cos(h.z)) + SHIN * (1 - cos(h.x + n2.x) * cos(h.z + n2.z))); }); // however he bends his knees, one foot stays on the ground
      m.rig.position.y += (-(down ?? drop) - m.rig.position.y) * (down === null ? 1 : kk); let da = o.a - was; da -= Math.round(da / PI / 2) * PI * 2; was = o.a; bank += (clamp(dt > 0 ? -da / dt * (v ? .055 : .025) : 0, -.24, .24) - bank) * ease(9); bend(m.top, lean, twist, roll + bank, dig ? 26 : 15, .62); bend(m.head, hx, hy - twist * .5, hz - bank * .6, 12, .5);
      // he is a little springy: long in the air, short when he lands
      const vy = dt > 0 ? (lift - air) / dt : 0; if (air > .02 && lift <= .012 && lift < air) sqv -= v ? .55 : 1.5; air = lift; { const n2 = Math.max(1, Math.ceil(dt / .016)), h2 = dt / n2; for (let i = 0; i < n2; i++) { sqv += ((clamp(vy * .05, -.03, .05) - sq) * 420 - sqv * 17) * h2; sq += sqv * h2; } sq = clamp(sq, -.14, .12); } m.rig.scale.set(1 - sq * .5, 1 + sq + br * .004, 1 - sq * .5); shift2 += (side - shift2) * ease(dance ? 30 : 8); twirl = dance || task ? twirl + (spin - twirl) * ease(20) : twirl * (1 - ease(8));
      const stir = sin(time * 3) * 0.03 + (v ? sin(ph * 2 - 1) * 0.07 : sin(time * 1.3) * .015); m.cape.forEach((c, i) => { const x = v ? 0.2 + (v > 1.2 ? 0.42 : 0) + stir : Math.max(0, stir) - Math.min(0, lean) + 0.03, z = (i ? -1 : 1) * (clamp(wing - vy * .12, 0, 1.15) + abs(stir) + abs(bank) * .5); if (dance || perch > 0) put(c, x, 0, z); else spring(c, x, bank * .8, z, 9, .38, dt); c.rotation.x = Math.max(-.02, c.rotation.x); }); // the cape comes after him
      g.position.set(o.x + cos(o.a) * shift2, o.y + lift, o.z - sin(o.a) * shift2); g.rotation.set(0, o.a + twirl, 0);
      if (perch > 0) { swing.updateWorldMatrix(true, false); end.set(0, -1.9 - (HIP - 0.06) * SIZE, 0.02); swing.localToWorld(end); qb.copy(swing.quaternion).multiply(qa.setFromAxisAngle(UP, SWING.face)); qa.copy(g.quaternion); g.quaternion.copy(qa).slerp(qb, o.riding); g.position.lerp(end, o.riding); g.position.y += sin(o.riding * PI) * 0.25; g.updateWorldMatrix(true, true); m.top.updateWorldMatrix(true, false); hold(m.left); hold(m.right); }
      const wide = glad > 0 || eat > 0 || bat || wide2 || o.pause > 3, blink = shut || time % 3.7 < 0.13 || time % 9.1 > 8.96; m.lids.rotation.x += ((blink ? .95 : wide ? -.8 : dance ? -.62 : -.5) - m.lids.rotation.x) * ease(28); m.brows.position.y += (EYE[1] + (wide ? .014 : dance ? sin(dance.t * 8) * .01 + .008 : shut ? -.008 : 0) - m.brows.position.y) * ease(14);
      if ((lookAt -= dt) <= 0) { lookAt = between(.9, 3.4); glance = R() < .45 ? 0 : between(-1, 1); } look2 += ((gz ?? (v ? glance * .5 : glance)) - look2) * ease(18); m.gaze.position.x = look2 * .011; m.gaze.position.y = EYE[1] - low * .009; const chew = clamp(gape, 0, 1); m.lips.scale.set(1 - chew * .12, 1 + chew * .55, 1 + chew * .04);
    },
  };
  o.pos = g.position; g.position.set(...spot); return o;
}
