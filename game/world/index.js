// The homestead: the Cottage Garden block with a house to live in, plus where one can walk and what can be cut.
import * as THREE from 'three/webgpu';
import { Leaves, Sprites, grass } from '../engine/foliage.js';
import { groundTexture, spriteTexture, RAMPS } from './textures.js';
import { buildCube } from './cube.js';
import { buildHouse } from './house.js';
import { buildOak, buildSwing, buildGarden, planting } from './garden.js';
import { makeWater } from './water.js';
import { makeParticles } from './particles.js';
import { makeCritters } from './critters.js';
import { makeRoute } from './path.js';
import { makeSky } from './sky.js';
import { withStairs, wayAt, wayY, sideHit } from './stairs.js';
import { makeBunny } from './bunny.js';
import { makeCat } from './cat.js';
import { makeBuddies } from './buddies.js';
import { makeGuest } from './guest.js';
import { makeDecor } from './decor.js';
import { makeFeast } from './feast.js';
import { makeOre } from './ore.js';
import { makeDwarf } from './dwarf.js';
import { makeHive } from './hive.js';
import { U } from '../engine/shared.js';
import { makeChores, makeCover, BACK } from './chores.js';
import { HOUSE, hillY, OAK, BEDS, S, H, E, POOL_Y, BURROW_Y, GEODE_Y, MINE_Y, height, pondD, pathD, pathX, houseD, bedD, smooth, clamp } from './layout.js';

const CLEAR = 0.16, FRINGE = 0.6; // bare ground round things from the shop, and how far the grass takes to reach its full height
export const R = 0.27; // how much room the hero needs
const hx = HOUSE.x, hz = HOUSE.z, X = HOUSE.w / 2, Z = HOUSE.d / 2, DOOR = hx + HOUSE.door, FRONT = hz + Z;
const spread = (v) => (Math.abs(v) > 3.9 ? v + Math.sign(v) * 0.68 : v);
const bridge = (x, z) => Math.abs(x - 4.7) < 0.3 && Math.abs(z - 2.5) < 0.95;
export const indoors = (x, z) => Math.abs(x - hx) < X && Math.abs(z - hz) < Z;

// obstacles: boxes [x, z, half width, half depth] and circles [x, z, radius]
const boxes = [
  [hx, hz - Z + 0.07, X, 0.07], [hx - X + 0.07, hz, 0.07, Z], [hx + X - 0.07, hz, 0.07, Z],
  [(hx - X + DOOR - HOUSE.doorW / 2) / 2, FRONT - 0.07, (DOOR - HOUSE.doorW / 2 - hx + X) / 2, 0.07],
  [(hx + X + DOOR + HOUSE.doorW / 2) / 2, FRONT - 0.07, (hx + X - DOOR - HOUSE.doorW / 2) / 2, 0.07],
  [hx - X + 0.63, hz - Z + 0.96, 0.4, 0.8], [hx, hz - Z + 0.3, 0.45, 0.1], [hx + X - 0.42, hz - 0.85, 0.25, 0.5], [hx - 1.75, hz + 1.32, 0.3, 0.2], // bed, books, fire, chest
  [hx + 3.0, hz - 0.8, 0.22, 0.62], [hx + X + 0.14, hz, 0.14, Z - 0.2], [hx - X - 0.08, hz, 0.08, Z - 0.2], [hx, hz - Z - 0.08, X - 0.2, 0.08], // firewood, and the foot of the hill
  ...BEDS.map((b) => [b.x, b.z, b.w / 2, b.d / 2]), [-0.52, 4.2, 0.1, 0.55], [0.38, -4.95, 0.6, 0.2], [1.9, 0.42, 0.45, 0.1],
];
const rounds = [
  [hx + 1.2, hz + 0.85, 0.36], [hx + 3.0, hz + 0.7, 0.21], [hx - 1.72, FRONT + 0.4, 0.2], [hx + 0.95, FRONT + 0.32, 0.16], [hx + 1.45, FRONT + 0.26, 0.12], [hx + 2.0, FRONT + 0.12, 0.2], // barrel, chair, pots, the end of the hill
  [OAK.x, OAK.z, 0.42], [OAK.x - 0.6, OAK.z + 1.42, 0.3], [0.75, 1.75, 0.05], [1.25, E - 0.3, 0.15], [1.35, -2, 0.25], [4.95, -0.75, 0.32], [5.25, -0.3, 0.2], [1.1, -3.75, 0.22], [-1.7, 3.05, 0.1],
  [S - 0.28, 3.18, 0.3], [S - 0.3, 1.82, 0.3], [0.95, 1.35, 0.2],
  ...[[-4.75, 0.02, 0.24], [4.5, 0.75, 0.36], [4.45, 4.35, 0.42], [3.75, 4.5, 0.32], [4.35, -4.4, 0.46], [1.7, -4.4, 0.5], [2.5, -4.55, 0.38], [-0.75, -4.4, 0.42], [-4.35, 2.15, 0.3], [4.6, -1.55, 0.36]].map(([x, z, s]) => [spread(x), spread(z), s * 0.75]),
];
let extra = []; // what the player has put up: circles [x, z, radius]
export function free(x, z, r = R) {
  if ((Math.abs(x) > E - 0.24 || Math.abs(z) > E - 0.24) && wayAt(x, z, r * 0.5)) return true; // the steps outside of the rim
  if (Math.abs(x) > E - 0.24 || Math.abs(z) > E - 0.24) return false;
  if (!bridge(x, z) && pondD(x, z) < r * 0.7) return false;
  for (const [a, b, w, d] of boxes) { const p = Math.max(Math.abs(x - a) - w, 0), q = Math.max(Math.abs(z - b) - d, 0); if (p * p + q * q < r * r) return false; }
  for (const [a, b, q] of rounds) if (Math.hypot(x - a, z - b) < q + r) return false;
  for (const [a, b, q] of extra) if (Math.hypot(x - a, z - b) < q + r) return false;
  return true;
}
export function floorAt(x, z) {
  { const w = wayAt(x, z); if (w) return wayY(w, x, z); }
  if (indoors(x, z)) return HOUSE.floor + 0.02;
  if (Math.abs(x - DOOR) < 0.85 && z < FRONT + 0.9) return z < FRONT + 0.49 ? 0.17 : 0.09;
  if (Math.abs(x - 4.7) < 0.4 && Math.abs(z - 2.5) < 0.8) { const t = (z - 2.5) / 1.42; return 0.24 - t * t * 0.42; }
  return height(x, z);
}

export const route = withStairs(makeRoute({ free, S, start: [DOOR + 0.1, FRONT + 1.6] }));
export { wayAt, sideHit };

// places worth a visit: [x, z, direction to face]
export const PLACES = [
  [hx - 0.35, hz + 0.25, 0], [hx - 0.1, hz - 0.95, Math.PI], [hx + 1.1, hz - 0.65, Math.PI / 2], [hx - 1.0, hz + 0.3, -Math.PI / 2], // rug, books, fire, bed
  [4.7, 2.5, Math.PI / 2], [1.1, 0.95, 0.8], [-2.2, 3.1, -0.4], [pathX(4.6), 4.6, 0], [OAK.x - 1.0, OAK.z + 0.4, 2], [3.6, 0.4, 0.3], [-3.2, 2.4, -2.6], [1.7, -0.75, 0.6], [4.4, 4.0, -2.2], [2.0, -1.0, 1.2], [3.9, -1.2, -0.6], [-4.4, 3.0, 0.6],
];

export function createWorld(art) {
  U.roof.value.set(hx, hz, X + 0.02, Z + 0.02);
  const root = new THREE.Group(), sky = makeSky(), leaves = new Leaves(RAMPS), sheet = spriteTexture(), sprites = new Sprites(sheet), crops = new Sprites(sheet), ground = groundTexture();
  const cube = buildCube(ground, leaves, sprites), home = buildHouse(sheet, art), oak = buildOak(leaves), garden = buildGarden(leaves, sprites, crops);
  const swing = buildSwing(), water = makeWater(), air = makeParticles(), critters = new THREE.Group();
  planting(leaves, sprites); oak.add(swing);
  const flowers = sprites.build(), bloom = flowers.geometry.attributes.iData, at = flowers.geometry.attributes.iPos.array, size = bloom.array.slice(); // (planting has filled `sprites` by now)
  const bare = (x, z) => pondD(x, z) < 0.24 || pathD(x, z) < 0.12 || houseD(x, z) < 0.12 || hillY(x, z) > 0.2 || bedD(x, z) < 0.08 || Math.hypot(x - OAK.x, z - OAK.z) < 0.4;
  const lawn = grass({ ground, height, bare });
  const beds = crops.build(), pond = new THREE.Group(), cover = makeCover(), ore = makeOre(), chores = makeChores(pond, beds, crops);
  root.add(cube, home.house, oak, garden, water, critters, pond, cover, lawn, leaves.build(), flowers, beds, air, sky.group, ore.group);
  const animate = makeCritters(critters, { route, free, floorAt, indoors, nest: (x, z) => flatten(x, z, 0.34) });
  const bunny = makeBunny({ parent: critters, route, free, floorAt, indoors, chores });
  const tom = makeCat({ parent: critters, route, free, floorAt, indoors, hens: animate.hens, bunny }); animate.cat = tom.cat; const buddies = makeBuddies({ hens: animate.flock, tom, bunny, route, floorAt, free });
  const guest = makeGuest({ parent: critters, route, free, floorAt, indoors, hens: animate.hens });
  const dwarf = makeDwarf({ route, free, floorAt, indoors, swing, hens: animate.hens }); root.add(dwarf.group);
  const hive = makeHive(); root.add(hive.group);
  let ridden = 0, swingT = 0, laying = 0; const sway = Object.assign(swing.userData.sway, { at: 0, wide: 0.2, push: 0, wild: false }); // push: how much somebody helps
  function show(age) { if (laying !== animate.eggs.length) { laying = animate.eggs.length; prune(standing); } // the lawn gives way to these
    let i = 0; const to = U.seen.array, put = (x, z, r, h) => { if (i < 12) to[i++].set(x, z, r, h); }; if (age > 2.2) { for (const e of animate.eggs) put(e.x, e.z, 0.17, 0.015); if (bunny.out()) put(bunny.x, bunny.z, 0.2, 0.045); if (tom.shown && !tom.high && tom.y < 0.3) put(tom.x, tom.z, 0.24, 0.05); for (const h of animate.flock) put(h.x, h.z, 0.21 * h.k, 0.06 * h.k); } while (i < 12) to[i++].set(999, 999, 0, 0);
  }

  // mowing: every tuft keeps its own height and grows back; `back` counts the seconds down
  const { pos, cut, n } = lawn.userData, back = new Float32Array(n), lim = new Float32Array(n).fill(1); let growing = 0, snap = null; // lim: how high it may grow. Around things that stand there it is kept short, so that nothing hides them
  const height4 = (list, x, z) => { let l = 1; for (const [a, b, q] of list) { const d = Math.hypot(a - x, b - z) - q; if (d < CLEAR + FRINGE) l = Math.min(l, d < CLEAR ? 0 : 0.2 + 0.8 * (d - CLEAR) / FRINGE); } return l; };
  const prune = (some) => { const list = [...some, ...animate.eggs.map((e) => [e.x, e.z, 0])]; for (let i = 0; i < bloom.count; i++) { const y = at[i * 3 + 1]; if (y > -0.15 && y < 0.2) bloom.array[i * 4 + 1] = list.some(([a, b, q]) => Math.hypot(a - at[i * 3], b - at[i * 3 + 2]) < q + CLEAR + 0.12) ? 0 : size[i * 4 + 1]; } bloom.needsUpdate = true; }; // flowers too
  let standing = [];
  function clearGrass(list) {
    standing = list; for (let i = 0; i < n; i++) { const l = height4(list, pos[i * 3], pos[i * 3 + 2]); if (l > lim[i] && cut.array[i] >= lim[i] - 0.01) { back[i] = 8; growing = 1; } lim[i] = l; if (cut.array[i] > l) cut.array[i] = l; } cut.needsUpdate = true; prune(list);
  }
  function preview(list) { // while something is being placed; null: as it was
    if (snap) cut.array.set(snap); else if (list) snap = cut.array.slice(); if (!list) snap = null; else for (let i = 0; i < n; i++) cut.array[i] = Math.min(cut.array[i], height4(list, pos[i * 3], pos[i * 3 + 2])); cut.needsUpdate = true; prune(list ? [...standing, ...list] : standing);
  }
  const mow = (x, z, r) => { const hit = []; for (let i = 0; i < n; i++) { const a = pos[i * 3] - x, b = pos[i * 3 + 2] - z; if (a * a + b * b < r * r && cut.array[i] > 0.6) { cut.array[i] = 0.22; back[i] = BACK.grass + (i * 7 % 13); hit.push(i); } } if (hit.length) { cut.needsUpdate = true; growing = 1; } return hit; };
  function flatten(x, z, r) { for (let i = 0; i < n; i++) { const a = pos[i * 3] - x, b = pos[i * 3 + 2] - z; if (a * a + b * b < r * r && cut.array[i] > 0.24) { cut.array[i] = 0.24; back[i] = Math.max(back[i], 16); growing = 1; } } cut.needsUpdate = true; } // trodden down; it soon stands up again
  const tallAt = (x, z, r) => { let c = 0; for (let i = 0; i < n; i++) { const a = pos[i * 3] - x, b = pos[i * 3 + 2] - z; if (a * a + b * b < r * r && cut.array[i] > 0.6) c++; } return c; };

  const decor = makeDecor({ parent: root, free, route, home, cover, garden, art, setExtra(list, walk = true) { extra = list; if (walk) route.refresh(); }, clearGrass, preview, cherry: air.userData.cherry });
  const stoolOf = () => { const f = decor.find('fire'), s = f?.lit && f.def.more.map(([x, z, a, k]) => ({ seat: decor.world(f, x, z), at: decor.world(f, x * (1 + k), z * (1 + k)), face: Math.atan2(f.x - decor.world(f, x, z)[0], f.z - decor.world(f, x, z)[1]) })).find((q) => free(...q.at, 0.2)); return s || null; }; dwarf.hearth = stoolOf; const feast = makeFeast({ parent: root, home, dwarf, guest });

  return {
    root, air, sky, home, ore, dwarf, hive, pos, mow, flatten, tallAt, chores, decor, feast, bunny, buddies, tom, guest, coop: animate, swing, cover, ride(on) { ridden = on; },
    moving: [hive.group, ore.group, dwarf.group, swing, critters, pond, decor.group, feast.group, ...home.moving],
    light: { key: '#ffd9a0', power: 4.1, rim: '#ff8fa8', rimPower: 0.55, fill: '#aab4ff', fillPower: 1, sky: '#9fb4ff', earth: '#8f6a78', skyPower: 1.4, rays: ['#ffc47c', '#ffefc8'], pool: [3.4, 2.7, 1.9] },
    lamps: [
      ['#ffb45a', 6.5, 4.8, [hx + 0.5, 1.7, hz + 0.5]], // the room, and a little of the porch
      ['#4fe6ff', 6.5, 5, [S - 0.1, POOL_Y + 0.9, 2.5]], ['#ff9d45', 3.2, 3.6, [-1.2, BURROW_Y + 1.0, S - 0.4]], ['#b46bff', 3.4, 5, [-S + 0.3, GEODE_Y, 0.5]], ['#ffa24a', 9, 4.5, [-1.0, MINE_Y + 1.35, -S + 0.7]], ['#ffb45a', 2.6, 3.4, [1.02, 1.15, 1.85]],
    ],
    solid: new THREE.Box3(new THREE.Vector3(hx - 2.75, 0, hz - 2.2), new THREE.Vector3(hx + 2.75, 3.5, hz + Z + 0.15)),
    grow({ block, sprout, after }) { block(cube); after(water, 1.15); after(ore.group, 1.6); after(dwarf.group, 1.6); sprout(garden, 1.0); sprout(home.house, 1.15); sprout(oak, 1.3); sprout(hive.group, 1.5); },
    update(time, dt, age, yaw, laid, near) {
      animate(time, dt, age, chores.rate.eggs); bunny.update(time, dt, age); guest.update(time, dt, age);
      const on = Math.max(ridden, dwarf.riding); swingT += dt * (1.25 + on * 0.75); const wide = 0.2 + on * 0.16 + sway.push; if (Math.abs(Math.sin(swingT)) < 0.6 || wide < sway.wide) sway.wide += (wide - sway.wide) * (1 - Math.exp(-dt * (wide < sway.wide ? 1.6 : 6))); if (!sway.wild) sway.push *= Math.exp(-dt * 0.1); if (!ridden) { sway.push = 0; sway.wild = false; } sway.at = swingT; swing.rotation.set(Math.sin(swingT) * sway.wide, 0, Math.sin(time * 1.5) * 0.05 * (1 - on)); decor.update(time, dt, age); feast.update(time, dt, age);
      pond.visible = age > 2.2; chores.update(time, dt); ore.update(time, dt); dwarf.update(time, dt); hive.update(time, dt);
      const off = home.update(dt, yaw, laid, near); air.userData.smoke.visible = off < 0.05; tom.update(time, dt, age, off); buddies.update(dt); show(age);
      if (growing) { let any = 0; for (let i = 0; i < n; i++) if (cut.array[i] < lim[i]) { any = 1; if ((back[i] -= dt * chores.rate.grass) < 0) cut.array[i] = Math.min(lim[i], cut.array[i] + dt * 0.03); } cut.needsUpdate = true; growing = any; }
    },
  };
}
