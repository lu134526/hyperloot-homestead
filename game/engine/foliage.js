import * as THREE from 'three/webgpu';
import { attribute, vec2, vec3, vec4, float, positionGeometry, uv, texture, floor, clamp, varying, mix, sin, cos, step, transformNormalToView, normalView, smoothstep, dFdx, dFdy, normalWorld } from 'three/tsl';
import { U, cards, cardMesh, camRight, camUp, camBack, snap, wind, pop, outline, sunNormal, upNormal, outside, SNOW } from './shared.js';
import { sharp } from './pixelart.js';
import { leafTexture, rampTexture, grassTexture } from './textures.js';
import { S, rng, noise } from './util.js';

// 1 on the last art pixel before a shape ends in the direction `by`. Only up close, where shapes are wide enough to carry an edge.
const rim = (map, at, by) => step(sharp(map, at.add(by), -1).a, 0.5).mul(step(U.px, 0.024));

// ------------------------------------------------------------------ leaves
// `ramps`: rows of five tones, see rampTexture; `ramp` picks the row
export class Leaves {
  constructor(ramps) { this.ramps = ramps; this.pos = []; this.nrm = []; this.data = []; this.extra = []; this.n = 0; this.r = rng(77); }
  add(p, n, { ramp = 0, size = 0.5, sway = 1, delay = 1.5, tone = 0 }) {
    this.pos.push(p.x, p.y, p.z); this.nrm.push(n.x, n.y, n.z);
    this.data.push(ramp, size * (0.82 + this.r() * 0.4), Math.floor(this.r() * 4), Math.floor(this.r() * 4));
    this.extra.push(sway, delay + this.r() * 0.25, tone + (this.r() - 0.5) * 0.16, this.r());
    this.n++;
  }
  // clusters spread over a squashed ball
  blob(c, rad, o = {}) {
    const [rx, ry, rz] = Array.isArray(rad) ? rad : [rad, rad * 0.86, rad];
    const area = (rx * rz + rx * ry + ry * rz) / 3;
    const count = Math.round((o.density || 46) * area);
    const v = new THREE.Vector3(), n = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
      const y = 1 - 2 * (i + 0.5) / count, a = i * 2.39996 + this.r() * 0.7, q = Math.sqrt(1 - y * y);
      n.set(Math.cos(a) * q, y, Math.sin(a) * q);
      const j = 0.9 + this.r() * 0.16;
      v.set(c[0] + n.x * rx * j, c[1] + n.y * ry * j, c[2] + n.z * rz * j);
      if (o.floor !== undefined && v.y < o.floor) continue;
      this.add(v, n, o);
    }
  }
  build() {
    const geo = cards(this.n, { iPos: [this.pos, 3], iNrm: [this.nrm, 3], iData: [this.data, 4], iExtra: [this.extra, 4] });
    const iPos = attribute('iPos', 'vec3'), iNrm = attribute('iNrm', 'vec3'), d = attribute('iData', 'vec4'), e = attribute('iExtra', 'vec4');
    const m = new THREE.MeshLambertNodeMaterial({ side: THREE.DoubleSide });
    const w = wind(iPos).mul(e.x);
    // quarter turns keep the pixels of the cluster square to the screen
    const a = d.w.mul(Math.PI / 2).add(w.mul(0.12));
    const q = positionGeometry.xy, c = cos(a), s = sin(a);
    const rot = vec2(q.x.mul(c).sub(q.y.mul(s)), q.x.mul(s).add(q.y.mul(c))).mul(d.y).mul(pop(e.y));
    const centre = snap(iPos.add(vec3(w.mul(0.09), w.mul(0.03), w.mul(0.05))));
    m.positionNode = centre.add(camRight().mul(rot.x)).add(camUp().mul(rot.y));
    // shadows come from the plant at rest: swaying ones flicker at this resolution
    m.castShadowPositionNode = iPos.add(camRight().mul(q.x).add(camUp().mul(q.y)).mul(d.y).mul(pop(e.y)));
    const leafMap = leafTexture(), at = vec2(uv().x.add(varying(d.z)).div(4), uv().y);
    const tex = sharp(leafMap, at, -1);
    const under = rim(leafMap, at, dFdy(at));
    m.maskNode = tex.a.greaterThan(0.5);
    const lit = varying(iNrm.dot(U.sun).mul(0.42).add(iNrm.y.mul(0.16)).add(0.4).add(e.z));
    const idx = clamp(floor(lit.add(tex.r.sub(0.5).mul(0.3)).mul(5)).sub(under), 0, 4);
    const leaf = texture(rampTexture(this.ramps), vec2(idx.add(0.5).div(5), float(1).sub(varying(d.x).add(0.5).div(this.ramps.length)))).rgb;
    const white = smoothstep(0.3, 0.62, varying(iNrm.y.add(e.w.sub(0.5).mul(0.35))).add(tex.r.sub(0.5).mul(0.5))).mul(varying(outside(iPos))).mul(smoothstep(0.1, 0.9, U.snow)); // snow on top of the crowns
    m.colorNode = vec4(mix(leaf, SNOW.mul(tex.r.mul(0.35).add(0.75)), white.mul(0.92)), 1);
    m.normalNode = sunNormal();
    m.receivedShadowPositionNode = varying(iPos.add(iNrm.mul(0.3)).add(U.sun.mul(0.5)));
    m.mrtNode = outline(transformNormalToView(varying(iNrm)), 0.5);
    return cardMesh(geo, m);
  }
}

// ------------------------------------------------------------------ lawn
// Blades take their colour from the ground texture below them. `bare(x, z)` says where none grow.
export function grass({ ground: groundTex, height, bare, tone = [[0.86, 0.93, 0.98], [1.7, 1.45, 1.05], [0.02, 0.035, 0]], size = 1 }) {
  const r = rng(5), pos = [], data = [];
  const step0 = 0.118;
  for (let z = -S + 0.05; z < S; z += step0) for (let x = -S + 0.05; x < S; x += step0) {
    const px = x + (r() - 0.5) * step0 * 1.3, pz = z + (r() - 0.5) * step0 * 1.3;
    if (Math.abs(px) > S - 0.03 || Math.abs(pz) > S - 0.03) continue;
    if (bare(px, pz)) continue;
    const tall = noise(px * 0.9 + 31, pz * 0.9 + 8);
    if (r() > 0.55 + tall * 0.7) continue;
    pos.push(px, height(px, pz) - 0.02, pz);
    data.push((0.2 + tall * 0.2 + r() * 0.1) * size, Math.floor(r() * 4), r(), Math.hypot(px, pz) * 0.12 + 0.7);
  }
  const n = pos.length / 3;
  const geo = cards(n, { iPos: [pos, 3], iData: [data, 4], iCut: [new Float32Array(n).fill(1), 1] });
  const iPos = attribute('iPos', 'vec3'), d = attribute('iData', 'vec4');
  const m = new THREE.MeshLambertNodeMaterial({ side: THREE.DoubleSide });
  // it bows before eggs and animals, on the side of the camera: the farther in front of them, the higher it may stand
  const back = camBack().xz.normalize(), bow = (h) => { for (let i = 0; i < 12; i++) { const s = U.seen.element(i), to = iPos.xz.sub(s.xy), f = to.dot(back), l = to.x.mul(back.y).sub(to.y.mul(back.x)).abs(), k = smoothstep(s.z.add(0.2), s.z, l).mul(smoothstep(s.z.negate().sub(0.12), s.z.mul(-0.6), f)); h = mix(h, h.min(f.sub(s.z).max(0).mul(0.3).add(s.w)), k); } return h; };
  const q = positionGeometry, h = bow(d.x.mul(pop(d.w)).mul(attribute('iCut', 'float')).mul(smoothstep(0.12, 0.62, iPos.xz.sub(U.hero.xz).length()).mul(0.68).add(0.32))); // iCut: 1 full height, less when mown
  const bend = wind(iPos).mul(q.y.add(0.5)).mul(0.1);
  m.positionNode = snap(iPos).add(camRight().mul(q.x.mul(d.x.add(0.08)).add(bend))).add(vec3(0, q.y.add(0.5).mul(h).mul(1.25), 0));
  const bladeMap = grassTexture(), at = vec2(uv().x.add(varying(d.y)).div(4), uv().y);
  const t = sharp(bladeMap, at, -1);
  m.maskNode = t.a.greaterThan(0.5);
  const base = texture(groundTex, varying(vec2(iPos.x.add(S).div(S * 2), float(1).sub(iPos.z.add(S).div(S * 2)))));
  const k = floor(t.r.mul(3.4).add(varying(d.z).mul(0.8))).div(3.4);
  const blade = mix(base.rgb.mul(vec3(...tone[0])), base.rgb.mul(vec3(...tone[1])).add(vec3(...tone[2])), k);
  const white = smoothstep(0.35, 0.95, uv().y.add(varying(d.z).sub(0.5).mul(0.5))).mul(smoothstep(varying(d.z).mul(0.6), varying(d.z).mul(0.6).add(0.35), U.snow));
  m.colorNode = vec4(mix(blade.mul(mix(vec3(1), vec3(0.6, 0.74, 0.78), rim(bladeMap, at, dFdx(at)))).mul(U.wet.mul(-0.14).add(1)), SNOW, white.mul(0.85)), 1);
  m.normalNode = upNormal();
  m.receivedShadowPositionNode = varying(iPos.add(vec3(0, 0.1, 0)));
  m.mrtNode = outline(upNormal(), 0);
  const lawn = cardMesh(geo, m, false);
  lawn.userData = { pos, cut: geo.attributes.iCut, n };
  return lawn;
}

// ------------------------------------------------------------------ turf on something steep
// `points`: [x, y, z, nx, ny, nz] of every tuft; `ramp`: five greens, dark to light
export function turf(points, ramp) {
  const r = rng(15), pos = [], nrm = [], data = [];
  for (const [x, y, z, a, b, c] of points) { const tall = noise(x * 0.9 + 31, z * 0.9 + 8); pos.push(x, y - 0.03, z); nrm.push(a, b, c); data.push(0.15 + tall * 0.13 + r() * 0.08, Math.floor(r() * 4), r(), 1.5 + y * 0.25); }
  const geo = cards(points.length, { iPos: [pos, 3], iNrm: [nrm, 3], iData: [data, 4] }), iPos = attribute('iPos', 'vec3'), iNrm = attribute('iNrm', 'vec3'), d = attribute('iData', 'vec4');
  const m = new THREE.MeshLambertNodeMaterial({ side: THREE.DoubleSide }), q = positionGeometry, h = d.x.mul(pop(d.w)), bend = wind(iPos).mul(q.y.add(0.5)).mul(0.07);
  m.positionNode = snap(iPos).add(camRight().mul(q.x.mul(d.x.add(0.1)).add(bend))).add(vec3(0, q.y.add(0.5).mul(h).mul(1.25), 0));
  const map = grassTexture(), t = sharp(map, vec2(uv().x.add(varying(d.y)).div(4), uv().y), -1); m.maskNode = t.a.greaterThan(0.5);
  const lit = varying(iNrm.dot(U.sun).mul(0.4).add(iNrm.y.mul(0.16)).add(0.27).add(d.z.sub(0.5).mul(0.2))), idx = clamp(floor(lit.add(t.r.sub(0.5).mul(0.42)).mul(5)), 0, 4);
  const blade = texture(rampTexture([ramp]), vec2(idx.add(0.5).div(5), 0.5)).rgb, white = smoothstep(0.35, 0.95, uv().y.add(varying(d.z).sub(0.5).mul(0.5))).mul(smoothstep(varying(d.z).mul(0.6), varying(d.z).mul(0.6).add(0.35), U.snow)).mul(smoothstep(0.2, 0.6, varying(iNrm.y)));
  m.colorNode = vec4(mix(blade.mul(U.wet.mul(-0.14).add(1)), SNOW, white.mul(0.85)), 1); m.normalNode = upNormal(); m.receivedShadowPositionNode = varying(iPos.add(iNrm.mul(0.25)).add(vec3(0, 0.1, 0))); m.mrtNode = outline(upNormal(), 0);
  return cardMesh(geo, m, false);
}
export function soil(geo) { // what the tufts stand on; vertex colours
  const m = new THREE.MeshLambertNodeMaterial({ side: THREE.DoubleSide }); m.colorNode = vec4(mix(varying(attribute('color', 'vec3')), SNOW, smoothstep(0.35, 0.7, normalWorld.y).mul(U.snow).mul(0.8)), 1); m.mrtNode = outline(normalView, 0);
  const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; return o;
}

// ------------------------------------------------------------------ flowers and vegetables from the sprite sheet
// `sheet`: a texture from spriteAtlas; `glow` (0..1) makes its brightest texels shine by themselves
export class Sprites {
  constructor(sheet, glow = 0) { this.sheet = sheet; this.glow = glow; this.pos = []; this.data = []; this.extra = []; this.n = 0; this.r = rng(9); }
  add(x, y, z, id, size = 0.5, { sway = 1, hang = 0, delay = null, along = null } = {}) {
    this.pos.push(x, y, z);
    this.data.push(id, size, sway, hang);
    this.extra.push(delay ?? 1.1 + Math.hypot(x, z) * 0.12 + this.r() * 0.3, this.r() > 0.5 ? 1 : 0, ...(along || [0, 0]));
    this.n++;
  }
  build() {
    const geo = cards(this.n, { iPos: [this.pos, 3], iData: [this.data, 4], iExtra: [this.extra, 4] });
    const iPos = attribute('iPos', 'vec3'), d = attribute('iData', 'vec4'), e = attribute('iExtra', 'vec4');
    const m = new THREE.MeshLambertNodeMaterial({ side: THREE.DoubleSide });
    const q = positionGeometry, size = d.y.mul(pop(e.x));
    const y01 = q.y.add(0.5);
    const free = mix(y01, y01.oneMinus(), d.w);
    const bend = wind(iPos).mul(free).mul(d.z).mul(0.09);
    // turf on the rim lies along its edge, everything else faces the viewer
    const side = mix(camRight(), vec3(e.z, 0, e.w), d.w);
    m.positionNode = mix(snap(iPos), iPos, d.w).add(side.mul(q.x.mul(size).add(bend))).add(vec3(0, y01.sub(d.w).mul(size), 0));
    m.castShadowPositionNode = iPos.add(side.mul(q.x.mul(size))).add(vec3(0, y01.sub(d.w).mul(size), 0));
    const ux = mix(uv().x, uv().x.oneMinus(), varying(e.y)).mul(0.998).add(0.001);
    const id = varying(d.x).add(0.01);
    const row = floor(id.div(8)), col = floor(id.sub(row.mul(8)));
    const t = sharp(this.sheet, vec2(ux.add(col).div(8), float(1).sub(row.add(1).div(2)).add(uv().y.div(2))), -1);
    m.maskNode = t.a.greaterThan(0.5);
    m.colorNode = vec4(mix(t.rgb, SNOW, smoothstep(0.35, 1, mix(uv().y, float(1), varying(d.w))).mul(varying(outside(iPos))).mul(U.snow).mul(0.62)), 1);
    if (this.glow) m.emissiveNode = t.rgb.mul(smoothstep(0.62, 0.8, t.g).mul(this.glow));
    m.normalNode = transformNormalToView(U.sun.add(vec3(0, 0.6, 0)).normalize());
    m.receivedShadowPositionNode = varying(iPos.add(vec3(0, d.w.mul(-0.6).add(0.3).mul(d.y), 0)).add(U.sun.mul(0.12)));
    m.mrtNode = outline(vec3(0, 0, 1), 0.3);
    return cardMesh(geo, m);
  }
}

