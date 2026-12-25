// The home of Kilativ: a small timbered house on a deck of its own, where the ledge of the mine ends. He goes in for a nap.
import * as THREE from 'three/webgpu';
import { Builder, glowColor, lantern } from '../engine/builder.js';
import { WAYS } from './stairs.js';

const w = WAYS.mine, PI = Math.PI, C = 4.4, H = 1.18, W = 0.66, F = 0.82, TOP = 0.72; // C: where along the wall;  height of the walls, half width, front wall, height of the gable
const ROOF = ['#54406a', '#614a7a', '#493760'], DX = -0.14; // DX: the middle of the door
export const NOOK = { porch: w.place(C + DX, 1.22), bed: w.place(C + DX, 0.42), way: [w.place(3.22, 0.62), w.place(3.62, 1.2)], from: 2.9 }; // from: where along the wall his own part begins

export function makeCabin() {
  const group = new THREE.Group(), b = new Builder(), [x0, z0] = w.place(C, 0); group.position.set(x0, w.y, z0); group.rotation.y = PI; // x along the wall, z out of it
  // the deck and what holds it up
  for (let i = 0; i < 5; i++) b.box('wood', ['#c48a5a', '#b57c50', '#a8714a'][i % 3], [0.36, 0.12, 1.66], [-0.86 + i * 0.4, -0.06, 0.74], { r: [0, 0, i === 2 ? 0.02 : 0] });
  for (const x of [-0.7, 0.72]) { b.limb('wood', '#7a4a36', [x, -0.14, 1.4], [x, -0.95, 0], 0.06, 0.06, { seg: 5 }); b.limb('wood', '#7a4a36', [x, -0.14, 0.75], [x, -0.6, 0], 0.045, 0.045, { seg: 5 }); }
  // walls: stones below, plaster between dark timber above
  b.box('stone', '#8d86a2', [W * 2 + 0.08, 0.2, F + 0.14], [0, 0.1, F / 2 - 0.03]);
  [-0.62, -0.5, 0.44, 0.63].forEach((x, i) => b.rock('stone', i % 2 ? '#9a93ae' : '#7d7694', 0.11, [x, 0.09, F + 0.03], { r: [i, i * 2, 0], s: [1.2, 0.8, 0.7] }));
  b.box('flat', '#ecd9b4', [W * 2, H - 0.16, F], [0, 0.18 + (H - 0.16) / 2, F / 2]);
  const gable = new THREE.Shape(); gable.moveTo(-W, 0); gable.lineTo(W, 0); gable.lineTo(0, TOP); gable.lineTo(-W, 0); b.add(new THREE.ExtrudeGeometry(gable, { depth: F, bevelEnabled: false }), 'flat', '#ecd9b4', { p: [0, H, 0] });
  const T = '#6d4433', f = F + 0.015; for (const e of [-1, 1]) { b.box('wood', T, [0.1, H, 0.1], [e * (W - 0.02), H / 2 + 0.06, F - 0.02]); b.limb('wood', T, [e * 0.6, H + 0.06, f], [e * 0.1, H + TOP - 0.1, f], 0.04, 0.04, { seg: 4 }); }
  b.box('wood', T, [W * 2 + 0.12, 0.09, 0.1], [0, H + 0.02, F]); b.box('wood', T, [0.08, 0.34, 0.06], [0, H + 0.42, F]);
  // the roof: rows of shingles, some moss
  const slope = Math.atan2(TOP, W), len = Math.hypot(TOP, W) + 0.2;
  for (const e of [-1, 1]) for (let i = 0; i < 5; i++) { const k = (i + 0.5) / 5 * len; b.box('wood', ROOF[(i + (e > 0 ? 1 : 0)) % 3], [len / 5 + 0.05, 0.07, F + 0.34], [e * Math.cos(slope) * k, H + TOP + 0.05 - Math.sin(slope) * k, F / 2 + 0.06], { r: [0, 0, -e * (slope - 0.1)] }); }
  b.limb('wood', '#7a4a36', [0, H + TOP + 0.09, -0.04], [0, H + TOP + 0.09, F + 0.27], 0.055, 0.055, { seg: 6 });
  for (const [x, z, k] of [[-0.34, 0.72, 0.14], [0.44, 0.75, 0.13], [0.2, 0.2, 0.14]]) b.ball('flat', '#6bad48', k, [x, H + TOP + 0.08 - Math.abs(x) * TOP / W, z], { s: [1.1, 0.45, 1.1], r: [0, 0, -Math.sign(x) * slope] });
  b.box('stone', '#8d86a2', [0.2, 0.66, 0.2], [-0.4, 1.8, 0.28]); b.box('stone', '#a49dba', [0.26, 0.07, 0.26], [-0.4, 2.15, 0.28]);
  // the round-topped door: a frame, the dark behind it, a mat
  const DW = 0.27, DY = 0.8; for (const e of [-1, 1]) b.box('stone', '#a49dba', [0.09, DY, 0.1], [DX + e * (DW + 0.03), DY / 2 + 0.02, F + 0.02]);
  for (let i = 0; i < 6; i++) { const p = (k) => [DX - Math.cos(k * PI / 6) * (DW + 0.03), DY + Math.sin(k * PI / 6) * (DW + 0.03), F + 0.02]; b.limb('stone', i % 2 ? '#a49dba' : '#8d86a2', p(i), p(i + 1), 0.055, 0.055, { seg: 6 }); }
  const hole = new THREE.Shape(); hole.moveTo(-DW, 0); hole.lineTo(DW, 0); hole.lineTo(DW, DY); hole.absarc(0, DY, DW, 0, PI, false); hole.lineTo(-DW, 0); b.add(new THREE.ExtrudeGeometry(hole, { depth: 0.01, bevelEnabled: false }), 'flat', '#3a2630', { p: [DX, 0.02, F + 0.004] });
  b.box('flat', '#c8574a', [0.5, 0.025, 0.28], [DX, 0.012, F + 0.26]);
  // a window with a flower box, a carrot over the door, firewood, lanterns and a rope at the edge
  const wx = 0.38, wy = 0.78; b.box('wood', T, [0.36, 0.38, 0.05], [wx, wy, F + 0.01]); b.box('wood', '#8a5a40', [0.4, 0.1, 0.13], [wx, wy - 0.24, F + 0.08]);
  for (let i = 0; i < 5; i++) { b.ball('flat', '#5f9f45', 0.05, [wx - 0.15 + i * 0.075, wy - 0.17, F + 0.09]); b.ball('flat', ['#ff8fb0', '#ffd05a', '#ffffff'][i % 3], 0.035, [wx - 0.15 + i * 0.075, wy - 0.115, F + 0.11]); }
  b.add(new THREE.ConeGeometry(0.055, 0.24, 8), 'flat', '#f58a3c', { p: [0.04, H + 0.2, F + 0.07], r: [0, 0, -PI / 2 - 0.2] }); for (const a of [-1, 0, 1]) b.limb('flat', '#6bad48', [-0.07, H + 0.22, F + 0.07], [-0.17, H + 0.24 + a * 0.05, F + 0.07], 0.016, 0.01, { seg: 4 });
  for (const [x, y, c] of [[0.42, 0.06, 0], [0.54, 0.06, 1], [0.66, 0.06, 0], [0.48, 0.16, 1], [0.6, 0.16, 0]]) b.cyl('wood', c ? '#a8714a' : '#96613f', 0.06, 0.06, 0.34, [x, y, F + 0.24], { r: [PI / 2, 0, 0], seg: 8 });
  b.limb('wood', '#7a4a36', [-0.98, -0.1, 1.48], [-0.98, 0.5, 1.48], 0.05, 0.042, { seg: 6 }); lantern(b, [-0.98, 0.62, 1.48], 0.8);
  for (const x of [0.3, 0.86]) b.limb('wood', '#7a4a36', [x, -0.1, 1.48], [x, 0.5, 1.48], 0.05, 0.042, { seg: 6 }); for (const z of [[0.3, 1.48], [0.86, 0]]) b.limb('flat', '#e0c08a', [0.86, 0.42, 1.48], [z[0], 0.42, z[1]], 0.018, 0.018, { seg: 4 });
  group.add(b.build('cabin'));

  const part = (make) => { const q = new Builder(); make(q); const m = q.build(); group.add(m); return m; };
  const panes = (c, mat) => part((q) => { for (const dx of [-0.075, 0.075]) for (const dy of [-0.08, 0.08]) q.box(mat, c, [0.125, 0.135, 0.02], [wx + dx, wy + dy, F + 0.035]); });
  const lit = panes(glowColor('#ffd27a', 1.35), 'glow'), dark = panes('#3d4468', 'flat');
  const door = part((q) => { q.add(new THREE.ExtrudeGeometry(hole, { depth: 0.04, bevelEnabled: false }), 'wood', '#3f8f5a', { p: [DW, 0.02, 0] }); for (const y of [0.25, 0.7]) q.box('flat', '#4e4860', [0.3, 0.035, 0.015], [0.17, y, 0.045]); q.ball('flat', '#ffcf5a', 0.03, [DW * 2 - 0.08, 0.5, 0.06]); }); door.position.set(DX - DW, 0, F + 0.02);
  const puffs = ['#c6bfd6', '#d8d2e4', '#c6bfd6', '#d8d2e4'].map((c) => part((q) => q.ball('flat', c, 0.1, [0, 0, 0])));
  let swing = 0, warm = 0;
  return {
    group, open: false, asleep: false, chimney: [x0 + 0.4, w.y + 2.3, z0 - 0.28],
    update(time, dt) {
      swing += ((this.open ? 1 : 0) - swing) * (1 - Math.exp(-dt * 9)); door.rotation.y = -1.75 * swing; lit.visible = !this.asleep; dark.visible = this.asleep; warm += ((this.asleep ? 1 : 0) - warm) * (1 - Math.exp(-dt * 0.8));
      puffs.forEach((p, i) => { const k = (time * 0.22 + i / 4) % 1; p.visible = warm > 0.05; p.position.set(-0.4 + Math.sin(time * 0.8 + i * 2) * 0.05 * k + k * 0.16, 2.2 + k * 0.75, 0.28 + k * 0.1); p.scale.setScalar(Math.max(0.001, Math.sin(k * PI) * (0.5 + k * 0.7) * warm)); });
    },
  };
}
