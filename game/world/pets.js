// The animals of the island: each is one soft skin over a few ellipsoids, with the pattern of the fur painted on it.
import * as THREE from 'three/webgpu';
import { Builder as Base } from '../engine/builder.js';

const { sin, cos, abs, min, max, sqrt, PI } = Math, clamp = (x) => max(0, min(1, x)), soft = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const C1 = new THREE.Color(), C2 = new THREE.Color(), mixed = (a, b, k) => C1.set(a).lerp(C2.set(b), clamp(k));

export class Builder extends Base {
  constructor() { super(); this.dry = true; }
  skin(f, at, paint, { w = 44, h = 30, far = 0.8 } = {}) { // the surface of a field as seen from the point `at`. paint: (x, y, z) => colour
    const g = new THREE.SphereGeometry(1, w, h), p = g.attributes.position, n = g.attributes.normal, col = new Float32Array(p.count * 3), e = 0.004;
    for (let i = 0; i < p.count; i++) {
      const a = p.getX(i), b = p.getY(i), c = p.getZ(i); let t = far; for (let j = 0; j < 60 && t > 0.01; j++) { const d = f(at[0] + a * t, at[1] + b * t, at[2] + c * t); if (d < 0.0006) break; t -= d * 0.9; }
      const x = at[0] + a * t, y = at[1] + b * t, z = at[2] + c * t; p.setXYZ(i, x, y, z);
      const nx = f(x + e, y, z) - f(x - e, y, z), ny = f(x, y + e, z) - f(x, y - e, z), nz = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(nx, ny, nz) || 1; n.setXYZ(i, nx / l, ny / l, nz / l); paint(x, y, z).toArray(col, i * 3);
    }
    return this.dyed(g, col);
  }
  dyed(g, col) { g.setAttribute('color', new THREE.BufferAttribute(col, 3)); const own = g.toNonIndexed().attributes.color; this.add(g, 'flat', '#ffffff'); this.parts.flat[this.parts.flat.length - 1].setAttribute('color', own); return this; }
  tube(points, r, paint, seg = 26, round = 9) { // a tail: r and paint go from 0 to 1 along it
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((q) => new THREE.Vector3(...q))), seg, 1, round, false), p = g.attributes.position, n = g.attributes.normal, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const k = Math.floor(i / (round + 1)) / seg, q = r(k) - 1; p.setXYZ(i, p.getX(i) + n.getX(i) * q, p.getY(i) + n.getY(i) * q, p.getZ(i) + n.getZ(i) * q); paint(k).toArray(col, i * 3); }
    return this.dyed(g, col);
  }
}
// ellipsoids [x, y, z, rx, ry, rz] that melt into each other; k: how much
export const field = (list, k = 0.05) => (x, y, z) => { let d = 9; for (const [a, b, c, p, q, r] of list) { const u = (x - a) / p, v = (y - b) / q, w = (z - c) / r, k0 = sqrt(u * u + v * v + w * w), k1 = sqrt((u / p) ** 2 + (v / q) ** 2 + (w / r) ** 2) || 1, e = k0 * (k0 - 1) / k1, h = max(k - abs(d - e), 0) / k; d = min(d, e) - h * h * k * 0.25; } return d; };
const both = (x, ...l) => [[x, ...l], [-x, ...l]];
export { mixed };
export const front = (f, x, y, from = 0.4) => { let z = from; for (let j = 0; j < 60; j++) { const d = f(x, y, z); if (d < 0.0006) break; z -= d * 0.9; } return z; };

// ---- the fat hen: a pear of feathers with a kerchief. `top` tips over the feet when she pecks
export function hen(body, wing, { dirt = '#b98f72', scarf = '#e08a34', chick = false } = {}) {
  const root = new THREE.Group(), top = new THREE.Group(), b = new Builder(); top.position.y = 0.075; root.add(top);
  const f = field([[0, 0.125, -0.015, 0.205, 0.135, 0.195], [0, 0.12, 0.05, 0.15, 0.115, 0.145], [0, 0.31, 0.015, 0.112, 0.145, 0.112]], 0.17);
  const out = (a, y) => { let t = 0.5; for (let j = 0; j < 40; j++) t -= f(sin(a) * t, y, cos(a) * t) * 0.9; return t; };
  b.skin(f, [0, 0.16, 0], (x, y) => mixed(body, dirt, (chick ? 0.25 : 0.6) * soft(0.09, -0.01, y)), { w: 36, h: 28 });
  if (!chick) for (const [y, n] of [[0.045, 6], [0.09, 5], [0.135, 4]]) for (let i = 0; i < n; i++) { // feathers lie over each other like tiles
    const a = (i - (n - 1) / 2) * 0.36, t = out(a, y) - 0.004; b.ball('flat', i % 2 ? body : wing, 0.042, [sin(a) * t, y, cos(a) * t], { s: [1, 1.05, 0.34], q: new THREE.Quaternion().setFromEuler(new THREE.Euler(0.25, a, 0, 'YXZ')), detail: 2 });
  }
  for (const s of [-1, 1]) { // folded wings
    b.ball('flat', wing, 0.12, [s * 0.185, 0.15, -0.02], { s: [0.36, 0.78, 1.05], r: [-0.18, 0, s * 0.2], detail: 2 });
    for (const [y, z, q] of [[0.165, 0.015, 0.05], [0.125, -0.045, 0.052], [0.095, -0.1, 0.048]]) b.ball('flat', mixed(wing, body, 0.65), q, [s * (0.225 + z * 0.16), y, z], { s: [0.32, 0.85, 1.05], r: [-0.3, 0, s * 0.2], detail: 2 });
  }
  for (const [x, y, z, a] of [[-0.035, 0.225, -0.185, -0.3], [0.035, 0.225, -0.185, 0.3], [0, 0.255, -0.175, 0]]) b.ball('flat', wing, 0.055, [x, y, z], { s: [0.5, 1.2, 0.55], r: [-0.6, 0, -a], detail: 2 });
  for (const s of [-1, 1]) { b.box('flat', '#2b2128', [0.021, 0.036, 0.016], [s * 0.052, 0.335, front(f, s * 0.052, 0.335)], { r: [0, s * 0.42, 0] }); b.ball('flat', '#f0603c', 0.019, [s * 0.075, 0.296, front(f, s * 0.075, 0.296)], { s: [1, 0.7, 0.35], r: [0, s * 0.6, 0] }); }
  const z = front(f, 0, 0.305); b.add(new THREE.ConeGeometry(0.04, 0.075, 4).rotateY(PI / 4).rotateX(PI / 2), 'flat', '#f7bd35', { p: [0, 0.305, z + 0.022], s: [1.2, 0.8, 1] });
  if (!chick) for (const s of [-1, 1]) b.ball('flat', '#d8392c', 0.026, [s * 0.017, 0.258, z + 0.008], { s: [0.8, 1.2, 0.6], detail: 2 });
  for (const [y, q, r] of chick ? [[0.455, 0, 0.018]] : [[0.452, 0.052, 0.03], [0.482, 0.012, 0.038], [0.458, -0.035, 0.03]]) b.ball('flat', '#d8392c', r, [0, y, q], { s: [0.62, 1.25, 0.95], detail: 2 });
  if (!chick) { // the kerchief lies on the feathers and ends in a point
    const N = 40, M = 5, pos = [], idx = [], g = new THREE.BufferGeometry();
    for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const a = i / N * PI * 2 - PI, y1 = 0.232, y0 = 0.192 - 0.085 * max(0, 1 - abs(a) / 0.62), y = y1 + (y0 - y1) * j / M, t = out(a, y) + (j === 0 || j === M ? 0.008 : 0.02) + 0.004 * sin(a * 9 + j * 2); pos.push(sin(a) * t, y, cos(a) * t); }
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const k = i * (M + 1) + j; idx.push(k, k + 1, k + M + 1, k + 1, k + M + 2, k + M + 1); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); b.add(g, 'flat', scarf); b.ball('flat', scarf, 0.028, [0, 0.215, -0.135], { s: [1.3, 0.8, 0.8] });
  }
  top.add(b.build());
  const legs = [-1, 1].map((s) => { const l = new Builder(); l.limb('flat', '#eda02f', [0, 0.02, 0], [0, -0.075, 0], 0.017, 0.015, { seg: 6 }); for (const a of [-0.5, 0, 0.5]) l.limb('flat', '#eda02f', [0, -0.08, -0.01], [sin(a) * 0.06, -0.084, cos(a) * 0.062], 0.013, 0.009, { seg: 5 }); const m = l.build(); m.position.set(s * 0.075, 0.09, 0); root.add(m); return m; });
  root.userData = { top, legs }; return root;
}

// ---- cats
const CREAM = '#fff0d8', tabby = (c, d, along, height, side) => mixed(c, d, 0.8 * soft(0.25, 0.6, sin(along * 46 + abs(side) * 9)) * height); // thin stripes that fade out on the flanks
const thick = (r) => (k) => r * (1 - 0.28 * k) * (k > 0.93 ? sqrt(max(0.02, 1 - ((k - 0.93) / 0.07) ** 2)) : 1), rings = (c, d) => (k) => k > 0.83 ? mixed(CREAM, CREAM, 0) : mixed(c, d, 0.8 * soft(0.2, 0.6, sin(k * 34)));
export function catHead(c, d, awake) { // looks along +z, about .26 wide
  const b = new Builder(), f = field([[0, 0, 0, 0.122, 0.1, 0.1], ...both(0.056, -0.032, 0.035, 0.062, 0.05, 0.058), [0, -0.035, 0.078, 0.048, 0.034, 0.036]], 0.05);
  b.skin(f, [0, -0.01, 0.01], (x, y, z) => {
    if (z > 0.055 && y < -abs(x) * 0.35 || y < -0.06) return mixed(c, CREAM, 1);
    const brow = abs(x) < 0.07 ? soft(0.35, 0.7, cos(x * 118)) * soft(0.035, 0.06, y) : 0, cheek = y < 0.02 && abs(x) > 0.08 ? soft(0.3, 0.7, sin(y * 130)) * 0.8 : 0; return mixed(c, d, max(brow, cheek));
  }, { w: 40, h: 28 });
  for (const s of [-1, 1]) {
    b.add(new THREE.ConeGeometry(0.05, 0.095, 12), 'flat', c, { p: [s * 0.07, 0.112, -0.005], r: [0, 0, -s * 0.3], s: [1, 1, 0.55] }); b.add(new THREE.ConeGeometry(0.03, 0.062, 10), 'flat', '#f3a9a0', { p: [s * 0.069, 0.106, 0.017], r: [0, 0, -s * 0.3], s: [1, 1, 0.45] });
    const x = s * 0.05, z = front(f, x, 0.014);
    if (awake) { b.ball('flat', '#2c1c22', 0.0185, [x, 0.014, z - 0.004], { s: [0.85, 1.15, 0.6], detail: 2 }); b.ball('flat', '#ffffff', 0.006, [x - 0.005, 0.023, z + 0.007]); } else for (const [q, r] of [[-0.013, -0.5], [0.013, 0.5]]) b.box('flat', '#5a3028', [0.028, 0.009, 0.012], [x + q, 0.004, z + 0.001], { r: [0, 0, r] });
    for (const r of [-0.12, 0.1]) b.box('flat', '#fffaf0', [0.075, 0.004, 0.004], [s * 0.115, -0.03 + r * 0.09, 0.075], { r: [0, s * 0.35, s * r] });
  }
  const z = front(f, 0, -0.022); b.ball('flat', '#e8707f', 0.013, [0, -0.02, z], { s: [1.2, 0.75, 0.7], detail: 2 }); for (const s of [-1, 1]) b.box('flat', '#a8604c', [0.02, 0.005, 0.008], [s * 0.009, -0.043, z - 0.001], { r: [0, 0, s * 0.5] });
  return b.build();
}
export function cat(c = '#f0a050', d = '#c8702e') { // asleep, like a loaf: lies along x, the head at the left end
  const g = new THREE.Group(), body = new THREE.Group(), b = new Builder(); g.add(body);
  const f = field([[0.03, 0.135, -0.01, 0.25, 0.135, 0.165], [0.15, 0.125, 0.02, 0.13, 0.125, 0.155], [-0.13, 0.12, 0.03, 0.11, 0.115, 0.125], [0.03, 0.065, 0.07, 0.21, 0.065, 0.125]], 0.07);
  b.skin(f, [0.02, 0.11, 0], (x, y, z) => y < 0.05 && z > 0.05 ? mixed(c, CREAM, 0.85) : tabby(c, d, x + 0.03, soft(0.13, 0.19, y), z), { w: 56, h: 32 });
  for (const [x, z, a] of [[-0.245, 0.2, -0.25], [-0.145, 0.215, 0]]) b.ball('flat', CREAM, 0.04, [x, 0.034, z], { s: [0.95, 0.8, 1.35], r: [0, a, 0], detail: 2 }); // both front paws under his chin
  body.add(b.build()); const head = catHead(c, d, false); head.position.set(-0.195, 0.165, 0.135); head.rotation.set(0.1, -0.12, 0.06); body.add(head);
  const t = new Builder(); t.tube([[0, 0, 0], [0.07, -0.01, 0.04], [0.085, -0.02, 0.13], [0.02, -0.025, 0.21], [-0.09, -0.028, 0.235], [-0.17, -0.02, 0.215]], thick(0.04), rings(c, d));
  const tail = t.build(); tail.position.set(0.235, 0.068, -0.01); g.add(tail); // it lies round him
  // somebody left an umbrella for bad weather
  const u = new Builder(); u.limb('flat', '#6a4a3a', [0.12, -0.02, -0.17], [0.02, 0.72, 0], 0.016, 0.016, { seg: 5 });
  for (let i = 0; i < 8; i++) {
    const w = new THREE.CylinderGeometry(0.03, 0.5, 0.2, 2, 1, true, (i * PI) / 4, PI / 4); u.add(w, 'flat', i % 2 ? '#fff3dc' : '#e0483a', { p: [0.02, 0.66, 0] });
    const v = w.toNonIndexed(), q = v.attributes.position; for (let j = 0; j < q.count; j += 3) { const x = q.getX(j), y = q.getY(j), z = q.getZ(j); q.setXYZ(j, q.getX(j + 1), q.getY(j + 1), q.getZ(j + 1)); q.setXYZ(j + 1, x, y, z); } v.computeVertexNormals(); u.add(v, 'flat', '#8a3a3a', { p: [0.02, 0.655, 0] }); // its inner side
  }
  u.ball('flat', '#ffd45e', 0.035, [0.02, 0.78, 0]); const umbrella = u.build(); g.add(umbrella);
  g.userData = { body, tail, umbrella };
  return g;
}
export function runner(c = '#f0a050', d = '#c8702e') { // the same cat on his feet, looks along +z
  const g = new THREE.Group(), part = (x, y, z, f) => { const b = new Builder(); f(b); const m = b.build(); m.position.set(x, y, z); g.add(m); return m; };
  const torso = part(0, 0.23, -0.14, (b) => {
    const f = field([[0, 0.012, 0.13, 0.155, 0.135, 0.225], [0, -0.06, 0.12, 0.158, 0.11, 0.18], [0, 0.005, -0.01, 0.15, 0.14, 0.12], [0, 0.015, 0.27, 0.118, 0.118, 0.095]], 0.07);
    b.skin(f, [0, 0, 0.13], (x, y, z) => y < -0.055 ? mixed(c, CREAM, soft(-0.055, -0.1, y)) : z > 0.3 && y < 0.03 ? mixed(c, CREAM, 1) : tabby(c, d, z + 0.01, soft(0, 0.07, y), x), { w: 48, h: 34 });
  });
  const head = new THREE.Group(), skull = catHead(c, d, true); skull.scale.setScalar(1.12); head.add(skull); head.position.set(0, 0.36, 0.19); g.add(head);
  const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([s, e]) => part(s * 0.09, 0.2, e * 0.13, (b) => { b.ball('flat', c, 0.062, [0, -0.06, 0], { s: [0.95, 1.4, e < 0 ? 1.3 : 1], detail: 2 }); b.limb('flat', c, [0, -0.07, 0], [0, -0.165, 0], 0.046, 0.044, { seg: 12 }); b.ball('flat', CREAM, 0.049, [0, -0.175, 0.012], { s: [0.95, 0.65, 1.25], detail: 2 }); }));
  const tail = part(0, 0.29, -0.3, (b) => b.tube([[0, -0.03, 0.03], [0, 0.05, -0.05], [0, 0.16, -0.075], [0, 0.26, -0.04], [0, 0.33, 0.015]], thick(0.04), rings(c, d)));
  return { g, torso, head, legs, tail };
}

// ---- Nibbles: big haunches, a small chest, and four legs in brown socks
export function rabbit() {
  const g = new THREE.Group(), b = new Builder(), c = '#fff6ea', d = '#d9b793', SOCK = '#b98560', part = (x, y, z, f) => { const b = new Builder(); f(b); const m = b.build(); m.position.set(x, y, z); g.add(m); return m; };
  const f = field([[0, 0.235, -0.09, 0.158, 0.155, 0.185], [0, 0.215, 0.085, 0.118, 0.135, 0.12], [0, 0.175, 0, 0.13, 0.095, 0.17]], 0.07);
  b.skin(f, [0, 0.21, -0.02], (x, y, z) => mixed(c, d, 0.85 * soft(0.23, 0.36, y) * soft(0.18, 0, z)), { w: 48, h: 34 });
  b.ball('flat', '#ffffff', 0.062, [0, 0.235, -0.285], { s: [1, 1.05, 0.85], detail: 2 }); b.ball('flat', '#ffffff', 0.075, [0, 0.235, 0.16], { s: [1.05, 1.15, 0.7], detail: 2 }); // tail and bib
  g.add(b.build());
  const hind = [-1, 1].map((s) => part(s * 0.125, 0.19, -0.09, (b) => { // thigh, shin and a long foot
    const t = field([[0, -0.01, 0, 0.062, 0.115, 0.125], [s * 0.012, -0.095, 0.045, 0.045, 0.055, 0.075]], 0.04); b.skin(t, [0, -0.02, 0.01], (x, y, z) => mixed('#f3dfc6', d, 0.7 * soft(-0.02, 0.09, y)), { w: 28, h: 20 });
    b.ball('flat', SOCK, 0.042, [s * 0.014, -0.158, 0.075], { s: [0.95, 0.72, 2.3], detail: 2 }); for (const x of [-0.014, 0.014]) b.box('flat', '#8a5c42', [0.005, 0.012, 0.03], [s * 0.014 + x, -0.145, 0.158]);
  }));
  const fore = [-1, 1].map((s) => part(s * 0.07, 0.19, 0.125, (b) => { b.ball('flat', c, 0.052, [0, -0.01, 0], { s: [0.85, 1.2, 1], detail: 2 }); b.limb('flat', c, [0, -0.02, 0], [0, -0.1, 0.018], 0.037, 0.031, { seg: 10 }); b.limb('flat', SOCK, [0, -0.09, 0.016], [0, -0.155, 0.024], 0.0325, 0.032, { seg: 10 }); b.ball('flat', SOCK, 0.037, [0, -0.162, 0.038], { s: [0.95, 0.68, 1.35], detail: 2 }); }));
  const h = new Builder(), hf = field([[0, 0.012, -0.01, 0.098, 0.1, 0.112], ...both(0.046, -0.03, 0.045, 0.058, 0.052, 0.06), [0, -0.012, 0.09, 0.05, 0.047, 0.05]], 0.06);
  h.skin(hf, [0, 0, 0.02], (x, y, z) => z > 0.105 && y > -0.035 ? mixed(c, SOCK, 0.55 * soft(0.105, 0.135, z)) : mixed(c, d, 0.65 * soft(0.03, 0.1, y) * soft(0.12, 0.02, z)), { w: 40, h: 30 });
  for (const s of [-1, 1]) { h.ball('flat', '#33202a', 0.029, [s * 0.074, 0.016, 0.072], { s: [0.62, 1.12, 0.95], detail: 2 }); h.ball('flat', '#ffffff', 0.01, [s * 0.088, 0.031, 0.087], { detail: 2 }); h.ball('flat', '#ffffff', 0.005, [s * 0.093, 0.006, 0.079]); h.ball('flat', '#ffb0a8', 0.021, [s * 0.082, -0.033, 0.074], { s: [0.4, 0.7, 1], r: [0, -s * 0.3, 0], detail: 2 }); for (const r of [-0.1, 0.12]) h.box('flat', '#ffffff', [0.075, 0.004, 0.004], [s * 0.085, -0.03 + r * 0.1, 0.105], { r: [0, s * 0.4, s * r] }); }
  h.ball('flat', '#ef8fa4', 0.015, [0, 0, front(hf, 0, 0)], { s: [1.2, 0.75, 0.6], detail: 2 }); h.box('flat', '#c98a80', [0.005, 0.024, 0.006], [0, -0.022, front(hf, 0, -0.022)]);
  const head = h.build(); head.scale.setScalar(1.16); head.position.set(0, 0.405, 0.165); g.add(head);
  const ears = [-1, 1].map((s) => { const e = new Builder(); e.ball('flat', '#cfa07a', 0.05, [0, 0.13, 0], { s: [0.86, 2.75, 0.42], detail: 3 }); e.ball('flat', '#f5b3b4', 0.034, [0, 0.13, 0.013], { s: [0.8, 3.0, 0.4], detail: 3 }); const m = e.build(); m.position.set(s * 0.05, 0.49, 0.125); g.add(m); return m; });
  const q = new Builder(); q.add(new THREE.TorusGeometry(0.112, 0.03, 8, 24).rotateX(PI / 2), 'flat', '#8f4ae0', { p: [0, 0.315, 0.115], r: [0.3, 0, 0] }); q.box('flat', '#a86bf0', [0.09, 0.14, 0.03], [0.05, 0.225, 0.24], { r: [-0.1, 0, 0.15] }); q.ball('flat', '#ffc84a', 0.028, [0, 0.27, 0.235]); const scarf = q.build(); g.add(scarf);
  const v = new Builder(); v.add(new THREE.ConeGeometry(0.045, 0.26, 10), 'flat', '#f58a3c', { p: [0, 0.345, 0.32], r: [0, 0, PI / 2] }); v.box('flat', '#6bad48', [0.1, 0.03, 0.05], [0.17, 0.345, 0.32]); const loot = v.build(); g.add(loot);
  g.userData = { ears, head, scarf, loot, hind, fore }; return g;
}
