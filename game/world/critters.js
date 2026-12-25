import * as THREE from 'three/webgpu';
import { Builder as Base } from '../engine/builder.js';
import { U } from '../engine/shared.js';
import { S, WATER_Y, rng, height, clamp, lerp } from './layout.js';
import { BACK, EGGS, luck } from './chores.js';

export class Builder extends Base { constructor() { super(); this.dry = true; } }
const PI = Math.PI;
export const turn = (a, b, k) => { let d = (b - a) % (PI * 2); if (d > PI) d -= PI * 2; if (d < -PI) d += PI * 2; return a + d * k; };

const smoothTurn = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
function hen(body, wing) {
  const root = new THREE.Group();
  const b = new Builder();
  b.ball('flat', body, 0.17, [0, 0.2, 0], { s: [0.85, 0.85, 1.1] });
  b.ball('flat', wing, 0.1, [0.13, 0.21, -0.01], { s: [0.4, 0.75, 1.2] }); b.ball('flat', wing, 0.1, [-0.13, 0.21, -0.01], { s: [0.4, 0.75, 1.2] });
  b.box('flat', wing, [0.06, 0.18, 0.1], [0, 0.32, -0.17], { r: [-0.5, 0, 0] });
  for (const s of [-1, 1]) b.box('flat', '#f0a030', [0.03, 0.1, 0.03], [s * 0.06, 0.04, 0]);
  root.add(b.build());
  const h = new Builder();
  h.box('flat', body, [0.12, 0.2, 0.12], [0, 0.07, 0.03]); h.box('flat', '#e83c3c', [0.04, 0.08, 0.12], [0, 0.2, 0.03]);
  h.box('flat', '#ffb030', [0.05, 0.05, 0.08], [0, 0.1, 0.12]); h.box('flat', '#e83c3c', [0.04, 0.06, 0.03], [0, 0.03, 0.1]);
  for (const s of [-1, 1]) h.box('flat', '#2a1d27', [0.02, 0.035, 0.035], [s * 0.06, 0.13, 0.06]);
  const head = h.build(); head.position.set(0, 0.26, 0.13); root.add(head);
  root.userData.head = head;
  return root;
}

function duck(k, body, headC) {
  const b = new Builder();
  b.ball('flat', body, 0.2, [0, 0.07, 0], { s: [0.8, 0.6, 1.2] });
  b.box('flat', body, [0.12, 0.08, 0.12], [0, 0.14, -0.22], { r: [0.5, 0, 0] });
  b.ball('flat', headC, 0.1, [0, 0.27, 0.17], {}); b.box('flat', headC, [0.09, 0.14, 0.09], [0, 0.18, 0.15]);
  b.box('flat', '#ffa42e', [0.09, 0.035, 0.11], [0, 0.25, 0.28]);
  for (const s of [-1, 1]) b.box('flat', '#221822', [0.02, 0.035, 0.035], [s * 0.09, 0.29, 0.2]);
  const g = b.build(); g.scale.setScalar(k);
  return g;
}

export function cat(c = '#f0a050', d = '#d07c38') {
  const g = new THREE.Group(), b = new Builder();
  b.ball('flat', c, 0.2, [0, 0.12, 0], { s: [1.25, 0.72, 0.85] });
  for (const x of [-0.06, 0.03, 0.12]) { const k = Math.sqrt(1 - (x / 0.25) ** 2) * 1.02; b.add(new THREE.TorusGeometry(0.17 * k, 0.016, 5, 10, 1.7).rotateZ(PI / 2 - 0.85).rotateY(PI / 2).scale(1, 0.85, 1), 'flat', d, { p: [x, 0.12, 0] }); } // stripes that lie on the back, so that nobody takes them for legs
  for (const z of [0.2, 0.13]) b.ball('flat', '#fff0d8', 0.034, [-0.13 - (z > 0.15 ? 0.03 : 0.12) + 0.02, 0.03, z], { s: [1.5, 0.75, 1] });
  b.ball('flat', c, 0.125, [-0.2, 0.15, 0.1], {});
  for (const s of [-1, 1]) b.add(new THREE.ConeGeometry(0.05, 0.1, 4), 'flat', d, { p: [-0.2 + s * 0.065, 0.28, 0.09] });
  b.box('flat', '#fff0d8', [0.09, 0.05, 0.05], [-0.2, 0.11, 0.21]); for (const s of [-1, 1]) b.box('flat', '#5a3028', [0.05, 0.02, 0.02], [-0.2 + s * 0.05, 0.17, 0.22]);
  const body = b.build(); g.add(body);
  const t = new Builder();
  t.limb('flat', d, [0, 0, 0], [0.05, -0.16, 0.05], 0.04, 0.035, { seg: 5 }); t.limb('flat', '#fff0d8', [0.05, -0.15, 0.05], [0.0, -0.27, 0.06], 0.035, 0.03, { seg: 5 });
  const tail = t.build(); tail.position.set(0.22, 0.08, 0.14); g.add(tail);
  // somebody left an umbrella for bad weather
  const u = new Builder(); u.limb('flat', '#6a4a3a', [0.12, -0.02, -0.12], [0.02, 0.72, 0], 0.016, 0.016, { seg: 5 });
  for (let i = 0; i < 8; i++) {
    const w = new THREE.CylinderGeometry(0.03, 0.5, 0.2, 2, 1, true, (i * PI) / 4, PI / 4); u.add(w, 'flat', i % 2 ? '#fff3dc' : '#e0483a', { p: [0.02, 0.66, 0] });
    const v = w.toNonIndexed(), q = v.attributes.position; for (let j = 0; j < q.count; j += 3) { const x = q.getX(j), y = q.getY(j), z = q.getZ(j); q.setXYZ(j, q.getX(j + 1), q.getY(j + 1), q.getZ(j + 1)); q.setXYZ(j + 1, x, y, z); } v.computeVertexNormals(); u.add(v, 'flat', '#8a3a3a', { p: [0.02, 0.655, 0] }); // its inner side
  }
  u.ball('flat', '#ffd45e', 0.035, [0.02, 0.78, 0]); const umbrella = u.build(); g.add(umbrella);
  g.userData = { body, tail, umbrella };
  return g;
}

// breathing, the tail, and what being stroked does; `bad`: the umbrella opens
export function catLife(o, time, dt, bad) {
  const u = o.userData, k = u.open = clamp((u.open || 0) + (bad ? dt : -dt) * 1.6), joy = u.joy = Math.max(0, (u.joy || 0) - dt), up = clamp(joy * 2); // joy: seconds of being stroked
  u.umbrella.visible = k > 0.01; u.umbrella.scale.setScalar(Math.max(0.01, smoothTurn(k)));
  u.body.scale.set(1 + up * Math.sin(time * 7) * 0.03, 1 + Math.sin(time * 1.7) * 0.035 + up * (0.12 + Math.sin(time * 7) * 0.05), 1); u.tail.rotation.z = Math.sin(time * 1.1) * 0.35 * (0.5 + 0.5 * Math.sin(time * 0.37)) * (1 - up) + up * (1.9 + Math.sin(time * 6) * 0.35);
}

export function butterfly(c1, c2) {
  const g = new THREE.Group(), wings = [-1, 1].map((s) => {
    const b = new Builder();
    b.box('flat', c1, [0.15, 0.012, 0.13], [s * 0.085, 0, 0.05]); b.box('flat', c2, [0.11, 0.012, 0.1], [s * 0.065, 0, -0.07]);
    const m = b.build(); g.add(m); return m;
  });
  g.userData = { wings };
  return g;
}

export function makeCritters(scene, { route, free, floorAt, indoors, nest }) {
  const r = rng(88), all = new THREE.Group();
  scene.add(all);

  const roost = { x: -0.95, z: 1.75, r: 0.85 };
  const hens = [['#fffaf0', '#e8dccc', 1], ['#c87848', '#a05a38', 0.95], ['#ffe07a', '#f5c84e', 0.5], ['#ffe07a', '#f5c84e', 0.5]].map(([a, b, k], i) => {
    const g = hen(a, b); g.scale.setScalar(k); all.add(g);
    return { g, k, x: roost.x + (i - 1.5) * 0.3, z: roost.z + (i % 2) * 0.3, a: i, wait: 1 + r() * 2, hop: 0, peck: 0, air: -1, held: false, tired: 0, own: 20 + i * 25, flee: 0, from: null, q: [], stay: 0, laid: null, lead: i === 2 ? 0 : i === 3 ? 0 : -1 };
  });

  const ducks = [duck(1, '#fdf8f0', '#2f8a5c'), duck(0.55, '#ffe07a', '#ffe88e'), duck(0.55, '#ffe07a', '#ffe88e')];
  ducks.forEach((d) => all.add(d));
  const flies = [['#ffb03a', '#ff7f3a', -2.9, 0.6], ['#8fd0ff', '#5a9cf0', 1.0, 3.3], ['#fff2f8', '#ffb8d4', 3.0, 0.3], ['#ffe45e', '#ffc23a', -2.6, 3.7], ['#c8a0ff', '#9a70e8', 3.4, -1.3]].map(([a, b, x, z], i) => {
    const g = butterfly(a, b); all.add(g); return { g, x, z, i, px: x, pz: z };
  });

  // the hens wander all over the island: a while in one spot, then on to the next. At night and in the rain they stay by the house
  const open = (x, z, s) => free(x, z, s) && !indoors(x, z) && Math.abs(x) < S - 0.7 && Math.abs(z) < S - 0.7;
  function wander(h) {
    const home = U.night.value > 0.6 || Math.max(U.rain.value, U.fall.value) > 0.25, f = h.flee > 0 ? h.from : null; let best = null, top = -99;
    if (h.flee <= 0 && (h.stay -= 1) < 0) { h.stay = 3 + Math.floor(r() * 4); if (home) h.spot = [roost.x, roost.z]; else for (let i = 0; i < 30; i++) { const x = (r() - 0.5) * 2 * (S - 0.8), z = (r() - 0.5) * 2 * (S - 0.8); if (open(x, z) && Math.hypot(x - h.x, z - h.z) > 1.8) { h.spot = [x, z]; break; } } }
    for (let i = 0; i < 12; i++) {
      const a = r() * 6.28, d = h.flee > 0 ? 1 + r() * 1.4 : Math.sqrt(r()) * roost.r, [cx, cz] = h.flee > 0 ? [h.x, h.z] : h.spot || [roost.x, roost.z], x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (!open(x, z)) continue;
      const k = f ? Math.hypot(x - f.x, z - f.z) : 0; if (k > top) { top = k; best = [x, z]; } if (!f) break;
    }
    h.q = best ? route(h.x, h.z, ...best) : []; h.peck = 0;
  }

  // an egg lies where the hen stood; the grass round it is trodden down, so that it can be seen
  const eggs = [], layers = hens.filter((h) => h.lead < 0);
  function lay(h, kind = luck(EGGS, EGGS[0])) {
    const b = new Builder(); if (kind.b) for (let i = 0; i < 9; i++) { const a = i * 2.4, y = 0.05 + i * 0.019, q = 0.098 * Math.sqrt(Math.max(0, 1 - ((y - 0.125) / 0.131) ** 2)); b.ball('flat', kind.b, 0.016, [Math.cos(a) * q, y, Math.sin(a) * q]); } b.ball('flat', kind.a, 0.125, [0, 0.125, 0], { s: [0.8, 1.05, 0.8], detail: 2 });
    const p = h.x - Math.sin(h.a) * 0.3, q = h.z - Math.cos(h.a) * 0.3, ok = open(p, q, 0.12), x = ok ? p : h.x, z = ok ? q : h.z, e = { g: b.build('egg'), kind, x, z, t: 0 }; e.g.position.set(x, height(x, z) + 0.06, z); all.add(e.g); eggs.push(e); nest(x, z); h.laid = e; h.own = BACK.eggs * 2.6; return e;
  }
  const UP = 0.8, HANG = 2.1, DOWN = 2.5; // seconds: risen, let go, back on the ground

  const at = new THREE.Vector3();
  const animate = (time, dt, grow, rate = 1) => {
    all.visible = grow > 2.2;
    const pop = clamp((grow - 2.2) / 0.5);
    for (const e of eggs) { if (Math.floor(e.t / 12) !== Math.floor((e.t + dt) / 12)) nest(e.x, e.z); e.t += dt; const k = clamp(e.t / 0.3); e.g.scale.setScalar(k * (1 + Math.sin(k * Math.PI) * 0.4)); e.g.rotation.z = Math.sin(time * 5 + e.x * 9) * 0.12 * (Math.sin(time * 0.8 + e.z) > 0.6 ? 1 : 0); }
    for (const h of hens) {
      h.flee -= dt; if (h.tired > 0) h.tired -= dt * rate;
      if (h.lead < 0 && h.air < 0 && !h.held && eggs.length < 4 && (h.own -= dt * rate) < 0) lay(h);
      if (h.air >= 0) { // under a spell: up, a moment of floating, down with a bump
        const t = h.air += dt, y0 = floorAt(h.x, h.z), hd = h.g.userData.head; let y = 0, sq = 1;
        if (t < UP) y = 1.6 * (1 - (1 - t / UP) ** 3); else if (t < HANG) y = 1.6 + Math.sin((t - UP) * 7) * 0.05; else if (t < DOWN) { const k = (t - HANG) / (DOWN - HANG); y = 1.6 * (1 - k * k); } else { if (!h.landed) { h.landed = true; lay(h); h.bump = true; } sq = 1 - 0.4 * Math.sin(clamp((t - DOWN) / 0.4) * Math.PI); }
        const spin = clamp(t / UP) * (t < HANG ? 1 : clamp(1 - (t - HANG) / (DOWN - HANG)));
        h.g.position.set(h.x, y0 + y, h.z); h.g.rotation.set(Math.sin(t * 9) * 0.35 * spin, h.a + smoothTurn(t / HANG) * PI * 4, Math.sin(t * 13) * 0.4 * spin); h.g.scale.set(h.k * pop * (2 - sq), h.k * pop * sq, h.k * pop * (2 - sq)); hd.rotation.x = -0.5 * spin; hd.position.y = 0.26 + 0.05 * spin;
        if (t > DOWN + 0.4) { h.air = -1; h.held = false; h.tired = BACK.eggs; h.flee = 2.5; h.wait = 0.01; h.peck = 0; }
        continue;
      }
      if (h.held) { h.wait = 1; h.peck = Math.max(h.peck, 0.01); h.q = []; }
      const lead = h.lead >= 0 ? hens[h.lead] : null;
      if (lead) { const l = h.q[h.q.length - 1] || [h.x, h.z]; if (Math.hypot(lead.x - l[0], lead.z - l[1]) > 0.12) h.q.push([lead.x, lead.z]); } // the chicks walk in her footsteps
      const go = h.q.length > (lead ? h === hens[2] ? 2 : 4 : 0) ? h.q[0] : null, dx = go ? go[0] - h.x : 0, dz = go ? go[1] - h.z : 0, d = Math.hypot(dx, dz);
      if (h.wait > 0 && !lead) {
        h.wait -= dt; h.peck += dt;
        if (h.wait <= 0) wander(h);
      } else if (go && d <= 0.05) h.q.shift(); else if (go) {
        const v = Math.min(d, (lead ? 0.3 + h.q.length * 0.06 : 0.45 * (h.flee > 0 ? 3.2 : 1)) * dt);
        h.x += (dx / d) * v; h.z += (dz / d) * v; h.hop += dt * 13; h.a = turn(h.a, Math.atan2(dx, dz), 1 - Math.exp(-dt * 7)); h.peck = 0;
      } else if (!lead) { h.wait = h.flee > 0 ? 0.05 : 1.6 + r() * 3.5; } else h.peck += dt;
      const moving = h.peck === 0;
      h.g.position.set(h.x, floorAt(h.x, h.z) + (moving ? Math.abs(Math.sin(h.hop)) * 0.045 : 0), h.z);
      h.g.rotation.set(0, h.a, moving ? Math.sin(h.hop) * 0.08 : 0);
      const target = moving ? Math.sin(h.hop * 2) * 0.12 : Math.max(0, Math.sin(h.peck * 5.5)) * (Math.sin(h.peck * 0.9) > -0.2 ? 1.25 : 0);
      const hd = h.g.userData.head; hd.rotation.x = lerp(hd.rotation.x, target, 1 - Math.exp(-dt * 18)); hd.position.y = 0.26 - hd.rotation.x * 0.06;
      h.g.scale.setScalar(h.k * pop);
    }
    ducks.forEach((d, i) => {
      const a = time * 0.26 - i * 0.52 - (i ? 0.1 : 0), q = 0.66 + Math.sin(a * 2) * 0.1;
      d.position.set(2.3 + Math.cos(a) * q * 1.1, WATER_Y - 0.01 + Math.sin(time * 1.9 + i * 1.4) * 0.018, 2.5 + Math.sin(a) * q * 0.8);
      d.rotation.set(Math.sin(time * 1.9 + i) * 0.05, -a, Math.sin(time * 1.5 + i) * 0.05);
    });
    const bad = Math.max(U.rain.value, U.fall.value), calm = bad < 0.1 && U.night.value < 0.6;
    for (const f of flies) {
      f.g.visible = calm; if (!calm) continue; // butterflies sleep at night and hide from rain and snow
      const k = time * 0.5 + f.i * 2.3;
      const x = f.x + Math.sin(k * 1.1) * 0.75 + Math.sin(k * 2.7) * 0.2, z = f.z + Math.cos(k * 0.9) * 0.7 + Math.cos(k * 2.3) * 0.2;
      at.set(x, 0.85 + Math.sin(k * 1.9) * 0.28 + Math.sin(time * 9 + f.i) * 0.03, z);
      f.g.rotation.y = turn(f.g.rotation.y, Math.atan2(x - f.px, z - f.pz), 1 - Math.exp(-dt * 5));
      f.px = x; f.pz = z; f.g.position.copy(at);
      const w = Math.sin(time * 15 + f.i * 2) * 0.95 + 0.25;
      f.g.userData.wings[0].rotation.z = -w; f.g.userData.wings[1].rotation.z = w;
    }
  };
  return Object.assign(animate, {
    hens: layers, eggs, lay,
    ready: () => layers.filter((h) => h.air < 0 && h.tired <= 0),
    lift(h) { h.air = 0; h.landed = false; h.laid = null; h.held = true; },
    take(e) { const i = eggs.indexOf(e); if (i < 0) return false; eggs.splice(i, 1); all.remove(e.g); e.g.traverse((m) => m.geometry?.dispose()); return true; },
  });
}
