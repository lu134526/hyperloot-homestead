// What a whole set of five gives to see: Demon bone wings in black and violet smoke, Dragon wings and fire, Divine gold and white light.
import { THREE } from './kit.js';
import { memo } from './hero.js';
import { wings } from './gear.js';
import { noOutline } from './engine/shared.js';
import { uniform, uv, vec2, vec3, vec4, float, floor, sin, cos, mix, color, smoothstep, mx_noise_float } from 'three/tsl';
const { sin: S, cos: C, PI } = Math, T = uniform(0), frac = (x) => x - Math.floor(x);
const LOOK = {
  dragon: { fast: 1.9, rise: 3.4, turns: 4.2, bits: ['#ff5a1c', '#ffb03c', '#ffe89a'], speed: .42, bright: 1.7 },
  demon: { fast: .8, rise: 2.9, turns: 3.4, bits: ['#8a3cff', '#2a1040', '#c07aff'], speed: .2, bright: 1.2 },
  divine: { fast: .16, rise: .35, turns: 0, bits: ['#ffd45e', '#ffffff', '#fff2c0'], speed: .15, bright: 1.7 },
};
// tongues of fire, smoke or rays of light on a card that always faces the camera. It stands in the middle of him, so he covers its heart and only the rim shows
const flame = (id) => memo('aura-' + id, () => {
  const L = LOOK[id], m = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false, blending: id === 'demon' ? THREE.NormalBlending : THREE.AdditiveBlending });
  const x = floor(uv().x.mul(96)).add(.5).div(96).mul(2).sub(1).toVar(), y = floor(uv().y.mul(120)).add(.5).div(120).toVar(), side = x.abs();
  let c, d;
  if (id === 'divine') { // still light from above
    const ray = mx_noise_float(vec3(x.mul(6.5), T.mul(.22), 3)).mul(.5).add(.5), fine = mx_noise_float(vec3(x.mul(17), T.mul(.35), 9)).mul(.5).add(.5);
    d = smoothstep(.42, .82, ray.mul(.7).add(fine.mul(.3))).mul(smoothstep(.8, .25, side)).mul(smoothstep(1, .35, y)).mul(smoothstep(0, .06, y)).mul(.75).add(smoothstep(.75, 0, vec2(x, y.sub(.45).mul(1.5)).length()).mul(.42)).toVar();
    c = mix(color('#ffb326'), color('#fff8e2'), smoothstep(.2, .75, d));
  } else {
    const way = x.add(sin(y.mul(7).sub(T.mul(1.6))).mul(.05).mul(y)), up = y.mul(L.rise).sub(T.mul(L.fast)), n = mx_noise_float(vec3(way.mul(L.turns), up, T.mul(.25))).mul(.6).add(mx_noise_float(vec3(way.mul(L.turns * 2.3), up.mul(1.8), 5)).mul(.32));
    const wide = y.mul(-.38).add(.86).mul(smoothstep(-.1, .14, y)); // broad at the hips, narrow above the head
    d = smoothstep(0, .95, side.div(wide).oneMinus().mul(.72).add(n.mul(1.7)).add(.3).sub(y.mul(id === 'demon' ? .82 : .86))).mul(smoothstep(0, .05, y.sub(side.mul(side).mul(.13)))).mul(smoothstep(1, .8, y)).mul(smoothstep(1, .86, side)).toVar();
    c = id === 'dragon' ? mix(mix(color('#e81a04'), color('#ff7a14'), smoothstep(.12, .5, d)), color('#ffc84a'), smoothstep(.5, .95, d)) : mix(color('#a044ff').mul(1.35), color('#0b0312'), smoothstep(.2, .55, d));
  }
  m.colorNode = vec4(c, d.mul({ dragon: .85, demon: .95, divine: .75 }[id])); m.mrtNode = noOutline(); m.userData.glow = true; return m;
});
const ground = (id) => memo('aura-ground-' + id, () => { // a pool of light at his feet
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: id === 'demon' ? THREE.NormalBlending : THREE.AdditiveBlending }), p = uv().sub(.5).mul(2), r = p.length();
  const ring = id === 'divine' ? smoothstep(.07, 0, r.sub(.8).abs()).add(smoothstep(.05, 0, r.sub(.62).abs()).mul(.5)) : float(0), soft = smoothstep(1, .15, r).mul(sin(T.mul(id === 'dragon' ? 7 : 2)).mul(.08).add(.5));
  m.colorNode = vec4(color({ dragon: '#ff5a18', demon: '#3b0c66', divine: '#ffd060' }[id]), soft.add(ring).min(1).mul({ dragon: .7, demon: .9, divine: .62 }[id])); m.mrtNode = noOutline(); m.userData.glow = true; return m;
});
const spark = () => memo('aura-bits', () => { const m = new THREE.MeshBasicMaterial(); m.userData.glow = true; return m; });

export function crown(id, N) { // id: the set he wears from head to foot
  const L = LOOK[id]; if (!L) return; if (id !== 'divine') wings(N, N.body, id === 'demon');
  const g = N.aura = new THREE.Group(); g.name = 'Aura'; N.root.add(g); const add = (geo, m, order) => { const o = new THREE.Mesh(geo, m); o.renderOrder = order; o.frustumCulled = false; g.add(o); return o; };
  const card = new THREE.Sprite(flame(id)); card.center.set(.5, 0); card.scale.set(id === 'divine' ? 2.3 : 2.75, 2.85, 1); card.position.y = .02; card.renderOrder = 1; g.add(card); add(new THREE.PlaneGeometry(1.9, 1.9).rotateX(-PI / 2).translate(0, .012, 0), ground(id), 0);
  const n = 26, bits = new THREE.InstancedMesh(new THREE.BoxGeometry(.036, .036, .036), spark(), n), M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), K = new THREE.Vector3(), c = new THREE.Color(); bits.frustumCulled = false; g.add(bits);
  for (let i = 0; i < n; i++) bits.setColorAt(i, c.set(L.bits[i % 3]).multiplyScalar(L.bright));
  N.glow = (t) => { T.value = t; g.visible = true; for (let i = 0; i < n; i++) { const o = frac(i * .618), k = frac(t * L.speed * (.7 + o * .6) + i * .377), a = i * 2.4 + t * (id === 'divine' ? .5 : .25) + k * 1.2, r = (.42 + .34 * o) * (id === 'divine' ? 1 : 1 - .3 * k), s = S(PI * k) * (.6 + o * .8); bits.setMatrixAt(i, M.compose(P.set(S(a) * r, .05 + k * 2.1, C(a) * r), Q.setFromEuler(E.set(t + i, t * 1.3 + i, 0)), K.setScalar(Math.max(s, .001)))); } bits.instanceMatrix.needsUpdate = true; };
  N.glow(0);
}