import * as THREE from 'three/webgpu';
import { vec2, vec3, vec4, float, texture, positionWorld, floor, sin, fract, mix, step, smoothstep, select, uv, length, color, max, min } from 'three/tsl';
import { U, outline, upNormal } from '../engine/shared.js';
import { S, WATER_Y, POOL_Y } from './layout.js';
import { pondTexture } from './textures.js';
import { fall } from '../engine/liquid.js';

const ring = (p, c, period, phase) => {
  const t = fract(U.time.div(period).add(phase));
  const d = length(p.sub(c));
  const r = t.mul(0.95);
  return step(d.sub(r).abs(), max(0.04, U.px.mul(0.7))).mul(step(t, 0.8)).mul(step(0.06, t));
};

export function makeWater() {
  const group = new THREE.Group();

  // --- pond
  const data = pondTexture();
  const m = new THREE.MeshLambertNodeMaterial();
  const p = positionWorld.xz; // shapes are cut at screen resolution: every art pixel decides for itself
  const suv = (q) => vec2(q.x.add(S).div(S * 2), float(1).sub(q.y.add(S).div(S * 2)));
  const t = U.time;
  const d = texture(data, suv(p));
  const flow = vec2(t.mul(-0.16), t.mul(0.03));
  const n1 = texture(data, suv(p.mul(0.45).add(flow))).g;
  const n2 = texture(data, suv(p.mul(0.45).sub(flow.mul(0.7)).add(1.7))).g;
  const rip = n1.add(n2).mul(0.5);
  const deep = d.r.add(rip.sub(0.5).mul(0.34));
  let c = mix(color('#5fd0c4'), color('#36a9b4'), step(0.12, deep));
  c = mix(c, color('#2486a2'), step(0.3, deep));
  c = mix(c, color('#1c6a8e'), step(0.52, deep));
  const glint = step(0.6, rip).mul(step(rip, 0.632));
  c = mix(c, color('#a5efe2'), glint.mul(0.85));
  const rings = min(1, ring(p, vec2(1.9, 3.0), 4.2, 0).add(ring(p, vec2(3.1, 1.75), 5.3, 0.4)).add(ring(p, vec2(2.4, 2.1), 6.1, 0.75)));
  c = mix(c, color('#c9f7ee'), rings.mul(0.8));
  const lap = sin(t.mul(1.3).add(p.x.mul(3)).add(p.y.mul(2))).mul(0.018).add(0.045);
  c = mix(c, color('#eafff6'), step(d.r, lap));
  // the stream quickens towards the lip
  const rush = step(3.95, p.x).mul(step(0.66, fract(p.x.mul(0.9).sub(t.mul(1.1)).add(floor(p.y.mul(14)).mul(0.37)))));
  c = mix(c, color('#d8fbf3'), rush.mul(0.75));
  m.colorNode = c;
  m.mrtNode = outline(upNormal(), 0);
  const pond = new THREE.Mesh(new THREE.PlaneGeometry(S - 0.55, 3.5).rotateX(-Math.PI / 2), m);
  pond.position.set((S + 0.55) / 2 + 0.03, WATER_Y, 2.45);
  pond.receiveShadow = true;
  group.add(pond);

  group.add(fall({ z: 2.5, top: WATER_Y, bottom: POOL_Y - 0.02, tones: ['#2f9ab4', '#5cc9d0', '#a6ecea', '#f2fffb'] }));

  // --- basin at the grotto
  const b = new THREE.MeshLambertNodeMaterial();
  const c0 = vec2(S + 0.33, 2.5), dist = length(p.sub(c0));
  const waves = step(0.72, fract(dist.mul(2.2).sub(t.mul(0.9)).add(rip.mul(0.5))));
  let bc = mix(color('#2486a2'), color('#36a9b4'), step(0.5, rip));
  bc = mix(bc, color('#bdf5ec'), waves.mul(step(dist, 1.15)).mul(0.8));
  bc = mix(bc, color('#f2fffb'), step(dist, sin(t.mul(5).add(p.y.mul(9))).mul(0.05).add(0.42)));
  b.colorNode = bc;
  b.emissiveNode = bc.mul(0.2);
  b.mrtNode = outline(upNormal(), 0);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(1.2, 20).rotateX(-Math.PI / 2), b);
  pool.position.set(S - 0.02, POOL_Y, 2.5);
  pool.receiveShadow = true;
  group.add(pool);
  return group;
}
