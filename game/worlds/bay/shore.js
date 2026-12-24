// Everything that stands still: the lighthouse, the keeper's hut and jetty, stones and tufts. Also the water and the beam of the lamp.
import * as THREE from 'three/webgpu';
import { Fn, abs, dot, mix, mx_noise_float, normalView, positionViewDirection, positionWorld, smoothstep, step, uv, vec3 } from 'three/tsl';
import { Builder, at, within } from '../../engine/cel/shapes.js';
import { S, TOWER, BAY, HUT, SEA, height, rng, lerp } from './layout.js';
import { C } from './style.js';

const PI = Math.PI, FOOT = height(TOWER.x, TOWER.z) - 0.15, TOP = FOOT + TOWER.stripe * 5 + 0.3;
export const LAMP = { x: TOWER.x, y: TOP + 0.62, z: TOWER.z };

export function buildTower(look) {
  const b = new Builder(), { x, z, stripe: h } = TOWER, wide = (t) => lerp(0.98, 0.6, t), round = (n, draw) => { for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2 + 0.3; draw(Math.cos(a), Math.sin(a)); } };
  b.cyl('stone', C.rock2, 1.35, 1.15, 0.4, [x, FOOT + 0.12, z]);
  for (let i = 0; i < 5; i++) b.cyl('stone', i % 2 ? C.white : C.red, wide(i / 5), wide((i + 1) / 5), h, [x, FOOT + 0.3 + h * (i + 0.5), z]);
  within(b, at(x, FOOT + 0.3, z, PI / 4), () => { // the side towards the viewer
    b.box('wood', C.wood, [0.5, 0.85, 0.12], [0, 0.45, 0.95], { round: 0.2 }); b.ball('gold', C.gold, 0.05, [0.15, 0.45, 1.03]); b.box('stone', C.rock, [0.75, 0.14, 0.4], [0, 0.02, 1.1]);
    for (const [i, a] of [[1.6, 0.35], [2.7, -0.3], [3.8, 0.25]]) within(b, at(0, i * h, 0, a), () => { const r = wide(i / 5); b.box('glow', '#ffe6a0', [0.24, 0.36, 0.08], [0, 0, r - 0.01], { round: 0.5 }); b.box('wood', C.dark, [0.36, 0.08, 0.14], [0, -0.23, r + 0.02]); });
  });
  b.cyl('iron', C.dark, 0.72, 0.98, 0.2, [x, TOP, z]); round(12, (c, s) => b.limb('iron', C.iron, [x + c * 0.9, TOP + 0.1, z + s * 0.9], [x + c * 0.9, TOP + 0.44, z + s * 0.9], 0.025));
  b.add(new THREE.TorusGeometry(0.9, 0.035, 8, 40), 'iron', C.iron, { p: [x, TOP + 0.45, z], r: [PI / 2, 0, 0] });
  b.ball('glow', '#fff3c4', 0.34, [LAMP.x, LAMP.y, LAMP.z]); b.halo(C.gold, 2.6, [LAMP.x, LAMP.y, LAMP.z]); round(6, (c, s) => b.limb('iron', C.dark, [x + c * 0.5, TOP + 0.1, z + s * 0.5], [x + c * 0.5, TOP + 1.12, z + s * 0.5], 0.035));
  b.lathe('metal', C.red, [[0.001, 0], [0.7, 0], [0.72, 0.08], [0.5, 0.4], [0.18, 0.62], [0.001, 0.68]], { p: [x, TOP + 1.12, z], seg: 28 }); b.limb('gold', C.gold, [x, TOP + 1.75, z], [x, TOP + 2.1, z], 0.04, 0.02); b.ball('gold', C.gold, 0.09, [x, TOP + 1.86, z]);
  return b.build(look);
}

export function buildShore(look) {
  const b = new Builder(), r = rng(5);
  within(b, at(HUT.x, height(HUT.x, HUT.z) - 0.05, HUT.z, 0.25), () => { // the hut
    const wall = new THREE.Shape(); [[-0.75, 0], [0.75, 0], [0.75, 1.1], [0, 1.75], [-0.75, 1.1]].forEach(([u, v], i) => (i ? wall.lineTo(u, v) : wall.moveTo(u, v)));
    b.add(new THREE.ExtrudeGeometry(wall, { depth: 2, bevelEnabled: false }).rotateY(PI / 2).translate(-1, 0, 0), 'wood', C.white);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) b.box('wood', i % 2 ? C.roof : '#6292c2', [0.42, 0.1, 1.15], [-1.05 + i * 0.42, 1.46, s * 0.44], { r: [s * 0.72, 0, 0], ink: 0.6 });
    b.limb('wood', C.wood2, [-1.28, 1.86, 0], [1.28, 1.86, 0], 0.08); b.box('wood', C.red, [0.5, 0.85, 0.1], [-0.45, 0.45, 0.76]); b.box('glow', '#ffe09a', [0.46, 0.4, 0.06], [0.52, 0.65, 0.76]); b.box('wood', C.wood, [0.6, 0.08, 0.14], [0.52, 0.42, 0.8]); b.box('stone', C.rock, [0.34, 0.8, 0.34], [0.6, 1.95, -0.3]);
  });
  for (let i = 0; i < 6; i++) { const z = -2.7 + i * 0.39; b.box('wood', i % 2 ? C.wood3 : C.wood, [0.95, 0.1, 0.36], [3.1, 0.42, z], { ink: 0.7 }); if (i % 2) for (const s of [-1, 1]) b.limb('wood', C.wood2, [3.1 + s * 0.46, -0.6, z], [3.1 + s * 0.46, 0.62, z], 0.07); } // the jetty
  for (const [x, z, k] of [[4.9, -5.2, 0.42], [5.3, -4.4, 0.3], [-5.2, 0.6, 0.5], [-4.7, 1.4, 0.3], [-0.2, -4.6, 0.55], [0.4, -4.1, 0.3], [5.5, 5.3, 0.4], [-4.6, 5.0, 0.55], [-3.9, 5.4, 0.32], [-1.0, -1.4, 0.4], [4.7, 2.2, 0.35]]) b.rock('stone', k > 0.38 ? C.rock2 : C.rock, k, [x, height(x, z) + k * 0.35, z], { r: [r() * 3, r() * 3, 0] });
  for (let i = 0; i < 90; i++) { // tufts
    const x = (r() * 2 - 1) * (S - 0.4), z = (r() * 2 - 1) * (S - 0.4), y = height(x, z); if (y < 0.3 || Math.hypot(x - TOWER.x, z - TOWER.z) < 1.4 || (Math.abs(x - HUT.x) < 1.4 && Math.abs(z - HUT.z) < 1.2)) continue;
    for (let k = -1; k < 2; k++) b.limb('leaf', k ? C.grass2 : C.grass, [x, y - 0.03, z], [x + k * 0.1, y + 0.2 + r() * 0.16, z + (r() - 0.5) * 0.1], 0.035, 0.008, { ink: 0.5 });
  }
  for (const [x, z, c] of [[-5.3, 3.4, C.coat], [0.9, 5.7, '#ff8f7a'], [5.6, 0.2, C.pearl]]) for (let i = 0; i < 5; i++) b.limb('star', c, [x, height(x, z) + 0.05, z], [x + Math.cos(i * 1.257) * 0.22, height(x, z) + 0.04, z + Math.sin(i * 1.257) * 0.22], 0.075, 0.03, { ink: 0.6 }); // starfish
  return b.build(look);
}

// flat shapes of colour that drift, with a line of foam along the beach
export function makeWater(look) {
  const c = (k) => vec3(...new THREE.Color(C[k]).toArray()), m = new THREE.MeshBasicNodeMaterial(), t = look.U.time;
  m.colorNode = Fn(() => {
    const p = positionWorld.xz, w = mx_noise_float(vec3(p.x.mul(0.9), t.mul(0.3), p.y.mul(0.9))), l = abs(mx_noise_float(vec3(p.x.mul(1.3).add(w), t.mul(0.35).add(9), p.y.mul(1.3).sub(w)))), away = uv().sub(0.5).length().mul(2);
    const deep = mix(c('water'), c('water2'), step(0.1, w).mul(0.45)); return mix(mix(deep, c('water2'), smoothstep(0.55, 0.8, away)), c('foam'), smoothstep(0.035, 0.022, l).mul(0.7));
  })();
  const sea = new THREE.Mesh(new THREE.CircleGeometry(1, 80).rotateX(-PI / 2), m); sea.scale.set(BAY.rx * 1.12, 1, BAY.rz * 1.12); sea.position.set(BAY.x, SEA, BAY.z); return sea;
}

// two cones of light that turn with the lamp
export function makeBeam() {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), g = new THREE.Group(); m.colorNode = vec3(1, 0.82, 0.5);
  m.opacityNode = Fn(() => uv().y.pow(1.8).mul(abs(dot(normalView, positionViewDirection)).pow(1.5)).mul(0.42))();
  for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.ConeGeometry(1.25, 7.5, 40, 12, true).translate(0, -3.75, 0).rotateZ((s * PI) / 2), m); c.renderOrder = 8; g.add(c); }
  g.position.set(LAMP.x, LAMP.y, LAMP.z); return g;
}
