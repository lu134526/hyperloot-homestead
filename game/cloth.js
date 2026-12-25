// Cloth that moves: capes, robes, sleeves, a flap of leather, chain mail, a feather and the dragon's tail. Steel, bone and hard leather stay as firm as they are.
// Each soft thing gets chains of small bones. Every bone is a weight on a thread: it wants back to its shape, is slowed down by the air, pushed by the wind and kept out of legs and arms.
// soften() is called once when a hero is made, flutter() once in every frame after he has been posed and put in his place.
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const { sin, cos, min, max, abs, sqrt, exp, PI } = Math, TAU = PI * 2, V = (...a) => new THREE.Vector3(...a), Q = () => new THREE.Quaternion(), lerp = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => max(a, min(b, x));

// how a stuff behaves. pull: how strongly it wants back to its shape, air: how much air and wind take hold of it, calm: how soon it stops swinging, hang: how much it falls downward when he leans, sail: how much of the wind it catches
const STUFF = { // turn: how far each bone may turn away from its shape, at the top and at the hem
  silk: { pull: 8.5, air: 1.6, calm: 3, hang: 5, sail: .5, turn: [.3, .6] }, robe: { pull: 11, air: 1.2, calm: 3.4, hang: 4, sail: .4, turn: [.3, .6] }, cape: { pull: 14, air: 1.2, calm: 4, hang: 2, sail: .35, turn: [.7, .5] }, sleeve: { pull: 11, air: 1.1, calm: 3.6, hang: 6, sail: .3, turn: [.3, .5] },
  shirt: { pull: 13, air: 1.2, calm: 3.6, hang: 3, sail: .4, turn: [.22, .4] }, hide: { pull: 15, air: .7, calm: 3, hang: 5, sail: .2, turn: [.3, .5] }, mail: { pull: 17, air: .4, calm: 3.4, hang: 5, sail: 0, turn: [.16, .26] }, goo: { pull: 15, air: .4, calm: 1.4, hang: 4, sail: 0, turn: [.16, .32] }, plume: { pull: 14, air: 1.8, calm: 1.2, hang: 0, sail: .8, turn: [.3, .8] },
};

// ---- building
const names = (s) => new Set(s.split(','));
// a ring of chains round the body, from height hi down to lo. P(angle, height): where the stuff is
function ring(joint, set, stuff, P, hi, lo, m, n, o = {}) { return { joint, set, stuff, m, n, closed: true, at: (c, i) => P(c / m * TAU - PI, lerp(hi, lo, i / n)), where: (p) => [(Math.atan2(p.x - (o.x || 0), p.z - (o.z || 0)) + PI) / TAU * m, (hi - p.y) / (hi - lo) * n], ...o }; }
function sheet(joint, set, stuff, P, hi, lo, wide, m, n, o = {}) { return { joint, set, stuff, m, n, closed: false, at: (c, i) => P(c / (m - 1) * 2 - 1, lerp(hi, lo, i / n)), where: (p) => [clamp((wide(p) + 1) / 2) * (m - 1), (hi - p.y) / (hi - lo) * n], ...o }; }

export function soften(root, { chest, foot, head, hem, onRobe, bulk }) {
  const N = root.userData.N, zones = []; root.updateMatrixWorld(true); const V3 = V();
  const skirt = (list, stuff, hi, lo, m, n, o) => zones.push(ring(N.robe, names(list), stuff, (a, y) => onRobe(a, y, .01), hi, lo, m, n, { within: N.robe, legs: true, inner: .8, wall: true, ...o }));
  const flap = (list, stuff, hi, lo, a, n, o) => zones.push(sheet(N.robe, names(list), stuff, (k, y) => onRobe(k * a, y, .04), hi, lo, (p) => Math.atan2(p.x, p.z) / a, 3, n, { within: N.robe, legs: true, inner: .97, wall: true, keep: (p) => p.z > 0 && abs(Math.atan2(p.x, p.z)) < a * 1.3, ...o }));
  if (hem) skirt('RobeCloth,RobeHem,UnderSkirt,Sash', 'robe', .97, hem, 14, 4, { inner: .72 });
  else if (chest === 'royal') skirt('Shirt,ShirtHem,Vest,VestTrim,Sash', 'shirt', .97, .64, 12, 2, { inner: .94 });
  else if (chest === 'chain') skirt('ChainMail,MailHem,MailSlit,Sash', 'mail', .92, .65, 12, 2, { inner: .95 });
  else if (chest === 'ring') skirt('Points,PointTrim,Sash', 'mail', .88, .6, 12, 2, { inner: 1 });
  else if (chest === 'hard') skirt('SkirtPanel,PanelEdge,Stud,Button,Sash', 'hide', .86, .6, 12, 1, { inner: 1 });
  else if (chest === 'demon') skirt('DemonHusk,HuskHem,Drip,Sash', 'goo', .82, .5, 12, 2, { inner: .95 });
  else if (chest === 'leather' || chest === 'studded') flap('Flap,FlapSeam', 'hide', .8, .435, .44, 3);
  else if (chest === 'dragon') flap('Tasset,TassetTrim', 'hide', .72, .5, .52, 2);
  root.traverse((o) => { if (o.isMesh && o.name === 'ShoulderCape') zones.cape = o; });
  if (zones.cape) zones.push(ring(N.body, names('ShoulderCape,CapeTrim'), 'cape', (a, y) => { const k = clamp((1.475 - y) / .3), r = lerp(.165, .455, k ** .72) - .02 * max(0, k - 1); return [r * sin(a), y, r * lerp(.95, .79, k) * cos(a) + .015]; }, 1.3, 1.06, 16, 2, { inner: 1, wall: true, z: .015, arms: true }));
  for (const L of ['L', 'R']) if (N['elbow' + L].children.some((o) => o.name === 'BellSleeve')) { const e = N['elbow' + L].getWorldPosition(V()); zones.push(ring(N['elbow' + L], names('BellSleeve,SleeveLining,SleeveTrim'), 'sleeve', (a, y) => { const t = clamp((e.y + .05 - y) / .265), r = lerp(.13, .165, t ** 1.4); return [e.x + r * sin(a), y, e.z + r * cos(a)]; }, e.y - .02, e.y - .215, 8, 2, { inner: .76, wall: true, x: e.x, z: e.z, within: N['elbow' + L] })); }
  if (N.back && !N.tail) { // the cape on his back: its shape is read off the cloth itself
    const c = N.back.children.find((o) => o.name === 'Cloak'), p = c.geometry.attributes.position, w = 27, rows = p.count / w, get = (k, v) => { const j = clamp(v) * (rows - 1), a = Math.floor(j), b = min(rows - 1, a + 1), i = Math.round((1 - (k + 1) / 2) * (w - 1)); V3.fromBufferAttribute(p, a * w + i).lerp(V().fromBufferAttribute(p, b * w + i), j - a).applyMatrix4(c.matrixWorld); return V3.toArray(); };
    const top = get(0, 1)[1], low = get(0, 0)[1], hi = top - .16, half = (y) => abs(get(1, (y - low) / (top - low))[0]);
    zones.push(sheet(N.back, names('Cloak,CloakHem,Fringe'), 'silk', (k, y) => get(k, (y - low) / (top - low)), hi, low, (p) => p.x / half(p.y), 5, 5, { legs: true, arms: true, front: N.body, back: true, under: N.back }));
  }
  if (N.tail) { // the dragon's tail swings from side to side by itself: no wind, no weight
    const q = N.tail.children.find((o) => o.name === 'DragonTail').geometry, p = q.attributes.position, rad = 13, rows = p.count / rad, line = []; for (let j = 0; j < rows; j++) { const s = V(); for (let i = 0; i < rad - 1; i++) s.add(V3.fromBufferAttribute(p, j * rad + i)); line.push(s.divideScalar(rad - 1).applyMatrix4(N.tail.matrixWorld)); }
    const n = 9; zones.push({ joint: N.tail, set: names('DragonTail,TailSpine'), stuff: 'tail', m: 1, n, closed: false, tail: true, under: N.tail, legs: true, at: (c, i) => line[Math.round(i / n * (rows - 1))].toArray(), where: (v) => { let best = 9, k = 0; line.forEach((l, i) => { const d = l.distanceToSquared(v); if (d < best) { best = d; k = i; } }); return [0, k / (rows - 1) * n]; } });
  }
  if (head === 'hard') { const f = [.19, 1.83, .05]; zones.push({ joint: N.head, set: names('Feather,Quill'), stuff: 'plume', m: 1, n: 3, closed: false, at: (c, i) => { const t = i / 3; return [f[0] + .17 * t, f[1] + .2 * t - .05 * t * t, f[2] - .2 * t]; }, where: (p) => [0, clamp((p.y - 1.83) / .15) * 3] }); }

  const soft = []; for (const z of zones) { const s = build(root, z); if (s) soft.push(s); }
  const fat = bulk ? 1.2 : 1, leg = { bare: .105, stone: .125, red: .125, white: .12, plum: .12 }[foot] || .15, room = hem ? .06 : 0;
  const caps = []; for (const L of ['L', 'R']) caps.push({ on: N['hip' + L], a: V(0, .02, 0), b: V(0, -.27, 0), r: .125 * fat + room, leg: 1 }, { on: N['knee' + L], a: V(0, -.03, 0), b: V(0, -.28, 0), r: leg + room, leg: 1 }, { on: N['knee' + L], a: V(0, -.28, 0), b: V(0, -.28, .13), r: .12 + room, leg: 1 }, { on: N['shoulder' + L], a: V(0, -.05, 0), b: V(0, -.27, 0), r: .11 * fat, arm: 1 }, { on: N['elbow' + L], a: V(0, 0, 0), b: V(0, -.33, 0), r: hem ? .14 : .1, arm: 1 });
  for (const c of caps) { c.p = V(); c.q = V(); }
  root.userData.soft = { zones: soft, caps, t: 0, wind: 0 }; return root;
}

const inside = (o, p) => { while (o && o !== p) o = o.parent; return !!o; };
function build(root, z) {
  const list = []; root.traverse((o) => { if (o.isMesh && !o.isSkinnedMesh && z.set.has(o.name) && (!z.under || o.parent === z.under) && (!z.within || o.name === 'Sash' || inside(o, z.within))) { if (z.keep) { o.geometry.computeBoundingBox(); if (!z.keep(o.geometry.boundingBox.getCenter(V()).applyMatrix4(o.matrixWorld))) return; } list.push(o); } }); if (!list.length) return null;
  const inv = z.joint.matrixWorld.clone().invert(), hold = new THREE.Bone(); hold.name = `${list[0].name}Hold`; z.joint.add(hold); hold.updateMatrixWorld(true); // hold: what does not move with the cloth
  const bones = [hold], chains = [];
  for (let c = 0; c < z.m; c++) {
    const rest = []; for (let i = 0; i <= z.n; i++) rest.push(V(...z.at(c, i)).applyMatrix4(inv)); const ch = { rest, bones: [], p: rest.map(() => V()), v: rest.map(() => V()), len: [], d: [] }; let up = z.joint;
    for (let i = 0; i < z.n; i++) { const b = new THREE.Bone(); b.name = `${list[0].name}_${c}_${i}`; b.position.copy(rest[i]); if (i) b.position.sub(rest[i - 1]); up.add(b); up = b; ch.bones.push(b); bones.push(b); const d = rest[i + 1].clone().sub(rest[i]); ch.len.push(d.length()); ch.d.push(d.normalize()); }
    chains.push(ch);
  }
  z.joint.updateMatrixWorld(true); const skeleton = new THREE.Skeleton(bones), by = new Map(); for (const o of list) { const k = o.material.uuid + o.castShadow; if (!by.has(k)) by.set(k, []); by.get(k).push(o); }
  const p = V();
  for (const group of by.values()) {
    const first = group[0], g = mergeGeometries(group.map((o) => (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld))), n = g.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    for (let k = 0; k < n; k++) { // each point hangs on two chains, and in each on two bones that follow each other
      p.fromBufferAttribute(g.attributes.position, k); let [c, s] = z.where(p); s = clamp(s, 0, z.n) - .5; const c0 = z.closed ? Math.floor(c) : min(z.m - 1, Math.floor(c)), cf = c - c0, a = Math.floor(s), f = s - a;
      [[c0, 1 - cf], [z.closed ? c0 + 1 : min(z.m - 1, c0 + 1), cf]].forEach(([q, w], e) => { q = (q % z.m + z.m) % z.m; [[a, 1 - f], [a + 1, f]].forEach(([b, u], h) => { b = min(b, z.n - 1); si[k * 4 + e * 2 + h] = b < 0 ? 0 : 1 + q * z.n + b; sw[k * 4 + e * 2 + h] = w * u; }); });
    }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    const m = new THREE.SkinnedMesh(g, first.material); m.name = first.name; m.userData.slot = first.userData.slot; m.castShadow = first.castShadow; m.receiveShadow = true; m.frustumCulled = false; root.add(m); m.updateMatrixWorld(true); m.bind(skeleton, new THREE.Matrix4());
    group.forEach((o) => { o.removeFromParent(); o.geometry.dispose(); });
  }
  const links = []; for (let c = 0; c < z.m; c++) { const d = (c + 1) % z.m; if (z.m < 2 || !z.closed && !d) continue; for (let i = 1; i <= z.n; i++) links.push([c, d, i, chains[c].rest[i].distanceTo(chains[d].rest[i])]); }
  const axis = z.wall ? V(z.x || 0, 0, z.z || 0).applyMatrix4(inv) : null; if (axis) for (const ch of chains) { ch.r = ch.rest.map((q) => Math.hypot(q.x - axis.x, q.z - axis.z)); ch.o = ch.rest.map((q) => V(q.x - axis.x, 0, q.z - axis.z).normalize()); }
  return { ...z, k: STUFF[z.stuff] || {}, chains, links, axis, skeleton, p0: V(), q0: Q(), fresh: true };
}

// ---- moving
const P = V(), T = V(), F = V(), A = V(), B = V(), W = V(), G = V(), D = V(), O = V(), S = V(), JP = V(), JQ = Q(), QP = Q(), QI = Q(), QW = Q(), QB = Q(), FP = V(), FQ = Q(), FI = Q(), DOWN = V(0, -1, 0), E = new THREE.Euler(), OUT = V();
export const gust = (t, x, z) => (.75 + .35 * sin(t * .45 + x * .25)) * (.62 * sin(t * 1.25 + x * .6 + z * .5) + .28 * sin(t * 2.7 + x * 1.9 - z * 1.3)); // about the same wind as in the leaves
function clear(x, c, s, out) { // out of a leg or an arm
  D.copy(c.q).sub(c.p); const l = D.lengthSq(), k = l ? clamp(O.copy(x).sub(c.p).dot(D) / l) : 0; O.copy(c.p).addScaledVector(D, k); O.subVectors(x, O); const d = O.length(), r = c.r * s; if (d >= r) return;
  if (out && O.dot(out) < d * .2) x.addScaledVector(out, r - O.dot(out)); else if (d > 1e-5) x.addScaledVector(O, (r - d) / d);
}
export function flutter(root, dt, { wind = 1 } = {}) {
  const u = root.userData, soft = u.soft; if (!soft?.zones.length) return; root.updateWorldMatrix(true, true); const s = root.getWorldScale(S).x; if (s < .05) { soft.zones.forEach((z) => { z.fresh = true; }); return; }
  soft.t += dt; soft.wind += (wind - soft.wind) * (1 - exp(-dt * 1.5)); const t = soft.t, N = u.N, floor = root.getWorldPosition(P).y + .015 * s; for (const c of soft.caps) { c.p.copy(c.a).applyMatrix4(c.on.matrixWorld); c.q.copy(c.b).applyMatrix4(c.on.matrixWorld); }
  const bound = N.hold && !N.tail && u.s >= .5 && !u.show; // the weapon lies on his back and holds the cape down
  for (const z of soft.zones) {
    if (z.tail) { sway(z, t, soft.pace); continue; }
    z.joint.matrixWorld.decompose(JP, JQ, T); const jump = z.fresh || dt <= 0 && z.fresh || JP.distanceTo(z.p0) > max(.5, dt * 9) * s; if (jump) { z.p0.copy(JP); z.q0.copy(JQ); }
    const K = z.k, stiff = z.back && bound ? 1.9 : 1, sail = z.back && bound ? .3 : 1; if (z.front) { z.front.matrixWorld.decompose(FP, FQ, T); FI.copy(FQ).invert(); }
    const turns = dt <= 0 ? 0 : min(6, Math.ceil(dt * 60)), h = turns ? min(dt, .1) / turns : 0;
    if (jump) for (const ch of z.chains) ch.rest.forEach((r, i) => { ch.p[i].copy(r).multiplyScalar(s).applyQuaternion(JQ).add(JP); ch.v[i].set(0, 0, 0); });
    W.set(.86, 0, .51).multiplyScalar((.25 + .6 * max(0, gust(t, JP.x, JP.z) + .2)) * soft.wind * K.sail * sail * s); // how fast the air moves
    for (let turn = 1; turn <= turns; turn++) {
      const f = turn / turns; P.copy(z.p0).lerp(JP, f); QP.copy(z.q0).slerp(JQ, f); QI.copy(QP).invert(); G.copy(DOWN).applyQuaternion(QP).sub(DOWN).multiplyScalar(-K.hang * s); // what is down for him and what is down for the world
      const along = .55, vx = (JP.x - z.p0.x) / dt, vy = (JP.y - z.p0.y) / dt, vz = (JP.z - z.p0.z) / dt, slow = exp(-K.calm * h), air = 1 - exp(-K.air * h);
      z.chains.forEach((ch, c) => {
        ch.p[0].copy(ch.rest[0]).multiplyScalar(s).applyQuaternion(QP).add(P); QB.copy(QP);
        for (let i = 1; i <= z.n; i++) {
          const x = ch.p[i], v = ch.v[i]; T.copy(ch.d[i - 1]).applyQuaternion(QB); T.lerp(A.copy(ch.d[i - 1]).applyQuaternion(QP), .6).normalize(); T.multiplyScalar(ch.len[i - 1] * s).add(ch.p[i - 1]); B.copy(x);
          const pull = K.pull * stiff; F.subVectors(T, x).multiplyScalar(pull * pull).add(G); v.addScaledVector(F, h); const ripple = K.sail * sail * soft.wind * s * .5 * sin(t * 2.6 + c * 1.3 - i * 1.15); // small waves that run down the cloth
          v.x += (W.x + vx * along + ripple * .4 - v.x) * air; v.y += (vy * along + ripple * .12 - v.y) * air; v.z += (W.z + vz * along + ripple - v.z) * air; v.x = vx + (v.x - vx) * slow; v.y = vy + (v.y - vy) * slow; v.z = vz + (v.z - vz) * slow; x.addScaledVector(v, h);
          if (z.legs || z.arms) { let out = null; if (ch.o) out = OUT.copy(ch.o[i]).applyQuaternion(QP); else if (z.front) out = OUT.set(0, 0, -1).applyQuaternion(FQ); for (const q of soft.caps) if (q.leg && z.legs || q.arm && z.arms) clear(x, q, s, out); }
          if (z.axis) { A.copy(x).sub(P).applyQuaternion(QI).divideScalar(s); const a = A.x - z.axis.x, b = A.z - z.axis.z, r = a * ch.o[i].x + b * ch.o[i].z, least = ch.r[i] * z.inner; if (r < least) { A.x += ch.o[i].x * (least - r); A.z += ch.o[i].z * (least - r); x.copy(A.multiplyScalar(s).applyQuaternion(QP).add(P)); } } // never into the body
          if (z.front) { A.copy(x).sub(FP).applyQuaternion(FI).divideScalar(s); const q = A.y > .66 ? -.02 : .06, y = z.rz ||= z.chains.map((k) => k.rest.map((r) => r.z + z.joint.position.z)); if (A.z > y[c][i] + q) { A.z = y[c][i] + q; x.copy(A.multiplyScalar(s).applyQuaternion(FQ).add(FP)); } }
          if (x.y < floor) x.y = floor;
          D.subVectors(x, ch.p[i - 1]).normalize(); if (K.turn) { A.copy(ch.d[i - 1]).applyQuaternion(QP); const most = lerp(K.turn[0], K.turn[1], z.n > 1 ? (i - 1) / (z.n - 1) : 1), a = A.angleTo(D); if (a > most) { O.crossVectors(A, D).normalize(); D.copy(A).applyAxisAngle(O, most); } } x.copy(ch.p[i - 1]).addScaledVector(D, ch.len[i - 1] * s); v.subVectors(x, B).divideScalar(h); const l = v.length(), most = 14 * s; if (l > most) v.multiplyScalar(most / l);
          A.copy(ch.d[i - 1]).applyQuaternion(QB); QB.premultiply(QW.setFromUnitVectors(A, D));
        }
      });
      for (const [a, b, i, l] of z.links) { const x = z.chains[a].p[i], y = z.chains[b].p[i], d = D.subVectors(y, x).length(), want = clamp(d, l * s * .72, l * s * 1.12); if (d > 1e-5 && want !== d) { D.multiplyScalar((d - want) / d * .4); x.add(D); y.sub(D); } } // the threads between the chains
    }
    // what the bones have to turn for this. They follow a little late, so nothing ever jerks
    const ease = jump ? 1 : 1 - exp(-dt * 13); for (const ch of z.chains) { QB.copy(JQ); for (let i = 0; i < z.n; i++) { D.subVectors(ch.p[i + 1], ch.p[i]).normalize(); A.copy(D).applyQuaternion(QW.copy(QB).invert()); const b = ch.bones[i]; QW.setFromUnitVectors(ch.d[i], A); QB.multiply(QW); b.quaternion.slerp(QW, ease); } }
    z.p0.copy(JP); z.q0.copy(JQ); z.fresh = false;
  }
}
// the tail: one calm wave from side to side, wider toward the tip. Always at the same pace, whatever he does. It is modelled curled to his left: line takes that out, so it swings as far to the right
function sway(z, t, pace = 2.1) {
  const c = z.chains[0]; z.line ||= c.d.map((d) => .92 * Math.atan2(d.x, -d.z)).map((a, i, l) => a - (l[i - 1] || 0));
  c.bones.forEach((o, i) => { const k = i / (c.bones.length - 1); o.quaternion.setFromEuler(E.set(0, z.line[i] + (.125 + .07 * k) * sin(t * pace - i * .2), 0)); });
}
