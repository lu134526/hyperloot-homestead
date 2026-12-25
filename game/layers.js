// Any piece goes with any other: what is worn on top measures what lies under it and makes room, so nothing comes through.
// From the inside to the outside: chest piece, belt or collar, amulet. A hood is tucked into the collar; a cape hangs behind everything on his back.
import * as THREE from 'three/webgpu';
const { sin, cos, min, max, abs, ceil, floor, hypot, atan2, PI } = Math, TAU = PI * 2, NA = 96, Y0 = .5, DY = .02, NY = 58, Z0 = .01, clamp = (x, a = 0, b = 1) => max(a, min(b, x)), lerp = (a, b, k) => a + (b - a) * k, ease = (k) => k * k * (3 - 2 * k);
const v = new THREE.Vector3(), M = new THREE.Matrix4();

export const under = (o, test, list = []) => { if (o.isMesh && test(o)) list.push(o); o.children.forEach((c) => under(c, test, list)); return list; };
// every point of these surfaces, a little more than a centimetre apart
function points(meshes, f, lo = Y0) {
  for (const o of meshes) {
    const p = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : p.count, q = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); q[i * 3] = v.x; q[i * 3 + 1] = v.y; q[i * 3 + 2] = v.z; }
    for (let i = 0; i < n; i += 3) {
      const a = (ix ? ix.getX(i) : i) * 3, b = (ix ? ix.getX(i + 1) : i + 1) * 3, c = (ix ? ix.getX(i + 2) : i + 2) * 3; if (max(q[a + 1], q[b + 1], q[c + 1]) < lo) continue;
      const e = max(hypot(q[a] - q[b], q[a + 1] - q[b + 1], q[a + 2] - q[b + 2]), hypot(q[a] - q[c], q[a + 1] - q[c + 1], q[a + 2] - q[c + 2]), hypot(q[c] - q[b], q[c + 1] - q[b + 1], q[c + 2] - q[b + 2])), k = min(24, max(1, ceil(e / .014)));
      for (let s = 0; s <= k; s++) for (let t = 0; t <= k - s; t++) { const A = s / k, B = t / k, C = 1 - A - B; f(q[a] * A + q[b] * B + q[c] * C, q[a + 1] * A + q[b + 1] * B + q[c + 1] * C, q[a + 2] * A + q[b + 2] * B + q[c + 2] * C); }
    }
  }
}
// how far out these pieces reach (or, inner: where they begin), for every direction and height
export class Shape {
  constructor(meshes, inner = false) {
    const g = this.g = new Float32Array(NA * NY).fill(inner ? 9 : 0);
    points(meshes, (x, y, z) => { const j = Math.round((y - Y0) / DY); if (j < 0 || j >= NY) return; const i = (Math.round((atan2(x, z - Z0) + PI) / TAU * NA) % NA) + j * NA, r = hypot(x, z - Z0); if (inner ? r < g[i] : r > g[i]) g[i] = r; });
  }
  at(a, y) { return look(this.g, a, y); }
}
function look(g, a, y) { const u = ((a + PI) / TAU * NA + NA) % NA, w = clamp((y - Y0) / DY, 0, NY - 1.001), i = floor(u) % NA, i2 = (i + 1) % NA, j = floor(w), f = u - floor(u), h = w - j; return lerp(lerp(g[j * NA + i], g[j * NA + i2], f), lerp(g[(j + 1) * NA + i], g[(j + 1) * NA + i2], f), h); }
const soften = (g, n) => { for (let k = 0; k < n; k++) { const c = g.slice(); for (let j = 0; j < NY; j++) for (let i = 0; i < NA; i++) g[j * NA + i] = (c[j * NA + i] * 2 + c[j * NA + (i + 1) % NA] + c[j * NA + (i + NA - 1) % NA] + c[min(NY - 1, j + 1) * NA + i] + c[max(0, j - 1) * NA + i]) / 6; } };
const spread = (g, n) => { for (let k = 0; k < n; k++) { const c = g.slice(); for (let j = 0; j < NY; j++) for (let i = 0; i < NA; i++) g[j * NA + i] = max(c[j * NA + i], c[j * NA + (i + 1) % NA], c[j * NA + (i + NA - 1) % NA], c[min(NY - 1, j + 1) * NA + i], c[max(0, j - 1) * NA + i]); } };
const move = (o, f) => { const p = o.geometry.attributes.position; M.copy(o.matrixWorld).invert(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); f(v); v.applyMatrix4(M); p.setXYZ(i, v.x, v.y, v.z); } p.needsUpdate = true; o.geometry.boundingBox = o.geometry.boundingSphere = null; };

// lets the pieces out until they lie over `body`. Shape and folds stay, they only get wider where they have to
export function letOut(meshes, body, gap = .014, top = 1.5) {
  if (!meshes.length) return; const own = new Shape(meshes).g, d = new Float32Array(NA * NY); let any = false;
  for (let i = 0; i < NA; i++) { let last = -1; for (let j = 0; j < NY; j++) { const k = j * NA + i; if (!own[k]) continue; if (Y0 + j * DY < top && body.g[k]) { d[k] = max(0, body.g[k] + gap - own[k]); if (d[k] > .001) any = true; } if (last < 0) for (let q = 1; q < 5 && j - q >= 0; q++) d[k - q * NA] = d[k]; last = j; } }
  if (!any) return; spread(d, 1); soften(d, 2); for (const o of meshes) move(o, (p) => { const z = p.z - Z0, r = hypot(p.x, z), e = look(d, atan2(p.x, z), p.y); if (r > .02 && e > 0) { const k = (r + e) / r; p.x *= k; p.z = Z0 + z * k; } });
}
// tucks a hood into the collar: below the rim it stays inside, just above it swells out again
export function tuck(meshes, collar, gap = .02, soft = .09) {
  if (!meshes.length || !collar.length) return; const { g } = new Shape(collar, true), rim = new Float32Array(NA), least = new Float32Array(NA);
  for (let i = 0; i < NA; i++) { rim[i] = 0; least[i] = 9; for (let j = 0; j < NY; j++) if (g[j * NA + i] < 8) rim[i] = Y0 + j * DY; for (let j = 0; j < NY; j++) if (g[j * NA + i] < 8 && Y0 + j * DY > rim[i] - .13) least[i] = min(least[i], g[j * NA + i]); }
  const pick = (l, a) => { const u = ((a + PI) / TAU * NA + NA) % NA, i = floor(u) % NA; return lerp(l[i], l[(i + 1) % NA], u - floor(u)); };
  for (const o of meshes) move(o, (p) => { const z = p.z - Z0, r = hypot(p.x, z), a = atan2(p.x, z), h = pick(rim, a), most = pick(least, a) - gap; if (r <= most || most > 1 || p.y > h + soft) return; const k = lerp(most / r, 1, ease(clamp((p.y - h - .012) / (soft - .012)))); p.x *= k; p.z = Z0 + z * k; });
}
// hangs the cape behind whatever stands out on his back. Each row moves as a whole; from there the cloth falls straight down
export function hangBehind(cape, meshes, body, gap = .042) {
  const NX = 21, W = .42, near = new Float32Array(NX * NY), shift = new Float32Array(NY), wide = new Float32Array(NY), mid = new Float32Array(NY), n = new Float32Array(NY);
  points(body, (x, y, z) => { const i = Math.round((x + W) / (2 * W) * (NX - 1)), j = Math.round((y - Y0) / DY); if (i >= 0 && i < NX && j >= 0 && j < NY && z < near[j * NX + i]) near[j * NX + i] = z; });
  const need = new Float32Array(NY); points([cape], (x, y, z) => { const i = Math.round((x + W) / (2 * W) * (NX - 1)), j = Math.round((y - Y0) / DY); if (i < 0 || i >= NX || j < 0 || j >= NY) return; wide[j] = max(wide[j], abs(x)); if (abs(x) < .05) { mid[j] += z; n[j]++; } need[j] = max(need[j], z - (near[j * NX + i] - gap)); });
  let back = 0; for (let j = NY - 1; j >= 0; j--) { if (!n[j]) { shift[j] = j < NY - 1 ? shift[j + 1] : 0; continue; } const z = mid[j] / n[j]; shift[j] = max(0, need[j], z - back); back = min(back, z - shift[j]); }
  for (let k = 0; k < 3; k++) { const c = shift.slice(); for (let j = 0; j < NY; j++) shift[j] = max(c[j] * .999, (c[max(0, j - 1)] + c[j] + c[min(NY - 1, j + 1)]) / 3); }
  for (const o of meshes) move(o, (p) => { const w = clamp((p.y - Y0) / DY, 0, NY - 1.001), j = floor(w); p.z -= lerp(shift[j], shift[j + 1], w - j); });
}
// how far something reaches to the front in the middle, at this height
export function front(meshes, y, half = .05) { let z = 0; points(meshes, (a, b, c) => { if (abs(a) < half && abs(b - y) < half && c > z) z = c; }, 1); return z; }
