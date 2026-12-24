// What there is to do round the cottage: fish in the pond, vegetables in the beds and two places to rest.
import * as THREE from 'three/webgpu';
import { Builder as Base } from '../engine/builder.js';
import { HOUSE, OAK, BEDS, WATER_Y, pondD, rng, lerp, clamp } from './layout.js';

class Builder extends Base { constructor() { super(); this.dry = true; } }
// seconds until something is back, before any upgrade. Slow on purpose: this is a game to leave open beside one's work
export const BACK = { grass: 900, fish: 420, crops: 1200, eggs: 360, ore: 140, honey: 300 }; // eggs: a hen's rest after a spell
// where to stand and which way to face; `float`: where the line meets the water
export const FISHING = [
  { at: [4.7, 2.5], face: -Math.PI / 2, float: [3.75, 2.55] },
  { at: [0.5, 2.9], face: Math.PI / 2, float: [1.4, 3.0] },
  { at: [2.3, 4.25], face: Math.PI, float: [2.15, 3.4] },
];
export const TENDING = BEDS.map((b, i) => ({ at: [b.x + (i === 2 ? 0.3 : 0), 3.12], face: 0 }));
export const BED = { at: [-2.65, -2.5], lie: [HOUSE.x - HOUSE.w / 2 + 0.64, HOUSE.floor + 0.58, HOUSE.z - HOUSE.d / 2 + 1.62] };
export const SWING = { at: [OAK.x - 0.6, OAK.z + 2.08], face: 0, seat: [OAK.x - 0.6, OAK.z + 1.42] }; // looks out over the pond
// kinds of vegetables in the order of the beds
export const VEG = [{ name: 'tomato', color: '#f0503c' }, { name: 'carrot', color: '#ff9a3c' }, { name: 'cabbage', color: '#9ade6a' }];

// what can be found: two colours, how many ordinary ones it counts for, and for the rare ones the chance that one turns up
export const FISH = [
  { id: 'sunset', name: 'Sunset Koi', a: '#ff8a3c', b: '#fff4e2', worth: 1 }, { id: 'snow', name: 'Snow Koi', a: '#fff4e2', b: '#e8483a', worth: 1 }, { id: 'ruby', name: 'Ruby Koi', a: '#e8483a', b: '#fff4e2', worth: 1 },
  { id: 'sky', name: 'Sky Koi', a: '#7fb8f0', b: '#e6f4ff', worth: 1 }, { id: 'honey', name: 'Honey Koi', a: '#ffd23c', b: '#fff0a0', worth: 2 },
  { id: 'shadow', name: 'Shadow Koi', a: '#3a2a5c', b: '#b48cff', worth: 4, chance: .04, rare: 'Rare', size: 1.15 }, { id: 'moon', name: 'Moon Koi', a: '#dfe6ff', b: '#8fe9ff', worth: 7, chance: .02, rare: 'Rare', size: 1.2 }, { id: 'dragon', name: 'Dragon Koi', a: '#c81e2c', b: '#ffc84a', worth: 20, chance: .006, rare: 'Legendary', size: 1.45 },
];
export const EGGS = [
  { id: 'egg', name: 'Cream Egg', a: '#fff3dc', worth: 1 }, { id: 'speckled', name: 'Speckled Egg', a: '#cfe6dc', b: '#7a5a48', worth: 2, chance: .08, rare: 'Uncommon' }, { id: 'golden', name: 'Golden Egg', a: '#ffc21f', worth: 8, chance: .03, rare: 'Rare' },
];
export const luck = (list, usual) => { let p = Math.random(); for (const k of list) if (k.chance && (p -= k.chance) < 0) return k; return usual; };
export function koi(a, b) {
  const g = new THREE.Group(), q = new Builder();
  q.ball('flat', a, 0.12, [0, 0, 0], { s: [0.62, 0.55, 1.5] }); q.ball('flat', b, 0.07, [0, 0.03, 0.05], { s: [0.75, 0.6, 1.1] });
  for (const s of [-1, 1]) { q.box('flat', b, [0.09, 0.015, 0.05], [s * 0.09, 0, 0.05], { r: [0, s * 0.5, 0] }); q.box('flat', '#221822', [0.02, 0.025, 0.025], [s * 0.055, 0.03, 0.13]); }
  g.add(q.build());
  const t = new Builder(); t.box('flat', b, [0.025, 0.12, 0.13], [0, 0, -0.06]); t.box('flat', b, [0.13, 0.02, 0.1], [0, 0, -0.08]);
  const tail = t.build(); tail.position.z = -0.16; g.add(tail); g.userData.tail = tail; return g;
}

export function makeChores(parent, cropMesh, crops) {
  const r = rng(41), rate = { grass: 1, fish: 1, crops: 1, eggs: 1 }; // upgrades raise these

  // ---------------------------------------------------------------- vegetables: one card each, whose size is its growth
  const data = cropMesh.geometry.attributes.iData, plants = [];
  for (let i = 0; i < crops.n; i++) { const x = crops.pos[i * 3], z = crops.pos[i * 3 + 2]; plants.push({ i, bed: BEDS.findIndex((b) => Math.abs(b.x - x) < b.w / 2), x, y: crops.pos[i * 3 + 1], z, size: crops.data[i * 4 + 1], g: 1, wet: false, seen: 1 }); }
  const show = (p) => { const s = p.g >= 1 ? 1 : 0.2 + 0.6 * Math.floor(p.g * 25) / 25; if (s === p.seen) return; p.seen = s; data.array[p.i * 4 + 1] = p.size * s; data.needsUpdate = true; };
  const ripe = (bed) => plants.filter((p) => p.bed === bed && p.g >= 1), dry = (bed) => plants.filter((p) => p.bed === bed && p.g < 1 && !p.wet);
  function harvest(bed, x, z) { let best = null, d = 9; for (const p of ripe(bed)) { const q = Math.hypot(p.x - x, p.z - z); if (q < d) { d = q; best = p; } } if (best) { best.g = 0; best.wet = false; show(best); } return best; }

  // ---------------------------------------------------------------- fish
  const water = () => { for (;;) { const x = lerp(1.0, 4.0, r()), z = lerp(1.2, 3.7, r()); if (pondD(x, z) < -0.3 && x < 3.95) return [x, z]; } };
  const fish = FISH.filter((k) => !k.chance).map((kind) => { const g = koi(kind.a, kind.b), [x, z] = water(); parent.add(g); return { g, kind, usual: kind, x, z, a: r() * 6, to: water(), wait: 0, state: 'swim', back: 0, k: 1, ph: r() * 6 }; });
  const swimming = () => fish.filter((f) => f.state === 'swim' && f.k > 0.9);

  // a fish that comes back may be somebody else this time
  function turn(f, kind) { if (kind === f.kind) return; parent.remove(f.g); f.g.traverse((m) => m.geometry?.dispose()); f.kind = kind; f.g = koi(kind.a, kind.b); parent.add(f.g); }

  return {
    turn, plants, fish, rate, ripe, dry, harvest, swimming,
    eat(p) { p.g = 0; p.wet = false; show(p); }, // by somebody with long ears
    water(bed) { for (const p of dry(bed)) p.wet = true; },
    // the nearest fish, or a rare one, takes an interest in the float
    lure(x, z) { const f = swimming().sort((a, b) => !!b.kind.rare - !!a.kind.rare || Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]; if (f) { f.state = 'lured'; f.to = [x, z]; } return f; },
    letGo(f) { if (f?.state === 'lured' || f?.state === 'hooked') { f.state = 'swim'; f.to = water(); f.g.rotation.set(0, f.a, 0); if (pondD(f.x, f.z) > -0.1) [f.x, f.z] = water(); } },
    take(f) { f.state = 'gone'; f.back = BACK.fish; f.g.visible = false; },
    update(time, dt) {
      for (const p of plants) if (p.g < 1) { p.g = Math.min(1, p.g + dt * rate.crops * (p.wet ? 1.5 : 1) / BACK.crops); show(p); }
      for (const f of fish) {
        if (f.state === 'gone') { f.back -= dt * rate.fish; if (f.back <= 0) { turn(f, luck(FISH, f.usual)); [f.x, f.z] = water(); f.to = water(); f.k = 0; f.state = 'swim'; f.g.visible = true; f.g.rotation.set(0, 0, 0); } continue; }
        if (f.state === 'hooked') continue; // whoever holds the rod moves it
        f.k = Math.min(1, f.k + dt); const dx = f.to[0] - f.x, dz = f.to[1] - f.z, d = Math.hypot(dx, dz), near = f.state === 'lured' ? 0.22 : 0.1;
        let v = 0;
        if (d > near && f.wait <= 0) { v = f.state === 'lured' ? 0.75 : 0.3; f.x += dx / d * Math.min(d, v * dt); f.z += dz / d * Math.min(d, v * dt); let t = (Math.atan2(dx, dz) - f.a) % (Math.PI * 2); if (t > Math.PI) t -= Math.PI * 2; if (t < -Math.PI) t += Math.PI * 2; f.a += t * (1 - Math.exp(-dt * 5)); }
        else if (f.state === 'swim') { if (f.wait > 0) f.wait -= dt; else { f.wait = r() * 2; f.to = water(); } } else f.wait = 0;
        f.ph += dt * (3 + v * 14); f.g.position.set(f.x, WATER_Y + 0.012 + Math.sin(time * 1.3 + f.ph * 0.1) * 0.008, f.z); f.g.rotation.set(0, f.a + Math.sin(f.ph) * 0.1, 0); f.g.userData.tail.rotation.y = Math.sin(f.ph - 1) * 0.55; f.g.scale.setScalar(clamp(f.k) * 1.15 * (f.kind.size || 1));
      }
    },
  };
}

// the blanket, pulled up over whoever is asleep
export function makeCover() {
  const b = new Builder(), [x, y, z] = BED.lie;
  b.ball('flat', '#2f6fa8', 0.5, [0, 0, 0], { s: [0.9, 0.5, 1.04], detail: 2 }); b.ball('flat', '#e0a13a', 0.5, [0, 0.0, -0.1], { s: [0.905, 0.505, 0.92], detail: 2 }); b.ball('flat', '#2f6fa8', 0.5, [0, 0.0, 0.02], { s: [0.912, 0.512, 0.94], detail: 2 });
  const g = b.build('cover'); g.position.set(x, y + 0.02, z - 0.38); g.visible = false; return g;
}
