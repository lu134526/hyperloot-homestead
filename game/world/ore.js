// The vein of Etherite beside the mouth of the mine: eight crystals that are broken off one by one and grow back.
import * as THREE from 'three/webgpu';
import { Builder, glowColor, crystals } from '../engine/builder.js';
import { WAYS } from './stairs.js';
import { BACK } from './chores.js';
import { rng } from './layout.js';

const w = WAYS.mine, HIT = 1.8; // where along the wall it is
// along the wall, away from it, above the floor, size
const GROW = [[0, 0.2, 0.62, 1.25], [-0.2, 0.26, 0.4, 0.95], [0.2, 0.24, 0.42, 1.0], [0.04, 0.4, 0.26, 0.85], [-0.16, 0.1, 0.92, 0.85], [0.18, 0.08, 0.98, 0.95], [-0.26, 0.38, 0.14, 0.7], [0.26, 0.4, 0.14, 0.72]];

export function makeOre() {
  const group = new THREE.Group(), rock = new Builder(), at = (s, o, y) => { const [x, z] = w.place(s, o); return [x, y, z]; };
  for (const [s, o, y, r, c] of [[HIT, 0.02, 0.3, 0.42, '#5d5570'], [HIT - 0.22, 0.12, 0.12, 0.26, '#6b627e'], [HIT + 0.2, 0.12, 0.14, 0.28, '#544c68'], [HIT + 0.05, -0.02, 0.78, 0.32, '#665d78'], [HIT - 0.05, 0.28, 0.06, 0.2, '#7a7090']]) rock.rock('stone', c, r, at(s, o, w.y + y), { r: [s * 3, y * 5, o * 7] });
  group.add(rock.build('vein'));
  const gems = GROW.map(([s, o, y, k], i) => {
    const b = new Builder(), up = new THREE.ConeGeometry(0.085, 0.17, 4), low = new THREE.ConeGeometry(0.085, 0.13, 4);
    b.add(up, 'glow', glowColor('#aab6ff', 1.35), { p: [0, 0.09, 0] }); b.add(low, 'glow', glowColor('#5a62e0', 1.25), { p: [0, -0.07, 0], r: [Math.PI, 0, 0] }); b.box('glow', glowColor('#e6ebff', 1.6), [0.03, 0.03, 0.03], [0, 0.17, 0]); // a stone cut like a diamond
    const g = b.build(); g.position.set(...at(HIT + s, o, w.y + y)); g.rotation.set((i % 3 - 1) * 0.3, i * 1.3, (i % 2 ? 1 : -1) * 0.22); g.userData = { k: k * 1.15, g: 1, size: 1, y: g.position.y }; group.add(g); return g;
  });
  const more = [[2.12, 0.02, 1.15], [1.62, 0.02, 1.38], [1.95, 0.02, 1.55], [2.42, 0.02, 1.35], [2.25, 0.04, 0.6], [1.8, 0.02, 1.95], [2.7, 0.02, 1.7], [2.2, 0.02, 1.9], [1.45, 0.02, 1.75]].map(([s, o, y], i) => { const b = new Builder(); b.rock('stone', '#5d5570', 0.17, at(s, o - 0.06, w.y + y), { r: [i, i * 2, 0] }); crystals(b, at(s, o + 0.04, w.y + y), [((i * 5) % 3 - 1) * 0.35, 0.55, -1], ['#5a62e0', '#8f9cff', '#dfe5ff'], 3 + (i % 3), 0.24 + (i % 3) * 0.04, rng(500 + i)); const g = b.build(); g.visible = false; group.add(g); return g; }); // one more cluster for every level of the mine
  const spot = at(HIT, 0.3, w.y + 0.5), stand = w.place(HIT - 0.62, 0.42);
  return {
    group, gems, at: stand, face: Math.atan2(spot[0] - stand[0], spot[2] - stand[1]), x: spot[0], y: spot[1], z: spot[2], rate: 1, all: GROW.length,
    level(n) { more.forEach((g, i) => { g.visible = i < n; }); },
    left: () => gems.filter((g) => g.userData.g >= 1).length,
    wait: () => Math.min(...gems.map((g) => (1 - g.userData.g) * BACK.ore)), // seconds until the next one, before upgrades
    next: () => gems.find((g) => g.userData.g >= 1),
    take() { const g = this.next(); if (g) g.userData.g = 0; return g; },
    update(time, dt) {
      const grows = gems.find((g) => g.userData.g < 1); if (grows) grows.userData.g = Math.min(1, grows.userData.g + dt * this.rate / BACK.ore); // one after the other
      gems.forEach((g, i) => { const u = g.userData, want = u.g >= 1 ? 1 : u.g * 0.55; u.size += (want - u.size) * (1 - Math.exp(-dt * 8)); g.scale.setScalar(Math.max(0.001, u.k * u.size)); g.visible = u.size > 0.03; g.rotation.y = i * 1.3 + Math.sin(time * 0.7 + i) * 0.15; });
    },
  };
}
