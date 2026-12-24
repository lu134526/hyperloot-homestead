// Everything that moves: the keeper in his boat, gulls, a crab, and the whale.
import * as THREE from 'three/webgpu';
import { S, SEA, BAY, HUT, height, lerp, smooth } from './layout.js';
import { LAMP } from './shore.js';
import { C } from './style.js';

const PI = Math.PI, blink = (t, gap, off) => ((t + off) % gap < 0.13 ? 0.12 : 1);
const hang = (child, parent, x = 0, y = 0, z = 0) => { child.position.set(x, y, z); parent.add(child); return child; };

export function makeFolk(all, make, stage) {
  const { sparks, look: { U } } = stage;
  // every part that moves by itself is a mesh of its own from make(), hung into the part it belongs to
  const boat = hang(new THREE.Group(), all), keeper = hang(new THREE.Group(), boat, 0, 0.2, -0.1);
  boat.add(make((b) => {
    b.lathe('wood', C.wood3, [[0.001, -0.1], [0.3, -0.06], [0.5, 0.2], [0.52, 0.3], [0.44, 0.3], [0.34, 0.08], [0.001, 0.04]], { s: [0.95, 1, 1.75], steps: 0, seg: 32 }); b.add(new THREE.TorusGeometry(0.49, 0.045, 8, 36), 'wood', C.red, { p: [0, 0.3, 0], r: [PI / 2, 0, 0], s: [0.95, 1.75, 1] });
    b.box('wood', C.wood, [0.84, 0.07, 0.24], [0, 0.18, -0.12]); b.limb('wood', C.wood2, [0, 0.2, 0.74], [0, 0.75, 0.8], 0.03); b.ball('glow', '#ffe6a0', 0.09, [0, 0.74, 0.88]); b.halo(C.gold, 0.8, [0, 0.74, 0.88]);
  }));
  keeper.add(make((b) => { b.lathe('cloth', C.coat, [[0.001, 0], [0.27, 0], [0.25, 0.2], [0.17, 0.42], [0.001, 0.46]], { seg: 24 }); for (const y of [0.14, 0.27]) b.ball('wood', C.wood2, 0.025, [0, y, 0.25 - y * 0.12], { ink: 0 }); }));
  const head = hang(make((b) => { b.ball('skin', C.skin, 0.23, [0, 0.15, 0]); b.ball('hair', '#f5efe8', 0.19, [0, 0.05, 0.07], { s: [1.15, 0.85, 0.9] }); b.ball('skin', '#e8967a', 0.045, [0, 0.15, 0.24], { ink: 0.4 }); b.lathe('cloth', C.coat, [[0.001, 0.2], [0.36, 0.2], [0.37, 0.23], [0.24, 0.27], [0.22, 0.4], [0.001, 0.46]], { seg: 24 }); }), keeper, 0, 0.42, 0);
  const eyes = hang(make((b) => { for (const s of [-1, 1]) b.ball('dark', C.dark, 0.034, [s * 0.085, 0, 0], { s: [1, 1.4, 0.6], ink: 0 }); }, false), head, 0, 0.18, 0.212);
  const oars = [-1, 1].map((s) => hang(make((b) => { b.limb('cloth', C.coat, [-s * 0.3, 0.1, -0.05], [-s * 0.12, 0.04, 0.1], 0.07, 0.06); b.limb('wood', C.wood3, [-s * 0.1, 0.04, 0.1], [s * 0.85, -0.2, 0.1], 0.028); b.box('wood', C.red, [0.32, 0.04, 0.16], [s * 0.95, -0.23, 0.1], { r: [0, 0, -s * 0.25] }); }), boat, s * 0.46, 0.36, 0.02));

  const whale = hang(new THREE.Group(), all, BAY.x, -3, BAY.z);
  whale.add(make((b) => {
    b.ball('whale', C.whale, 0.95, [0, 0, 0.1], { s: [1, 0.82, 1.35] }); b.ball('whale', C.belly, 0.9, [0, -0.17, 0.22], { s: [0.96, 0.72, 1.34], ink: 0 }); b.limb('whale', C.whale, [0, 0.05, -0.9], [0, 0.25, -1.55], 0.5, 0.2); b.ball('dark', C.dark, 0.1, [0, 0.77, 0.25], { s: [1.2, 0.3, 1], ink: 0 });
    for (const s of [-1, 1]) { b.ball('whale', C.whale, 0.4, [s * 0.95, -0.2, 0.2], { s: [1, 0.22, 0.6], r: [0, s * 0.3, -s * 0.4] }); b.ball('blush', '#ff9a90', 0.12, [s * 0.68, -0.02, 1.0], { s: [0.5, 0.6, 1], ink: 0 }); }
  }));
  const tail = hang(make((b) => { for (const s of [-1, 1]) b.ball('whale', C.whale, 0.42, [s * 0.36, 0.12, -0.2], { s: [1.05, 0.2, 0.62], r: [0, s * 0.5, s * 0.25] }); }), whale, 0, 0.25, -1.5);
  const lids = hang(make((b) => { for (const s of [-1, 1]) { b.ball('dark', C.dark, 0.095, [s * 0.74, 0, 0], { s: [0.6, 1.2, 1], ink: 0 }); b.ball('glow', '#fff', 0.032, [s * 0.79, 0.04, 0.03]); } }, false), whale, 0, 0.12, 0.92);

  const gulls = Array.from({ length: 6 }, (_, i) => {
    const g = hang(new THREE.Group(), all); g.add(make((b) => { b.ball('bird', '#ffffff', 0.15, [0, 0, 0], { s: [0.8, 0.8, 1.5] }); b.ball('bird', '#ffffff', 0.095, [0, 0.07, 0.2]); b.add(new THREE.ConeGeometry(0.03, 0.09, 6), 'bird', C.ember, { p: [0, 0.06, 0.32], r: [PI / 2, 0, 0] }); }));
    const wings = [-1, 1].map((s) => hang(make((b) => { b.ball('bird', '#f4f6fb', 0.2, [s * 0.2, 0, 0], { s: [1.2, 0.14, 0.62] }); b.ball('bird', C.iron, 0.09, [s * 0.42, 0, -0.03], { s: [1.1, 0.2, 0.7], ink: 0.5 }); }), g, s * 0.06, 0.04, 0)); return { g, wings, i };
  });
  const crab = hang(new THREE.Group(), all); crab.add(make((b) => { b.ball('crab', C.crab, 0.2, [0, 0.16, 0], { s: [1.25, 0.75, 0.9] }); for (const s of [-1, 1]) { b.limb('crab', C.crab, [s * 0.07, 0.26, 0.1], [s * 0.08, 0.38, 0.12], 0.018); b.ball('dark', C.dark, 0.04, [s * 0.08, 0.4, 0.13], { ink: 0 }); for (let i = 0; i < 3; i++) b.limb('crab', C.crab, [s * 0.2, 0.14, -0.08 + i * 0.08], [s * 0.36, 0.0, -0.14 + i * 0.13], 0.024, 0.014); } }));
  const claws = [-1, 1].map((s) => hang(make((b) => { b.limb('crab', C.crab, [0, 0, 0], [s * 0.1, 0.1, 0.1], 0.03); b.ball('crab', '#ff8562', 0.09, [s * 0.12, 0.17, 0.12], { s: [0.9, 1.1, 0.7] }); }), crab, s * 0.2, 0.18, 0.08));

  const lamp = (i, x, y, z, c, reach, k) => { const l = U.lamps[i]; l.at.value.set(x, y, z); l.color.value.set(c); l.reach.value = reach; l.power.value = k; };
  // the big event is one clock, e: it runs from 0 to its end and is never set back in between; -1 is rest
  let e = -1, clock = 0, next = 8, tick = 0, blew = false, dived = false;
  const begin = () => { if (e < 0) { e = 0; blew = dived = false; } };

  function update(time, dt, age, bob) { // bob: how high the block floats just now; sparks live in the world, not on the block
    clock += dt; tick += dt; const beat = tick > 0.09, on = smooth(2, 3.2, age); if (beat) tick = 0; all.visible = age > 1.4;
    if (e < 0 && clock > next && age > 6) begin(); if (e >= 0) e += dt; if (e > 9) { e = -1; next = clock + 20; }
    const up = e < 0 ? 0 : smooth(0.9, 2.3, e) * (1 - smooth(6.0, 7.4, e)), dive = e < 0 ? 0 : smooth(5.4, 6.6, e), wave = e < 0 ? 0 : smooth(0.6, 2, e) * (1 - smooth(6.5, 9, e)), blow = e > 2.5 && e < 4.7;

    { // the boat goes round, the whale rocks it
      const a = time * 0.16, r = 2.35, x = BAY.x + Math.cos(a) * r, z = BAY.z + Math.sin(a) * r * 0.92, row = time * 1.7;
      boat.position.set(x, SEA + 0.04 + Math.sin(time * 1.6) * 0.03 + wave * Math.sin(time * 4.2) * 0.12, z); boat.rotation.set(Math.sin(time * 1.3) * 0.04 + wave * Math.sin(time * 4.2 + 1) * 0.16, -a, Math.sin(time * 1.9) * 0.05 + wave * Math.sin(time * 3.7) * 0.2);
      oars.forEach((o, i) => { const s = i ? 1 : -1; o.rotation.set(0, s * Math.sin(row) * 0.42 * (1 - up), s * (Math.max(0, Math.cos(row)) * 0.3 * (1 - up) + up * 0.5)); });
      keeper.rotation.x = Math.sin(row) * 0.13 * (1 - up); head.rotation.set(-up * 0.25, up * (1.4 + Math.sin(time * 3) * 0.1), Math.sin(time * 1.1) * 0.06); eyes.scale.y = blink(time, 3.6, 0) * (1 + up * 0.35);
      if (beat && age > 3 && Math.random() < 0.3) sparks.emit({ at: [x, SEA + 0.05 + bob, z], n: 1, shape: 'dot', color: C.foam, ring: 0.5, out: 0.3, up: 0.3, fall: 1, life: 0.7, size: 0.08 });
    }

    whale.visible = e >= 0; whale.position.y = lerp(-2.0, 0.28, up) + Math.sin(time * 1.7) * 0.05 * up; whale.rotation.set(-0.12 * up + dive * 0.7, 0.9 + Math.sin(time * 0.5) * 0.1, Math.sin(time * 1.3) * 0.05); tail.rotation.x = Math.sin(time * 2.6) * 0.3 - dive * 0.7; lids.scale.y = blow ? 0.18 : blink(time, 2.9, 1);
    if (e > 0.1 && e < 1.6 && beat) sparks.emit({ at: [BAY.x, SEA + 0.05 + bob, BAY.z], n: 4, shape: 'dot', color: [C.foam, C.water2], ring: 1.0, out: 0.2, up: 0.9, fall: 2.2, life: 0.8, size: 0.1 });
    if (blow) {
      const p = whale.localToWorld(new THREE.Vector3(0, 0.85, 0.25)); if (!blew) { blew = true; sparks.ping([p.x, p.y, p.z], '#ffffff', 1.6, 0.4); }
      if (beat) { sparks.emit({ at: [p.x, p.y, p.z], n: 9, shape: 'dot', color: [C.foam, C.water2, C.pearl], out: 0.9, up: 4.4, fall: 5.2, drag: 0.3, life: 1.6, size: 0.15 }); sparks.emit({ at: [p.x, p.y + 1.3, p.z], n: 2, shape: 'puff', color: [C.foam, '#d9f6ff'], out: 1.0, up: 0.8, fall: 1.4, life: 1.2, size: 0.2 }); }
    }
    if (e > 6.5 && !dived) { dived = true; sparks.emit({ at: [BAY.x, SEA + 0.1 + bob, BAY.z], n: 40, shape: 'dot', color: [C.foam, C.water2], ring: 0.9, out: 2.4, up: 3.4, fall: 5.5, life: 1.3, size: 0.17 }); }

    gulls.forEach((o) => { const a = time * (0.3 + (o.i % 3) * 0.04) + o.i * 1.05, r = 2.4 + (o.i % 3) * 0.75, f = Math.sin(time * 8 + o.i * 2) * (Math.sin(time * 0.7 + o.i) > -0.2 ? 0.55 : 0.1); o.g.position.set(LAMP.x * 0.55 + Math.cos(a) * r, LAMP.y - 0.6 + (o.i % 4) * 0.45 + Math.sin(time * 0.9 + o.i) * 0.3 + up * 1.2, LAMP.z * 0.55 + Math.sin(a) * r); o.g.rotation.set(0, -a, -0.22); o.wings[0].rotation.z = -f; o.wings[1].rotation.z = f; });
    { const x = -4.2 + Math.sin(time * 0.42) * 1.3, z = 3.6; crab.position.set(x, height(x, z) + Math.abs(Math.sin(time * 9)) * 0.03, z); crab.rotation.set(0, 0.5, Math.sin(time * 9) * 0.05); claws.forEach((c, i) => { c.rotation.z = (i ? -1 : 1) * (0.2 + up * 0.7 + Math.sin(time * (2.2 + up * 0.01) + i) * 0.25); }); }
    if (beat && age > 3 && Math.random() < 0.35) sparks.emit({ at: [HUT.x + 0.5, height(HUT.x, HUT.z) + 2.4 + bob, HUT.z - 0.4], shape: 'puff', color: ['#fff', '#e6e0ee'], out: 0.08, up: 0.5, wind: 0.4, life: 2.4, size: 0.12, grow: 0.12, power: 0.5 });

    // at most six lamps, in rings of light
    lamp(0, LAMP.x, LAMP.y, LAMP.z, C.gold, 5.5, 0.8 * on); lamp(1, 0.4, -2.4, S - 0.2, '#8fd8ff', 4.4, 0.8 * on); lamp(2, S - 0.3, -2.2, 1.2, C.ember, 3.6, 0.9 * on); lamp(3, -1.0, -2.6, -S + 0.3, '#a8b8ff', 4.0, 0.9 * on); lamp(4, -S + 0.2, -2.1, 0, C.pearl, 3.4, 0.9 * on); lamp(5, HUT.x + 0.6, 1.2, HUT.z + 1.4, C.ember, 2.8, 0.6 * on);
  }
  return { update, begin };
}
