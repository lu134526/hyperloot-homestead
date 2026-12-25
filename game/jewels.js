// The jewellery of Loot after HyperLoot's CC0 item art: three things to wear at the neck and five rings, which float over the head.
// makeHero({ neck: 'pendant', ring: 'silver' }) puts them on. Without them he keeps the amulet of his set and the gold ring.
import { THREE, rng, surf, tube, curve } from './kit.js';
import { mesh, flat, memo, Paint } from './hero.js';
import { GOLD } from './gear.js';
const { sin, cos, PI, abs, max, min } = Math, TAU = PI * 2;
export const JEWELS = { neck: { amulet: 'Amulet', necklace: 'Necklace', pendant: 'Pendant' }, ring: { gold: 'Gold Ring', silver: 'Silver Ring', bronze: 'Bronze Ring', platinum: 'Platinum Ring', titanium: 'Titanium Ring' } };

// ---------------------------------------------------------------- neck, about one unit high; NECK_SIZE brings it to his size
export const NECK_SIZE = .092;
const gem = (color, glow) => memo('gem' + color, () => flat('#ffffff', .14, .05, { emissive: glow, emissiveIntensity: .16, flatShading: true, vertexColors: true }));
const facets = (g, dark, light, seed) => { const r = rng(seed), n = g.attributes.position.count, q = [], a = new THREE.Color(dark), b = new THREE.Color(light), c = new THREE.Color(); for (let i = 0; i < n; i += 3) { c.copy(a).lerp(b, r() ** 1.6); for (let j = 0; j < 3; j++) q.push(c.r, c.g, c.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(q, 3)); return g; }; // every face its own shade, as in the drawing
const cut = (levels, n, turn = 0) => { const g = surf((u, v) => { const [r, y, t = 0] = levels[Math.round(v * (levels.length - 1))], a = u * TAU + turn + t * PI / n; return [r * sin(a), y, r * cos(a)]; }, n, levels.length - 1); return g.toNonIndexed(); }; // a cut stone: rings of [radius, height, half turn]
const JOIN = () => memo('jewel-join', () => flat('#8f5a14', .4, .8));
function wire(g, pts, r, { closed = false, joins = [], seg = 120 } = {}) { // gold wire, with the dark seams of the drawing
  const c = curve(pts, closed); g.add(mesh(new THREE.TubeGeometry(c, seg, r, 10, closed), GOLD(), 'Wire'));
  if (!closed) for (const t of [0, 1]) g.add(mesh(new THREE.SphereGeometry(r, 12, 8).translate(...c.getPointAt(t).toArray()), GOLD(), 'WireEnd'));
  for (const t of joins) { const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), c.getTangentAt(t)); g.add(mesh(new THREE.TorusGeometry(r * .99, r * .13, 6, 18).applyQuaternion(q).translate(...c.getPointAt(t).toArray()), JOIN(), 'WireJoin')); }
}
const hoop = (R, tilt, n = 40) => Array.from({ length: n }, (_, i) => new THREE.Vector3(R * cos(i / n * TAU), R * sin(i / n * TAU), 0).applyEuler(new THREE.Euler(...tilt)));
const NECK = {
  amulet(g) { // a long red stone in a bent wire
    g.add(mesh(facets(cut([[0, -1], [.5, -.3], [.6, .12, 1], [.5, .55], [0, 1]], 6, .3).rotateZ(-.32), '#a00410', '#ff2020', 5), gem('#d4101a', '#c00010'), 'Gem'));
    wire(g, [[-.02, 1, -.05], [-.3, .74, .2], [-.86, .2, .3], [-.93, .12, .34], [-.84, .05, .4], [-.2, -.28, .66], [.3, -.52, .6], [.78, -.78, .3], [.88, -.72, .2], [.84, -.58, .08], [.6, -.1, -.35], [.45, .1, -.5]], .092, { joins: [.14, .42, .56, .7] });
    wire(g, [[0, -.38, .66], [-.22, -.68, .5], [-.58, -.82, .2], [-.82, -.6, -.05], [-.8, -.15, -.25], [-.4, .4, -.55], [.2, .8, -.5], [.66, .82, -.2], [.86, .5, .05], [.8, .05, .2], [.62, -.35, .3], [.46, -.56, .48]], .06);
  },
  necklace(g) { // a blue stone in three hoops
    g.add(mesh(facets(cut([[0, -1.02], [.36, -.2], [.54, .38], [.5, .6, 1], [0, 1.04]], 5, .2).rotateZ(.3), '#1f43cc', '#4fdcff', 9), gem('#2f63e6', '#1f58ff'), 'Gem'));
    wire(g, hoop(.9, [.12, .1, 0]), .11, { closed: true, joins: [.02, .47, .62] }); wire(g, hoop(.87, [1.15, .3, 0]), .085, { closed: true, joins: [.52] }); wire(g, hoop(.85, [.2, 1.1, -.35]), .048, { closed: true });
  },
  pendant(g) { // a green ball in a coil
    g.add(mesh(facets(new THREE.IcosahedronGeometry(.66, 1).rotateX(.4).rotateZ(.2), '#046b1e', '#14f05a', 3), gem('#0f9a38', '#00a83a'), 'Gem'));
    const e = new THREE.Euler(.32, 0, .42), q = []; for (let i = 0; i <= 60; i++) { const t = i / 60, a = -.6 + t * TAU * 2.62, R = .72 + .2 * sin(PI * t); q.push(new THREE.Vector3(R * sin(a), .72 - 1.44 * t, R * cos(a)).applyEuler(e)); }
    wire(g, q, .078, { seg: 220, joins: [.08, .2, .33, .47, .6, .74, .9] });
  },
};
export function neckPiece(id) { const g = new THREE.Group(); g.name = 'Neck-' + id; NECK[id](g); g.scale.setScalar(NECK_SIZE); return g; }

// ---------------------------------------------------------------- rings: a band with thorns, higher in front. The gold one is the model of ring.js
const bright = 'rgba(255,255,255,.8)', RINGS = { // thorns: [where on the way round, height, half width]; lines: [where, slant]
  silver: { base: '#78aa9e', tip: '#a9d0c6', rough: .34, metal: .55, ink: 'rgba(14,30,28,.85)', thorns: [[.17, .44, .05], [.3, .3, .04], [.45, .62, .06], [.51, .2, .03], [.64, .34, .045], [.83, .42, .06]], lines: [[.24, .01], [.255, .01], [.36, .012], [.4, -.03], [.415, -.03], [.56, .02], [.575, .02], [.73, .015], [.745, .015], [.05, .01]], bit: [-1.12, -.05, .35] },
  bronze: { base: '#dd5426', tip: '#ffae52', rough: .4, metal: .3, ink: 'rgba(120,34,8,.8)', glint: 'rgba(255,200,120,.9)', thorns: [[.17, .4, .06], [.31, .26, .05], [.42, .56, .06], [.5, .36, .06], [.61, .5, .045], [.74, .28, .05], [.84, .36, .05]], lines: [[.25, .01], [.355, .012], [.68, .015], [.08, .01], [.92, .01]], curls: 1 },
  platinum: { base: '#a3b6bd', tip: '#d3dfe3', rough: .24, metal: .7, ink: bright, thorns: [[.17, .56, .06], [.37, .6, .06], [.45, .2, .04], [.54, .46, .055], [.62, .2, .03], [.7, .4, .05], [.84, .46, .065]], lines: [[.2, .16], [.235, .16], [.32, .14], [.355, .14], [.42, .12], [.6, -.05], [.75, .02], [.77, .02]] },
  titanium: { base: '#3f4047', tip: '#77798a', rough: .32, metal: .75, ink: 'rgba(190,192,206,.75)', thorns: [[.17, .46, .06], [.31, .26, .055], [.43, .6, .055], [.53, .32, .065], [.65, .44, .045], [.74, .18, .04], [.84, .38, .05]], lines: [[.13, .02], [.15, .02], [.24, .01], [.26, .01], [.39, .02], [.41, .02], [.53, .06], [.56, .06], [.7, .02], [.72, .02], [.86, .02]] },
};
export function ringPiece(id, R) { // R: half as wide as the gold ring
  const D = RINGS[id], g = new THREE.Group(), n = 9, c = R * .9, w = R * .1, h = R * .115; g.name = 'Ring-' + id;
  const mat = memo('loopring-' + id, () => { const r = rng(id.length * 7), p = new Paint(1024, 256, D.base, D.rough); p.y.fillStyle = `rgb(0,${D.rough * 255 | 0},${D.metal * 255 | 0})`; p.y.fillRect(0, 0, 1024, 256); p.grain(260, .1, r);
    if (D.tip) for (const [q, l] of [[p.x, 1]]) { const k = q.createLinearGradient(0, 0, 0, 256); for (const [t, a] of [[0, 0], [.6, 0], [.75, l], [.9, 0], [1, 0]]) k.addColorStop(t, D.tip + (a ? 'ff' : '00')); q.fillStyle = k; q.fillRect(0, 0, 1024, 256); }
    for (const [a, k] of D.lines) { p.line([[a, 0], [a + k * .3, .35], [a + k, 1]], 5, D.ink, { up: -1 }); if (D.glint) p.line([[a + .005, 0], [a + k + .005, 1]], 2, D.glint); }
    if (D.curls) for (const x of [.3, .47, .57]) { const q = []; for (let i = 0; i <= 16; i++) { const t = i / 16 * 5; q.push([x + (.004 + .006 * t) * cos(t), .22 + .045 * t * sin(t)]); } p.line(q, 3, D.glint); }
    return p.mat({ side: THREE.DoubleSide }, 1.1); });
  const P = (u, v) => { const a = (u - .5) * TAU, b = v * TAU, k = PI / n, f = ((a % (2 * k)) + 2 * k) % (2 * k) - k, rr = c * (.55 + .45 * cos(k) / cos(f)); let s = 0; for (const [at, tall, wide] of D.thorns) s = max(s, .78 * tall * max(0, 1 - abs(u - .5 - (at - .5) * .84) / wide) ** 1.35); // a goes round, 0 = front
    const top = max(0, sin(b)), x = rr + w * cos(b) * (1 - .9 * min(1, s * 2.4) * top ** 2) + R * s * .2 * top ** 2, y = h * sin(b) * (.8 + .2 * cos(a)) + R * s * top ** 2; return [x * sin(a), y, x * cos(a)]; };
  g.add(mesh(surf(P, 240, 20), mat, 'LootRing'));
  if (D.bit) g.add(mesh(new THREE.OctahedronGeometry(R * .12, 0).scale(.8, 1, .8).translate(...D.bit.map((q) => q * R)), memo('ringbit-' + id, () => flat(D.base, .3, .4, { flatShading: true })), 'LootRingBit'));
  return g;
}