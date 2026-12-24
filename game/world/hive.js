// The beehive on the oak: up to three honeycombs grow under its little roof. The bees fly by day, and are cross for a moment when somebody takes one.
import * as THREE from 'three/webgpu';
import { Builder } from './critters.js';
import { BACK } from './chores.js';
import { OAK, clamp, lerp } from './layout.js';

const PI = Math.PI, { sin, cos, max } = Math, MOST = 3;
export const HIVE = { x: OAK.x + 0.02, y: 1.5, z: OAK.z + 0.44, at: [OAK.x + 0.2, OAK.z + 0.98] }; // at: where to stand below it

function bee() {
  const g = new THREE.Group(), b = new Builder(); b.ball('flat', '#ffc22e', 0.036, [0, 0, 0], { s: [0.85, 0.85, 1.35] }); for (const z of [-0.018, 0.014]) b.cyl('flat', '#33222c', 0.0325, 0.0325, 0.012, [0, 0, z], { seg: 8, r: [PI / 2, 0, 0] });
  b.ball('flat', '#33222c', 0.021, [0, 0.004, 0.047]); g.add(b.build('bee'));
  const wings = [-1, 1].map((s) => { const q = new Builder(); q.ball('flat', '#eef8ff', 0.03, [s * 0.03, 0, 0], { s: [1.1, 0.12, 0.65] }); const w = q.build('wing'); w.position.set(s * 0.008, 0.028, -0.004); w.userData.s = s; g.add(w); return w; });
  return { g, wings };
}

export function makeHive() {
  const group = new THREE.Group(), hive = new THREE.Group(), b = new Builder(); hive.position.set(HIVE.x, HIVE.y, HIVE.z); group.add(hive);
  b.limb('wood', '#7a4a36', [0, 0.17, -0.3], [0, 0.2, 0.06], 0.035, 0.03, { seg: 5 }); // the bracket on the trunk
  for (const [y, r, c] of [[-0.215, 0.105, '#d68a24'], [-0.145, 0.165, '#eaa834'], [-0.065, 0.2, '#d99128'], [0.015, 0.205, '#f0b440'], [0.095, 0.178, '#dc962c'], [0.165, 0.13, '#eaa834']]) b.ball('flat', c, r, [0, y, 0], { s: [1, 0.3 * 0.17 / r + 0.08, 1], detail: 2 });
  b.ball('flat', '#d99128', 0.17, [0, -0.02, 0], { s: [1, 1.15, 1], detail: 2 });
  b.cyl('flat', '#8a5420', 0.068, 0.068, 0.03, [0, -0.03, 0.198], { seg: 12, r: [PI / 2, 0, 0] }); b.cyl('flat', '#33202a', 0.048, 0.048, 0.034, [0, -0.03, 0.2], { seg: 12, r: [PI / 2, 0, 0] }); // the way in
  for (const [x, y, l] of [[-0.1, 0.06, 0.09], [0.12, 0.09, 0.12], [0.06, 0.1, 0.06]]) { const z = Math.sqrt(0.044 - x * x); b.limb('flat', '#ffc83c', [x, y + 0.02, z - 0.008], [x, y - l, z + 0.006], 0.018, 0.022, { seg: 6 }); } // honey runs down
  for (const s of [-1, 1]) b.box('flat', '#c4553f', [0.27, 0.045, 0.46], [s * 0.1, 0.245, 0], { r: [0, 0, -s * 0.55] }); // the little roof, where the cat likes to sit
  hive.add(b.build('hive'));
  const combs = [[-0.17, -0.2, 0.1, 0.4], [0.17, -0.2, 0.1, -0.4], [0, -0.29, 0.08, 0]].map(([x, y, z, a]) => {
    const q = new Builder(), R = 0.031; for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0.5, 1], [-0.5, 1], [0.5, -1], [-0.5, -1]]) { const p = [i * R * 1.86, j * R * 1.62, 0]; q.cyl('flat', '#e8941c', R * 1.06, R * 1.06, 0.05, p, { seg: 6, r: [PI / 2, 0, 0] }); q.cyl('glow', '#ffc03a', R * 0.72, R * 0.72, 0.056, p, { seg: 6, r: [PI / 2, 0, 0] }); }
    const g = q.build('comb'); g.position.set(x, y, z); g.rotation.set(0.1, -a, a * 0.5); hive.add(g); return g;
  });
  const bees = Array.from({ length: 7 }, (_, i) => { const o = bee(); group.add(o.g); return { ...o, i, p: new THREE.Vector3(HIVE.x, HIVE.y, HIVE.z), k: 0 }; });
  const want = new THREE.Vector3();
  const o = {
    group, g: hive, n: 0, t: 0, calm: true, cross: 0, victim: null,
    rate: 1, wait: () => Math.max(1, (BACK.honey - o.t) / o.rate), // seconds until the next one
    take() { if (o.n < 1) return false; if (o.n === MOST) o.t = 0; o.n--; return true; },
    sting(who) { o.victim = who; o.cross = 5; },
    update(time, dt) {
      if (o.n < MOST && (o.t += dt * o.rate) >= BACK.honey) { o.t = 0; o.n++; } o.cross = max(0, o.cross - dt); hive.rotation.z = sin(time * 1.1) * 0.012 + (o.cross > 3.6 ? sin(time * 40) * 0.02 : 0);
      combs.forEach((c, i) => { const s = i < o.n ? 1 : i === o.n ? 0.25 + 0.55 * clamp(o.t / BACK.honey) : 0; c.visible = s > 0; const k = c.scale.x + (s - c.scale.x) * (1 - Math.exp(-dt * 6)); c.scale.setScalar(max(0.001, k)); });
      for (const e of bees) {
        const a = time * (0.9 + e.i * 0.13) + e.i * 1.7, far = e.i > 4 ? max(0, sin(time * 0.11 + e.i * 2.4)) : 0; e.k = clamp(e.k + (o.calm || o.cross > 0 ? 1 : -1) * dt * 0.7);
        if (o.cross > 0 && o.victim && e.i < 5) want.set(o.victim.x + cos(a * 3) * 0.45, o.victim.y + 1.05 + sin(a * 4.3) * 0.25, o.victim.z + sin(a * 3) * 0.45);
        else { const r = 0.36 + (e.i % 3) * 0.09 + far * 0.4; want.set(HIVE.x + cos(a) * r - far * 1.6, HIVE.y - 0.02 + sin(a * 1.7 + e.i) * 0.2 - far * 0.75, HIVE.z + 0.3 + sin(a) * r * 0.75 + far * 2.2); }
        want.set(lerp(HIVE.x, want.x, e.k), lerp(HIVE.y - 0.03, want.y, e.k), lerp(HIVE.z + 0.1, want.z, e.k));
        const dx = want.x - e.p.x, dz = want.z - e.p.z; e.p.lerp(want, 1 - Math.exp(-dt * (o.cross > 0 ? 6 : 4))); if (dx * dx + dz * dz > 1e-5) e.g.rotation.y = Math.atan2(dx, dz);
        e.g.position.copy(e.p); e.g.position.y += sin(time * 9 + e.i) * 0.012; e.g.visible = e.k > 0.05; for (const q of e.wings) q.rotation.z = q.userData.s * (0.3 + sin(time * 55 + e.i) * 0.6);
      }
    },
  };
  return o;
}
