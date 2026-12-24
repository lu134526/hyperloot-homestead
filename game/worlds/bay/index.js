// Whale Bay, from the example world "lighthouse" of Pixel Worlds, made walkable: a lighthouse over a small bay, pearls on the beach,
// and a whale that comes up every half minute or when it is called.
import * as THREE from 'three/webgpu';
import { Builder } from '../../engine/cel/shapes.js';
import { block } from '../../engine/cel/block.js';
import { createStage } from '../../engine/cel/stage.js';
import { makeRoute } from '../../world/path.js';
import { buildTower, buildShore, makeWater, makeBeam } from './shore.js';
import { CAVES, furnish } from './caves.js';
import { makeFolk } from './folk.js';
import { S, SEA, TOWER, HUT, height, rng } from './layout.js';
import { STYLE, C } from './style.js';

const PI = Math.PI, R = 0.22, STONES = [[4.9, -5.2, 0.42], [5.3, -4.4, 0.3], [-5.2, 0.6, 0.5], [-4.7, 1.4, 0.3], [-0.2, -4.6, 0.55], [0.4, -4.1, 0.3], [5.5, 5.3, 0.4], [-4.6, 5.0, 0.55], [-3.9, 5.4, 0.32], [-1.0, -1.4, 0.4], [4.7, 2.2, 0.35]];
const jetty = (x, z) => Math.abs(x - 3.1) < 0.36 && z > -3.0 && z < -0.72;

export function free(x, z) {
  if (Math.abs(x) > S - 0.35 || Math.abs(z) > S - 0.35) return false;
  if (Math.hypot(x - TOWER.x, z - TOWER.z) < 1.35 + R) return false;
  if (Math.abs(x - HUT.x) < 1.3 + R && Math.abs(z - HUT.z) < 1.0 + R) return false;
  for (const [a, b, k] of STONES) if (Math.hypot(x - a, z - b) < k * 0.95 + R) return false;
  return jetty(x, z) || height(x, z) > SEA + 0.03;
}
export const floorAt = (x, z) => (jetty(x, z) ? Math.max(0.48, height(x, z)) : height(x, z));
export const START = [1.6, 5.2];
export const route = makeRoute({ free, S, start: START });
export const PLACES = [[3.1, -0.85, 0], [-1.6, -1.75, -2.36], [2.3, -2.95, PI], [-3.4, 4.5, 2.4], [0.9, 5.2, PI], [5.5, 1.2, -PI / 2], [5.4, -3.0, -0.8], [-4.9, -0.4, 1.4], [-5.0, 2.5, 1.7], [0.2, -3.2, 0.6]];

// where a tap lands: walk along the ray until it is under the ground
export function hit(ray, spot) {
  for (let t = 20; t < 75; t += 0.05) { ray.at(t, spot); if (Math.abs(spot.x) < S && Math.abs(spot.z) < S && spot.y < Math.max(floorAt(spot.x, spot.z), SEA)) return [spot.x, spot.z]; }
  return null;
}

export function createWorld(still) {
  const stage = createStage(STYLE), { look } = stage, make = (draw, shadow = true) => { const b = new Builder(); draw(b); return b.build(look, { shadow }); };
  const ground = block({
    look, height, size: S, caves: CAVES, layers: ['#e6be88', '#cf9270', '#94748a', '#5d5984'], turf: null, vine: [C.grass2, C.grass, '#a9cc7c'], vines: 3, roots: 3,
    lawn: (x, z, y) => (y < 0.16 ? C.wet : y < 0.62 ? C.sand : y < 1.15 ? C.rock : Math.sin(x * 3 + z * 5) > 0 ? C.grass : C.grass2),
    tone: { rim: (f, i) => (i % 2 ? '#a48f9c' : '#c2aea8'), boulder: (y) => (y > -2 ? '#b59888' : '#7f7698'), root: C.wood, shard: ['#524e78', '#676290', '#7d77a4'] },
  });
  furnish(ground.b); const cube = ground.finish(); cube.add(makeWater(look));
  const tower = buildTower(look), shore = buildShore(look), beam = makeBeam(), folk = new THREE.Group(), root = new THREE.Group();
  root.add(cube, tower, shore, beam, folk); const act = makeFolk(folk, make, stage);

  // pearls: found on the sand, back again after a while
  const r = rng(77), pearls = []; let guard = 0;
  while (pearls.length < 16 && guard++ < 4000) {
    const x = (r() * 2 - 1) * (S - 0.6), z = (r() * 2 - 1) * (S - 0.6); if (jetty(x, z) || height(x, z) > 0.9 || !free(x, z) || pearls.some((p) => Math.hypot(p.x - x, p.z - z) < 1.1)) continue;
    const g = new THREE.Group(); g.position.set(x, height(x, z), z); g.rotation.y = r() * 6.28; folk.add(g);
    g.add(make((b) => { b.ball('shell', '#f3c6d8', 0.19, [0, 0.04, 0], { s: [1.15, 0.3, 0.95] }); b.ball('shell', '#e59fc0', 0.2, [0, 0.16, -0.12], { s: [1.15, 0.9, 0.25], r: [-0.4, 0, 0] }); b.ball('glow', C.pearl, 0.085, [0, 0.13, 0.03]); b.halo(C.pearl, 0.55, [0, 0.13, 0.03]); }));
    pearls.push({ g, x, z, back: 0 });
  }
  const pos = pearls.flatMap((p) => [p.x, height(p.x, p.z), p.z]), within = (p, x, z, d) => p.g.visible && Math.hypot(p.x - x, p.z - z) < d; let now = 0;

  stage.scene.add(root, look.flies(30, { near: 1, far: 8, low: 0.6, tall: 6, size: 0.1 })); stage.move(folk);
  // the drawn things paint their own light; these are for the hero
  // the stage's sun only feeds the drawn shadows: lighting the hero with it too would draw into the shadow map while reading it
  stage.sun.castShadow = false; stage.sun.intensity = 0; const day = new THREE.DirectionalLight('#fff0d6', 3); day.position.set(...STYLE.sun); stage.scene.add(day,new THREE.HemisphereLight('#c9c8ff', '#b08a72', 1.9));
  return {
    root, stage, pos, moving: [], event: act.begin,
    mow(x, z, d) { const got = []; pearls.forEach((p, i) => { if (within(p, x, z, d + 0.25)) { p.g.visible = false; p.back = now + 30 + (i % 5) * 4; got.push(i); } }); return got; },
    tallAt: (x, z, d) => (pearls.some((p) => within(p, x, z, d)) ? 99 : 0),
    goal() { const p = pearls.filter((q) => q.g.visible); if (!p.length) return null; const q = p[Math.floor(Math.random() * p.length)]; return [q.x, q.z]; },
    grow({ block: rise, sprout }) { rise(cube); sprout(tower, 0.9); sprout(shore, 1.2); },
    update(time, dt, age, yaw, zoom) {
      now = time; for (const p of pearls) if (!p.g.visible && time > p.back) p.g.visible = true;
      root.position.y = 0; stage.update(time, root, { yaw, zoom, grow: age, pointer: null, still, held: false, camera: null });
      beam.visible = age > 2.4; beam.rotation.y = time * 0.55; act.update(time, dt, age, root.position.y); stage.settle(dt);
    },
  };
}
