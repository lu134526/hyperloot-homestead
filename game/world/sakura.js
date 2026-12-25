// The old weeping cherry on top of the hill. It is grown, not drawn: boughs leave the trunk upwards, arch over under their own weight,
// fork into twigs, and from those thin shoots hang freely in the air. Nothing creeps over the turf or along the roof.
import * as THREE from 'three/webgpu';
import { HOUSE, rng, lerp, clamp } from './layout.js';
import { RAMP } from './textures.js';

const BARK = '#6b4350', BARK2 = '#80546a', V = (x, y, z) => new THREE.Vector3(x, y, z), { sin, cos, max, min, PI } = Math;

// b: the builder of the hill, leaves: its leaves (placed in the world), hill(x, z): height of the turf, Z: the front wall
export function growSakura(b, leaves, hill, Z) {
  const r = rng(217), near = (a, q) => a + (r() - 0.5) * 2 * q, O = V(-0.75, hill(-0.75, -0.1), -0.1);
  const petals = (p, s, n, flat, size, tone) => leaves.blob([p.x + HOUSE.x, p.y, p.z + HOUSE.z], [s, s * flat, s], { ramp: RAMP.cherry, size, density: n * 3 / (s * s * (1 + 2 * flat)), delay: 2.1 + max(0, p.y - 2.5) * 0.12, tone });
  const limb = (l, r0, r1, seg) => { const n = l.length - 1; for (let i = 0; i < n; i++) { const w = (k) => lerp(r0, r1, (k / n) ** 0.75); b.limb('bark', BARK, l[i].toArray(), l[i + 1].toArray(), w(i), w(i + 1), { seg }); if (r0 > 0.035) b.ball('bark', i % 4 ? BARK : BARK2, w(i + 1) * 0.99, l[i + 1].toArray()); } };
  // one shoot: from p in the direction d. sag: how much its weight pulls it down towards the end, wander: how crooked it is
  function shoot(p, d, len, sag, wander, step = 0.11, turf = 0.14) {
    const l = [p.clone()], q = p.clone(), v = d.clone().normalize(), n = max(2, Math.round(len / step)), a = r() * 6.28, c = r() * 6.28;
    for (let i = 1; i <= n; i++) {
      const k = i / n; v.y -= sag * k * step; v.x += sin(a + i * 0.9) * wander * step; v.z += cos(c + i * 0.75) * wander * step; v.normalize(); q.addScaledVector(v, step);
      if (q.z < Z + 0.3 && q.y < hill(q.x, min(q.z, Z)) + turf) break; // it ends above the grass
      l.push(q.clone());
    }
    return l;
  }
  const at = (l, t) => { const x = clamp(t) * (l.length - 1), i = min(l.length - 2, Math.floor(x)); return l[i].clone().lerp(l[i + 1], x - i); }, along = (l, t) => { const i = min(l.length - 2, Math.floor(clamp(t) * (l.length - 1))); return l[i + 1].clone().sub(l[i]).normalize(); };
  const turned = (d, a) => V(d.x * cos(a) + d.z * sin(a), d.y, d.z * cos(a) - d.x * sin(a));

  // blossom sits in loose tufts: thick above, sparse and small towards the tip, with bare wood in between
  function hang(p, d, len) {
    if (p.z > Z - 0.1 && p.x > -1.35 && p.x < 1.4) len = min(len, max(0.2, p.y - hill(p.x, Z) - 0.05)); // the door and its window stay free
    const l = shoot(p, V(d.x * 0.8 + near(0, 0.25), 0.25, d.z * 0.8 + near(0, 0.25)), len, 16, 0.5, 0.08, 0.1); if (l.length < 3) return; limb(l, 0.0095, 0.004, 4);
    const n = l.length - 1; for (let i = 1; i <= n; i++) { const k = i / n; if (r() < 0.12 + k * 0.1) continue; const s = lerp(0.085, 0.036, k) * near(1, 0.22), q = l[i].clone(); q.x += near(0, 0.022); q.z += near(0, 0.022); petals(q, s, Math.round(lerp(7, 3, k)), 0.95, lerp(0.15, 0.105, k), 0.1 - k * 0.12 + near(0, 0.05)); }
  }
  function tuft(p, s) { petals(p, s, Math.round(420 * s * s + 7), 0.6, 0.21, near(0.06, 0.06)); petals(V(p.x, p.y - s * 0.3, p.z), s * 0.8, Math.round(200 * s * s + 4), 0.5, 0.2, -0.22); }

  // ---- the trunk: one slow bend, thick at the foot, with roots that hold on to the hill
  const T = new THREE.CatmullRomCurve3([[0.12, -0.25, -0.05], [0.06, 0.1, -0.03], [-0.12, 0.45, 0.02], [-0.2, 0.82, 0.05], [-0.06, 1.18, 0.03], [0.14, 1.5, -0.04], [0.16, 1.86, -0.1]].map(([x, y, z]) => V(x, y, z).add(O)), false, 'centripetal').getSpacedPoints(18);
  limb(T, 0.29, 0.09, 10); for (const [t, a, s] of [[0.3, 1.1, 0.1], [0.46, 3.6, 0.085], [0.6, 5.4, 0.07]]) { const p = at(T, t); b.ball('bark', BARK2, s, [p.x + cos(a) * 0.12, p.y, p.z + sin(a) * 0.12], { s: [1, 1.3, 1] }); }
  for (let i = 0; i < 8; i++) { const a = i * 0.785 + near(0, 0.2), q = near(0.62, 0.16), g = (k, up) => { const x = O.x + 0.06 + cos(a + k * 0.4) * q * k, z = O.z - 0.03 + sin(a + k * 0.4) * q * k; return V(x, hill(x, z) + up, z); }; limb([V(O.x + 0.06 + cos(a) * 0.1, O.y + 0.26, O.z + sin(a) * 0.1), g(0.35, 0.1), g(0.68, 0.045), g(1, -0.03)], 0.13, 0.025, 7); }

  // ---- the boughs. [where on the trunk, direction (0: to the front, plus: right), length, how steep, how heavy, thickness]
  for (const [t, a, len, up, sag, w] of [
    [0.56, -0.4, 3.5, 0.5, 0.78, 0.11], [0.68, 0.7, 2.5, 0.6, 0.85, 0.085], [0.66, -1.75, 2.0, 0.6, 0.85, 0.085], [0.8, 1.75, 1.9, 0.75, 0.8, 0.075],
    [0.84, -1.0, 2.3, 0.8, 0.95, 0.07], [0.92, 2.75, 1.6, 0.9, 0.8, 0.06], [0.97, 0.25, 1.7, 1.25, 1.0, 0.06], [1, -2.5, 1.5, 1.2, 0.9, 0.055],
  ]) {
    const l = shoot(at(T, t), V(sin(a), up, cos(a)), len, sag, 0.55); limb(l, w, 0.016, 7); let side = r() < 0.5 ? 1 : -1;
    for (let k = 0.34; k < 0.97; k += near(0.115, 0.02)) {
      side = -side; const p = at(l, k), d = turned(along(l, k), side * near(0.85, 0.2)); d.y += 0.22; const m = shoot(p, d, len * near(0.3, 0.06) * (1.15 - k * 0.45), 1.7, 0.9, 0.09); if (m.length < 3) continue; limb(m, w * 0.34, 0.008, 5);
      for (const q of [0.45, 0.72, 1]) tuft(at(m, q).add(V(near(0, 0.03), 0.03, near(0, 0.03))), near(0.15, 0.035) * (q === 1 ? 0.75 : 1));
      hang(at(m, 0.62), along(m, 0.6), near(0.8, 0.35)); hang(at(m, 0.98), along(m, 1), near(1.15, 0.45));
    }
    for (let k = 0.5; k <= 1.001; k += 0.1) { const p = at(l, k); if (r() < 0.8) tuft(p.clone().add(V(0, 0.05, 0)), near(0.17, 0.04) * (1.15 - k * 0.35)); hang(p, along(l, k), near(0.95, 0.4) * (k > 0.8 ? 1.45 : 1)); }
  }
  // fallen petals
  for (let i = 0; i < 150; i++) { const a = r() * 6.28, q = 0.3 + Math.sqrt(r()) * 1.9, x = O.x + cos(a) * q, z = O.z + 0.3 + sin(a) * q, h = z < Z ? hill(x, z) : 0; if (h > 2.3) b.box('flat', ['#f7b3c8', '#f08fb0', '#ffd6e0'][i % 3], [0.07, 0.014, 0.055], [x, h + 0.08, z], { r: [0, r() * 3, 0] }); }
}
