import * as THREE from 'three/webgpu';
import { attribute, vec2, vec3, vec4, float, sin, cos, fract, mix, step, smoothstep, clamp, max, floor, color, positionGeometry, positionLocal, normalLocal, uv, varying, select, normalView } from 'three/tsl';
import { U, cards, cardMesh, bayer, noOutline, outline } from '../engine/shared.js';
import { seeds, place, additive, dust, splash, sparkles } from '../engine/particles.js';
import { HOUSE, CHERRY, OAK, S, H, POOL_Y, GEODE_Y, MINE_Y, rng } from './layout.js';

const t = U.time;

export function makeParticles() {
  const g = new THREE.Group();
  const s = smoke(); g.userData.smoke = s;
  const fall = petals(), src = fall.geometry.attributes.iSrc, src0 = src.array.slice();
  g.userData.cherry = (o) => { for (let i = 0; i < PINK * 3; i += 3) { src.array[i] = src0[i] + (o ? o.x - CHERRY.x : 0); src.array[i + 1] = src0[i + 1] - (o ? 2.3 : 0); src.array[i + 2] = src0[i + 2] + (o ? o.z - CHERRY.z : 0); } src.needsUpdate = true; }; // from a cherry in the garden, null: from the one on the hill
  g.add(dust(), fireflies(), fall, s, splash([S + 0.36, POOL_Y + 0.05, 2.5]), stars());
  return g;
}

function fireflies() {
  const n = 26, a = attribute('iA', 'vec4'), m = additive();
  const k = t.mul(0.35);
  const home = mix(vec3(a.x.sub(0.5).mul(10.5), a.y.mul(1.6).add(0.4), a.z.sub(0.5).mul(10.5)), vec3(a.x.mul(1.1).add(S - 0.3), a.y.mul(1.7).add(POOL_Y + 0.2), a.z.mul(2.2).add(1.4)), step(0.62, a.w));
  const p = home.add(vec3(sin(k.mul(1.7).add(a.x.mul(50))), sin(k.mul(2.3).add(a.y.mul(50))).mul(0.6), cos(k.mul(1.3).add(a.z.mul(50)))).mul(0.55));
  const blink = smoothstep(-0.1, 0.8, sin(t.mul(a.y.add(0.8)).add(a.w.mul(80)))).mul(smoothstep(0.15, 0.7, U.night)).mul(U.rain.oneMinus()).mul(U.fall.oneMinus()); // only on dry nights
  m.positionNode = place(p, U.px.mul(2).mul(step(0.05, blink)).mul(step(2.4, U.grow)));
  m.colorNode = vec4(color('#e6ff7a').mul(varying(blink).mul(2.1)), 1);
  return cardMesh(cards(n, { iA: [seeds(n, 2), 4] }), m, false);
}

const PINK = 78; // so many of the petals are the cherry's
function petals() {
  const n = 110, r = rng(6), src = [], col = [];
  for (let i = 0; i < n; i++) {
    const pink = i < PINK, c = pink ? CHERRY : OAK, a = r() * 6.28, q = Math.sqrt(r()) * (pink ? 1.6 : 1.7);
    src.push(c.x + Math.cos(a) * q, (pink ? 5.1 : 3.9) + (r() - 0.5) * 0.9, c.z + Math.sin(a) * q);
    const k = new THREE.Color(pink ? ['#ffd6e2', '#fba9c4', '#f58bb0'][i % 3] : ['#c8e06a', '#8cc250', '#f0c65a'][i % 3]);
    col.push(k.r, k.g, k.b);
  }
  const a = attribute('iA', 'vec4'), s = attribute('iSrc', 'vec3'), m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
  const age = fract(t.div(a.y.mul(6).add(11)).add(a.x));
  const sway = sin(t.mul(a.z.mul(1.2).add(1.4)).add(a.x.mul(30)));
  const drop = age.mul(12.5);
  const inside = (q) => step(q.x.abs(), S).mul(step(q.z.abs(), S));
  // free fall first, then rest on whatever is below: lawn or studio floor
  const air = s.y.sub(drop.mul(0.62));
  const go = (h) => vec3(s.x.add(h.mul(a.w.mul(0.45).add(0.35))).add(sway.mul(0.22)), 0, s.z.add(h.mul(a.z.sub(0.35).mul(0.5))).add(cos(t.mul(1.3).add(a.w.mul(30))).mul(0.18)));
  const q0 = go(drop);
  const landT = s.y.div(0.62);
  const q1 = vec3(s.x.add(landT.mul(a.w.mul(0.45).add(0.35))), 0, s.z.add(landT.mul(a.z.sub(0.35).mul(0.5))));
  const rests = inside(q1).mul(step(landT, drop));
  const p = mix(vec3(q0.x, max(air, U.floor.add(0.05)), q0.z), vec3(q1.x, 0.09, q1.z), rests);
  const vis = smoothstep(0, 0.03, age).mul(smoothstep(1, 0.94, age)).mul(step(2.9, U.grow));
  const flip = mix(sin(t.mul(a.z.mul(3).add(3)).add(a.x.mul(20))).abs().mul(1.4).add(0.9), float(1.6), rests);
  m.positionNode = place(p, U.px.mul(2).mul(step(0.3, vis)), U.px.mul(flip).mul(step(0.3, vis)));
  m.colorNode = vec4(varying(attribute('iCol', 'vec3')).mul(varying(sway.mul(0.1).add(0.92))), 1);
  m.mrtNode = noOutline();
  return cardMesh(cards(n, { iA: [seeds(n, 3), 4], iSrc: [src, 3], iCol: [col, 3] }), m, false);
}

function smoke() {
  const n = 15, ico = new THREE.IcosahedronGeometry(1, 1);
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', ico.attributes.position);
  geo.setAttribute('normal', ico.attributes.normal);
  const d = [], r = rng(4);
  for (let i = 0; i < n; i++) d.push(i / n, r(), r(), r());
  geo.setAttribute('iA', new THREE.InstancedBufferAttribute(new Float32Array(d), 4));
  geo.instanceCount = n;
  const a = attribute('iA', 'vec4'), m = new THREE.MeshLambertNodeMaterial();
  const age = fract(t.div(8.5).add(a.x));
  const drift = age.pow(1.5);
  const p = vec3(HOUSE.x + 1.45, 4.55, HOUSE.z - 0.85).add(vec3(
    drift.mul(1.7).add(sin(age.mul(7).add(t.mul(0.5))).mul(0.16).mul(age)),
    age.mul(2.7),
    drift.mul(0.5).add(cos(age.mul(6).add(a.y.mul(6))).mul(0.12).mul(age)),
  ));
  const size = age.mul(0.42).add(0.1).mul(a.z.mul(0.4).add(0.8)).mul(smoothstep(0, 0.06, age)).mul(step(age.mul(8.5), U.grow.sub(2.6)));
  m.positionNode = positionGeometry.mul(size).mul(vec3(1, 0.85, 1)).add(p);
  m.colorNode = mix(color('#d9c8cc'), color('#fff6e8'), varying(age));
  m.maskNode = bayer().greaterThan(varying(smoothstep(0.35, 1, age)));
  m.mrtNode = outline(normalView, 0);
  const mesh = new THREE.Mesh(geo, m);
  mesh.frustumCulled = false;
  return mesh;
}

const stars = () => sparkles((put, r) => {
  put(9, () => [S - 0.5 + r() * 0.5, POOL_Y + 0.2 + r() * 1.1, r() > 0.5 ? 1.3 + r() * 0.6 : 3.0 + r() * 0.6], '#c8fbff');
  put(10, () => { const a = r() * 6.28; return [-S + 0.25, GEODE_Y + Math.sin(a) * 0.85, 0.5 + Math.cos(a) * 1.0]; }, '#e6c8ff');
  put(7, () => [1.6 + r() * 1.9, -0.08, 1.7 + r() * 1.6], '#fffbe0');
  put(3, () => [-1 + (r() - 0.5) * 0.5, MINE_Y + 0.95, -S + 0.2 + r() * 0.3], '#ffe79a');
});
