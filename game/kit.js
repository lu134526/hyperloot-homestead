// Shared helpers: seeded random, noise, canvas painting, surfaces
import * as THREE from 'three/webgpu';
export { THREE };

export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
export function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v);
}
export const fbm = (x, y) => noise(x, y) * .55 + noise(x * 2.1 + 7, y * 2.1) * .3 + noise(x * 4.3, y * 4.3 + 3) * .15;

export const cnv = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export function tex(c, srgb = true, repeat = false) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}
export function normalFrom(hc, strength) {
  const w = hc.width, h = hc.height, s = hc.getContext('2d').getImageData(0, 0, w, h).data;
  const o = cnv(w, h), x = o.getContext('2d'), d = x.createImageData(w, h), H = (i, j) => s[(((j + h) % h) * w + (i + w) % w) * 4] / 255;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const a = (H(i - 1, j) - H(i + 1, j)) * strength, b = (H(i, j + 1) - H(i, j - 1)) * strength, l = 1 / Math.hypot(a, b, 1), k = (j * w + i) * 4;
    d.data[k] = (a * l * .5 + .5) * 255; d.data[k + 1] = (b * l * .5 + .5) * 255; d.data[k + 2] = (l * .5 + .5) * 255; d.data[k + 3] = 255;
  }
  x.putImageData(d, 0, 0);
  return tex(o, false);
}

// Parametric surface. P(u,v) returns [x,y,z]; u runs left to right, v bottom to top, seen from outside.
export function surf(P, nu, nv, closed = false) {
  const pos = [], uv = [], ix = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { pos.push(...P(i / nu, j / nv)); uv.push(i / nu, j / nv); }
  const w = nu + 1;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * w + i; ix.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(ix); g.computeVertexNormals();
  if (closed) {
    const n = g.attributes.normal, v = new THREE.Vector3(), b = new THREE.Vector3();
    for (let j = 0; j <= nv; j++) { const a = j * w, c = a + nu; v.fromBufferAttribute(n, a).add(b.fromBufferAttribute(n, c)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(c, v.x, v.y, v.z); }
  }
  return g;
}
export const curve = (pts, closed = false) => new THREE.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : new THREE.Vector3(...p)), closed);
export const tube = (pts, r, seg = 24, rad = 6, closed = false) => new THREE.TubeGeometry(curve(pts, closed), seg, r, rad, closed);

