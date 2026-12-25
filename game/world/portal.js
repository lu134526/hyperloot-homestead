// The way into the dungeon: a whirl of light that turns inwards in the stone arch, and sparks that are drawn into it.
import * as THREE from 'three/webgpu';
import { attribute, atan, color, float, floor, fract, length, log, mix, positionGeometry, sin, cos, smoothstep, step, uniform, varying, vec2, vec3, vec4, PI2 } from 'three/tsl';
import { U, cards, cardMesh, noOutline } from '../engine/shared.js';
import { seeds, place, additive } from '../engine/particles.js';

export const SURGE = uniform(0), TURN = uniform(0); // how strongly it pulls right now, and how much farther it has turned because of that
const W = 0.55, SIDE = 1.0, MID = 0.86; // half its width, where the round top begins, and the eye of the whirl

// stands with its foot at (x, y, z) and looks along -x
export function buildPortal(x, y, z, sparks = true) {
  const g = new THREE.Group(), t = U.time.add(TURN), s = new THREE.Shape(); s.moveTo(-W, 0); s.lineTo(W, 0); s.lineTo(W, SIDE); s.absarc(0, SIDE, W, 0, Math.PI, false); s.lineTo(-W, 0);
  const m = new THREE.MeshBasicNodeMaterial(), p = floor(varying(positionGeometry.xy).mul(36)).add(0.5).div(36).sub(vec2(0, MID)).mul(vec2(1.45, 1)), r = length(p), a = atan(p.y, p.x), l = log(r.add(0.05));
  const arms = sin(a.mul(3).add(l.mul(5)).add(t.mul(2.1))), fine = sin(a.mul(5).add(l.mul(9)).add(t.mul(3.3)).add(sin(l.mul(4).sub(t)).mul(0.8)));
  const k = arms.mul(0.3).add(fine.mul(0.16)).add(0.42).add(smoothstep(0.34, 0.02, r).mul(0.75)).add(sin(t.mul(1.7)).mul(0.03)).add(SURGE.mul(0.28));
  let c = mix(color('#170d36'), color('#3f1c8c'), step(0.2, k)); c = mix(c, color('#7a35e0'), step(0.45, k)); c = mix(c, color('#b978ff'), step(0.68, k)); c = mix(c, color('#8feaff'), step(0.86, k)); c = mix(c, color('#f2fbff'), step(1.05, k));
  m.colorNode = vec4(c.mul(k.mul(0.7).add(0.75)), 1); m.mrtNode = noOutline();
  const whirl = new THREE.Mesh(new THREE.ShapeGeometry(s, 16), m); whirl.rotation.y = -Math.PI / 2; whirl.position.set(x, y, z); g.add(whirl); if (!sparks) return g;

  const n = 34, i = attribute('iA', 'vec4'), sm = additive(), life = fract(t.mul(i.w.mul(0.12).add(0.16)).add(i.x)), far = float(1).sub(life), turn = i.y.mul(PI2).add(life.mul(life).mul(5));
  sm.positionNode = place(vec3(float(x - 0.03).sub(far.mul(i.z.mul(0.35).add(0.1))), sin(turn).mul(far).mul(0.95).add(y + MID).max(y + 0.05), cos(turn).mul(far).mul(0.8).add(z)), U.px.mul(step(0.55, i.z).add(1.4)));
  sm.colorNode = vec4(mix(color('#b978ff'), color('#9ff0ff'), varying(i.z)).mul(varying(smoothstep(0, 0.25, life).mul(smoothstep(1, 0.85, life)).mul(step(2.6, U.grow)))).mul(1.5), 1);
  g.add(cardMesh(cards(n, { iA: [seeds(n, 23), 4] }), sm, false)); return g;
}
