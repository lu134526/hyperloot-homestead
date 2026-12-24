// HyperLoot character, modelled from the CC0 layered artwork. 1 unit = 1000 px of the original, feet at y 0, facing +z.
import { THREE, rng, lerp, clamp, smooth, noise, cnv, tex, normalFrom, surf, tube, curve } from './kit.js';
import { CHEST, WAIST, HEAD, HAND, FOOT } from './gear.js';
import { arm, weapon, pickaxe, sickle } from './weapons.js';
import { crown } from './aura.js';
import { DANCES, moves } from './world/dance.js';
const { sin, cos, PI, abs, max, min, sqrt } = Math;
let slot = ''; // the piece of gear being built, noted on every mesh
export const mesh = (g, m, name) => { const o = new THREE.Mesh(g, m); o.userData.slot = slot; o.castShadow = o.receiveShadow = true; if (name) o.name = name; return o; };
export const node = (name, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.name = name; g.position.set(x, y, z); return g; };

export const OUTFITS = [
  { id: 'obsidian', th: 'Obsidian', face: 'aurum', eye: 'opened', book: 'tome', kind: 'stone', robe: '#7b7e86', robe2: '#3b3c40', trim: null, cape: null, hood: '#6d7078', hoodIn: '#17171a', scarf: '#2a2826', glove: '#6b6e76', boot: '#7b7e86', cuff: '#8d9098', ring: '#151517', gem: '#1fae4b', hem: .3 },
  { id: 'crimson', th: 'Crimson', face: 'vulpes', eye: 'opened', book: 'tome', kind: 'red', robe: '#b32835', robe2: '#6d0913', trim: 1, cape: '#bd2130', hood: '#a8525e', hoodIn: '#6a2b38', scarf: '#3f6cb0', glove: '#5d5148', boot: '#7b532c', cuff: '#94693c', ring: '#f0b12e', crown: 1, gem: '#e2202c', hem: .16, back: '#345fa8' },
  { id: 'divine', th: 'Divine', tribe: 1, face: 'nimbus', eye: 'blue', book: 'grimoire', kind: 'white', robe: '#efe5d3', robe2: '#f8eedc', trim: 1, cape: '#f3ead9', hood: '#efe6d6', hoodIn: '#a99d8c', scarf: '#f2e8d6', glove: '#e2cfb4', boot: '#ecdcc2', cuff: '#d98a2c', ring: '#aab7c2', gem: '#17b04c', hem: .2, back: '#f2e8d6' },
  { id: 'arcane', th: 'Arcane', face: 'midnight', eye: 'purple', book: 'book', kind: 'plum', robe: '#5f4853', robe2: '#13697f', trim: 1, cape: '#157299', hood: '#147aa4', hoodIn: '#0b3b54', scarf: '#7b3a4c', glove: '#a92a33', boot: '#94252c', cuff: '#d9932a', ring: '#9fd0c8', gem: '#2f6ff0', hem: .46, back: '#5e2c3c' },
  { id: 'demon', th: 'Demon', tribe: 1, face: 'midnight', eye: 'opened', tint: '#ff5a3c', book: 'grimoire', kind: 'demon', glove: '#5c5a62', boot: '#17131b', cuff: '#17131b', ring: '#2b2430', gem: '#d8263a', hem: .66, glow: '#ff5a4a' },
  { id: 'dragon', th: 'Dragon', tribe: 1, face: 'aurum', eye: 'opened', book: 'tome', kind: 'dragon', glove: '#a32c30', boot: '#a32c30', cuff: '#5a1319', ring: '#e0912c', gem: '#ffb52e', hem: .6, glow: '#ff9a3c' },
  { id: 'chain', th: 'Chain Mail', tribe: 1, face: 'midnight', eye: 'blue', book: 'book', kind: 'chain', glove: '#94969b', boot: '#94969b', cuff: '#a4583f', ring: '#b9bec6', gem: '#3f7ff0', hem: .66, glow: '#9fd8ff' },
];
const BARE = { id: 'none', th: 'No armour', face: 'aurum', eye: 'blue', kind: 'bare', glove: '#83868c', boot: '#74777d', cuff: '#4b4d52', ring: '#8b8d92', gem: '#3f7ff0', hem: .66 }; // nothing worn: the robot itself
export const SLOTS = ['head', 'chest', 'waist', 'hand', 'foot'];
// what each piece is called; the four tribes use the item names from Loot
export const ITEMS = {
  demon: ['Demon Crown', 'Demon Husk', 'Demonhide Belt', "Demon's Hands", 'Demonhide Boots'],
  dragon: ["Dragon's Crown", 'Dragonskin Armor', 'Dragonskin Belt', 'Dragonskin Gloves', 'Dragonskin Boots'],
  divine: ['Divine Hood', 'Divine Robe', 'Brightsilk Sash', 'Divine Gloves', 'Divine Slippers'],
  chain: ['Full Helm', 'Chain Mail', 'Mesh Belt', 'Chain Gloves', 'Chain Boots'],
  obsidian: ['Obsidian Hood', 'Obsidian Robe', 'Obsidian Sash', 'Obsidian Gloves', 'Obsidian Boots'],
  crimson: ['Crimson Hood', 'Crimson Robe', 'Crimson Scarf', 'Crimson Gloves', 'Crimson Boots'],
  arcane: ['Arcane Hood', 'Arcane Robe', 'Arcane Scarf', 'Arcane Gloves', 'Arcane Boots'],
};
export const fullSet = (id) => Object.fromEntries(SLOTS.map((k) => [k, id]));

// Colour, metal/roughness and height painted together so trims look raised and metallic.
export class Paint {
  constructor(w, h, base, rough = .86) {
    this.w = w; this.h = h;
    [this.c, this.m, this.b] = [0, 1, 2].map(() => cnv(w, h));
    [this.x, this.y, this.z] = [this.c, this.m, this.b].map(c => c.getContext('2d'));
    this.x.fillStyle = base; this.y.fillStyle = `rgb(0,${rough * 255 | 0},0)`; this.z.fillStyle = '#808080';
    for (const k of [this.x, this.y, this.z]) { k.fillRect(0, 0, w, h); k.lineCap = k.lineJoin = 'round'; }
  }
  grain(n, a, r) {
    for (let i = 0; i < n; i++) { const l = r() < .5; this.x.fillStyle = l ? `rgba(255,255,255,${a * r()})` : `rgba(0,0,0,${a * r()})`; this.x.beginPath(); this.x.ellipse(r() * this.w, r() * this.h, 1 + r() * 3, 1 + r() * 9, r() * .4, 0, 7); this.x.fill(); }
    return this;
  }
  folds(n, a, r) { // long soft vertical folds
    for (let i = 0; i < n; i++) { const p = r() * this.w, w = 14 + r() * 46, g = this.x.createLinearGradient(p - w, 0, p + w, 0), d = r() < .6; g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.5, d ? `rgba(20,0,20,${a})` : `rgba(255,240,220,${a * .6})`); g.addColorStop(1, 'rgba(0,0,0,0)'); this.x.fillStyle = g; this.x.fillRect(p - w, this.h * (.1 + r() * .4), w * 2, this.h); }
    return this;
  }
  line(pts, w, col, { metal = 0, up = 0, rough = .8, close } = {}) {
    const go = (k, s, ww) => { k.strokeStyle = s; k.lineWidth = ww; k.beginPath(); pts.forEach(([a, b], i) => i ? k.lineTo(a * this.w, (1 - b) * this.h) : k.moveTo(a * this.w, (1 - b) * this.h)); if (close) k.closePath(); k.stroke(); };
    if (metal) go(this.x, '#6b3a08', w * 1.25);
    go(this.x, col, w);
    if (metal) { go(this.x, '#ffdc7a', w * .3); go(this.y, `rgb(0,${.34 * 255 | 0},${.85 * 255 | 0})`, w); } else go(this.y, `rgb(0,${rough * 255 | 0},0)`, w);
    if (up) go(this.z, up > 0 ? '#c8c8c8' : '#202020', w);
    return this;
  }
  gold(pts, w, o) { return this.line(pts, w, '#d8921f', { metal: 1, up: 1, ...o }); }
  carve(n, r) { // flowing carved contours, like wood grain cut into stone
    for (let i = 0; i < n; i++) {
      let a = r() * 1.1 - .05, b = r(), p = []; const k = .010, s = r() * 9;
      for (let j = 0; j < 34; j++) { const t = noise(a * 5 + 3, b * 5 + s * .15) * 5.4 + 1.2; a += cos(t) * k; b += sin(t) * k; p.push([a, b]); }
      this.line(p, 3.4 * this.w / 1024, 'rgba(18,18,21,.85)', { up: -1, rough: .95 });
      this.line(p.map(([u, v]) => [u + .003, v - .002]), 1.5 * this.w / 1024, 'rgba(150,152,158,.35)');
    }
    return this;
  }
  mat(o = {}, ns = 2.2) {
    const rm = tex(this.m, false);
    return new THREE.MeshStandardMaterial({ map: tex(this.c), roughnessMap: rm, metalnessMap: rm, metalness: 1, roughness: 1, normalMap: normalFrom(this.b, ns), side: THREE.DoubleSide, ...o });
  }
}
// painted materials are made once and shared by every hero that wears them
const made = {};
export const memo = (key, make) => { if (!made[key]) { made[key] = make(); made[key].userData.shared = true; } return made[key]; };
export const flat = (color, rough = .7, metal = 0, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...o });

const zig = (th, n) => { const t = ((th / (2 * PI) * n) % 1 + 1) % 1; return 1 - abs(t * 2 - 1); };
const PROFILE = [[0, .425], [.2, .405], [.5, .385], [.9, .35], [1.15, .345], [1.3, .29], [1.4, .2], [1.48, .155]];
// armour is worn close to the robot body, so it follows a slimmer outline than the robes
const SLIM = [[0, .32], [.6, .305], [.75, .295], [.9, .275], [1.1, .262], [1.25, .255], [1.34, .22], [1.42, .16], [1.48, .145]];
// the build of the dragon and the demon: a barrel chest over a narrower waist
const BULK = [[0, .36], [.6, .345], [.75, .335], [.9, .325], [1.05, .355], [1.2, .4], [1.3, .375], [1.39, .26], [1.48, .16]];
let outline = PROFILE;
function radius(y) { const PROFILE = outline; for (let i = 1; i < PROFILE.length; i++) if (y <= PROFILE[i][0]) { const [a, r] = PROFILE[i - 1], [b, q] = PROFILE[i]; return lerp(r, q, smooth(0, 1, (y - a) / (b - a)) * .5 + (y - a) / (b - a) * .5); } return .15; }
export const onRobe = (th, y, off = 0) => { const r = radius(y) + off; return [r * sin(th), y, r * .84 * cos(th) + .02 * smooth(1.2, .8, y)]; };

function robeTexture(o, r) {
  const p = new Paint(1024, 1024, o.robe), c = .5;
  if (o.kind === 'stone') {
    p.grain(5000, .16, r).carve(330, r);
    p.line([[.462, 0], [.462, .5]], 16, '#7d7e82', { up: 1 }).line([[.50, 0], [.50, .5]], 26, '#35363a', { up: 1 });
    return p.mat({}, 3.4);
  }
  p.folds(46, .2, r).grain(5000, .1, r);
  const panel = (w, col) => { p.x.fillStyle = col; p.x.fillRect((c - w) * 1024, 0, w * 2048, 1024); const g = p.x.createLinearGradient((c - w) * 1024, 0, (c + w) * 1024, 0); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(.5, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.55)'); p.x.fillStyle = g; p.x.fillRect((c - w) * 1024, 0, w * 2048, 1024); };
  if (o.kind === 'red') {
    panel(.05, o.robe2);
    for (const s of [-1, 1]) { const e = c + s * .055; p.gold([[e, 0], [e, 1]], 20); for (let i = 0; i < 9; i++) p.gold([[e, i * .1 + .03], [e + s * .016, i * .1 + .055], [e, i * .1 + .08]], 9); }
    for (let i = 0; i < 260; i++) { p.x.fillStyle = `rgba(255,190,190,${.2 + r() * .5})`; const a = r() * 1024, b = 1024 - r() * r() * 900, s = 1 + r() * 3.2; p.x.beginPath(); p.x.moveTo(a, b - s * 2); p.x.lineTo(a + s, b); p.x.lineTo(a, b + s * 2); p.x.lineTo(a - s, b); p.x.fill(); }
    p.gold([[0, .012], [1, .012]], 20);
  } else if (o.kind === 'white') {
    const L = '#dc9a3e';
    for (const s of [-1, 1]) {
      p.gold([[c + s * .035, 1], [c + s * .04, .62], [c + s * .085, .02]], 20);
      p.line([[c + s * .06, 1], [c + s * .065, .62], [c + s * .115, .02]], 4, L);
      for (const q of [.25, .4]) { const e = c + s * q; p.line([[e, 0], [e, .35], [e - .05, .5], [e, .65], [e + .05, .5], [e, .35]], 5, L).line([[e - .07, 0], [e - .07, .3], [e, .42], [e + .07, .3], [e + .07, 0]], 5, L); }
    }
    p.gold([[0, .015], [1, .015]], 24).line([[0, .06], [1, .06]], 5, L);
  } else {
    for (let i = 0; i < 90; i++) p.line([[i / 90, 0], [i / 90, 1]], 2, 'rgba(210,170,185,.35)');
    panel(.036, o.robe2);
    for (const s of [-1, 1]) {
      p.gold([[c + s * .045, 0], [c + s * .045, 1]], 20);
      for (const q of [.13, .37]) for (let i = 0; i < 9; i++) { const a = c + s * q, b = i * .11, k = .022; p.line([[a - k, b], [a - k, b + .08], [a + k, b + .08], [a + k, b + .025], [a, b + .025], [a, b + .055]], 4, 'rgba(196,164,120,.75)'); }
    }
    for (const y of [.25, .42, .6]) p.line([[c - .06, y], [c + .06, y]], 26, '#4a3740', { up: 1 });
    p.gold([[0, .02], [1, .02]], 30);
  }
  return p.mat();
}
const cloth = (o, col, r, kind, w = 512) => memo(['cloth', col, kind, w].join(), () => weave(o, col, rng(col.length * 31 + w + (kind || '').length), kind, w));
function weave(o, col, r, kind, w) {
  const p = new Paint(w, w, col);
  if (kind === 'stone') return p.grain(1600, .16, r).carve(120, r).mat({}, 3);
  p.folds(18, .22, r).grain(1500, .12, r);
  if (kind === 'cracks') { // angular gold inlay, as on the silk set
    for (let i = 0; i < 11; i++) { let a = i / 11 + r() * .03, b = 1, q = [[a, b]]; while (b > 0) { a += (r() - .5) * .13; b -= .16 + r() * .2; q.push([a, b]); if (r() < .5) p.line([[a, b], [a + (r() - .5) * .2, b - .15]], 4, '#cf9a3a', { metal: 1 }); } p.line(q, 4, '#d9a441', { metal: 1 }); }
  } else if (kind === 'waves') for (let i = 0; i < 26; i++) { const q = []; for (let j = 0; j <= 20; j++) q.push([j / 20, i / 26 + .035 * sin(j * .9 + i * .5)]); p.line(q, 2.4, 'rgba(255,215,190,.5)'); }
  else if (kind === 'geo') for (let i = 0; i < 8; i++) { const a = (i + .5) / 8; p.line([[a, .12], [a + .045, .4], [a, .68], [a - .045, .4]], 5, '#dc9a3e', { close: 1 }).line([[a, .25], [a + .022, .4], [a, .55], [a - .022, .4]], 4, '#dc9a3e', { close: 1 }).line([[a + .0625, .05], [a + .0625, .95]], 4, '#dc9a3e'); }
  else if (kind === 'bright') { for (let i = 0; i < 34; i++) p.line([[i / 34, 0], [i / 34 + .012 * sin(i), .5], [i / 34, .8]], i % 4 ? 2 : 6, '#dc9a3e'); for (let i = 0; i < 12; i++) { p.x.fillStyle = '#dc922a'; p.x.beginPath(); p.x.moveTo(i / 12 * w, 0); p.x.lineTo((i + .5) / 12 * w, w * .26); p.x.lineTo((i + 1) / 12 * w, 0); p.x.fill(); } p.x.fillRect(0, 0, w, w * .07); }
  else if (kind === 'brightEnd') { for (let i = 1; i < 14; i++) p.line([[i / 14, 0], [i / 14 + .02 * sin(i * 2), .5], [i / 14, 1]], i % 3 ? 3 : 6, '#dc9a3e'); p.x.fillStyle = '#dc922a'; for (let i = 0; i < 4; i++) { p.x.beginPath(); p.x.moveTo(i / 4 * w, w); p.x.lineTo(i / 4 * w, w * .9); p.x.lineTo((i + .5) / 4 * w, w * .76); p.x.lineTo((i + 1) / 4 * w, w * .9); p.x.lineTo((i + 1) / 4 * w, w); p.x.fill(); } for (let i = 0; i < 4; i++) p.line([[i / 4, .04], [(i + .5) / 4, .18], [(i + 1) / 4, .04]], 5, '#fff2d6'); }
  else if (kind === 'plaid') { for (let i = 0; i < 60; i++) p.line([[i / 60, 0], [i / 60, 1]], 2, 'rgba(15,30,80,.4)'); for (const a of [.08, .12, .33, .37, .58, .62, .83, .87]) p.line([[a, 0], [a, 1]], 6, '#c98f4a'); for (const b of [.2, .5, .8]) p.line([[0, b], [1, b]], 3, '#d8a868'); }
  return p.mat();
}
const CAPE_KIND = { red: 'waves', white: 'geo', plum: 'cracks' }, HOOD_KIND = { stone: 'stone', red: 'waves', white: 'plain', plum: 'cracks' };

export function hoodP(a, v) { // a: -1..1 jaw to jaw over the top; v: 0 rim, 1 back
  const A = a * lerp(2.5, PI, smooth(.35, .85, v)), s = v < .28 ? lerp(.93, 1, smooth(0, .28, v)) : max(.001, cos((v - .28) / .72 * PI / 2)) ** .62;
  const ca = cos(A), low = smooth(.1, -.9, ca);
  const wr = 1 + .035 * sin(A * 5 + v * 7) * low + .02 * sin(v * 16 + A * 2);
  return [.206 * s * sin(A) * (1 + .42 * low) * wr, 1.605 + (ca > 0 ? .238 : .275) * s * ca * wr + .02 * (1 - v) * max(0, ca), lerp(.2, -.29, v ** .85) + .055 * max(0, ca) * (1 - v) - .1 * low * (1 - v)];
}

// `gear` names a set for each slot ('' for none) and a weapon. Mask follows the head piece; halo and gem follow the chest piece.
// how each weapon is carried: [shoulder forward, shoulder out, elbow], where its tip points (x < 0 is his right, z the front), how much the arm swings along
const AT_SIDE = [[-.05, -.45, -.95], [-.3, .72, .62], .2], ON_SHOULDER = [[-.5, -.34, -1.62], [-.3, .72, -.62], .05], LOW = [[.05, -.42, -.4], [-.12, -.3, .94], .16], STAFF = [[-.3, -.5, -1.12], [-.03, .99, .08], .1];
const HOLDS = { shortsword: AT_SIDE, falchion: AT_SIDE, scimitar: [AT_SIDE[0], [-.3, .55, .78], .2], longsword: ON_SHOULDER, katana: LOW, club: AT_SIDE, mace: AT_SIDE, maul: ON_SHOULDER, warhammer: ON_SHOULDER };
function holdOf(id) { // the turn of the fist: its hollow lies along the weapon, the knuckles (and with them the edge) point away from the arm
  const [arm, tip, swing] = HOLDS[id] || STAFF; return { arm, swing, hand: fist(arm, new THREE.Vector3(...tip).normalize()).hand };
}
function fist(arm, tip) { // how the hand has to turn for this, how far the wrist is from comfortable, and where the fist is, seen from the shoulder
  const s = new THREE.Quaternion().setFromEuler(new THREE.Euler(arm[0], 0, arm[1])), q = s.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(arm[2], 0, 0)));
  const x = tip.clone().negate(), y = new THREE.Vector3(0, 1, 0).applyQuaternion(q), strain = abs(x.dot(y)); y.addScaledVector(x, -x.dot(y)).normalize(); const w = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)));
  return { strain, at: new THREE.Vector3(0, -.27, 0).applyQuaternion(s).add(new THREE.Vector3(0, -.27, .012).applyQuaternion(q)).add(new THREE.Vector3(0, -.15, .05).applyQuaternion(w)), hand: q.invert().multiply(w) };
}
// Where the right hand takes the weapon off the back: found by trying, the nearest reach with the most comfortable wrist
function reachFor(N, held, type) {
  let low = 0; held.children.forEach((o) => { o.geometry.computeBoundingBox(); low = min(low, o.geometry.boundingBox.min.y); }); const sword = type === 'blade', slip = sword ? 0 : max(low + .16, -.42), tip = new THREE.Vector3(0, 1, 0).applyQuaternion(N.sheath.quaternion), goal = N.sheath.position.clone().addScaledVector(tip, slip).sub(N.shoulderR.position);
  let best = null; const tryArm = (arm) => { const f = fist(arm, tip), cost = f.at.distanceTo(goal) + .12 * f.strain + .02 * abs(arm[1]); if (!best || cost < best.cost) best = { cost, arm, hand: f.hand, off: f.at.distanceTo(goal) }; };
  const [a0, a1] = sword ? [-3.3, -1.9] : [.1, 1.3]; for (let a = a0; a <= a1; a += .14) for (let b = -1.1; b <= .31; b += .2) for (let e = -2.5; e <= -.1; e += .2) tryArm([a, b, e]);
  for (let step = .07; step > .01; step /= 2) for (let n = 0; n < 6; n++) { const [a, b, e] = best.arm; for (const [x, y, z] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) tryArm([max(a0, min(a1, a + x * step)), max(-1.2, min(.35, b + y * step)), max(-2.55, min(-.05, e + z * step))]); }
  const over = new THREE.Vector3(-.3, .83, -.47).normalize(); return { ...best, slip, over: new THREE.Quaternion().setFromUnitVectors(tip, over).multiply(N.sheath.quaternion) }; // over: on its way it passes behind the shoulder, never through him
}
const FIST = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, PI / 2, 0)), Q3 = new THREE.Quaternion(), EASY = new THREE.Quaternion().setFromEuler(new THREE.Euler(-.1, 0, 0)), FREE = { arm: [0, -.3, -.5], swing: .55, hand: EASY }, OPEN = { arm: [-.12, -.78, -1.18], swing: .07, hand: new THREE.Quaternion().setFromEuler(new THREE.Euler(-.25, 0, 0)) }; // for a stroke: the weapon stands square to the forearm
// Lays the weapon flat against whatever he wears on his back: middle of the weapon on the middle of the back, moved in until it touches
function strap(N, held, type) {
  const cell = .04, nx = 36, ny = 52, near = new Float32Array(nx * ny).fill(9), v = new THREE.Vector3(), skip = new Set([N.shoulderL, N.shoulderR, N.tail, N.book, N.ring, N.sheath, N.amulet]);
  const each = (o, f) => { const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) f(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld)); }, at = (x, y) => { const i = Math.floor(x / cell + nx / 2), j = Math.floor((y - .15) / cell); return i < 0 || j < 0 || i >= nx || j >= ny ? -1 : j * nx + i; };
  const walk = (o) => { if (skip.has(o)) return; if (o.isMesh) each(o, (p) => { for (const [a, b] of [[0, 0], [.02, .02], [-.02, .02], [.02, -.02], [-.02, -.02]]) { const k = at(p.x + a, p.y + b); if (k >= 0 && p.z < near[k]) near[k] = p.z; } }); o.children.forEach(walk); };
  N.body.updateMatrixWorld(true); walk(N.body);
  const pts = []; held.updateMatrixWorld(true); const inv = held.matrixWorld.clone().invert(); held.children.forEach((o) => each(o, (p) => pts.push(p.clone().applyMatrix4(inv))));
  const turn = type === 'blade' ? PI + .62 : -.5; let best = null; // a sword is drawn over the right shoulder, a long handle is taken at the right hip
  for (let tilt = -.3; tilt <= .31; tilt += .05) {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, 0, turn, 'XYZ')), r = pts.map((p) => p.clone().applyQuaternion(q)), b = new THREE.Box3().setFromPoints(r), dx = -(b.min.x + b.max.x) / 2, dy = 1.09 - (b.min.y + b.max.y) / 2; let z = 9, sum = 0, n = 0;
    for (const p of r) { const k = at(p.x + dx, p.y + dy); if (k >= 0 && near[k] < 0) { z = min(z, near[k] - p.z); sum += near[k] - p.z; n++; } } if (!n) continue; const gap = sum / n - z; if (!best || gap < best.gap) best = { gap, q, at: [dx, dy, z - .008] };
  }
  if (best) { N.sheath.position.set(...best.at); N.sheath.quaternion.copy(best.q); }
}

export function makeHero(gear, art) {
  const by = (k) => OUTFITS.find((q) => q.id === gear[k]) || BARE, arms = weapon(gear.weapon), C = by('chest'), D = by('head'), W = by('waist'), G = by('hand'), F = by('foot');
  const slim = !!CHEST[C.kind], bulk = C.kind === 'dragon' || C.kind === 'demon'; outline = bulk ? BULK : slim ? SLIM : PROFILE;
  let o = C; slot = 'chest';
  const r = rng(11 + o.id.length * 7), root = node('HyperLoot'), body = node('Body'); root.add(body);
  const steel = flat(slim ? '#66686d' : '#3a393d', .42, .75), pale = flat('#8b8d92', .38, .8), gold = flat('#e2a02c', .3, .92), dark = flat('#101013', .9);
  const N = { root, body, slim, bulk };

  for (const [L, s] of [['R', -1], ['L', 1]]) { const sh = N['shoulder' + L] = node('Shoulder' + L, s * (bulk ? .4 : slim ? .285 : .31), bulk ? 1.29 : 1.27, 0), el = N['elbow' + L] = node('Elbow' + L, 0, -.27, 0), ha = N['hand' + L] = node('Hand' + L, 0, -.27, .012); body.add(sh); sh.add(el); el.add(ha); }

  // ---- chest
  const robe = N.robe = node('Robe', 0, 1, 0); body.add(robe);
  if (CHEST[C.kind]) { const T = node('Armour', 0, -1, 0); robe.add(T); CHEST[C.kind](N, T, body); }
  else {
  const hemY = th => o.hem + (o.kind === 'plum' ? .13 * (1 - zig(th + PI / 6, 6)) : o.kind === 'white' ? .05 * abs(sin(th * 2)) + .1 * smooth(.35, 0, abs(th)) : .012 * sin(th * 7));
  const robeP = (hem, off, fold) => (u, v) => { const th = (u - .5) * 2 * PI, h = hem(th), y = lerp(h, 1.48, v ** 1.05), f = fold * (1 - v) ** 1.3; const p = onRobe(th, y, off + f * (sin(th * 8 + 1) * .55 + sin(th * 13) * .3)); return [p[0], p[1] - 1, p[2]]; };
  robe.add(mesh(surf(robeP(hemY, 0, .03), 72, 26, true), memo('robe' + o.id, () => robeTexture(o, r)), 'RobeCloth'));
  if (o.trim) { const q = []; for (let i = 0; i < 72; i++) q.push(robeP(hemY, .004, .03)(i / 72, 0)); robe.add(mesh(tube(q, .014, 144, 5, true), gold, 'RobeHem')); }
  if (o.kind === 'plum') {
    const p = new Paint(512, 256, '#136a80'); p.folds(12, .25, r); for (let i = 0; i < 60; i++) p.line([[i / 60, 0], [i / 60, 1]], 1.5, 'rgba(120,220,220,.3)'); for (const b of [.03, .09, .15]) p.line([[0, b], [1, b]], 7, '#36b5ae', { up: 1 });
    const h2 = th => .33 + .09 * (1 - zig(th, 7)); robe.add(mesh(surf((u, v) => { const th = (u - .5) * 2 * PI, y = lerp(h2(th), .8, v), q = onRobe(th, y, -.022 + .015 * sin(th * 8)); return [q[0], q[1] - 1, q[2]]; }, 72, 8, true), p.mat(), 'UnderSkirt'));
  }
  }
  // steel pelvis so nothing is hollow from below
  robe.add(mesh(new THREE.SphereGeometry(bulk ? .325 : slim ? .275 : .3, 20, 12).scale(1, .62, .8).translate(0, -.3, 0), steel, 'Pelvis'));

  if (o.cape) {
    const tip = th => o.kind === 'plum' ? .13 * zig(th + PI / 8, 8) + (abs(th) < .4 ? .05 : 0) : o.kind === 'white' ? .2 * smooth(.95, .3, abs(th)) * smooth(.02, .3, abs(th)) + .03 : .1 * smooth(.34, 0, abs(th)) + .02 * zig(th, 20);
    const capeP = (u, v) => { const th = (u - .5) * 2 * PI, y0 = 1.2 - tip(th), y = lerp(y0, 1.475, v), k = clamp((1.475 - y) / .3), rr = lerp(.165, .455, k ** .72) - .02 * max(0, k - 1); return [rr * sin(th), y, rr * lerp(.95, .79, k) * cos(th) + .015]; };
    body.add(mesh(surf(capeP, 96, 14, true), cloth(o, o.cape, r, CAPE_KIND[o.kind], 1024), 'ShoulderCape'));
    const q = []; for (let i = 0; i < 128; i++) q.push(capeP(i / 128, 0)); body.add(mesh(tube(q, .016, 256, 5, true), gold, 'CapeTrim'));
  }
  // ---- waist
  o = W; slot = 'waist';
  if (WAIST[W.kind]) WAIST[W.kind](N, body);
  if (W.kind === 'stone') {
    // belt, draped sash and crossed straps
    const belt = new Paint(512, 64, '#232326'); belt.line([[0, .2], [1, .2]], 5, '#5a5b60', { up: 1 }).line([[0, .8], [1, .8]], 5, '#5a5b60', { up: 1 }).line([[0, .5], [1, .5]], 3, '#101012', { up: -1 });
    body.add(mesh(surf((u, v) => onRobe((u - .5) * 2 * PI, .9 + v * .1, .016), 64, 3, true), belt.mat(), 'Belt'));
    const sash = cloth(o, '#a5a8b0', r, 'stone', 1024);
    body.add(mesh(surf((u, v) => { const th = (u - .5) * 2 * PI, a = min(abs(th), 2 * PI - abs(th)), drop = .06 + .15 * smooth(.02, .9, a) + .06 * smooth(1.6, 3.1, a), y = lerp(.9 - drop, .925, v); return onRobe(th, y, .03 + .012 * sin(v * 15 + a * 3)); }, 84, 14, true), sash, 'Sash'));
    const strap = flat('#28282b', .8);
    for (const s of [-1, 1]) for (const back of [0, PI]) body.add(mesh(surf((u, v) => { const t = u, th = back + s * lerp(.62, -.72, t) * (back ? -1 : 1), y = lerp(1.37, .94, t) + (v - .5) * .062; return onRobe(th, y, .013 + (s > 0 ? .006 : 0)); }, 24, 2), Object.assign(strap, { side: THREE.DoubleSide }), 'Strap'));
  }
  // cloth hanging down the back
  if (o.back) {
    const back = N.back = node('BackCloth', 0, 1.38, -.2); body.add(back);
    const bot = o.kind === 'red' ? .2 : .34, len = 1.38 - bot;
    const m = cloth(o, o.back, r, o.kind === 'red' ? 'plaid' : o.kind === 'white' ? 'brightEnd' : 'waves', 512);
    back.add(mesh(surf((u, v) => { const w = lerp(.36, .2, v), a = (u - .5) * 2, y = -len * (1 - v) + (o.kind === 'white' && v < .02 ? .08 * abs(a) : 0); return [-a * w, y, -.27 * (1 - v) ** .55 + .1 * a * a * (1 - v * .3) + .018 * sin(a * 9) * (1 - v) - .015]; }, 26, 16), m, 'Cloak'));
    if (o.kind === 'red') { const g = []; for (let i = 0; i <= 26; i++) { const a = (i / 26 - .5) * 2; back.add(mesh(new THREE.ConeGeometry(.012, .08, 4).rotateX(PI).translate(-a * .36, -len - .035, -.285 + .1 * a * a + .018 * sin(a * 9)), m, 'Fringe')); } }
  }

  // ---- head
  o = D; slot = 'head';
  const head = N.head = node('Head', 0, 1.42, 0), H = node('HeadParts', 0, -1.42, 0); body.add(head); head.add(H);
  H.add(mesh(surf((u, v) => { const th = (u - .5) * 2 * PI, y = lerp(1.36, 1.81, v), s = v < .55 ? 1 : sqrt(max(0, 1 - ((v - .55) / .45) ** 2)); return [.148 * s * sin(th), y, .15 * s * cos(th)]; }, 28, 16, true), steel, 'Skull'));
  const plate = d => surf((u, v) => { const x = (u - .5) * .345, y = 1.42 + v * .4, a = x / .22, b = (y - 1.6) / .3; return [x, y, .185 * sqrt(max(0, 1 - a * a * .8 - b * b * .45)) + d]; }, 14, 14);
  if (D.kind !== 'chain' && D.kind !== 'dragon') { // the full helm and the dragon's jaw bring their own face
  for (let i = 0; i < 6; i++) H.add(mesh(plate(-.028 + i * .006), new THREE.MeshStandardMaterial({ map: art['face-' + o.face], alphaTest: .55, side: THREE.DoubleSide, color: i < 5 ? '#6b5a4c' : '#fff', roughness: .42, metalness: i < 5 ? .2 : .25 }), 'Mask' + i));
  const eye = mesh(plate(.007), new THREE.MeshStandardMaterial({ map: art['eye-' + o.eye], emissiveMap: art['eye-' + o.eye], color: o.tint || '#fff', emissive: o.tint || '#fff', emissiveIntensity: 1.15, alphaTest: .4, roughness: .3 }), 'Eyes'); eye.castShadow = false; H.add(eye);
  }
  if (HEAD[D.kind]) HEAD[D.kind](N, H);
  else {
  const hoodMat = cloth(o, o.hood, r, HOOD_KIND[o.kind], 1024), inner = flat(o.hoodIn, .95);
  const shell = surf((u, v) => hoodP(1 - u * 2, 1 - v), 56, 26);
  for (let i = 0, n = shell.attributes.normal; i < 57 * 2; i++) n.setXYZ(i, 0, 0, -1);
  H.add(mesh(shell, hoodMat, 'Hood'));
  H.add(mesh(surf((u, v) => { const p = hoodP(u * 2 - 1, (1 - v) * .9); return [p[0] * .95, 1.6 + (p[1] - 1.6) * .95, p[2] * .95 + .004]; }, 40, 18), inner, 'HoodLining'));
  const rim = []; for (let i = 0; i <= 40; i++) rim.push(hoodP(i / 20 - 1, 0));
  H.add(mesh(tube(rim, o.trim && o.kind !== 'red' ? .017 : .02, 70, 6), o.trim && o.kind !== 'red' ? gold : flat(o.kind === 'red' ? '#cf95a0' : '#5d5e62', .9), 'HoodRim'));
  // folds of the hood resting on the shoulders
  H.add(mesh(surf((u, v) => { const th = (u - .5) * 2 * PI, b = smooth(-.3, 1, -cos(th)), y = lerp(1.37 - .05 * b, 1.56, v), rr = lerp(.25 + .06 * b, .205, v ** .7) + .02 * sin(v * PI) + .008 * sin(th * 6); return [rr * sin(th) * 1.05, y - .13 * smooth(.2, 1, cos(th)), rr * cos(th) * .95 - .01]; }, 44, 8, true), hoodMat, 'HoodDrape'));
  }
  o = W; slot = 'waist';
  if (o.kind === 'stone') {
    const p = new Paint(1024, 128, '#29251f', .5); for (let i = 0; i < 18; i++) p.gold([[i / 18, .2], [(i + .5) / 18, .8], [(i + 1) / 18, .2]], 6).gold([[i / 18, .8], [(i + .5) / 18, .2], [(i + 1) / 18, .8]], 6); p.gold([[0, .06], [1, .06]], 10).gold([[0, .94], [1, .94]], 10);
    H.add(mesh(surf((u, v) => { const th = (u - .5) * 2 * PI, rr = lerp(.232, .2, v); return [rr * sin(th), 1.375 + v * .085, rr * cos(th) * .98 + .015]; }, 48, 3, true), p.mat(), 'Collar'));
  } else if (!WAIST[W.kind]) {
    const sc = cloth(o, o.scarf, r, o.kind === 'red' ? 'plaid' : o.kind === 'white' ? 'bright' : 'waves');
    H.add(mesh(surf((u, v) => { const th = (u - .5) * 2 * PI, y = 1.325 + v * .17 - .035 * cos(th), rr = .2 + .05 * sin(v * PI) + .018 * abs(sin(v * PI * 2.6 + th * .7)) - .04 * smooth(-.2, -.8, cos(th)); return [rr * sin(th) * 1.05, y, rr * cos(th) + .012]; }, 48, 16, true), sc, 'Scarf'));
    H.add(mesh(surf((u, v) => { const th = (u - .5) * 2 * PI, y = 1.265 + v * .14 - .03 * cos(th), rr = .262 + .062 * sin(v * PI) + .01 * sin(th * 5 + v * 5) - .07 * smooth(-.2, -.8, cos(th)); return [rr * sin(th) * 1.08, y, rr * cos(th) + .02]; }, 48, 10, true), sc, 'ScarfFold'));
  }
  // ---- amulet and halo go with the chest piece
  o = C; slot = 'style';
  const am = N.amulet = node('Amulet', 0, 1.25, o.cape || bulk ? .4 : slim ? .3 : .335); body.add(am);
  const plain = o.kind === 'bare'; if (!plain) { am.add(mesh(new THREE.OctahedronGeometry(.045, 0).scale(.85, 1.25, .8), flat(o.gem, .12, .1, { emissive: o.gem, emissiveIntensity: .55, flatShading: true }), 'Gem'));
  for (const q of [[.3, .5, .4], [1.2, .2, -.6], [-.5, 1.1, .2]]) am.add(mesh(new THREE.TorusGeometry(.056, .0075, 6, 22).rotateX(q[0]).rotateY(q[1]).rotateZ(q[2]), gold, 'AmuletWire')); }

  // halo / crown
  const ring = N.ring = node('Ring', 0, 2, 0); body.add(ring);
  const rm = flat(o.ring, .28, o.kind === 'stone' ? .5 : .9, { flatShading: true, emissive: o.ring, emissiveIntensity: o.kind === 'stone' ? 0 : .22 });
  if (!plain) ring.add(mesh(new THREE.TorusGeometry(.125, .021, 6, 8).rotateX(PI / 2).scale(1, .8, 1), rm, 'Halo'));
  if (o.crown) for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; ring.add(mesh(new THREE.ConeGeometry(.034, i % 2 ? .07 : .12, 4).translate(sin(a) * .125, i % 2 ? .04 : .065, cos(a) * .125), rm, 'Spike')); }
  else if (o.kind !== 'stone' && !plain) for (const a of [.6, 2.4, 4.4]) ring.add(mesh(new THREE.OctahedronGeometry(.016).translate(sin(a) * .17, .01, cos(a) * .17), rm, 'Shard'));

  // arms: side -1 is the character's right, which holds the weapon
  const armour = !!CHEST[C.kind], plainHand = !HAND[G.kind];
  const sleeveMat = armour ? null : o.kind === 'stone' ? cloth(o, o.robe, r, 'stone', 1024) : cloth(o, o.robe, r, 'plain');
  const inMat = armour ? null : flat(o.kind === 'stone' ? '#1b1b1e' : new THREE.Color(o.robe).multiplyScalar(.35), .95, 0, { side: THREE.DoubleSide });
  const glove = memo('glove' + G.id, () => { const gl = new Paint(256, 256, G.glove, G.kind === 'chain' ? .35 : .75); if (G.kind === 'chain') { gl.y.fillStyle = 'rgb(0,90,200)'; gl.y.fillRect(0, 0, 256, 256); } gl.grain(700, .16, r); const m = gl.mat({}, 1); m.side = THREE.FrontSide; return m; });
  for (const s of [-1, 1]) {
    const L = s < 0 ? 'R' : 'L', sh = N['shoulder' + L], el = N['elbow' + L], ha = N['hand' + L];
    slot = 'chest';
    if (!armour) {
    sh.add(mesh(surf((u, v) => { const th = (u - .5) * 2 * PI, y = lerp(-.3, .07, v), rr = v > .72 ? .138 * sqrt(max(0, 1 - ((v - .72) / .28) ** 2)) : lerp(.128, .138, v) + .007 * sin(v * 26 + th); return [rr * sin(th), y, rr * cos(th)]; }, 26, 18, true), sleeveMat, 'Sleeve'));
    const bell = (k, e) => (u, v) => { const th = (u - .5) * 2 * PI, t = 1 - v, rr = (lerp(.13, .165, t ** 1.4) + .008 * sin(th * 5) * t) * k; return [rr * sin(th), lerp(.05, -.215, t) + e - .05 * t * max(0, -cos(th)), rr * cos(th) * (1 + .5 * t * max(0, -cos(th))) - .015 * t]; };
    el.add(mesh(surf(bell(1, 0), 32, 12, true), sleeveMat, 'BellSleeve'), mesh(surf((u, v) => bell(.93, .004)(1 - u, v), 32, 8, true), inMat, 'SleeveLining'));
    const q = []; for (let i = 0; i < 36; i++) q.push(bell(1, 0)(i / 36, 0)); el.add(mesh(tube(q, o.trim ? .016 : .011, 72, 5, true), o.trim ? gold : flat('#6b6c70', .9), 'SleeveTrim'));
    el.add(mesh(new THREE.CylinderGeometry(.062, .07, .24, 14).translate(0, -.13, 0), steel, 'Forearm'));
    sh.add(mesh(new THREE.SphereGeometry(.127, 18, 14).translate(0, -.27, 0), sleeveMat, 'ElbowCloth'));
    }
    slot = 'hand';
    if (HAND[G.kind]) HAND[G.kind](ha, s);
    ha.add(mesh(new THREE.CylinderGeometry(.075, .086, .1, 16).translate(0, .03, 0), glove, 'Cuff'));
    if (plainHand) ha.add(mesh(new THREE.TorusGeometry(.083, .011, 6, 20).rotateX(PI / 2).translate(0, .075, 0), G.trim ? gold : pale, 'CuffRing'));
    ha.add(mesh(new THREE.SphereGeometry(.09, 18, 14).scale(1, .95, .62).translate(0, -.075, 0), glove, 'Palm'));
    const bone = (a, b, rad) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), l = d.length(); const g = new THREE.CapsuleGeometry(rad, l, 4, 9); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); return g.translate(...A.add(B).multiplyScalar(.5).toArray()); };
    const open = s < 0 && arms?.type === 'book', curl = open ? [.25, .4, .45] : s < 0 ? [.95, 1.5, 1.2] : [.75, 1.5, 1.3];
    for (let f = 0; f < 4; f++) { let a = 0, p = [(f - 1.5) * .043, -.125 + abs(f - 1.4) * .009, .004]; const sp = (f - 1.5) * (open ? .16 : 0); [.056, .046, .034].forEach((l, i) => { a += curl[i] * (open ? 1 + f * .08 : 1); const e = [p[0] + sp * l, p[1] - cos(a) * l, p[2] + sin(a) * l]; ha.add(mesh(bone(p, e, .0245 - i * .002), glove, 'Finger')); p = e; }); }
    const tx = s < 0 ? -1 : -1; ha.add(mesh(bone([tx * .06, -.04, .02], [tx * .112, -.085, .05], .027), glove, 'Thumb'), mesh(bone([tx * .112, -.085, .05], [tx * (open ? .125 : .06), -.135, open ? .085 : .09], .024), glove, 'Thumb'));
  }

  // ---- feet
  const fat = bulk ? 1.2 : 1;
  o = F; slot = 'foot';
  const boot = memo('boot' + F.id, () => { const bt = new Paint(256, 256, o.boot, o.kind === 'demon' ? .18 : o.kind === 'chain' ? .35 : .82); if (o.kind === 'chain') { bt.y.fillStyle = 'rgb(0,90,200)'; bt.y.fillRect(0, 0, 256, 256); } bt.grain(900, .2, r).folds(6, .2, r); return bt.mat({}, 1); }); const cuffM = o.trim && o.kind !== 'red' ? gold : flat(o.cuff, .85), sole = flat(o.kind === 'red' ? '#4d1f16' : '#26262a', .9);
  for (const s of [-1, 1]) {
    const L = s < 0 ? 'R' : 'L', hip = N['hip' + L] = node('Hip' + L, s * (bulk ? .19 : slim ? .165 : .185), .62, 0), kn = N['knee' + L] = node('Knee' + L, 0, -.27, 0); root.add(hip); hip.add(kn);
    hip.add(mesh(new THREE.CapsuleGeometry(.108, .16, 6, 18).scale(fat, 1, fat).translate(0, -.1, 0), steel, 'Thigh'), mesh(new THREE.SphereGeometry(.082, 16, 12).translate(0, -.27, 0), pale, 'KneeJoint'));
    if (slim) hip.add(mesh(new THREE.CylinderGeometry(.112 * fat, .092 * fat, .17, 20).translate(0, -.125, 0), steel, 'ThighPlate'), mesh(new THREE.CylinderGeometry(.122 * fat, .12 * fat, .045, 22).translate(0, -.045, 0), pale, 'ThighRing'));
    kn.add(mesh(new THREE.TorusGeometry(.094, .024, 8, 24).rotateX(PI / 2).translate(0, -.05, 0), pale, 'ShinRing'), mesh(new THREE.CylinderGeometry(.09, .08, .16, 18).translate(0, -.1, 0), steel, 'Shin'));
    const tall = o.kind === 'red' ? .03 : o.kind === 'stone' ? .05 : .11;
    kn.add(mesh(surf((u, v) => { const th = (u - .5) * 2 * PI, y = lerp(-.3, -tall, v), rr = lerp(.098, .112, v); return [rr * sin(th), y, rr * cos(th) * 1.05]; }, 24, 5, true), boot, 'BootShaft'));
    if (FOOT[F.kind]) FOOT[F.kind](kn, s);
    else kn.add(mesh(new THREE.TorusGeometry(.112, o.kind === 'stone' ? .03 : .02, 8, 24).rotateX(PI / 2).scale(1, o.kind === 'stone' ? 1.7 : 1.2, 1.05).translate(0, -tall - .015, 0), cuffM, 'BootCuff'));
    const toe = k => surf((u, v) => { const th = (u - .5) * 2 * PI, f = max(0, cos(th)), h = (.155 - .05 * f) * k, a = v * PI / 2, c = cos(a) ** .55; return [(.112 + .012 * k) * c * sin(th), -.35 + h * sin(a) , (.115 + .125 * f) * c * cos(th) + .02]; }, 28, 10, true);
    kn.add(mesh(toe(1), boot, 'Boot'), mesh(new THREE.CylinderGeometry(1, 1, .025, 28).scale(.128, 1, .18).translate(0, -.34, .075), sole, 'Sole'));
    if (o.kind !== 'stone' && !FOOT[F.kind]) kn.add(mesh(new THREE.TorusGeometry(.107, .01, 6, 22).rotateX(PI / 2 + .45).translate(0, -.24, .015), cuffM, 'BootStrap'));
  }

  // weapon: in the fist, on the back while both hands are busy; books float beside the hero
  o = C; slot = 'weapon';
  const bk = N.book = node('Book', -.6, 1.62, .3); body.add(bk); const bi = N.bookIn = node('BookParts'); bk.add(bi);
  const mount = N.mount = node('Mount', 0, -.15, .05); mount.rotation.z = PI / 2; N.handR.add(mount);
  const held = N.weapon = node('Weapon'), tool = N.tool = node('Pickaxe'); const grip = N.grip = node('Grip'); if (arms?.type === 'wand') grip.rotation.y = -PI / 2; const cutter = N.cutter = node('Sickle'); mount.add(grip, tool, cutter); grip.add(held); pickaxe(tool); sickle(cutter); tool.visible = cutter.visible = false;
  const sheath = N.sheath = node('Sheath', 0, 1.09, -.4); body.add(sheath);
  arm(gear.weapon, held, bi, art); if (arms && arms.type !== 'book') { N.hold = holdOf(arms.id); strap(N, held, arms.type); N.reach = reachFor(N, held, arms.type); }
  if (SLOTS.every((k) => gear[k] === gear.head)) { slot = 'set'; crown(gear.head, N); } // all five of one kind
  const glow = arms?.glow || o.glow || '#8fe9ff';
  root.userData = { N, glow, hold: arms?.type || '', stride: o.hem < .25 ? .6 : 1, ringY: D.kind === 'dragon' ? 2.06 : D.kind === 'demon' ? 2.12 : 2 }; // long robes take shorter steps
  return root;
}

// ph: stride phase, w: 0..1 walking, c: 0..1 progress of a cast (0 = none), t: seconds
export function poseHero(root, t, ph, w, c = 0) {
  root.userData.stroke = c > 0; const N = root.userData.N, g = w * root.userData.stride, S = sin(ph), K = cos(ph), k = c > 0 ? sin(PI * c) ** .6 : 0, br = sin(t * 1.9);
  N.hipL.rotation.x = -S * .62 * g; N.hipR.rotation.x = S * .62 * g;
  N.kneeL.rotation.x = g * (.12 + .75 * max(0, K)); N.kneeR.rotation.x = g * (.12 + .75 * max(0, -K));
  N.body.position.y = .035 * abs(K) * w - .02 * w + br * .006 * (1 - w) + .04 * k;
  N.body.rotation.set(.07 * w - .08 * k, S * .09 * w, S * -.045 * w);
  N.robe.rotation.set(.03 * w, 0, S * .05 * w); if (N.back) N.back.rotation.x = .02 + .2 * w + .03 * sin(ph * 2) * w + br * .01; if (N.tail) N.back.rotation.y = sin(t * 1.3) * .13 - S * .16 * w;
  N.head.rotation.set(-.05 * w + br * .015 - .1 * k, -S * .06 * w + sin(t * .55) * .12 * (1 - w) * (1 - k), sin(t * .8) * .02);
  const u = root.userData, cut = c > 0 && u.cut, hold = cut ? 'cut' : u.s >= .5 && u.hold !== 'book' ? '' : u.hold; // cut: with the sickle. The weapon on his back leaves the hand free
  if (hold === 'book') { N.shoulderR.rotation.set(-.12 + br * .02 + S * -.07 * w - 1.15 * k, 0, -.78 - .2 * k); N.elbowR.rotation.set(-1.18 + br * .03 + .55 * k, 0, 0); N.handR.rotation.set(-.25, 0, 0); }
  else if (!hold) { N.shoulderR.rotation.set(S * -.55 * w + br * .02 - 1.5 * k, 0, -.3 - .2 * k); N.elbowR.rotation.set(-.5 - .25 * max(0, S) * w, 0, 0); N.handR.rotation.set(-.1, 0, 0); }
  else if (hold === 'wand') { const { arm: A, swing, hand } = N.hold; N.shoulderR.rotation.set(A[0] + br * .02 - S * swing * w - 1.2 * k, 0, A[1] + .15 * k); N.elbowR.rotation.set(A[2] + br * .02 + .67 * k, 0, 0); N.handR.quaternion.copy(hand).slerp(FIST, k); }
  else { // up, a stroke, and back again
    const a = smooth(0, .27, c), b = smooth(.27, .4, c), d = smooth(.6, 1, c), m = a - d, { arm: A, swing, hand } = cut ? u.hold === 'book' ? OPEN : FREE : N.hold; N.shoulderR.rotation.set(lerp(A[0], -.08, m) + br * .02 - S * swing * w - 2.3 * a + 1.5 * b + .8 * d, 0, lerp(A[1], -.3, m)); N.elbowR.rotation.set(lerp(A[2], -1.08, m) + br * .02 + .45 * a + .35 * b - .8 * d, 0, 0); N.handR.quaternion.copy(hand).slerp(FIST, m); N.body.rotation.y += .45 * a - 1.05 * b + .6 * d;
  }
  N.shoulderL.rotation.set(S * .55 * w + br * .02 - .55 * k, 0, .52 + .5 * k); N.elbowL.rotation.set(-.62 - .25 * max(0, -S) * w, 0, 0);
  const a = c * PI * 4, R = .95 * k; // while casting the book circles the body
  N.book.position.set(lerp(-.6, -cos(a) * 1.0, k), 1.66 + sin(t * 1.7) * .035 - .5 * k, lerp(.36, sin(a) * 1.0, k));
  N.book.rotation.set(sin(t * 1.1) * .06, sin(t * .7) * .18 + a, sin(t * 1.3) * .05);
  N.ring.position.y = root.userData.ringY + sin(t * 1.5 + 1) * .02; N.ring.rotation.set(.16, t * .5, .1);
  if (N.glow) N.glow(t); if (N.wings) { const f = .07 * sin(t * 1.15) + .1 * w * sin(ph * 2) - .1 * w + .5 * k; N.wings.visible = true; N.wingL.rotation.set(0, -f, f * .3); N.wingR.rotation.set(0, f, -f * .3); } // the wings breathe, and open with every stroke
}

// ---- the fights in the dungeon: how he strikes and what his skills look like, laid over poseHero. c: 0..1 how far into the move
const DW = new THREE.Vector3(), DV = new THREE.Vector3(), QW = new THREE.Quaternion(), TURN = PI * 2;
export function poseFight(root, move, c, t, turns = 1) {
  const u = root.userData, N = u.N, B = N.body.position, size = root.scale.x, K = smooth(0, .12, c) * (1 - smooth(.86, 1, c)), up = (a, b) => smooth(a, b, c), book = u.hold === 'book'; root.position.set(0, 0, 0); root.rotation.set(0, 0, 0); if (!move) return;
  const to = (o, x, y, z, k = K) => { const r = o.rotation; r.set(lerp(r.x, x, k), lerp(r.y, y, k), lerp(r.z, z, k)); };
  const point = (x, y, z, k = K) => { if (book) return; DW.set(0, 1, 0).applyQuaternion(N.grip.quaternion).applyQuaternion(N.mount.quaternion); N.handR.quaternion.slerp(QW.setFromUnitVectors(DW, DV.set(x, y, z).normalize()), k); }; // where the weapon points, seen from the fist: 0,-1,0 goes on along the arm
  const legs = (wide, low, step = 0) => { for (const [L, q] of [['L', 1], ['R', -1]]) { to(N['hip' + L], -low * .55 - step * q, 0, q * wide); to(N['knee' + L], low, 0, 0); } B.y -= .2 * low * K; };
  const arms = (rx, rz, re, lx, lz, le) => { to(N.shoulderR, rx, 0, rz); to(N.elbowR, re, 0, 0); to(N.shoulderL, lx, 0, lz); to(N.elbowL, le, 0, 0); };
  const air = (h, a, b) => { root.position.y = h * size * Math.sin(PI * clamp((c - a) / (b - a))); };
  if (move === 'spin') { const s = up(.1, .84); arms(-.35, -1.5, -.05, -.2, 1.35, -.15); point(0, -1, .12); legs(.28, .5); to(N.body, .16, 0, .08); root.rotation.y = -TURN * turns * s; air(.16, .1, .84); }
  else if (move === 'turn') { arms(-.5, -1.4, -.1, -.3, 1.1, -.4); point(0, -1, .15); legs(.22, .4); to(N.body, .12, 0, 0); root.rotation.y = -TURN * up(.08, .62); }
  else if (move === 'slash') { const m = up(.18, .44); arms(-1.1 - .35 * m, lerp(-1.75, .75, m), -.12, .35, .75, -.7); point(0, -1, .1); legs(.2, .35, .3); to(N.body, .16, lerp(-.75, .8, m), 0); }
  else if (move === 'smash') { const m = up(.24, .42); arms(lerp(-3.0, -.85, m), -.12, lerp(-.7, -.1, m), lerp(-2.8, -.8, m), .1, -.5); point(0, -1, lerp(-.5, .35, m)); legs(.18, .3 + .5 * m); to(N.body, lerp(-.25, .45, m), 0, 0); air(.4, .08, .42); }
  else if (move === 'poke') { const m = up(.1, .34); arms(lerp(-.7, -1.62, m), lerp(-.4, -.05, m), lerp(-1.6, -.05, m), -.3 + .9 * m, .6, -.8); point(0, -1, .1); legs(.12, .35, .4 * m); to(N.body, .2 * m, lerp(-.5, .25, m), 0); }
  else if (move === 'circle') { arms(-2.2 + .5 * Math.cos(c * TURN * 1.5), -.4 + .5 * Math.sin(c * TURN * 1.5), -.3, -.5, .8, -.5); point(0, -1, .2); to(N.body, -.1, .3 * Math.sin(c * TURN), 0); air(.1, .1, .8); }
  else if (move === 'sweep') { const m = up(.34, .56); arms(-1.0 - .3 * m, lerp(-1.95, .85, m), -.1, lerp(-.9, .6, m), .9, -.4); point(0, -1, .05); legs(.3, .75); to(N.body, .12, lerp(-1.0, .9, m), 0); root.rotation.y = lerp(.45, -.45, m) * -K; }
  else if (move === 'bat') { const m = up(.3, .6); arms(-1.35, lerp(-1.4, .4, m), -.2, -1.2, lerp(.2, -.6, m), -.9); point(0, -1, .15); legs(.32, .55); to(N.body, .1, lerp(-.8, .7, m), 0); root.rotation.y = -TURN * up(.12, .58); }
  else if (move === 'dash') { const m = up(.22, .4), n = up(.48, .62); arms(lerp(.7, -1.1, m) - .4 * n, lerp(-1.1, .6, m) - 1.9 * n, -.15, .9, .5, -.4); point(0, -1, .1); legs(.1, .7, .55); to(N.body, .5 - .25 * n, lerp(-.6, .6, m) - 1.1 * n, 0); }
  else if (move === 'draw') { const m = up(.3, .4); arms(lerp(-.75, -.95, m), lerp(.55, -1.5, m), lerp(-1.3, -.08, m), lerp(-.7, .3, m), lerp(-.25, .9, m), lerp(-1.3, -.3, m)); point(lerp(-.6, 0, m), lerp(-.2, -1, m), lerp(-.8, .05, m)); legs(.22, 1.05 - .35 * m, .45); to(N.body, .42 - .15 * m, lerp(.75, -.45, m), 0); to(N.head, -.2, lerp(-.5, .3, m), 0); }
  else if (move === 'leap' || move === 'flip') { const e = move === 'flip' ? .58 : .54, m = up(e - .1, e + .02), f = up(.14, .28) * (1 - m); arms(lerp(-2.95, -.75, m), -.1, lerp(-.6, -.05, m), lerp(-2.8, -.7, m), .06, lerp(-.7, -.4, m)); point(0, -1, lerp(-.4, .3, m)); legs(.2, .55 + .7 * f + .35 * m); to(N.body, lerp(-.3, .6, m), 0, 0); air(move === 'flip' ? 1.75 : 1.35, .16, e); if (move === 'flip') { const a = TURN * up(.2, e - .06), h = .85 * size; root.rotation.x = a; root.position.y += h * (1 - Math.cos(a)); root.position.z = -h * Math.sin(a); } }
  else if (move === 'raise') { const m = up(.12, .4); arms(lerp(-.6, -2.95, m), -.15, -.12, lerp(-.4, -2.6, m), .35, -.2); point(0, -1, .05); to(N.body, -.16, 0, 0); to(N.head, -.35, 0, 0); legs(.12, .25, .15); air(.34, .1, .95); }
  else if (move === 'plant') { const m = up(.36, .5); arms(lerp(-2.7, -.95, m), -.1, lerp(-.3, -.5, m), lerp(-2.5, -.9, m), .1, -.6); point(0, lerp(-1, .15, m), lerp(-.1, -1, m)); legs(.16, .3 + .8 * m, .3 * m); to(N.body, lerp(-.15, .35, m), 0, 0); air(.5, .08, .46); }
  else if (move === 'aim') { const j = Math.sin(t * 47) * .02; arms(-1.6 + j, -.05, -.05, -1.45, -.35, -.35); point(0, -1, .08); legs(.26, .6, .35); to(N.body, -.12 + j, .2, 0); }
  else if (move === 'read' || move === 'lift') { const m = up(.14, .45), high = move === 'lift'; arms(high ? -2.5 * m - .3 : -1.5, high ? -.75 : -.3, -.2, high ? -2.5 * m - .3 : -1.5, high ? .75 : .3, -.2); to(N.body, high ? -.16 : .08, 0, 0); to(N.head, high ? -.3 : .1, 0, 0); legs(.1, .3, .2); air(high ? .55 : .2, .08, .95); N.book.position.lerp(DV.set(0, high ? 2.75 : 1.4, high ? .1 : .95), K); N.book.rotation.set(0, high ? c * TURN * 2 : Math.sin(t * 30) * .05, 0); }
}

// what the body does besides walking, laid over poseHero. kind: fish, garden, sit or sleep; k: 0..1 how far into it; p: the movement of the moment
export function poseAct(root, kind, k, t, p = 0) { act(root, kind, k, t, p); carry(root, kind, k, t); const N = root.userData.N, rest = k > .3 && (kind === 'sleep' || kind === 'sit'); if (N.aura) N.aura.visible = !rest; if (N.wings) { N.wings.visible = !(rest && kind === 'sleep'); if (rest) { N.wingL.rotation.set(0, .9 * k, 0); N.wingR.rotation.set(0, -.9 * k, 0); } } }
// The weapon goes from the hand to the back and from there to the hand again: s 0 in the hand, 1 on the back, half way the hand is at the back
const QA = new THREE.Quaternion(), QB = new THREE.Quaternion(), PA = new THREE.Vector3(), PB = new THREE.Vector3(), MA = new THREE.Matrix4(), SA = new THREE.Vector3();
function carry(root, kind, k, t) {
  const u = root.userData, N = u.N, W = N.weapon, busy = kind && k > .4, asleep = busy && kind === 'sleep'; const cut = u.stroke && u.cut, free = !N.reach || u.s >= .5; N.tool.visible = !!busy && kind === 'dig' && free; N.cutter.visible = !!cut && free; W.visible = !asleep; if (!N.reach) return;
  const back = busy || cut || u.away, now = u.stroke, dt = t - (u.t ?? -99); u.t = t; if (back) u.rest = 0; else u.rest = (u.rest || 0) + max(0, dt); // away: he is at work, or on his way there. Afterwards he waits a while before he draws
  let s = u.s ?? 0; if (dt < 0 || dt > 1 || asleep) s = back ? 1 : 0; else { if (back) u.way = 1; else if (now || u.rest > 4) u.way = 0; s = u.way ? min(1, s + dt / (cut ? .25 : .85)) : max(0, s - dt / (u.stroke ? .3 : .85)); } u.s = s; // what he has begun he finishes
  const home = (o) => { if (W.parent !== o) o.add(W); W.position.set(0, 0, 0); W.quaternion.identity(); }, R = N.reach;
  if (s > 0 && s < 1) { const r = smooth(0, .42, s) * (1 - smooth(.58, 1, s)); for (const [o, x, z] of [[N.shoulderR, R.arm[0], R.arm[1]], [N.elbowR, R.arm[2], 0]]) o.rotation.set(lerp(o.rotation.x, x, r), lerp(o.rotation.y, 0, r), lerp(o.rotation.z, z, r)); N.handR.quaternion.slerp(R.hand, r); N.body.rotation.y += .16 * r; }
  if (s <= 0) return home(N.grip); if (s >= .5) return home(N.sheath);
  if (W.parent !== N.body) N.body.add(W); MA.identity(); for (const o of [N.shoulderR, N.elbowR, N.handR, N.mount, N.grip]) { o.updateMatrix(); MA.multiply(o.matrix); } MA.decompose(PA, QA, SA);
  if (s < .28) QA.slerp(R.over, smooth(0, .28, s)); else QA.copy(R.over).slerp(N.sheath.quaternion, smooth(.28, .48, s));
  PB.set(0, -R.slip * smooth(.05, .4, s), 0).applyQuaternion(QA); W.position.copy(PA).add(PB).lerp(N.sheath.position, smooth(.38, .5, s)); W.quaternion.copy(QA);
}
function act(root, kind, k, t, p = 0) {
  const N = root.userData.N, B = N.body.position, hold = root.userData.hold, free = hold !== 'book'; B.z = B.x = 0; root.position.set(0, 0, 0); root.rotation.y = 0;
  if (!kind || k <= 0) return;
  const to = (o, x, y, z) => { const r = o.rotation; if (o === N.handR) { o.quaternion.slerp(Q3.setFromEuler(E3.set(x, y, z)), k); return; } r.set(lerp(r.x, x, k), lerp(r.y, y, k), lerp(r.z, z, k)); };
  const bend = (a) => { to(N.body, a, 0, 0); B.y += .62 * (1 - cos(a)) * k; B.z = -.62 * sin(a) * k; }; // from the hips
  if (free && kind !== 'dig') { to(N.handR, -.15, 0, 0); if (kind === 'fish') { to(N.shoulderR, -.15, 0, -.3); to(N.elbowR, -.7, 0, 0); } }
  if (kind === 'reach') { bend(-.05); to(N.shoulderR, -2.5 - p * .2, 0, .06); to(N.elbowR, -.15 - p * .35, 0, 0); to(N.shoulderL, -2.35 - p * .25, 0, -.06); to(N.elbowL, -.2 - p * .3, 0, 0); to(N.head, -.35, 0, 0); }
  else if (kind === 'dig') { bend(.02 + p * .3); to(N.shoulderR, -2.5 + p * 1.55, 0, -.12); to(N.elbowR, -.75 + p * .4, 0, 0); to(N.handR, 0, PI / 2, 0); to(N.shoulderL, -1.9 + p * 1.1, 0, .05); to(N.elbowL, -1.0 + p * .4, 0, 0); to(N.head, .1, 0, 0); if (!free) N.book.position.lerp(V3.set(.95, 1.5, .1), k); }
  else if (DANCES[kind]) { // p: seconds
    const m = moves(kind, p), size = root.scale.x, leg = .31; for (const [L, q, a, l] of [['L', 1, 0, 10], ['R', -1, 5, 14]]) { to(N['shoulder' + L], m[a], 0, q * m[a + 1]); to(N['elbow' + L], m[a + 2], 0, q * m[a + 3]); to(N['hand' + L], 0, 0, q * m[a + 4] * .6); to(N['hip' + L], m[l], 0, q * m[l + 1]); to(N['knee' + L], m[l + 2], 0, q * m[l + 3]); }
    bend(m[18]); const b = N.body.rotation; b.z = lerp(b.z, m[19], k); B.x = .62 * sin(b.z) * k; to(N.head, m[20], m[21], m[22]); let drop = 9; for (const L of ['L', 'R']) { const h = N['hip' + L].rotation, n = N['knee' + L].rotation; drop = min(drop, leg * (1 - cos(h.x) * cos(h.z)) + leg * (1 - cos(h.x + n.x) * cos(h.z + n.z))); }
    root.position.set(m[25] * size * k, (m[24] - drop) * size * k, 0); root.rotation.y = m[23] * k;
  }
  else if (kind === 'fish') { to(N.shoulderL, -.95 - p * .9, 0, .12); to(N.elbowL, -.55, 0, 0); bend(.05 - p * .16); }
  else if (kind === 'garden') { bend(.38 + p * .14); to(N.shoulderL, -1.15 - p * .35, 0, .1); to(N.elbowL, -.35, 0, 0); to(N.shoulderR, -1.0 + p * .3, 0, -.15); to(N.elbowR, -.5, 0, 0); to(N.head, .2, 0, 0); }
  else if (kind === 'hold') { for (const L of ['L', 'R']) { const q = L === 'L' ? 1 : -1; to(N['shoulder' + L], -.95 - p * .12, 0, q * -.12); to(N['elbow' + L], -.75, 0, 0); } bend(-.06); to(N.head, .22, 0, 0); N.book.position.lerp(V3.set(.95, 1.35, .1), k); }
  else if (kind === 'sit') {
    const s = p * .35; for (const L of ['L', 'R']) { const q = L === 'L' ? 1 : -1; to(N['hip' + L], -1.42 + s * .2, 0, 0); to(N['knee' + L], 1.15 - s, 0, 0); to(N['shoulder' + L], -1.35, 0, q * .42); to(N['elbow' + L], -1.35, 0, 0); }
    bend(-.12 + s * .4); to(N.robe, N.slim ? -.05 : -.34, 0, 0); if (N.back) N.back.rotation.x += .25 * k;
    N.book.position.lerp(V3.set(-.15, 1.35, .75), k); N.book.rotation.set(lerp(N.book.rotation.x, .3, k), 0, 0);
  } else if (kind === 'sleep') {
    for (const L of ['L', 'R']) { const q = L === 'L' ? 1 : -1; to(N['hip' + L], 0, 0, q * .04); to(N['knee' + L], .05, 0, 0); to(N['shoulder' + L], -.2, 0, q * .2); to(N['elbow' + L], -.9, 0, 0); }
    to(N.body, 0, 0, 0); to(N.robe, 0, 0, 0); to(N.head, .1, .25, 0); B.y = lerp(B.y, 0, k);
    N.book.position.lerp(V3.set(.95, 1.35, .35 + sin(t * 1.2) * .05), k);
  }
}
const V3 = new THREE.Vector3(), E3 = new THREE.Euler();

export const loadArt = async (base = './img/') => {
  const L = new THREE.TextureLoader(), out = {};
  const names = [...['aurum', 'nimbus', 'midnight', 'vulpes'].map(n => 'face-' + n + '.png'), ...['opened', 'blue', 'purple'].map(n => 'eye-' + n + '.png'), ...['tome', 'grimoire', 'book'].flatMap(n => ['cover-' + n + '.jpg', 'spine-' + n + '.jpg']), 'art0.jpg', 'art1.jpg', 'art2.jpg'];
  await Promise.all(names.map(async n => { const t = await L.loadAsync(base + n); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; out[n.replace(/\..*/, '')] = t; }));
  return out;
};
