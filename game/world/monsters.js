// Who lives in the dungeon: four families with three monsters each, ten bosses, and two special ones: seven of the twelve after well-known CC0 collections, the others our own.
// How they fight is in fight.js. A monster stands on y = 0 and looks towards +z; userData.pose(t) moves it while it waits.
import * as THREE from 'three/webgpu';
import { glowColor } from '../engine/builder.js';
import { Builder } from './critters.js';

const { sin, cos, abs, max, PI } = Math, TAU = PI * 2, lit = glowColor;
// foe: the family, see FOES in weapons.js ('any': another one every visit, 'two': changes at half its HP);  tier 1 to 3, as with the weapons;  from: where the idea comes from
export const MONSTERS = [
  { id: 'rugrat', name: 'Rug Rat', foe: 'beast', tier: 1, text: 'Comes in packs and pulls the rug' },
  { id: 'flashbat', name: 'Flash Bat', foe: 'beast', tier: 2, text: 'Strikes and is gone again at once' },
  { id: 'bear', name: 'Bear Market', foe: 'beast', tier: 3, text: 'Slow, but stays a very long time' },
  { id: 'coldwallet', name: 'Cold Wallet', foe: 'stone', tier: 1, text: 'A frozen safe. It bites' },
  { id: 'golem', name: 'Block Golem', foe: 'stone', tier: 2, text: 'Every block hangs on the last one' },
  { id: 'validator', name: 'Rusty Validator', foe: 'stone', tier: 3, text: 'Empty armour, still at its post' },
  { id: 'gasghost', name: 'Gas Ghost', foe: 'spirit', tier: 1, text: 'Burns brightest when it is crowded' },
  { id: 'paperhands', name: 'Paper Hands', foe: 'spirit', tier: 2, text: 'Lets go at the first scare' },
  { id: 'lostkey', name: 'Lost Key', foe: 'spirit', tier: 3, text: 'Looks for twelve words, forever' },
  { id: 'fud', name: 'FUD Caster', foe: 'mage', tier: 1, text: 'Very loud, rarely right' },
  { id: 'forkwitch', name: 'Fork Witch', foe: 'mage', tier: 2, text: 'Splits in two when it gets tight' },
  { id: 'oracle', name: 'Oracle', foe: 'mage', tier: 3, text: 'Sees the price of everything' },
];
export const BOSSES = [
  { id: 'noun', name: 'Head of the Day', foe: 'any', from: 'Nouns', text: 'A new head and a new family every visit' },
  { id: 'toad', name: 'Croak the Swamp Sage', foe: 'mage', from: 'CrypToadz', text: 'Its tongue takes your weapon for 3 s' },
  { id: 'blit', name: 'Blit', foe: 'stone', from: 'Blitmap', text: 'Four colours, and a new attack for each picture' },
  { id: 'runner', name: 'Runner Zero', foe: 'two', from: 'Chain Runners', text: 'Glitches into another family at half HP' },
  { id: 'owl', name: 'Moon Owl', foe: 'beast', from: '', text: 'Sleeps by day, wide awake at night' },
  { id: 'mfer', name: 'Lazy Typist', foe: 'mage', from: 'mfers', text: 'Ignores you until it is hit. Then it types' },
  { id: 'goblin', name: 'Grumblegut', foe: 'beast', from: 'goblintown', text: 'The less life it has, the faster it swings' },
  { id: 'anon', name: 'The Anon', foe: 'spirit', from: '', text: 'Three of them. Only one is real' },
  { id: 'doll', name: 'Porcelain Doll', foe: 'stone', from: '', text: 'Spins when her spring is wound up' },
  { id: 'dart', name: 'King Dart', foe: 'beast', from: '', text: 'Leaps across the room. Poisonous' },
];
// they have no floor of their own: now and then one of them stands on a boss floor in the usual boss's place. set: whose patterns it carries, and nobody else does
export const SPECIAL = [
  { id: 'wyrm', name: 'Ember Dragon', foe: 'beast', from: '', set: 'dragon', text: 'Breathes fire and guards the Dragon patterns' },
  { id: 'skull', name: 'Elite Skull', foe: 'spirit', from: '1337 Skulls', set: 'demon', text: 'Hands and head fight on their own. Guards the Demon patterns' },
];
// how a family is told apart at a glance: one colour and one sign, above the monster's head and on the weapon that beats it
export const FAMILY = {
  beast: { name: 'Beasts', color: '#f0943c', beats: 'blade', icon: '<ellipse cx="16" cy="21" rx="7" ry="6"/><ellipse cx="6.500" cy="14" rx="3" ry="4"/><ellipse cx="12.500" cy="8.500" rx="3" ry="4.200"/><ellipse cx="19.500" cy="8.500" rx="3" ry="4.200"/><ellipse cx="25.500" cy="14" rx="3" ry="4"/>' },
  stone: { name: 'Stone', color: '#aab2c0', beats: 'heavy', icon: '<path d="M4 24 7 12l8-6 9 3 4 9-3 7Z"/><path d="M7 12l8 3 9-6M15 15l-2 10" fill="none" stroke="#2b2126" stroke-width="2"/>' },
  spirit: { name: 'Spirits', color: '#6fd0f5', beats: 'wand', icon: '<path d="M6 27V14a10 10 0 0 1 20 0v13l-4-3-3 3-3-3-3 3-3-3Z"/><circle cx="12.500" cy="14" r="2.200" fill="#2b2126"/><circle cx="19.500" cy="14" r="2.200" fill="#2b2126"/>' },
  mage: { name: 'Mages', color: '#c08aff', beats: 'book', icon: '<path d="M16 3l3.800 8.700 9.400.9-7.100 6.200 2.100 9.200L16 23.200 7.800 28l2.100-9.200-7.100-6.200 9.400-.9Z"/>' },
};
export const monster = (id) => [...MONSTERS, ...BOSSES, ...SPECIAL].find((m) => m.id === id);

// a figure out of parts that can move
function rig() {
  const g = new THREE.Group(), all = new THREE.Group(), parts = { all }, base = []; g.add(all); // all: everything together, for moves of the whole body
  const part = (name, x, y, z, make, to = all) => { const b = new Builder(); make(b); const m = b.build(name); m.position.set(x, y, z); to.add(m); parts[name] = m; return m; };
  return { g, parts, part, end(pose, act) { if (act) for (const o of Object.values(parts)) base.push([o, o.position.clone(), o.rotation.clone(), o.scale.clone()]); g.userData.pose = (t) => { for (const [o, p, r, s] of base) { o.position.copy(p); o.rotation.copy(r); o.scale.copy(s); } pose(t, parts); }; if (act) g.userData.act = (name, k, t, rage) => act(name, k, parts, t, rage); g.userData.pose(0); return g; } };
}
// pixel art made solid: rows of letters, one box per letter; pal: letter to colour, a leading * makes it glow
function pixels(b, rows, pal, u, [x, y, z], d = u, round = 0) {
  const h = rows.length, w = rows[0].length;
  rows.forEach((row, j) => { for (let i = 0; i < w;) { const c = row[i]; let n = 1; while (row[i + n] === c && !round) n++; if (pal[c]) { const cx = i + n / 2 - w / 2, bend = round ? -round * cx * cx * u : 0, hot = pal[c][0] === '*', col = hot ? lit(pal[c].slice(1), 1.7) : pal[c]; b.box(hot ? 'glow' : 'flat', col, [n * u, u, d], [x + cx * u, y + (h - j - .5) * u, z + bend]); } i += n; } });
}
const cone = (b, c, r, h, p, rot = [0, 0, 0], seg = 5, mat = 'flat') => b.add(new THREE.ConeGeometry(r, h, seg), mat, c, { p, r: rot });
const ring = (b, c, r, w, p, rot = [0, 0, 0], mat = 'flat', seg = 14) => b.add(new THREE.TorusGeometry(r, w, 5, seg), mat, c, { p, r: rot });
const pair = (f) => { f(1); f(-1); };
const lerp2 = (a, b, k) => a + (b - a) * k, ease = (x, a, b) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); }, up = (k) => ease(k, 0, .18) * (1 - ease(k, .82, 1)), bump = (k, at, w) => { const x = 1 - Math.abs(k - at) / w; return x > 0 ? x * x * (3 - 2 * x) : 0; }; // for the moves of the bosses
const angry = (p, t, rage) => { if (rage) p.all.position.y += abs(sin(t * 7)) * .03; }, shout = (p, k, w) => { p.all.scale.set(1 + .1 * w, 1 + .12 * w, 1 + .1 * w); p.all.rotation.z = sin(k * 60) * .04 * w; if (p.head) p.head.rotation.x -= .35 * w; if (p.armL && p.armR) { p.armL.rotation.z += .5 * w; p.armR.rotation.z -= .5 * w; } };
const eye = (b, x, y, z, r, c = '#fff8e0', k = 1.6) => b.ball('glow', lit(c, k), r, [x, y, z], { s: [1, 1, .6] });

const MAKE = {
  rugrat() {
    const R = rig(), fur = '#8a6a5c', dark = '#6d5048', pink = '#e79a94';
    R.part('body', 0, 0, 0, (b) => {
      b.ball('flat', fur, .3, [0, .29, -.05], { s: [1, .9, 1.25], detail: 2 }); pair((s) => { b.ball('flat', dark, .1, [s * .17, .07, .14], { s: [.8, .6, 1.3] }); b.ball('flat', dark, .13, [s * .2, .1, -.24], { s: [.8, .8, 1.2] }); });
      for (let i = 0; i < 7; i++) { const z = .12 - i * .095, c = ['#c8453a', '#e8b84a', '#c8453a', '#2f7f86', '#c8453a', '#e8b84a', '#c8453a'][i]; for (let k = -3; k <= 3; k++) { const a = k * .36, r = .335 * Math.sqrt(1 - (z + .05) ** 2 * 1.7) + .01; b.box('flat', c, [.13, .035, .1], [sin(a) * r, .29 + cos(a) * r * .9, z], { r: [0, 0, -a] }); } } // the rug
      pair((s) => { for (let i = 0; i < 6; i++) b.box('flat', '#f3e2b8', [.02, .07, .035], [s * .325, .13, .1 - i * .1]); });
    });
    R.part('head', 0, .36, .3, (b) => {
      b.ball('flat', fur, .19, [0, 0, 0], { s: [1, .92, 1.1], detail: 2 }); b.limb('flat', fur, [0, -.03, .08], [0, -.06, .32], .13, .05); b.ball('flat', pink, .045, [0, -.05, .34], {});
      pair((s) => { b.ball('flat', fur, .12, [s * .17, .17, -.02], { s: [1, 1, .35] }); b.ball('flat', pink, .085, [s * .17, .17, .015], { s: [1, 1, .3] }); eye(b, s * .085, .05, .165, .035, '#ffd23c'); b.box('flat', '#3a2a2a', [.09, .022, .03], [s * .085, .098, .165], { r: [0, 0, s * .4] }); b.box('flat', '#fffbe8', [.03, .07, .015], [s * .018, -.13, .28]); for (const k of [-.3, .1]) b.limb('flat', '#e8d8c8', [s * .05, -.04, .27], [s * .22, -.04 + k * .1, .24], .006, .003, { seg: 3 }); });
    });
    R.part('tail', 0, .22, -.4, (b) => { const q = [[0, 0, 0], [.04, .02, -.16], [0, .1, -.3], [-.06, .24, -.36], [-.02, .36, -.32]]; for (let i = 0; i < 4; i++) b.limb('flat', pink, q[i], q[i + 1], .035 - i * .006, .03 - i * .006); });
    return R.end((t, p) => { p.head.rotation.x = sin(t * 5) * .04; p.head.rotation.z = sin(t * 1.3) * .1; p.tail.rotation.y = sin(t * 2.4) * .5; p.body.scale.y = 1 + sin(t * 5) * .015; });
  },
  flashbat() {
    const R = rig(), fur = '#5a3f63', skin = '#c4574e', hot = '#ffb03c';
    const all = R.part('body', 0, .95, 0, (b) => {
      b.ball('flat', fur, .24, [0, 0, 0], { s: [1, 1.05, .95], detail: 2 }); b.ball('flat', '#8a6a86', .16, [0, -.07, .1], { s: [1, .9, .8] });
      pair((s) => { b.add(new THREE.ConeGeometry(.1, .28, 4), 'flat', fur, { p: [s * .14, .29, 0], r: [0, 0, -s * .3], s: [1, 1, .5] }); b.add(new THREE.ConeGeometry(.06, .19, 4), 'flat', skin, { p: [s * .14, .27, .03], r: [0, 0, -s * .3], s: [1, 1, .4] }); eye(b, s * .09, .05, .2, .055, hot, 1.8); b.box('flat', '#2c1d33', [.13, .03, .04], [s * .09, .115, .205], { r: [0, 0, s * .45] }); cone(b, '#ffffff', .022, .07, [s * .045, -.085, .22], [PI, 0, 0], 4); b.limb('flat', skin, [s * .07, -.22, 0], [s * .08, -.32, .03], .02, .012, { seg: 4 }); });
      b.box('flat', '#2c1d33', [.14, .025, .02], [0, -.045, .225]); b.ball('flat', skin, .03, [0, .0, .235], {});
    });
    pair((s) => R.part(s > 0 ? 'wingL' : 'wingR', s * .18, .04, -.02, (b) => {
      const tip = [[.3, .26], [.66, .2], [.6, -.06], [.42, -.02], [.36, -.2], [.2, -.1], [.1, -.2], [0, -.08]], sh = new THREE.Shape([new THREE.Vector2(0, .06), ...tip.map(([x, y]) => new THREE.Vector2(x, y))]);
      b.add(new THREE.ExtrudeGeometry(sh, { depth: .025, bevelEnabled: false }), 'flat', skin, { s: [1, 1, 1], r: [0, s > 0 ? 0 : PI, 0] }); for (const [x, y] of [tip[1], tip[2], tip[4], tip[6]]) b.limb('flat', fur, [s * .28, .24, .015 * s], [s * x, y, .015 * s], .022, .012, { seg: 4 }); b.limb('flat', fur, [0, .03, .01 * s], [s * .3, .26, .01 * s], .035, .026, { seg: 5 });
    }, all));
    return R.end((t, p) => { const f = sin(t * 9); p.body.position.y = .95 + sin(t * 2) * .05 - f * .03; p.wingL.rotation.set(0, -.25 - f * .1, f * .5); p.wingR.rotation.set(0, .25 + f * .1, -f * .5); });
  },
  bear() {
    const R = rig(), fur = '#8c3f2c', dark = '#6a2c22', tan = '#d8a878', red = '#ff5a48';
    R.part('body', 0, 0, 0, (b) => {
      pair((s) => { b.limb('flat', dark, [s * .22, .42, 0], [s * .25, .08, .03], .2, .17, { seg: 9 }); b.ball('flat', dark, .17, [s * .25, .07, .1], { s: [1, .5, 1.3] }); });
      b.ball('flat', fur, .46, [0, .78, 0], { s: [1, 1.12, .88], detail: 2 }); b.ball('flat', tan, .33, [0, .7, .19], { s: [1, 1.1, .72], detail: 2 });
      pixels(b, ['..#..', '..#..', '#.#.#', '.###.', '..#..'], { '#': '*' + red }, .055, [0, .6, .435], .03); // down only
    });
    pair((s) => R.part(s > 0 ? 'armL' : 'armR', s * .42, 1.02, .02, (b) => { b.limb('flat', fur, [0, 0, 0], [s * .16, -.34, .12], .17, .14, { seg: 9 }); b.limb('flat', dark, [s * .15, -.32, .11], [s * .1, -.52, .3], .15, .13, { seg: 9 }); b.ball('flat', dark, .15, [s * .1, -.54, .32], {}); for (const k of [-1, 0, 1]) cone(b, '#f6ecd4', .028, .13, [s * .1 + k * .07, -.62, .42], [2.3, 0, 0], 4); }));
    R.part('head', 0, 1.33, .1, (b) => {
      b.ball('flat', fur, .31, [0, .08, 0], { s: [1.08, .92, .95], detail: 2 }); b.ball('flat', tan, .18, [0, -.02, .24], { s: [1.1, .8, .8], detail: 2 }); b.ball('flat', '#2b1a1c', .06, [0, .06, .38], { s: [1.3, .8, .7] }); b.box('flat', '#2b1a1c', [.16, .025, .02], [0, -.07, .375]);
      pair((s) => { b.ball('flat', dark, .11, [s * .25, .31, -.02], { s: [1, 1, .6] }); b.ball('flat', tan, .065, [s * .25, .31, .04], { s: [1, 1, .4] }); eye(b, s * .13, .13, .265, .042, '#ffcf4a'); b.box('flat', '#3d1713', [.17, .05, .05], [s * .13, .2, .27], { r: [0, 0, s * .42] }); cone(b, '#ffffff', .022, .06, [s * .055, -.1, .37], [PI, 0, 0], 4); });
    });
    return R.end((t, p) => { p.body.scale.set(1 + sin(t * 1.6) * .012, 1 + sin(t * 1.6) * .015, 1); p.head.position.y = 1.33 + sin(t * 1.6) * .02; p.head.rotation.y = sin(t * .7) * .15; p.armL.rotation.x = -.15 + sin(t * 1.6) * .08; p.armR.rotation.x = -.15 - sin(t * 1.6) * .08; });
  },
  coldwallet() {
    const R = rig(), st = '#7c8796', st2 = '#5a6472', ice = '#bfeaf6', gold = '#e0a83c';
    R.part('body', 0, 0, 0, (b) => {
      pair((s) => { for (const z of [-.2, .2]) b.cyl('flat', st2, .07, .09, .12, [s * .27, .06, z]); }); b.box('flat', st, [.8, .4, .62], [0, .31, 0]); b.box('flat', st2, [.84, .06, .66], [0, .14, 0]); b.box('flat', '#2a2430', [.7, .06, .54], [0, .5, 0]);
      pair((s) => { for (const y of [.22, .42]) b.ball('flat', gold, .028, [s * .35, y, .315], {}); }); for (let i = 0; i < 6; i++) cone(b, '#f2f7fb', .05, .12, [-.29 + i * .116, .55, .26], [0, PI / 4, 0], 4);
      ring(b, gold, .1, .022, [0, .3, .325]); b.cyl('flat', '#d8dee6', .05, .05, .04, [0, .3, .33], { r: [PI / 2, 0, 0], seg: 10 }); for (let i = 0; i < 3; i++) b.box('flat', gold, [.2, .025, .02], [0, .3, .345], { r: [0, 0, i * PI / 3] });
      pair((s) => { for (const [z, h] of [[.1, .2], [-.12, .13], [.24, .1]]) cone(b, ice, .04, h, [s * .43, .5 - h / 2, z], [PI, 0, 0], 5); });
    });
    R.part('lid', 0, .53, -.28, (b) => {
      b.box('flat', st, [.82, .2, .62], [0, .16, .28]); b.box('flat', st2, [.74, .1, .54], [0, .3, .28]); for (let i = 0; i < 5; i++) cone(b, '#f2f7fb', .05, .12, [-.24 + i * .12, .01, .54], [PI, PI / 4, 0], 4);
      pair((s) => { eye(b, s * .19, .17, .595, .07, '#7fe8ff', 1.7); b.box('flat', st2, [.2, .05, .06], [s * .19, .25, .6], { r: [0, 0, s * .3] }); });
      for (const [x, z, h] of [[-.2, .2, .26], [-.05, .33, .2], [.16, .16, .32], [.26, .36, .16], [-.31, .4, .14]]) cone(b, ice, .08, h, [x, .33 + h / 2, z], [z - .3, 0, -x * .8], 5); b.ball('flat', '#eefaff', .3, [0, .32, .26], { s: [1.15, .16, .8] });
    });
    return R.end((t, p) => { p.lid.rotation.x = -.2 - Math.max(0, sin(t * 2.2)) * .3; p.body.rotation.z = sin(t * 2.2) * .02; });
  },
  golem() {
    const R = rig(), c = ['#7d8391', '#6a7080', '#8e94a1'], blue = '#5fd0ff', iron = '#4a4550', cube = (b, k, s, p, r = [0, 0, 0]) => { b.box('flat', c[k], [s, s, s], p, { r }); };
    R.part('body', 0, .62, 0, (b) => { cube(b, 0, .56, [0, .14, 0], [0, .1, 0]); cube(b, 1, .36, [0, -.24, 0], [0, -.2, 0]); b.box('glow', lit(blue, 1.7), [.2, .2, .03], [.028, .16, .285], { r: [0, .1, PI / 4] }); b.box('flat', '#3a4e66', [.3, .3, .02], [.026, .16, .275], { r: [0, .1, PI / 4] }); b.ball('flat', '#6f9a4a', .16, [-.2, .42, -.08], { s: [1.1, .35, 1] }); });
    R.part('head', 0, 1.24, .06, (b) => { cube(b, 2, .36, [0, 0, 0]); pair((s) => b.box('glow', lit(blue, 1.9), [.085, .06, .03], [s * .085, .02, .175])); b.box('flat', iron, [.38, .06, .06], [0, .09, .175]); b.box('flat', '#4e5361', [.2, .035, .02], [0, -.09, .175]); });
    pair((s) => { const a = R.part(s > 0 ? 'armL' : 'armR', s * .4, .94, .02, (b) => { cube(b, 1, .24, [s * .06, 0, 0], [0, 0, s * .2]); for (let i = 0; i < 4; i++) ring(b, iron, .05, .018, [s * (.09 + i * .02), -.16 - i * .075, .03], [0, i % 2 ? PI / 2 : 0, 0], 'flat', 8); }); R.part(s > 0 ? 'fistL' : 'fistR', s * .17, -.58, .06, (b) => { cube(b, 0, .34, [0, 0, 0], [.1, s * .3, 0]); b.box('glow', lit(blue, 1.5), [.1, .1, .02], [s * .05, 0, .175], { r: [0, s * .3, 0] }); }, a); });
    R.part('legs', 0, 0, 0, (b) => { pair((s) => cube(b, s > 0 ? 0 : 2, .26, [s * .2, .13, .02], [0, s * .15, 0])); });
    return R.end((t, p) => { const q = sin(t * 1.8); p.body.position.y = .62 + q * .015; p.head.position.y = 1.24 + q * .03; p.head.rotation.y = sin(t * .8) * .25; p.armL.rotation.x = q * .16; p.armR.rotation.x = -q * .16; });
  },
  validator() {
    const R = rig(), st = '#8d8a88', rust = '#a5653a', dk = '#4a4648', glow = '#8ff0d8';
    R.part('legs', 0, 0, 0, (b) => pair((s) => { b.limb('flat', dk, [s * .15, .56, 0], [s * .18, .1, 0], .09, .08); b.limb('flat', st, [s * .18, .36, 0], [s * .19, .08, .02], .12, .13, { seg: 8 }); b.ball('flat', rust, .09, [s * .17, .38, .06], {}); b.ball('flat', st, .13, [s * .19, .06, .07], { s: [.9, .55, 1.4] }); }));
    const top = R.part('body', 0, .58, 0, (b) => {
      b.cyl('flat', rust, .27, .21, .14, [0, .02, 0], { seg: 9 }); b.cyl('flat', st, .2, .34, .42, [0, .28, 0], { seg: 9, s: [1, 1, .85] }); b.ball('flat', st, .33, [0, .48, 0], { s: [1, .42, .85] }); b.box('flat', rust, [.06, .4, .05], [0, .3, .27], { r: [.2, 0, 0] }); b.box('flat', '#4f6fa8', [.22, .3, .02], [0, -.12, .22]);
      pair((s) => { b.ball('flat', rust, .17, [s * .36, .5, 0], { s: [1.1, .85, 1.1] }); cone(b, st, .05, .16, [s * .42, .66, 0], [0, 0, -s * .4], 5); });
    });
    R.part('head', 0, .72, .02, (b) => { b.cyl('flat', st, .19, .2, .28, [0, .06, 0], { seg: 9 }); b.ball('flat', st, .2, [0, .2, 0], { s: [1, .7, 1] }); b.box('flat', '#17141b', [.29, .06, .06], [0, .1, .17]); pair((s) => b.box('glow', lit(glow, 1.9), [.07, .035, .02], [s * .07, .1, .205])); b.box('flat', rust, [.045, .3, .05], [0, .1, .19]); for (let i = 0; i < 5; i++) b.ball('flat', '#b23a3a', .07, [0, .36 - i * .035, -.02 - i * .07], { s: [.6, 1, 1.1] }); }, top);
    R.part('armR', -.4, .44, .02, (b) => { b.limb('flat', dk, [0, 0, 0], [-.06, -.26, .1], .075, .07); b.limb('flat', st, [-.06, -.22, .09], [-.02, -.36, .26], .09, .09); b.limb('flat', '#6a4a34', [-.02, -.95, .3], [-.02, .75, .24], .028, .028); cone(b, st, .08, .28, [-.02, .88, .235], [0, 0, 0], 4); b.box('flat', rust, [.2, .04, .04], [-.02, .73, .24]); }, top);
    R.part('armL', .4, .44, .02, (b) => { b.limb('flat', dk, [0, 0, 0], [.02, -.24, .14], .075, .07); b.cyl('flat', rust, .33, .33, .05, [.02, -.22, .28], { r: [PI / 2, 0, 0], seg: 10 }); b.cyl('flat', st, .28, .28, .06, [.02, -.22, .285], { r: [PI / 2, 0, 0], seg: 10 }); pixels(b, ['....#', '...##', '#.##.', '###..', '.#...'], { '#': '*' + glow }, .06, [.02, -.37, .325], .02); }, top); // a tick: block accepted
    return R.end((t, p) => { p.body.rotation.y = sin(t * .9) * .06; p.head.rotation.y = sin(t * .6) * .3; p.head.position.y = .72 + sin(t * 2.2) * .015; p.armR.rotation.x = sin(t * 1.4) * .03; p.armL.rotation.x = -sin(t * 1.4) * .05; });
  },
  gasghost() {
    const R = rig(), w = '#bfe6f5', w2 = '#8fc6e6', fire = '#58c8ff';
    R.part('body', 0, .5, 0, (b) => {
      b.ball('flat', w, .3, [0, .28, 0], { detail: 2 }); b.cyl('flat', w, .33, .3, .34, [0, .11, 0], { seg: 10 }); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; cone(b, i % 2 ? w : w2, .13, .24, [sin(a) * .22, -.12, cos(a) * .22], [PI, 0, 0], 5); }
      pair((s) => { b.ball('flat', '#22304a', .062, [s * .11, .29, .265], { s: [.85, 1.25, .5] }); b.ball('glow', lit('#ffffff', 1.2), .018, [s * .095, .32, .3], {}); b.ball('flat', '#f2a8c0', .04, [s * .19, .2, .235], { s: [1, .6, .4] }); b.limb('flat', w, [s * .27, .16, .06], [s * .42, .24, .16], .075, .05); }); b.ball('flat', '#22304a', .05, [0, .15, .305], { s: [1, 1.2, .5] });
    });
    R.part('flame', 0, 1.04, -.02, (b) => { cone(b, lit('#2f86e8', 1.3), .19, .42, [0, .12, 0], [0, 0, 0], 6, 'glow'); cone(b, lit(fire, 1.5), .13, .32, [.02, .1, .07], [0, 0, .1], 6, 'glow'); cone(b, lit('#e8fbff', 1.7), .07, .2, [0, .05, .12], [0, 0, 0], 5, 'glow'); pair((s) => cone(b, lit(fire, 1.3), .08, .24, [s * .15, .04, 0], [0, 0, -s * .35], 5, 'glow')); });
    return R.end((t, p) => { const y = sin(t * 1.9) * .06; p.body.position.y = .5 + y; p.flame.position.y = 1.02 + y; p.flame.scale.set(1 + sin(t * 11) * .06, 1 + sin(t * 8.3) * .16, 1); p.body.rotation.z = sin(t * 1.1) * .06; });
  },
  paperhands() {
    const R = rig(), pa = '#f2efe4', pa2 = '#d5d9e2', ink = '#6fa8d8';
    pair((s) => R.part(s > 0 ? 'handL' : 'handR', s * .4, .72, .1, (b) => {
      b.box('flat', pa, [.36, .36, .07], [0, 0, 0]); for (let i = 0; i < 4; i++) { const x = (i - 1.5) * .092, h = [.2, .27, .25, .18][s > 0 ? 3 - i : i]; b.box('flat', i % 2 ? pa : pa2, [.08, h, .06], [x, .18 + h / 2, .01], { r: [.12, 0, -x * .8] }); b.box('flat', pa, [.075, h * .6, .055], [x * 1.12, .17 + h * 1.2, .06], { r: [.75, 0, -x * .8] }); }
      b.box('flat', pa2, [.09, .24, .06], [-s * .23, .05, .03], { r: [0, 0, s * .8] }); for (let i = 0; i < 4; i++) b.box('flat', ink, [.28, .013, .01], [0, .11 - i * .075, .038]); b.box('flat', '#e07a7a', [.013, .36, .01], [-.12, 0, .038]); b.box('flat', pa2, [.3, .12, .06], [0, -.22, -.01], { r: [.2, 0, 0] });
    }));
    R.part('face', 0, .92, 0, (b) => { pair((s) => { b.ball('flat', '#ffffff', .1, [s * .09, 0, 0], { s: [1, 1.15, .6], detail: 2 }); b.ball('flat', '#2b3a5c', .035, [s * .085, -.01, .06], {}); b.box('flat', '#8fb4d0', [.13, .03, .03], [s * .1, .13, .03], { r: [0, 0, -s * .4] }); }); b.ball('flat', '#8fd8f5', .035, [.21, .08, .04], { s: [.8, 1.4, .8] }); });
    R.part('tail', 0, .42, -.05, (b) => { for (let i = 0; i < 6; i++) b.box('flat', i % 2 ? pa : pa2, [.24 - i * .03, .03, .16 - i * .015], [sin(i * 1.7) * .05, .22 - i * .09, 0], { r: [i % 2 ? .35 : -.35, i * .3, 0] }); });
    return R.end((t, p) => { const y = sin(t * 2) * .05, k = sin(t * 22) * .012; p.handL.position.set(.4 + k, .72 + y, .1); p.handR.position.set(-.4 + k, .72 - y, .1); p.handL.rotation.set(.1, -.35, -.18 + sin(t * 1.4) * .12); p.handR.rotation.set(.1, .35, .18 - sin(t * 1.4) * .12); p.face.position.set(k, .92 + y * .4, 0); p.tail.rotation.y = t * .5; });
  },
  lostkey() {
    const R = rig(), c = '#4f7fae', c2 = '#38608e', in_ = '#141c33', gold = '#ffce5a';
    const top = R.part('body', 0, .46, 0, (b) => {
      b.cyl('flat', c, .4, .22, .66, [0, .3, 0], { seg: 9 }); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; cone(b, i % 2 ? c : c2, .15, .36, [sin(a) * .3, -.16, cos(a) * .3], [PI, 0, 0], 4); }
      b.ball('flat', c, .29, [0, .78, -.02], { detail: 2 }); b.ball('flat', in_, .22, [0, .75, .1], { s: [.95, 1.05, .85], detail: 2 }); cone(b, c, .17, .32, [0, 1.06, -.14], [-.7, 0, 0], 7); pair((s) => eye(b, s * .085, .78, .285, .042, '#9ff0ff', 1.9)); ring(b, c2, .23, .05, [0, .74, .06], [.1, 0, 0]);
    });
    pair((s) => R.part(s > 0 ? 'armL' : 'armR', s * .24, .52, .06, (b) => { b.limb('flat', c, [0, 0, 0], [s * .2, -.12, .24], .1, .13); b.ball('flat', '#9fd6ee', .07, [s * .21, -.13, .33], {}); }, top));
    R.part('key', -.3, .4, .5, (b) => { b.ball('glow', lit(gold, .001), .001, [0, 0, 0], {}); ring(b, gold, .12, .035, [0, .0, 0]); b.box('flat', gold, [.05, .42, .05], [0, -.32, 0]); for (const y of [-.42, -.5]) b.box('flat', gold, [.12, .045, .045], [.07, y, 0]); }, top);
    R.part('lamp', .47, .36, .42, (b) => { b.limb('flat', '#3a3344', [0, .08, 0], [0, 0, 0], .012, .012, { seg: 4 }); b.cyl('flat', '#3a3344', .03, .11, .06, [0, -.03, 0], { seg: 6 }); b.cyl('glow', lit('#7fe0ff', 1.9), .07, .07, .15, [0, -.13, 0], { seg: 6 }); b.cyl('flat', '#3a3344', .1, .08, .04, [0, -.22, 0], { seg: 6 }); }, top);
    return R.end((t, p) => { p.body.position.y = .46 + sin(t * 1.5) * .05; p.body.rotation.y = sin(t * .5) * .2; p.key.rotation.set(0, sin(t * 1.2) * .5, .15); p.lamp.rotation.z = sin(t * 1.9) * .14; });
  },
  fud() {
    const R = rig(), c = '#6a3f8e', c2 = '#4c2b6b', trim = '#e0a83c';
    R.part('body', 0, 0, 0, (b) => { b.cyl('flat', c, .33, .17, .52, [0, .28, 0], { seg: 9 }); b.cyl('flat', trim, .345, .335, .045, [0, .05, 0], { seg: 9 }); b.box('flat', trim, [.05, .44, .04], [0, .28, .25], { r: [-.3, 0, 0] }); pair((s) => b.ball('flat', '#3a2433', .08, [s * .12, .04, .3], { s: [1, .6, 1.2] })); });
    R.part('head', 0, .64, .02, (b) => { b.ball('flat', c, .28, [0, .06, -.03], { detail: 2 }); b.ball('flat', '#1a1024', .22, [0, .03, .08], { s: [1, .95, .85], detail: 2 }); cone(b, c, .2, .4, [0, .33, -.13], [-.55, 0, .15], 7); pair((s) => { eye(b, s * .085, .06, .262, .045, '#ff6ad5', 1.8); b.box('flat', c2, [.12, .03, .04], [s * .09, .125, .26], { r: [0, 0, s * .5] }); }); ring(b, trim, .225, .025, [0, .04, .07], [.1, 0, 0]); });
    R.part('armR', -.22, .5, .06, (b) => { b.limb('flat', c, [0, 0, 0], [-.1, -.04, .2], .08, .1); b.ball('flat', '#8fbf6a', .06, [-.1, -.04, .27], {}); b.cyl('flat', '#e8e2d8', .05, .16, .32, [-.1, .06, .44], { r: [PI / 2 - .15, 0, 0], seg: 9 }); b.cyl('flat', '#d8453a', .165, .185, .06, [-.1, .088, .6], { r: [PI / 2 - .15, 0, 0], seg: 9 }); b.cyl('flat', '#2a1a30', .02, .14, .02, [-.1, .092, .625], { r: [PI / 2 - .15, 0, 0], seg: 9 }); });
    R.part('armL', .22, .5, .04, (b) => { b.limb('flat', c, [0, 0, 0], [.17, .12, .08], .08, .1); b.ball('flat', '#8fbf6a', .06, [.21, .16, .1], {}); });
    R.part('noise', -.32, .6, .74, (b) => { for (let i = 0; i < 3; i++) b.add(new THREE.TorusGeometry(.13 + i * .08, .016, 4, 10, 1.5), 'glow', lit('#ff6ad5', 1.6 - i * .3), { p: [0, 0, i * .11], r: [0, 0, PI / 2 - .75] }); });
    return R.end((t, p) => { p.head.rotation.z = sin(t * 6) * .05; p.armR.rotation.x = sin(t * 6) * .06; p.armL.rotation.z = sin(t * 6) * .3; p.noise.scale.setScalar(.8 + (t * 1.4 % 1) * .4); p.body.scale.y = 1 + sin(t * 6) * .02; });
  },
  forkwitch() {
    const R = rig(), dress = '#3f2f6e', hat = '#2f2456', skin = '#a8c878', hair = '#f07a3c', trim = '#9a6cff';
    R.part('body', 0, 0, 0, (b) => { b.cyl('flat', dress, .38, .13, .72, [0, .4, 0], { seg: 9 }); b.cyl('flat', trim, .39, .38, .05, [0, .07, 0], { seg: 9 }); b.cyl('flat', '#e0a83c', .18, .17, .06, [0, .58, 0], { seg: 9 }); b.ball('flat', dress, .18, [0, .76, 0], { s: [1.1, .7, .9] }); for (let i = 0; i < 5; i++) b.box('flat', ['#b0563a', '#4f8a7a', '#e0a83c'][i % 3], [.1, .1, .02], [sin(i * 1.3 - 2.4) * .3, .24 + (i % 2) * .14, cos(i * 1.3 - 2.4) * .3], { r: [0, i * 1.3 - 2.4, .2] }); });
    R.part('head', 0, 1.02, .02, (b) => {
      b.ball('flat', skin, .21, [0, 0, 0], { s: [1, 1.02, .95], detail: 2 }); b.limb('flat', skin, [0, .0, .17], [0, -.05, .32], .05, .025); pair((s) => { eye(b, s * .085, .04, .175, .042, '#ffe08a', 1.5); b.ball('flat', '#2b1a38', .016, [s * .08, .035, .205], {}); b.ball('flat', hair, .12, [s * .19, -.07, -.05], { s: [.7, 1.7, .9] }); }); b.box('flat', '#4a2b3a', [.13, .02, .02], [0, -.11, .185]); b.ball('flat', hair, .2, [0, .0, -.09], { s: [1.1, 1.2, .8] });
      b.cyl('flat', hat, .38, .37, .035, [0, .13, 0], { seg: 11, r: [-.08, 0, 0] }); b.cyl('flat', trim, .215, .21, .07, [0, .18, 0], { seg: 9 }); b.cyl('flat', hat, .21, .12, .24, [0, .31, -.01], { seg: 9 }); b.cyl('flat', hat, .12, .02, .3, [.07, .53, -.04], { seg: 7, r: [-.2, 0, -.5] }); ring(b, '#e0a83c', .05, .016, [0, .18, .215], [0, 0, 0], 'flat', 4);
    });
    R.part('armR', -.19, .8, .02, (b) => { b.limb('flat', dress, [0, 0, 0], [-.18, -.16, .18], .07, .1); b.ball('flat', skin, .055, [-.19, -.17, .25], {}); b.limb('flat', '#7a5236', [-.19, -.75, .27], [-.19, .42, .25], .025, .025); b.box('flat', '#d8dee6', [.3, .05, .045], [-.19, .44, .25]); for (const x of [-.13, 0, .13]) { b.box('flat', '#d8dee6', [.04, .3, .04], [-.19 + x, .6, .25]); cone(b, lit(trim, 1.8), .035, .1, [-.19 + x, .8, .25], [0, 0, 0], 4, 'glow'); } });
    R.part('armL', .19, .8, .02, (b) => { b.limb('flat', dress, [0, 0, 0], [.2, -.04, .16], .07, .1); b.ball('flat', skin, .055, [.23, -.03, .22], {}); });
    R.part('spark', .44, 1.02, .28, (b) => { b.ball('glow', lit(trim, 1.8), .09, [0, 0, 0], { detail: 0 }); b.ball('glow', lit('#f0e4ff', 1.6), .05, [0, .03, .06], { detail: 0 }); });
    return R.end((t, p) => { p.head.rotation.z = sin(t * 1.3) * .07; p.armR.rotation.x = sin(t * 1.6) * .05; p.spark.position.y = 1.02 + sin(t * 2.4) * .05; p.spark.rotation.set(t, t * 1.4, 0); });
  },
  oracle() {
    const R = rig(), c = '#5b3f9e', c2 = '#3c2873', gold = '#e8b84a';
    const top = R.part('body', 0, .5, 0, (b) => {
      b.cyl('flat', c, .34, .3, .5, [0, .32, 0], { seg: 9 }); b.cyl('flat', gold, .35, .345, .05, [0, .1, 0], { seg: 9 }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; cone(b, i % 2 ? c : c2, .14, .42, [sin(a) * .23, -.13, cos(a) * .23], [PI, 0, 0], 4); }
      b.ball('flat', c, .4, [0, .84, -.03], { detail: 2 }); ring(b, gold, .31, .05, [0, .85, .2], [0, 0, 0], 'flat', 16); b.ball('flat', '#fbf6ff', .3, [0, .85, .11], { detail: 2 }); pair((s) => cone(b, gold, .07, .3, [s * .26, 1.26, -.03], [0, 0, -s * .35], 5)); cone(b, gold, .08, .38, [0, 1.36, -.03], [0, 0, 0], 5);
    });
    R.part('iris', 0, .85, .11, (b) => { b.cyl('glow', lit('#b06cff', 1.5), .15, .15, .02, [0, 0, .275], { r: [PI / 2, 0, 0], seg: 10 }); b.cyl('flat', '#1a0f2e', .08, .08, .02, [0, 0, .29], { r: [PI / 2, 0, 0], seg: 8 }); b.ball('glow', lit('#ffffff', 1.4), .03, [-.05, .06, .3], {}); }, top);
    pair((s) => R.part(s > 0 ? 'armL' : 'armR', s * .52, .5, .26, (b) => { b.ball('flat', gold, .1, [0, 0, 0], {}); for (const k of [-1, 0, 1]) b.limb('flat', '#e8d8f5', [k * .05, .06, .02], [k * .09, .18, .05], .026, .016, { seg: 5 }); b.box('flat', '#e8d8f5', [.05, .1, .05], [-s * .1, .06, .02], { r: [0, 0, s * .7] }); }, top));
    R.part('cards', 0, .8, 0, (b) => { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, up = i % 2; b.box('flat', c2, [.17, .24, .025], [sin(a) * .8, 0, cos(a) * .8], { r: [0, a, .1] }); b.box('glow', lit(up ? '#7cf09a' : '#ff6a7a', 1.5), [.09, .03, .03], [sin(a) * .81, up ? .03 : -.03, cos(a) * .81], { r: [0, a, up ? .7 : -.7] }); } }, top);
    return R.end((t, p) => { p.body.position.y = .52 + sin(t * 1.4) * .06; p.iris.rotation.set(sin(t * .9) * .18, sin(t * .6) * .4, 0); p.cards.rotation.y = t * .5; p.armL.position.y = .5 + sin(t * 2) * .05; p.armR.position.y = .5 - sin(t * 2) * .05; });
  },

  // ---------------------------------------------------------------- bosses, about two units tall
  noun({ head = 'shark' } = {}) { // square glasses, a big thing for a head, a thin body
    const R = rig(), H = { shark: { frame: '#f0ead8', skin: '#4a63d8' }, brick: { frame: '#e8453a', skin: '#8d8f99' }, ghost: { frame: '#3fb8f0', skin: '#e6f4fb' }, wizard: { frame: '#ffc23c', skin: '#7a4fd0' } }[head], rainbow = ['#e0453a', '#f0862e', '#ffd23c', '#4fae52', '#3f7fe0'];
    R.part('legs', 0, 0, 0, (b) => pair((s) => { b.limb('flat', '#d84a9a', [s * .1, .72, 0], [s * .24, .4, .1], .085, .075); b.limb('flat', '#5a3fb0', [s * .24, .42, .1], [s * .26, .1, -.02], .078, .065); b.box('flat', '#c8a878', [.15, .16, .16], [s * .26, .17, -.02]); b.box('flat', '#8a5a3a', [.16, .1, .3], [s * .26, .05, .05]); }));
    const top = R.part('body', 0, .7, 0, (b) => { rainbow.forEach((c, i) => b.box('flat', c, [.36 + i * .015, .105, .25], [0, .48 - i * .1, 0])); });
    pair((s) => R.part(s > 0 ? 'armL' : 'armR', s * .2, .47, 0, (b) => { const a = [0, 0, 0], e = [s * .24, -.12, .1], h = [s * .34, .02, .34]; for (let i = 0; i < 3; i++) { const q = (k) => a.map((v, j) => v + (e[j] - v) * k); b.limb('flat', rainbow[i], q(i / 3), q((i + 1) / 3), .072, .07); } for (let i = 0; i < 3; i++) { const q = (k) => e.map((v, j) => v + (h[j] - v) * k); b.limb('flat', rainbow[i + 2], q(i / 3), q((i + 1) / 3), .068, .062); } b.box('flat', H.skin, [.12, .12, .12], h); if (s < 0) { b.limb('flat', '#8a5a3a', [h[0], h[1] - .22, h[2]], [h[0], h[1] + .5, h[2] + .04], .03, .035); b.rock('flat', '#9a98a0', .19, [h[0], h[1] + .56, h[2] + .04], { s: [1.25, .85, .85] }); b.limb('flat', '#c9a45a', [h[0] - .1, h[1] + .48, h[2] + .12], [h[0] + .1, h[1] + .62, h[2] + .12], .02, .02); } else { b.limb('flat', '#8a5a3a', [h[0], h[1] - .3, h[2] - .05], [h[0], h[1] + .45, h[2] + .05], .024, .024); cone(b, '#d8dee6', .075, .26, [h[0], h[1] + .57, h[2] + .065], [.1, 0, 0], 4); } }, top));
    R.part('head', 0, .58, .03, (b) => {
      const c = H.skin;
      if (head === 'shark') { b.box('flat', c, [.86, .46, .56], [0, .3, 0]); b.box('flat', c, [.7, .12, .5], [0, .58, -.02]); b.box('flat', '#e6ecfa', [.72, .12, .5], [0, .06, .05]); for (let i = 0; i < 7; i++) cone(b, '#ffffff', .045, .08, [-.27 + i * .09, .1, .31], [PI, PI / 4, 0], 4); b.box('flat', c, [.09, .22, .3], [0, .72, -.04], { r: [-.4, 0, 0] }); b.box('flat', c, [.08, .2, .18], [0, .88, -.16], { r: [-.5, 0, 0] }); b.box('flat', c, [.08, .16, .3], [0, .3, -.38]); b.box('flat', c, [.08, .34, .12], [0, .46, -.54], { r: [-.5, 0, 0] }); b.box('flat', c, [.08, .26, .12], [0, .16, -.52], { r: [.5, 0, 0] }); }
      if (head === 'brick') { b.box('flat', c, [.8, .66, .56], [0, .34, 0]); for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) b.box('flat', (i + j) % 2 ? '#9ea1ab' : '#747783', [.24, .13, .03], [-.27 + i * .27 + (j % 2 ? .05 : -.04), .1 + j * .16, .285]); for (const x of [-.27, 0, .27]) b.box('flat', c, [.17, .15, .5], [x, .74, 0]); b.ball('flat', '#6f9a4a', .16, [.25, .7, .1], { s: [1.2, .35, 1] }); }
      if (head === 'ghost') { b.box('flat', c, [.72, .6, .52], [0, .36, 0]); b.box('flat', c, [.54, .14, .42], [0, .72, 0]); for (let i = 0; i < 4; i++) b.box('flat', i % 2 ? '#b8dcee' : c, [.18, .16, .5], [-.27 + i * .18, .03 + (i % 2) * .05, 0]); b.box('flat', '#33486a', [.14, .07, .02], [0, .14, .27]); }
      if (head === 'wizard') { b.box('flat', '#f0c8a0', [.66, .42, .5], [0, .26, 0]); b.box('flat', '#ffffff', [.6, .22, .16], [0, .04, .24]); b.box('flat', '#ffffff', [.38, .18, .14], [0, -.12, .25]); b.box('flat', c, [1, .08, .84], [0, .5, 0]); b.box('flat', c, [.6, .22, .5], [0, .64, 0]); b.box('flat', c, [.42, .2, .36], [.04, .84, -.02]); b.box('flat', c, [.22, .2, .2], [.12, 1.02, -.06]); for (const [x, y] of [[-.18, .64], [.14, .7], [.06, .86]]) b.box('glow', lit('#ffe07a', 1.5), [.07, .07, .02], [x, y, y > .8 ? .17 : .26], { r: [0, 0, PI / 4] }); }
      pixels(b, ['.###### ######', '.#wwkk# #wwkk#', '##wwkk###wwkk#', '#.wwkk# #wwkk#', '#.###### #####'].map((r) => r.replace(/ /g, '.')), { '#': H.frame, w: '#ffffff', k: '#16131c' }, .068, [-.02, .19, .33], .075); // the glasses
    }, top);
    return R.end((t, p) => { const q = sin(t * 2.6); p.body.position.y = .7 + q * .015; p.head.rotation.set(0, sin(t * .9) * .16, sin(t * 1.3) * .05); p.armL.rotation.x = q * .1; p.armR.rotation.x = -q * .1; }, (name, k, p, t, rage) => { const w = up(k); angry(p, t, rage);
      if (name === 'slam') { const a = ease(k, 0, .42) * (1 - ease(k, .46, .55)), b = bump(k, .6, .2); p.armR.rotation.x = p.armL.rotation.x = -a * 2.3 + b * .5; p.all.position.y += bump(k, .42, .16) * .5; p.all.scale.y = 1 + a * .08 - b * .16; p.body.rotation.x = -a * .25 + b * .4; }
      else if (name === 'sold') { p.armR.rotation.x = -1.7 * w + [.15, .33, .51].reduce((n, at) => n + bump(k, at, .08), 0) * 1.5; p.armL.rotation.x = -.9 * w; p.armL.rotation.z = .5 * w; p.head.rotation.y = sin(k * PI * 6) * .5 * w; }
      else if (name === 'glasses') { const a = ease(k, 0, .4) * (1 - ease(k, .44, .5)), b = ease(k, .46, .5) * (1 - ease(k, .82, 1)); p.head.rotation.set(-a * .3 + b * .12, 0, 0); p.head.position.z += -a * .15 + b * .3; p.head.scale.setScalar(1 + a * .12 + b * (.1 + sin(k * 90) * .04)); p.armL.rotation.z = .5 * w; p.armR.rotation.z = -.5 * w; }
      else if (name === 'laugh') { p.head.rotation.y = ease(k, .1, .75) * PI * 4; p.head.position.y += bump(k, .45, .4) * .4; p.armL.rotation.z = .9 * w; p.armR.rotation.z = -.9 * w; }
      else if (name === 'roar') shout(p, k, w); });
  },
  toad() { // wide and low, sleepy red eyes, a mouth from ear to ear, a wizard's hood
    const R = rig(), c = '#6f9a5c', c2 = '#567d49', pale = '#d9d8a0', hood = '#5b3a86', trim = '#e8b84a';
    R.part('body', 0, 0, 0, (b) => {
      b.ball('flat', c, .72, [0, .6, -.06], { s: [1.12, .84, .92], detail: 2 }); b.ball('flat', pale, .56, [0, .48, .24], { s: [1.08, .82, .72], detail: 2 }); pair((s) => { b.ball('flat', c2, .34, [s * .66, .3, -.02], { s: [.72, .9, 1.25], detail: 2 }); b.ball('flat', c2, .16, [s * .74, .07, .42], { s: [1.5, .45, 1.2] }); for (const k of [-1, 0, 1]) b.ball('flat', c, .06, [s * .74 + k * .13, .05, .6], { s: [1, .7, 1.2] }); b.limb('flat', c, [s * .5, .52, .42], [s * .4, .1, .66], .15, .1); b.ball('flat', c2, .12, [s * .4, .06, .72], { s: [1.4, .5, 1.1] }); });
      for (const [x, y, z, r] of [[-.62, .86, .06, .08], [.68, .8, .1, .07], [.52, 1, -.3, .09], [-.5, .98, -.34, .1]]) b.ball('flat', '#8fb86a', r, [x, y, z], {}); b.cyl('flat', trim, .1, .1, .04, [0, .46, .665], { r: [PI / 2 - .1, 0, 0], seg: 8 }); b.box('glow', lit('#b98cff', 1.6), [.09, .09, .03], [0, .46, .69], { r: [0, 0, PI / 4] });
    });
    R.part('head', 0, 1.02, .16, (b) => {
      b.ball('flat', c, .56, [0, .08, 0], { s: [1.2, .62, .95], detail: 2 }); b.box('flat', '#241a26', [1.02, .055, .06], [0, .03, .485]); pair((s) => { b.box('flat', '#241a26', [.055, .055, .2], [s * .555, .055, .37], { r: [-.2, s * -.75, 0] }); b.box('flat', '#c86a62', [.4, .05, .06], [s * .25, -.02, .48], { r: [0, 0, s * .06] }); }); for (let i = 0; i < 6; i++) b.box('flat', '#fffbe8', [.05, .06, .03], [-.3 + i * .12, .0, .515]);
      pair((s) => { b.ball('flat', c, .22, [s * .3, .34, .22], { detail: 2 }); b.ball('flat', '#fff6e0', .17, [s * .3, .34, .3], { s: [1.1, 1, .85], detail: 2 }); b.ball('glow', lit('#ff3d3d', 1.6), .085, [s * .28, .31, .425], { s: [1, 1, .5] }); b.box('flat', '#1c1018', [.03, .09, .03], [s * .28, .31, .47]); b.ball('flat', c2, .2, [s * .3, .42, .27], { s: [1.1, .62, 1], detail: 2 }); b.ball('flat', '#33472e', .03, [s * .08, .16, .52], {}); });
      b.ball('flat', hood, .56, [0, .27, -.2], { s: [1.14, .98, .82], detail: 2 }); for (let i = 0; i <= 8; i++) { const a = -1.75 + i * .4375; b.ball('flat', i % 2 ? trim : '#c9962e', .075, [sin(a) * .63, .24 + cos(a) * .5, .02], {}); } b.cyl('flat', hood, .32, .16, .34, [0, .82, -.26], { seg: 8, r: [-.25, 0, 0] }); b.cyl('flat', hood, .16, .03, .36, [.06, 1.1, -.4], { seg: 7, r: [-.6, 0, -.25] }); b.ball('glow', lit('#ffe07a', 1.6), .06, [.1, 1.27, -.52], {});
    });
    R.part('staff', .98, 0, .42, (b) => { const q = [[0, 0, 0], [.05, .5, .02], [-.02, 1, 0], [.04, 1.4, -.02]]; for (let i = 0; i < 3; i++) b.limb('flat', '#6a4a34', q[i], q[i + 1], .055 - i * .006, .05 - i * .006); pair((s) => b.limb('flat', '#6a4a34', q[3], [.04 + s * .17, 1.64, 0], .04, .02)); b.ball('glow', lit('#7cf07a', 1.8), .12, [.04, 1.68, 0], { detail: 0 }); b.ball('flat', c2, .11, [-.04, .56, .06], {}); });
    R.part('flies', 0, 1.7, .3, (b) => { for (const [x, y, z] of [[-.75, .1, .2], [.6, .35, -.1]]) { b.ball('flat', '#2a2240', .05, [x, y, z], { s: [1, .9, 1.4] }); pair((s) => b.box('flat', '#c8e6f5', [.09, .01, .05], [x + s * .06, y + .045, z], { r: [0, 0, s * .4] })); } });
    return R.end((t, p) => { const q = sin(t * 1.4); p.body.scale.set(1 + q * .015, 1 - q * .015, 1 + q * .015); p.head.position.y = 1.02 - q * .02; p.head.rotation.z = sin(t * .7) * .04; p.flies.rotation.y = t * 1.3; p.staff.rotation.z = sin(t * 1.1) * .02; }, (name, k, p, t, rage) => { const w = up(k); angry(p, t, rage);
      if (name === 'tongue') { const a = ease(k, 0, .34) * (1 - ease(k, .38, .46)), b = bump(k, .52, .2); p.head.rotation.x = -a * .45 + b * .3; p.head.position.z += -a * .18 + b * .28; p.all.scale.set(1 + a * .06, 1 - a * .08, 1 + b * .1); }
      else if (name === 'bubbles') { p.staff.position.y += .55 * w; p.staff.rotation.z = sin(k * 26) * .25 * w; p.head.scale.setScalar(1 + abs(sin(k * PI * 4)) * .1 * w); p.head.rotation.x = -.2 * w; }
      else if (name === 'belly') { const a = ease(k, 0, .2) * (1 - ease(k, .28, .34)), b = bump(k, .5, .2), c = bump(k, .8, .14); p.all.scale.set(1 + a * .2 - b * .05 + c * .3, 1 - a * .32 + b * .16 - c * .4, 1 + a * .2 + c * .3); p.all.rotation.x = b * .5; p.staff.position.y += b * .4; p.head.position.y += b * .15; }
      else if (name === 'laugh') { const j = abs(sin(k * PI * 7)) * w; p.head.position.y += j * .16; p.head.rotation.z = sin(k * PI * 4) * .16 * w; p.body.scale.set(1 + j * .07, 1 - j * .07, 1 + j * .07); p.flies.scale.setScalar(1 + .5 * w); }
      else if (name === 'roar') shout(p, k, w); });
  },
  skull() { // a pixel skull with a halo of data, hands of their own
    const R = rig(), bone = '#e8e4d0', shade = '#a8a894', gr = '#4dff8a';
    R.part('halo', 0, 1.35, -.34, (b) => { const col = ['#4dff8a', '#2fb0e8', '#f0c63c', '#e8568c']; for (let j = 0; j < 9; j++) for (const s of [-1, 1]) { const y = (j - 4) * .17, w = Math.sqrt(Math.max(0, .95 - y * y * 1.1)) + .1, l = .12 + ((j * 5 + (s > 0 ? 2 : 0)) % 4) * .09; b.box('glow', lit(col[(j + (s > 0 ? 1 : 0)) % 4], 1.15), [l, .07, .05], [s * (w - l / 2 + .12), y + .05, 0]); } });
    R.part('head', 0, .92, 0, (b) => {
      const u = .1, back = ['..######..', '.########.', '##########', '##########', '##########', '##########', '.########.', '..######..'], pal = { '#': bone, s: shade, k: '#1b1524', g: '*' + gr, n: '#3a2f42' };
      pixels(b, back, { '#': shade }, u, [0, .3, -.26], .2); pixels(b, back, { '#': bone }, u, [0, .3, 0], .42);
      pixels(b, ['..######..', '.########.', '##########', '#kkk##kkk#', '#kgk##kgk#', '#kkk##kkk#', '.###nn###.', '..s#nn#s..'], pal, u, [0, .3, .25], .12);
      pixels(b, ['#..', '##.', '.#.'], { '#': '#1b1524' }, .045, [.3, .96, .305], .03); pixels(b, ['####', '#..#', '####'], { '#': '#e8b84a' }, .001, [0, 0, 0], .001);
      pair((s) => b.box('flat', shade, [.1, .1, .3], [s * .5, .42, .02]));
    });
    R.part('jaw', 0, .92, .02, (b) => { pixels(b, ['skskskss', 'sksksks#'].map((r) => r), { s: bone, k: '#2a2030', '#': bone }, .08, [0, .16, .2], .1); b.box('flat', shade, [.62, .12, .34], [0, .12, .06]); b.box('flat', bone, [.46, .07, .3], [0, .04, .1]); });
    pair((s) => R.part(s > 0 ? 'handL' : 'handR', s * .98, .84, .42, (b) => { b.box('flat', bone, [.24, .2, .12], [0, 0, 0]); b.box('flat', shade, [.14, .16, .1], [0, -.17, -.02]); for (let i = 0; i < 4; i++) { b.box('flat', bone, [.05, .15, .06], [-.095 + i * .063, .19, .01]); b.box('flat', shade, [.05, .13, .06], [-.095 + i * .063, .31, .07], { r: [.8, 0, 0] }); } b.box('flat', bone, [.06, .17, .06], [-s * .17, .06, .03], { r: [0, 0, s * .8] }); b.box('glow', lit(gr, 1.7), [.09, .09, .02], [0, 0, .065], { r: [0, 0, PI / 4] }); }));
    R.part('hat', 0, 2.08, .02, (b) => { b.box('flat', '#26222e', [.98, .1, .74], [0, -.04, 0]); b.box('flat', '#26222e', [.72, .16, .6], [0, .08, -.02]); b.box('flat', '#26222e', [.76, .05, .3], [0, -.08, .5]); pixels(b, ['#.##.##.###', '#..#..#...#', '#.##.##..#.', '#..#..#..#.', '#.##.##..#.'], { '#': '*' + gr }, .042, [0, -.05, .378], .025); });
    return R.end((t, p) => { const y = sin(t * 1.5) * .06, bite = Math.max(0, sin(t * 3)) * .07; p.head.position.y = .92 + y; p.jaw.position.y = .92 + y - bite; p.hat.position.y = 2.06 + y; p.halo.position.y = 1.35 + y * .6; p.handL.position.y = .84 + sin(t * 1.5 + 1) * .09; p.handR.position.y = .84 + sin(t * 1.5 + 2.4) * .09; p.handL.rotation.set(-.1, -.3, -.15); p.handR.rotation.set(-.1, .3, .15); }, (name, k, p, t, rage) => {
      const w = up(k), L = p.handL, R2 = p.handR; L.position.x = .98; R2.position.x = -.98; L.position.z = R2.position.z = .42; for (const o of [L, R2]) o.scale.setScalar(1); p.head.rotation.set(0, 0, 0); p.hat.rotation.set(0, 0, 0); p.jaw.rotation.set(0, 0, 0); p.head.position.x = p.jaw.position.x = p.hat.position.x = 0; p.halo.scale.setScalar(rage ? 1.12 + sin(t * 9) * .04 : 1); p.halo.rotation.z = rage ? t * 1.6 : 0; if (rage) { p.hat.position.y += .08 + abs(sin(t * 5)) * .06; }
      const talk = (n) => { p.jaw.position.y -= abs(sin(k * PI * n)) * .13 * w; }, tilt = (a) => { p.head.rotation.z = a; p.jaw.rotation.z = a; p.hat.rotation.z = a; p.hat.position.x = -a * 1.1; };
      if (name === 'fists') { [[L, .3], [R2, .55], [L, .8]].forEach(([o, at], i) => { if (i === 2 && !rage) return; const e = bump(k, at, .13), back = bump(k, at - .16, .1); o.position.z += e * 1.15 - back * .35; o.position.x *= 1 - e * .55; o.scale.setScalar(1 + e * .5); o.rotation.x += e * 1.2; }); tilt(sin(k * PI * 3) * .12); }
      else if (name === 'gm') { const a = ease(k, 0, .5) * (1 - ease(k, .5, .58)), b = bump(k, .62, .2); L.position.y += a * 1.3 - b * .5; R2.position.y += a * 1.3 - b * .5; L.position.x -= b * .7; R2.position.x += b * .7; L.position.z += b * .4; R2.position.z += b * .4; p.hat.position.y += b * .6; p.halo.scale.setScalar(1 + b * .5); talk(4); }
      else if (name === 'drop') { L.position.y += w * 1.25; R2.position.y += w * 1.25; L.rotation.z = -.4 + sin(k * 40) * .4 * w; R2.rotation.z = .4 - sin(k * 40) * .4 * w; tilt(sin(k * PI * 6) * .1); talk(7); }
      else if (name === 'chain') { const a = bump(k, .25, .16), b = ease(k, .5, .7) * (1 - ease(k, .92, 1)); R2.position.z += a * 1.2; L.position.y += b * 1.5; L.scale.setScalar(1 + b * .8); L.position.z += b * .7; L.position.x -= b * .6; L.rotation.x += b * 1.4; tilt(-.12 * w); talk(4); }
      else if (name === 'glitch') { const j = k < .42 ? 1 : 0; p.head.position.x = j * sin(k * 190) * .16; p.jaw.position.x = j * sin(k * 230 + 1) * .2; p.hat.position.x = j * sin(k * 170 + 2) * .22; if (!j) { const e = bump(k, .62, .16); R2.position.z += e * 1.1; R2.scale.setScalar(1 + e * .6); } p.halo.rotation.z += j * k * 9; }
      else if (name === 'laugh') { p.head.position.y += abs(sin(k * PI * 6)) * .1 * w; p.hat.position.y += abs(sin(k * PI * 6 - .5)) * .22 * w; talk(9); L.position.x -= .45 * w; L.position.y += .75 * w; L.position.z += .25 * w; L.rotation.set(-.2, -.3, 1.2 * w); R2.rotation.z = .15 + sin(k * 26) * .5 * w; R2.position.y += .4 * w; tilt(.16 * w * sin(k * PI * 4)); }
      else if (name === 'roar') { L.position.x += .5 * w; R2.position.x -= .5 * w; L.position.y += .5 * w; R2.position.y += .5 * w; p.hat.position.y += .55 * w; p.head.rotation.x = -.25 * w; p.halo.scale.setScalar(1 + .6 * w); p.jaw.position.y -= .2 * w; tilt(sin(k * 60) * .06 * w); }
    });
  },
  blit() { // an old computer; its face is a picture in four colours that keeps changing
    const R = rig(), sh = '#dcd6c4', sh2 = '#b3ab98', dk = '#2a2733', P = ['#1d1a4a', '#3f5bff', '#ff6a5a', '#ffe88a'], faces = [
      ['0000000000000000', '0111111111111110', '0100000000000010', '0100333003330010', '0103323033230010', '0103323033230010', '0100333003330010', '0100000000000010', '0100000000000010', '0102222222222010', '0102323232322010', '0100222222220010', '0100000000000010', '0111111111111110', '0000000000000000'],
      ['1111111111111111', '1000000330000001', '1000003333000001', '1000033333300001', '1000333333330001', '1003322332233001', '1033322332233301', '1033333333333301', '1033333223333301', '1033333333333301', '1033033333303301', '1030003003000301', '1000000000000001', '1022222222222201', '1111111111111111'],
      ['2222222222222222', '2000000000000002', '2003300000033002', '2033330000333302', '2033330000333302', '2003300000033002', '2000000110000002', '2000001111000002', '2000000110000002', '2030000000000302', '2033000000003302', '2003333333333002', '2000333333330002', '2000000000000002', '2222222222222222'],
    ];
    const top = R.part('body', 0, .5, 0, (b) => {
      b.box('flat', sh, [1.24, 1.3, .84], [0, .68, -.04]); b.box('flat', sh2, [1.12, 1.18, .24], [0, .7, -.54]); b.box('flat', sh2, [1.28, .16, .9], [0, .08, -.02]); b.box('flat', sh2, [1.04, .94, .05], [0, .84, .39]); b.box('flat', dk, [.94, .84, .05], [0, .84, .405]);
      b.box('flat', dk, [.36, .04, .03], [.32, .25, .385]); b.box('flat', '#e8453a', [.09, .09, .03], [-.46, .25, .385]); b.box('glow', lit('#7cf07a', 1.7), [.05, .05, .03], [-.34, .25, .385]); b.box('flat', sh2, [.66, .05, .5], [0, 1.345, -.12]); for (let i = 0; i < 5; i++) b.box('flat', dk, [.06, .03, .38], [-.24 + i * .12, 1.36, -.12]);
    });
    faces.forEach((f, i) => R.part('face' + i, 0, .455, .44, (b) => pixels(b, f, Object.fromEntries(P.map((c, k) => [String(k), '*' + (i === 1 ? ['#231233', '#a24fd8', '#ff8a5a', '#ffe0b8'] : i === 2 ? ['#0f2f33', '#ffd23c', '#28a88a', '#e8fff0'] : P)[k]])), .053, [0, 0, 0], .012), top));
    pair((s) => { const a = R.part(s > 0 ? 'armL' : 'armR', s * .66, .62, .02, (b) => { const q = [[0, 0, 0], [s * .2, -.06, .04], [s * .32, -.22, .14], [s * .3, -.36, .3]]; for (let i = 0; i < 3; i++) b.limb('flat', dk, q[i], q[i + 1], .05, .05); for (let i = 0; i < 6; i++) { const k = i / 6 * 3, j = Math.floor(k), f = k - j; b.ball('flat', '#8d8798', .06, q[j].map((v, m) => v + (q[j + 1][m] - v) * f), { s: [1, .7, 1] }); } b.box('flat', sh, [.32, .24, .3], [s * .3, -.4, .42]); for (let i = 0; i < 6; i++) b.box('flat', i === 4 ? '#e8453a' : sh2, [.08, .05, .08], [s * .3 - .1 + (i % 3) * .1, -.265, .35 + Math.floor(i / 3) * .12]); }, top); });
    R.part('legs', 0, 0, 0, (b) => pair((s) => { b.limb('flat', dk, [s * .32, .56, 0], [s * .34, .14, .03], .08, .08); b.box('flat', '#8d8798', [.2, .06, .2], [s * .33, .34, .01]); b.box('flat', sh2, [.34, .18, .5], [s * .34, .09, .1]); }));
    return R.end((t, p) => { const n = Math.floor(t / 2.4) % 3; for (let i = 0; i < 3; i++) p['face' + i].visible = i === n; const q = sin(t * 2.6); p.body.position.y = .5 + abs(q) * .03; p.body.rotation.z = q * .025; p.armL.rotation.x = q * .16; p.armR.rotation.x = -q * .16; }, (name, k, p, t, rage) => { const w = up(k), face = (n) => { for (let i = 0; i < 3; i++) p['face' + i].visible = i === n; }; angry(p, t, rage); if (rage && !name) face(2);
      if (name === 'crash') { const a = ease(k, 0, .66), b = bump(k, .76, .18); p.body.position.x += sin(k * 120) * .05 * a * (1 - b); p.body.scale.setScalar(1 - a * .14 * (k < .7 ? 1 : 0) + b * .22); face(Math.floor(k * 30) % 3); p.armL.rotation.x = p.armR.rotation.x = -a * .8 + b * 1.2; }
      else if (name === 'rain') { p.armL.rotation.x = -2.1 * w + sin(k * 34) * .3 * w; p.armR.rotation.x = -2.1 * w - sin(k * 34) * .3 * w; p.body.rotation.z = sin(k * PI * 6) * .1 * w; face(0); }
      else if (name === 'flip') { const a = ease(k, .08, .32), b = ease(k, .78, .98); p.all.rotation.z = (a + b) * PI; p.all.position.y += (a - b) * 2.1 + (bump(k, .2, .14) + bump(k, .88, .12)) * .4; face(1); }
      else if (name === 'laugh') { p.body.position.y += abs(sin(k * PI * 6)) * .12 * w; p.body.rotation.z = sin(k * PI * 6) * .1 * w; p.armR.rotation.x = -1.5 * w; p.armL.rotation.z = .4 * w; face(Math.floor(k * 9) % 2 ? 1 : 2); }
      else if (name === 'roar') { shout(p, k, w); face(Math.floor(k * 24) % 3); } });
  },
  runner() { // hooded, neon, a screen for a face, and never quite in one piece
    const R = rig(), coat = '#1f7f86', coat2 = '#155f68', skin = '#d8dee6', org = '#f09a3c', pink = '#ff4fa8', cy = '#4ff0f0';
    R.part('legs', 0, 0, 0, (b) => { b.limb('flat', skin, [.13, .84, 0], [.3, .46, .12], .09, .07); b.limb('flat', skin, [.3, .46, .12], [.3, .1, -.06], .07, .055); b.limb('flat', skin, [-.13, .84, 0], [-.26, .44, -.04], .09, .07); b.limb('flat', skin, [-.26, .44, -.04], [-.36, .1, -.2], .07, .055); for (const [x, y, z] of [[.3, .46, .13], [-.26, .44, -.03]]) b.ball('flat', org, .085, [x, y, z], {}); for (const [x, z] of [[.3, .02], [-.36, -.12]]) { b.box('flat', '#2a2438', [.17, .14, .34], [x, .07, z]); b.box('glow', lit(cy, 1.6), [.175, .025, .3], [x, .035, z]); } });
    const top = R.part('body', 0, .82, 0, (b) => {
      b.cyl('flat', coat, .42, .2, .5, [0, .02, 0], { seg: 8 }); b.cyl('flat', org, .43, .42, .05, [0, -.21, 0], { seg: 8 }); b.box('flat', org, [.13, .5, .05], [0, .02, .31], { r: [-.42, 0, 0] }); b.cyl('flat', '#6a3f34', .22, .22, .08, [0, .24, 0], { seg: 8 }); b.cyl('flat', coat, .19, .28, .36, [0, .44, 0], { seg: 8, s: [1, 1, .8] }); b.box('flat', org, [.13, .32, .05], [0, .44, .215], { r: [.18, 0, 0] }); pair((s) => { b.ball('flat', coat2, .15, [s * .3, .56, 0], { s: [1.1, .8, 1] }); b.box('glow', lit(pink, 1.5), [.04, .16, .03], [s * .15, .44, .235], { r: [.2, 0, 0] }); });
    });
    R.part('head', 0, .72, .02, (b) => {
      b.ball('flat', coat, .4, [0, .28, -.05], { s: [1.08, 1, .98], detail: 2 }); b.ball('flat', org, .1, [0, .67, -.08], { s: [.9, .5, 2] }); for (const x of [-.12, .12]) b.box('flat', org, [.05, .04, .5], [x, .655, -.08], { r: [.0, 0, -x * 2] }); b.box('flat', '#eef2f6', [.68, .48, .12], [0, .26, .28]); b.box('flat', '#15121c', [.6, .4, .05], [0, .26, .33]);
      const col = ['#15121c', '#2fd8c8', '#ffffff', '#ff4fa8', '#8a4fff', '#ffd23c'], rows = ['0122334450', '0122334450', '1122334455', '1122334455', '0112233440', '0112233440']; pixels(b, rows, Object.fromEntries(col.map((c, i) => [String(i), '*' + c])), .054, [0, .1, .36], .02); b.cyl('flat', coat2, .24, .3, .12, [0, -.05, 0], { seg: 9 });
    }, top);
    R.part('glitch', 0, 1.8, .42, (b) => { for (const [x, y, w, c] of [[.44, .02, .2, pink], [-.46, -.1, .16, cy], [.5, -.24, .12, cy], [-.42, .18, .22, pink], [.36, -.62, .14, pink], [-.36, -.8, .18, cy]]) b.box('glow', lit(c, 1.6), [w, .045, .04], [x, y, 0]); });
    R.part('armR', -.32, .54, .02, (b) => { b.limb('flat', skin, [0, 0, 0], [-.24, -.24, .1], .07, .06); b.limb('flat', skin, [-.24, -.24, .1], [-.32, -.36, .38], .06, .05); b.ball('flat', org, .07, [-.24, -.24, .1], {}); b.box('flat', '#2a2438', [.1, .1, .1], [-.32, -.36, .42]); b.limb('flat', '#2a2438', [-.32, -.3, .3], [-.32, -.42, .54], .028, .028); b.cyl('flat', org, .08, .08, .03, [-.32, -.43, .56], { r: [2.03, 0, 0], seg: 8 }); const q = [[-.32, -.44, .58], [-.33, -.58, .95], [-.36, -.64, 1.34], [-.42, -.6, 1.7]]; for (let i = 0; i < 3; i++) { b.limb('flat', '#eef3f7', q[i], q[i + 1], .04 - i * .006, .034 - i * .008, { seg: 4 }); b.limb('glow', lit(pink, 1.6), q[i].map((v, k) => v + (k === 1 ? .04 : 0)), q[i + 1].map((v, k) => v + (k === 1 ? .036 : 0)), .012, .01, { seg: 4 }); } }, top);
    R.part('armL', .32, .54, .02, (b) => { b.limb('flat', skin, [0, 0, 0], [.3, -.12, -.06], .07, .06); b.limb('flat', skin, [.3, -.12, -.06], [.44, .1, .12], .06, .05); b.ball('flat', org, .07, [.3, -.12, -.06], {}); b.box('flat', '#2a2438', [.1, .12, .08], [.46, .15, .14]); b.box('glow', lit(cy, 1.5), [.2, .13, .015], [.46, .3, .2], { r: [0, -.2, 0] }); }, top);
    return R.end((t, p) => { const q = sin(t * 2.2), g = (t * 3.1 % 1) < .16 ? .07 : 0; p.body.position.y = .82 + q * .02; p.body.rotation.y = -.15 + sin(t * .8) * .05; p.head.position.x = g; p.head.rotation.y = sin(t * .9) * .2; p.glitch.position.x = sin(t * 17) * .04; p.glitch.visible = (t * 2.3 % 1) < .7; p.armR.rotation.x = q * .05; p.armL.rotation.z = q * .06; }, (name, k, p, t, rage) => { const w = up(k), run = (a) => { p.legs.rotation.x = sin(t * 26) * .55 * a; p.all.position.y += abs(sin(t * 26)) * .1 * a; }; angry(p, t, rage);
      if (name === 'dash') { const go = max(bump(k, .27, .13), bump(k, .52, .13), bump(k, .77, .13)), set = max(bump(k, .13, .1), bump(k, .4, .07), bump(k, .65, .07)); p.all.rotation.x = go * .55 - set * .12; p.all.scale.set(1 - go * .15, 1 - set * .14, 1 + go * .6); p.armR.rotation.x = go * 1.3; p.armL.rotation.x = go * 1.3; run(w); p.glitch.visible = true; p.glitch.scale.set(1 + go * 2, 1, 1); }
      else if (name === 'lap') { p.all.rotation.x = .3 * w; p.all.rotation.z = -.32 * w; p.armL.rotation.x = sin(t * 26) * .9 * w; p.armR.rotation.x = -sin(t * 26) * .9 * w; run(w); }
      else if (name === 'whip') { const a = ease(k, 0, .38) * (1 - ease(k, .42, .52)), b = bump(k, .54, .16); p.armR.rotation.x = -a * 2.2 + b * .6; p.body.rotation.y = -.15 - a * .7 + b * .8; p.all.rotation.x = b * .2; }
      else if (name === 'laugh') { run(.8 * w); p.body.rotation.y = sin(k * PI * 8) * .3 * w; p.armL.rotation.z = -.5 * w; p.armL.rotation.x = -.9 * w; p.head.rotation.z = .2 * w; p.head.rotation.x = .2 * w; }
      else if (name === 'roar') { shout(p, k, w); p.glitch.visible = true; p.glitch.scale.setScalar(1 + w * .8); } });
  },
  owl() { // round as an egg, enormous eyes, a crescent on the brow and a crown of night fire
    const R = rig(), c = '#4a5688', c2 = '#38426e', pale = '#e4e0ee', gold = '#ffc84a';
    R.part('body', 0, .16, 0, (b) => {
      b.ball('flat', c, .74, [0, .86, 0], { s: [.98, 1.18, .88], detail: 2 }); b.ball('flat', pale, .56, [0, .62, .24], { s: [.98, 1.02, .76], detail: 2 }); for (let j = 0; j < 4; j++) for (let i = 0; i < 4 - (j % 2); i++) { const x = (i - (3 - (j % 2)) / 2) * .2, y = .36 + j * .15; cone(b, '#a9a6cc', .055, .11, [x, y, .665 - x * x * .8 - (y - .6) ** 2 * .5], [PI - .1, 0, 0], 3); }
      pair((s) => { for (const k of [-1, 0, 1]) b.ball('flat', '#f0a03c', .08, [s * .24 + k * .1, -.08, .34], { s: [.8, .7, 1.5] }); b.cyl('flat', '#f0a03c', .06, .07, .16, [s * .24, 0, .2]); }); for (let i = -1; i <= 1; i++) b.box('flat', c2, [.2, .5, .06], [i * .16, .12, -.62], { r: [.5, 0, i * .15] });
    });
    R.part('head', 0, 1.34, .06, (b) => {
      pair((s) => { b.ball('flat', pale, .33, [s * .25, .02, .4], { s: [1, 1.05, .5], detail: 2 }); b.cyl('flat', '#241c3a', .23, .23, .05, [s * .25, .03, .55], { r: [PI / 2, s * -.1, 0], seg: 14 }); b.cyl('glow', lit(gold, 1.45), .185, .185, .05, [s * .25, .03, .565], { r: [PI / 2, s * -.1, 0], seg: 14 }); b.cyl('flat', '#15101f', .095, .095, .05, [s * .24, .03, .58], { r: [PI / 2, 0, 0], seg: 10 }); b.ball('glow', lit('#ffffff', 1.4), .035, [s * .24 - .05, .09, .61], {}); b.box('flat', c2, [.42, .1, .16], [s * .28, .26, .5], { r: [.1, s * .15, s * .34] }); b.add(new THREE.ConeGeometry(.13, .36, 4), 'flat', c, { p: [s * .46, .46, .12], r: [0, 0, -s * .4], s: [1, 1, .7] }); });
      cone(b, '#f0a03c', .085, .24, [0, -.1, .62], [2.5, 0, 0], 4); const m = new THREE.Shape(); m.absarc(0, 0, .15, .9, TAU - .9, false); m.absarc(.09, 0, .12, TAU - 1.25, 1.25, true); b.add(new THREE.ExtrudeGeometry(m, { depth: .04, bevelEnabled: false }), 'glow', lit('#fff0b0', 1.6), { p: [0, .47, .43], r: [-.35, 0, .5] });
    });
    R.part('crown', 0, 1.86, .0, (b) => { for (const [x, z, h, k] of [[0, 0, .6, 0], [-.18, .05, .42, 1], [.18, .02, .46, 1], [.05, .14, .34, 2], [-.09, .13, .28, 2]]) cone(b, lit(['#4f6cff', '#7f9cff', '#d8e6ff'][k], 1.35), .15 - k * .02, h, [x, h / 2 - .06, z], [0, 0, -x * 1.1], 5, 'glow'); });
    pair((s) => R.part(s > 0 ? 'wingL' : 'wingR', s * .66, 1.38, -.02, (b) => { b.ball('flat', c2, .24, [s * .04, -.06, 0], { s: [.6, 1, 1.1] }); for (let i = 0; i < 5; i++) b.box('flat', i % 2 ? c2 : c, [.09, .74 - i * .07, .19], [s * (.1 + i * .035), -.42 + i * .035, .22 - i * .13], { r: [.12 - i * .1, 0, s * .16] }); }));
    return R.end((t, p) => { const q = sin(t * 1.7); p.body.scale.set(1 + q * .012, 1 - q * .01, 1); p.head.rotation.z = sin(t * .8) * .1; p.head.rotation.y = sin(t * .55) * .22; p.wingL.rotation.z = .12 + abs(q) * .16; p.wingR.rotation.z = -.12 - abs(q) * .16; p.crown.scale.set(1, 1 + sin(t * 9) * .1, 1); p.crown.position.x = -sin(t * .8) * .05; }, (name, k, p, t, rage) => { const w = up(k), wings = (a, x = 0) => { p.wingL.rotation.z = a; p.wingR.rotation.z = -a; p.wingL.rotation.x = p.wingR.rotation.x = x; }; angry(p, t, rage); if (rage) p.crown.scale.multiplyScalar(1.35);
      if (name === 'gust') { const b = max(bump(k, .44, .14), bump(k, .66, .14)); wings(2 * w - b * .9, -b * 1.4); p.all.rotation.x = -.18 * w + b * .4; }
      else if (name === 'dive') { const a = k < .55; wings(a ? (1.6 + sin(k * 70) * .55) * ease(k, 0, .08) : 1.9 * (1 - ease(k, .7, .82)), a ? 0 : .5 * (1 - ease(k, .7, .82))); p.all.rotation.x = a ? 0 : .7 * bump(k, .62, .12); p.all.scale.y = 1 - bump(k, .76, .1) * .22; }
      else if (name === 'moon') { wings(2.3 * w); p.head.rotation.x = -.4 * w; p.crown.position.y += .25 * w; p.crown.scale.set(1 + .5 * w, 1 + .9 * w, 1 + .5 * w); }
      else if (name === 'stare') { p.head.position.z += .32 * w; p.head.scale.setScalar(1 + .28 * w); p.head.rotation.set(.1 * w, 0, sin(k * PI * 4) * .35 * w); wings(.12 + .5 * w); p.crown.scale.setScalar(1 + .3 * w); }
      else if (name === 'laugh') { p.head.rotation.y = ease(k, .12, .5) * PI * 2 - ease(k, .56, .9) * PI * 2; p.head.rotation.z = 0; p.all.position.y += abs(sin(k * PI * 6)) * .05 * w; }
      else if (name === 'roar') { shout(p, k, w); wings(2.1 * w); } });
  },
  mfer() { // a line drawing on an office chair, headphones on, not in the mood
    const R = rig(), w = '#f4f1ea', ink = '#1c1a22', dk = '#3a3744', cup = '#e8564a';
    R.part('chair', 0, 0, 0, (b) => { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; b.limb('flat', dk, [0, .16, -.1], [sin(a) * .4, .11, cos(a) * .4 - .1], .04, .03); b.ball('flat', ink, .06, [sin(a) * .4, .06, cos(a) * .4 - .1], {}); } b.cyl('flat', '#8d8798', .05, .05, .4, [0, .35, -.1]); b.box('flat', dk, [.74, .12, .7], [0, .58, -.08]); b.box('flat', dk, [.66, .74, .12], [0, 1.08, -.46], { r: [-.12, 0, 0] }); pair((s) => { b.limb('flat', ink, [s * .4, .6, -.15], [s * .4, .84, -.1], .03, .03); b.box('flat', ink, [.1, .05, .4], [s * .4, .86, 0]); }); });
    R.part('body', 0, .66, -.08, (b) => { b.limb('flat', w, [0, 0, -.08], [0, .62, .02], .17, .13, { seg: 8 }); pair((s) => { b.limb('flat', w, [s * .1, .02, 0], [s * .22, .04, .46], .085, .075); b.limb('flat', w, [s * .22, .04, .46], [s * .2, -.5, .5], .075, .06); b.box('flat', ink, [.16, .1, .3], [s * .2, -.58, .58]); b.limb('flat', w, [s * .13, .52, .02], [s * .34, .24, .18], .06, .055); }); });
    pair((s) => R.part(s > 0 ? 'armL' : 'armR', s * .34, .9, .1, (b) => { b.limb('flat', w, [0, 0, 0], [-s * .14, .02, .4], .055, .05); b.ball('flat', w, .08, [-s * .14, .02, .44], {}); }));
    R.part('keys', 0, .84, .56, (b) => { b.box('flat', dk, [.78, .06, .3], [0, 0, 0], { r: [.2, 0, 0] }); for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) { const hot = (i * 5 + j * 3) % 7 === 0; b.box(hot ? 'glow' : 'flat', hot ? lit('#6fd0f5', 1.5) : w, [.06, .03, .06], [-.32 + i * .08, .045 - (j - 1) * .017, -.08 + j * .08], { r: [.2, 0, 0] }); } });
    R.part('head', 0, 1.36, 0, (b) => {
      b.ball('flat', w, .42, [0, .3, 0], { s: [1, .98, .94], detail: 2 }); b.add(new THREE.TorusGeometry(.45, .04, 5, 16, PI), 'flat', ink, { p: [0, .32, 0] }); pair((s) => { b.cyl('flat', cup, .16, .16, .1, [s * .45, .28, 0], { r: [0, 0, PI / 2], seg: 10 }); b.cyl('flat', ink, .1, .1, .12, [s * .46, .28, 0], { r: [0, 0, PI / 2], seg: 8 }); b.ball('flat', '#ffffff', .1, [s * .15, .34, .345], { s: [1.15, .9, .5], detail: 2 }); b.ball('flat', ink, .045, [s * .14, .315, .395], {}); b.box('flat', ink, [.25, .035, .04], [s * .15, .4, .385], { r: [0, 0, -s * .08] }); });
      b.box('flat', ink, [.22, .028, .03], [.02, .1, .385]); b.box('flat', ink, [.05, .028, .03], [-.1, .115, .38], { r: [0, 0, -.6] }); b.limb('flat', '#ffffff', [.11, .1, .39], [.2, .07, .6], .022, .022, { seg: 5 }); b.ball('glow', lit('#ff8a3c', 1.8), .028, [.203, .069, .61], {});
    });
    R.part('smoke', .34, 1.5, .6, (b) => { for (const [x, y, r] of [[0, 0, .03], [.03, .11, .04], [-.02, .24, .05]]) b.ball('flat', '#c9c6d2', r, [x, y, 0], {}); });
    return R.end((t, p) => { p.head.rotation.x = .06 + Math.max(0, sin(t * 3)) * .09; p.head.rotation.y = sin(t * .5) * .16; p.armL.rotation.x = Math.max(0, sin(t * 13)) * .12; p.armR.rotation.x = Math.max(0, -sin(t * 13)) * .12; p.smoke.position.y = 1.5 + (t * .35 % 1) * .3; p.smoke.scale.setScalar(.6 + (t * .35 % 1) * .7); }, (name, k, p, t, rage) => { const w = up(k); if (rage) { p.head.position.x += sin(t * 40) * .012; }
      if (name === 'caps') { p.armL.rotation.x = -abs(sin(k * 46)) * .55 * w; p.armR.rotation.x = -abs(cos(k * 46)) * .55 * w; p.keys.position.y += abs(sin(k * 60)) * .03 * w; p.head.position.z += .16 * w; p.head.rotation.x = .2 * w + sin(k * 46) * .05 * w; p.head.rotation.y = 0; }
      else if (name === 'roll') { const go = max(bump(k, .42, .16), bump(k, .77, .16)); p.all.rotation.y = (ease(k, .28, .56) + ease(k, .62, .92)) * PI * 2; p.all.rotation.x = -.2 * go; p.armL.rotation.x = p.armR.rotation.x = -1.5 * w; p.head.rotation.x = -.3 * w; }
      else if (name === 'smoke') { const a = ease(k, 0, .42) * (1 - ease(k, .46, .54)), b = bump(k, .62, .2); p.head.rotation.x = -a * .5 + b * .3; p.head.scale.setScalar(1 + a * .1); p.head.position.z += b * .2; p.smoke.scale.setScalar(.6 + a * 2.2); p.all.rotation.x = -a * .1; }
      else if (name === 'laugh') { p.all.rotation.y = PI * .85 * ease(k, .05, .25) * (1 - ease(k, .75, .95)); p.head.rotation.x = .06 + abs(sin(k * PI * 5)) * .16 * w; p.armR.rotation.x = -1.2 * w + sin(k * 30) * .2 * w; }
      else if (name === 'roar') { shout(p, k, w); p.all.position.y += abs(sin(k * PI * 4)) * .14 * w; p.keys.position.y += .5 * bump(k, .4, .25); p.keys.rotation.x = -bump(k, .4, .25); } });
  },
  goblin() { // all face: a crooked grin, two eyes that never agreed, ears like sails
    const R = rig(), c = '#8c9a5a', c2 = '#6c7844', pink = '#c98a78', rag = '#7a4a3a';
    R.part('legs', 0, 0, 0, (b) => pair((s) => { b.limb('flat', c, [s * .2, .44, 0], [s * .28, .1, .04], .12, .09); b.ball('flat', c2, .15, [s * .3, .07, .14], { s: [1, .5, 1.6] }); for (const k of [-1, 0, 1]) cone(b, '#e8dcb0', .03, .09, [s * .3 + k * .08, .05, .4], [PI / 2, 0, 0], 4); }));
    const top = R.part('body', 0, .4, 0, (b) => { b.ball('flat', c, .42, [0, .24, 0], { s: [1.05, .9, .9], detail: 2 }); b.ball('flat', '#a8b070', .3, [0, .2, .17], { s: [1, .9, .75], detail: 2 }); b.cyl('flat', rag, .44, .38, .2, [0, .02, 0], { seg: 9 }); b.box('flat', '#94604a', [.26, .3, .04], [.03, -.08, .38], { r: [-.1, 0, .06] }); b.ball('flat', c2, .03, [0, .2, .4], {}); });
    R.part('head', 0, .62, .06, (b) => {
      b.ball('flat', c, .54, [0, .34, 0], { s: [1.12, .9, .88], detail: 2 }); b.ball('flat', c, .34, [0, .02, .16], { s: [1.35, .7, .95], detail: 2 });
      pair((s) => { b.add(new THREE.ConeGeometry(.2, .72, 4), 'flat', c, { p: [s * .8, .48, -.06], r: [0, 0, -s * 1.25], s: [1, 1, .4] }); b.add(new THREE.ConeGeometry(.12, .5, 4), 'flat', pink, { p: [s * .76, .465, -.01], r: [0, 0, -s * 1.25], s: [1, 1, .4] }); });
      b.ball('flat', '#fff6cf', .17, [-.23, .43, .37], { s: [1, 1, .7], detail: 2 }); b.ball('flat', '#1c1418', .05, [-.2, .41, .485], {}); b.ball('flat', '#fff6cf', .11, [.22, .5, .4], { s: [1, 1, .7], detail: 2 }); b.ball('flat', '#1c1418', .04, [.25, .52, .475], {}); b.box('flat', c2, [.4, .07, .1], [-.23, .6, .4], { r: [0, 0, -.3] }); b.box('flat', c2, [.28, .06, .1], [.23, .64, .39], { r: [0, 0, .12] });
      b.ball('flat', c2, .13, [.02, .28, .5], { s: [1.15, .85, 1.3], detail: 2 }); b.limb('flat', c2, [.02, .28, .55], [.05, .14, .7], .1, .05); b.ball('flat', '#b8a04a', .045, [.12, .32, .6], {}); b.ball('flat', '#b8a04a', .035, [-.4, .16, .37], {});
      b.box('flat', '#2a161c', [.66, .16, .08], [0, .0, .43], { r: [-.1, 0, .05] }); for (const [x, y, h, d] of [[-.26, .04, .12, 1], [-.1, .05, .08, 1], [.12, .06, .14, 1], [.27, .06, .08, 1], [-.18, -.05, .13, 0], [.03, -.04, .08, 0], [.2, -.03, .15, 0]]) cone(b, '#ead98a', .04, h, [x, y, .48], [d ? PI : 0, 0, 0], 4); for (const x of [-.1, .02, .1]) b.limb('flat', '#4a3a30', [x, .78, -.04], [x * 2.6, 1.02, -.1], .018, .008, { seg: 3 });
    }, top);
    R.part('armR', -.42, .38, .04, (b) => { b.limb('flat', c, [0, 0, 0], [-.2, -.2, .16], .1, .085); b.limb('flat', c, [-.2, -.2, .16], [-.24, -.12, .42], .085, .07); b.ball('flat', c2, .1, [-.24, -.11, .46], {}); b.limb('flat', '#e8e2cc', [-.24, -.36, .44], [-.24, .5, .5], .035, .05); pair((s) => b.ball('flat', '#e8e2cc', .1, [-.24 + s * .07, .55, .5], {})); }, top);
    R.part('armL', .42, .38, .04, (b) => { b.limb('flat', c, [0, 0, 0], [.26, -.14, .12], .1, .085); b.limb('flat', c, [.26, -.14, .12], [.34, .06, .34], .085, .07); b.ball('flat', c2, .1, [.35, .09, .37], {}); for (const k of [-1, 0, 1]) cone(b, '#e8dcb0', .025, .1, [.35 + k * .06, .19, .41], [.4, 0, 0], 4); }, top);
    return R.end((t, p) => { const q = sin(t * 3.2); p.body.position.y = .4 + abs(q) * .03; p.body.rotation.z = q * .04; p.head.rotation.z = -q * .06; p.head.rotation.y = sin(t * .9) * .2; p.armR.rotation.x = q * .15; p.armL.rotation.x = -q * .15; }, (name, k, p, t, rage) => { const w = up(k); angry(p, t, rage);
      if (name === 'junk') { for (const [at, o] of [[.2, p.armL], [.4, p.armR], [.6, p.armL]]) { const a = bump(k, at - .09, .09), b = bump(k, at + .03, .08); o.rotation.x += -a * 2 + b * .9; p.body.rotation.x += b * .2 - a * .15; } p.head.rotation.y = sin(k * PI * 5) * .3 * w; }
      else if (name === 'tantrum') { const j = [.25, .5, .75].reduce((n, at) => n + bump(k, at - .1, .1), 0), s = [.25, .5, .75].reduce((n, at) => n + bump(k, at + .02, .06), 0); p.all.position.y += j * .55; p.all.scale.set(1 + s * .16, 1 - s * .22, 1 + s * .16); p.armL.rotation.x = p.armR.rotation.x = -j * 2.1 + s * .4; p.head.rotation.z = sin(k * 40) * .2 * w; }
      else if (name === 'burp') { const a = ease(k, 0, .4) * (1 - ease(k, .46, .54)), b = bump(k, .6, .2); p.body.scale.set(1 + a * .26, 1 + a * .1, 1 + a * .26); p.head.position.z += -a * .08 + b * .26; p.head.rotation.set(-a * .35 + b * .3, 0, sin(k * 80) * .06 * b); }
      else if (name === 'laugh') { const a = ease(k, .04, .2) * (1 - ease(k, .8, .96)); p.all.rotation.y = PI * a; p.all.rotation.z = sin(k * 34) * .22 * a; p.all.rotation.x = .25 * a; p.all.position.y += abs(sin(k * 34)) * .06 * a; p.head.rotation.y = 1 * a; }
      else if (name === 'roar') shout(p, k, w); });
  },
  anon() { // our own: nobody in particular. Coat, hat, and a face that was never loaded
    const R = rig(), coat = '#2f4a4f', coat2 = '#223a40', hat = '#6b4a3a', band = '#e0a83c', px = '#8ef0c0';
    const top = R.part('body', 0, .5, 0, (b) => { b.box('flat', coat, [.62, .74, .4], [0, .46, 0]); b.box('flat', coat2, [.72, .34, .48], [0, .0, 0]); b.box('flat', coat2, [.05, .74, .03], [0, .44, .21]); pair((s) => { b.box('flat', coat2, [.2, .34, .05], [s * .15, .68, .21], { r: [0, 0, s * .35] }); b.box('flat', coat, [.24, .18, .42], [s * .36, .76, 0]); }); for (const y of [.18, .36]) b.box('flat', band, [.05, .05, .03], [.09, y, .22]); for (const [x, y, k] of [[-.28, -.26, .14], [-.08, -.32, .1], [.12, -.27, .13], [.3, -.34, .09], [.02, -.46, .07]]) b.box('glow', lit(px, .9), [k, k, k], [x, y, .05]); });
    R.part('head', 0, .92, 0, (b) => { b.box('flat', '#14181f', [.5, .48, .44], [0, .22, 0]); pixels(b, ['.######.', '##....##', '......##', '....###.', '...##...', '........', '...##...'], { '#': '*' + px }, .047, [0, .04, .235], .03); b.box('flat', coat, [.58, .16, .52], [0, .0, 0]); b.box('flat', hat, [.8, .07, .6], [0, .5, -.05], { r: [-.12, 0, 0] }); b.box('flat', band, [.62, .08, .56], [0, .54, 0]); b.box('flat', hat, [.58, .26, .52], [0, .68, 0]); b.box('flat', hat, [.4, .06, .4], [0, .82, 0]); }, top);
    pair((s) => R.part(s > 0 ? 'armL' : 'armR', s * .44, .74, 0, (b) => { b.box('flat', coat, [.2, .52, .24], [s * .06, -.22, .03], { r: [-.25, 0, s * .12] }); b.box('flat', '#14181f', [.17, .17, .17], [s * .1, -.52, .13]); if (s < 0) { b.box('flat', band, [.3, .22, .06], [-.1, -.56, .28]); b.box('glow', lit(px, 1.5), [.1, .1, .02], [-.1, -.56, .32], { r: [0, 0, PI / 4] }); } }, top));
    R.part('bits', 0, .5, 0, (b) => { for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .55 + (i % 3) * .1; b.box('glow', lit(px, 1.4), [.05, .05, .05], [sin(a) * r, i * .16, cos(a) * r]); } });
    return R.end((t, p) => { const y = sin(t * 1.6) * .05; p.body.position.y = .56 + y; p.head.rotation.y = Math.round(sin(t * .8) * 3) / 3 * .4; p.armL.rotation.x = y * 2; p.armR.rotation.x = -y * 2; p.bits.rotation.y = t * .4; }, (name, k, p, t, rage) => { const w = up(k); if (rage) { p.head.position.x += (t * 3 % 1) < .12 ? .08 : 0; p.bits.scale.setScalar(1.25); }
      if (name === 'vanish') { const a = ease(k, 0, .13) * (1 - ease(k, .5, .56)), b = ease(k, .54, .62) * (1 - ease(k, .66, .72)), c = bump(k, .74, .14); p.all.scale.set(1 - a * .9, 1 + a * .25, 1 - a * .9); p.armR.rotation.x = -b * 2.2 + c * .7; p.body.rotation.y = -b * .4 + c * .5; }
      else if (name === 'rug') { const a = ease(k, 0, .3) * (1 - ease(k, .74, .82)), b = bump(k, .86, .14); p.armL.rotation.x = p.armR.rotation.x = -1.3 * a + b * .8; p.all.rotation.x = .28 * a - b * .45; p.body.position.y -= .14 * a; }
      else if (name === 'offer') { p.armR.rotation.x = -2.3 * w + sin(k * 40) * .2 * w; p.armL.rotation.z = .9 * w; p.head.rotation.y = sin(k * PI * 5) * .4 * w; p.bits.rotation.y += k * 9; }
      else if (name === 'laugh') { const a = ease(k, .08, .3) * (1 - ease(k, .6, .85)); p.all.rotation.x = .5 * a; p.head.rotation.y = 0; p.armL.rotation.set(-1.1 * a, 0, -.7 * a); p.armR.rotation.z = -.6 * a; p.body.position.y += abs(sin(k * PI * 7)) * .04 * w; }
      else if (name === 'roar') { shout(p, k, w); p.bits.scale.setScalar(1.25 + w); } });
  },
  doll() { // our own: a music box dancer of cracked porcelain, with a key in her back
    const R = rig(), po = '#f6eee8', ro = '#d8607e', ro2 = '#a83f60', gold = '#e0b050', hair = '#5a3550';
    R.part('stand', 0, 0, 0, (b) => { b.cyl('flat', '#6a4a7a', .46, .42, .14, [0, .07, 0], { seg: 12 }); b.cyl('flat', gold, .44, .44, .04, [0, .15, 0], { seg: 12 }); b.cyl('flat', gold, .035, .035, .34, [0, .33, 0]); });
    const top = R.part('body', 0, .5, 0, (b) => {
      b.limb('flat', po, [0, -.02, 0], [0, .34, 0], .05, .09); b.ball('flat', ro2, .06, [0, -.1, .03], { s: [1, .7, 1.5] }); b.limb('flat', po, [.06, .3, 0], [.3, .1, -.16], .08, .06); b.limb('flat', po, [.3, .1, -.16], [.04, .06, .04], .06, .045);
      for (let j = 0; j < 3; j++) { const r = .6 - j * .13; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + j * .26; b.ball('flat', [ro, po, ro2][(i + j) % 3], .13, [sin(a) * r, .36 + j * .09, cos(a) * r], { s: [1, .5, 1] }); } b.cyl('flat', ro, r, r * .8, .08, [0, .38 + j * .09, 0], { seg: 12 }); }
      b.cyl('flat', ro2, .16, .2, .34, [0, .74, 0], { seg: 9 }); b.box('flat', gold, [.03, .3, .02], [0, .74, .19]); b.cyl('flat', po, .07, .07, .14, [0, .96, 0]); b.limb('flat', '#4a3a48', [.06, .84, .185], [.13, .68, .19], .008, .008, { seg: 3 });
    });
    R.part('key', 0, .74, -.22, (b) => { b.cyl('flat', gold, .03, .03, .22, [0, 0, -.08], { r: [PI / 2, 0, 0] }); pair((s) => ring(b, gold, .12, .035, [s * .13, 0, -.2])); }, top);
    R.part('head', 0, 1.02, 0, (b) => {
      b.ball('flat', po, .32, [0, .26, 0], { s: [1, 1, .92], detail: 2 }); b.ball('flat', hair, .34, [0, .34, -.07], { s: [1.02, .95, .9], detail: 2 }); b.ball('flat', hair, .17, [0, .7, -.08], { detail: 2 }); b.cyl('flat', gold, .15, .15, .04, [0, .6, -.08], { seg: 9 });
      pair((s) => { b.ball('flat', '#2a2030', .05, [s * .12, .22, .27], { s: [1, 1.3, .5] }); b.ball('glow', lit('#ffffff', 1.3), .016, [s * .12 - .015, .25, .297], {}); b.ball('flat', '#eda0a8', .05, [s * .2, .13, .235], { s: [1.1, .7, .4] }); b.box('flat', hair, [.1, .018, .02], [s * .12, .32, .285], { r: [0, 0, -s * .15] }); b.ball('flat', gold, .035, [s * .32, .16, 0], {}); });
      b.ball('flat', ro2, .035, [0, .09, .285], { s: [1.1, .8, .5] }); for (const [a, c] of [[[.1, .44, .27], [.16, .34, .275]], [[.16, .34, .275], [.12, .28, .29]], [[.16, .34, .275], [.24, .3, .235]]]) b.limb('flat', '#4a3a48', a, c, .009, .007, { seg: 3 });
    }, top);
    pair((s) => R.part(s > 0 ? 'armL' : 'armR', s * .2, .88, 0, (b) => { b.ball('flat', ro, .1, [0, 0, 0], {}); const e = [s * .3, .06, .06], h = [s * .36, .36, .1]; b.limb('flat', po, [0, 0, 0], e, .055, .045); b.ball('flat', gold, .055, e, {}); b.limb('flat', po, e, h, .045, .035); b.ball('flat', po, .055, h, {}); if (s < 0) for (let i = 0; i < 5; i++) { const a = -1 + i * .5; b.box('flat', i % 2 ? gold : ro, [.12, .34, .02], [h[0] + sin(a) * .2, h[1] + .06 + cos(a) * .2, h[2]], { r: [0, 0, -a] }); } }, top));
    return R.end((t, p) => { p.body.rotation.y = sin(t * .9) * .3; p.body.position.y = .5 + sin(t * 1.8) * .015; p.key.rotation.z = -t * 1.5; p.head.rotation.z = sin(t * 1.1) * .12; p.armL.rotation.z = sin(t * 1.8) * .12; p.armR.rotation.z = -sin(t * 1.8) * .12; }, (name, k, p, t, rage) => { const w = up(k); if (rage) p.key.rotation.z = -t * 9;
      if (name === 'whirl') { p.body.rotation.y = k * PI * 14; p.armL.rotation.z = -1 * w; p.armR.rotation.z = 1 * w; p.all.rotation.z = sin(k * PI * 6) * .16 * w; p.body.position.y += .12 * w; p.key.rotation.z = -k * 60; }
      else if (name === 'fans') { p.body.rotation.y = 0; for (const at of [.35, .5, .65]) { const a = bump(k, at - .07, .07), b = bump(k, at + .03, .06); p.armR.rotation.x += -a * 1.6 + b * .9; p.body.rotation.y += -a * .5 + b * .4; } p.head.rotation.z = .2 * w; }
      else if (name === 'waltz') { p.body.rotation.y = 0; p.armL.rotation.x = p.armR.rotation.x = 1.1 * w; p.all.rotation.z = sin(k * PI * 5) * .14 * w; p.head.rotation.z = -sin(k * PI * 5) * .25 * w; p.all.position.y += abs(sin(k * PI * 5)) * .08 * w; }
      else if (name === 'laugh') { const s = Math.floor(k * 9) / 9; p.body.rotation.y = 0; p.head.rotation.z = (Math.floor(k * 9) % 2 ? .45 : -.45) * w; p.head.rotation.y = sin(s * 20) * .6 * w; p.armL.rotation.z = (Math.floor(k * 9) % 2 ? -.5 : .3) * w; p.armR.rotation.z = (Math.floor(k * 9) % 2 ? -.3 : .5) * w; p.key.rotation.z = -s * 20; }
      else if (name === 'roar') { shout(p, k, w); p.body.rotation.y = sin(k * 50) * .2 * w; } });
  },
  dart() { // our own: a poison dart frog, small in nature, not here. Blue as a warning
    const R = rig(), c = '#2f6fe8', c2 = '#1f3f9a', spot = '#141c3a', gold = '#ffc23c';
    R.part('body', 0, 0, 0, (b) => {
      b.ball('flat', c, .56, [0, .62, -.12], { s: [1, .84, 1.12], detail: 2, r: [-.35, 0, 0] }); b.ball('flat', '#8fd0ff', .4, [0, .48, .2], { s: [.95, .85, .7], detail: 2 }); for (const [x, y, z, r] of [[-.3, .96, -.26, .12], [.22, 1.04, -.2, .09], [.36, .8, -.36, .13], [-.12, 1.0, -.46, .1], [-.46, .7, -.2, .1], [.03, .82, -.66, .12]]) b.ball('flat', spot, r, [x, y, z], { s: [1, .7, 1] });
      pair((s) => { b.limb('flat', c2, [s * .42, .4, -.3], [s * .72, .62, .1], .2, .14, { seg: 8 }); b.limb('flat', gold, [s * .72, .62, .1], [s * .62, .1, -.2], .12, .08); b.limb('flat', c2, [s * .62, .09, -.2], [s * .72, .06, .28], .08, .06); for (const k of [-1, 0, 1]) { b.limb('flat', c2, [s * .72, .05, .26], [s * .74 + k * .15, .04, .5], .035, .03, { seg: 4 }); b.ball('flat', gold, .055, [s * .74 + k * .15, .04, .52], { s: [1, .6, 1] }); } });
    });
    pair((s) => R.part(s > 0 ? 'armL' : 'armR', s * .36, .62, .26, (b) => { b.limb('flat', c2, [0, 0, 0], [s * .12, -.26, .16], .1, .075); b.limb('flat', gold, [s * .12, -.26, .16], [s * .06, -.54, .24], .07, .055); for (const k of [-1, 0, 1]) b.ball('flat', gold, .055, [s * .06 + k * .11, -.57, .36 - abs(k) * .05], { s: [1, .6, 1] }); }));
    R.part('head', 0, .98, .2, (b) => {
      b.ball('flat', c, .42, [0, .06, .04], { s: [1.12, .66, 1.02], detail: 2 }); b.box('flat', gold, [.62, .035, .06], [0, -.04, .405]); pair((s) => { b.limb('flat', gold, [s * .3, -.04, .4], [s * .46, .02, .16], .02, .02, { seg: 4 }); b.ball('flat', spot, .15, [s * .35, .22, .12], { detail: 2 }); b.ball('glow', lit(gold, 1.3), .09, [s * .42, .24, .19], { s: [.8, 1, 1] }); b.box('flat', spot, [.02, .15, .04], [s * .49, .24, .22]); b.ball('flat', spot, .02, [s * .06, .12, .44], {}); }); b.ball('flat', spot, .13, [0, .3, -.06], { s: [1.2, .5, 1] });
      b.cyl('flat', gold, .2, .22, .12, [0, .38, -.04], { seg: 9 }); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; cone(b, gold, .065, .17, [sin(a) * .19, .51, cos(a) * .19 - .04], [0, 0, 0], 4); b.ball('glow', lit('#ff5a78', 1.5), .03, [sin(a) * .215, .39, cos(a) * .215 - .04], {}); }
    });
    R.part('throat', 0, .74, .46, (b) => b.ball('flat', '#8fd0ff', .2, [0, 0, 0], { s: [1.2, .8, .8], detail: 2 }));
    return R.end((t, p) => { const q = sin(t * 4); p.throat.scale.setScalar(1 + Math.max(0, q) * .25); p.body.scale.y = 1 + q * .01; p.head.rotation.y = sin(t * .7) * .2; p.head.position.y = .98 + q * .012; }, (name, k, p, t, rage) => { const w = up(k); angry(p, t, rage);
      if (name === 'pounce') { const a = max(bump(k, .1, .1), bump(k, .45, .07)), b = max(bump(k, .3, .13), bump(k, .64, .13)), c = max(bump(k, .45, .05), bump(k, .8, .1)); p.all.scale.set(1 + a * .14 - b * .06 + c * .16, 1 - a * .25 + b * .14 - c * .2, 1 + b * .2); p.all.rotation.x = -b * .3; p.armL.rotation.x = p.armR.rotation.x = -b * 1.3; }
      else if (name === 'spit') { for (const at of [.3, .45, .6]) { const a = bump(k, at - .07, .07), b = bump(k, at + .03, .06); p.head.rotation.x += -a * .4 + b * .3; p.head.position.z += b * .16 - a * .08; p.throat.scale.multiplyScalar(1 + a * 1.1); } }
      else if (name === 'decree') { const a = ease(k, 0, .4) * (1 - ease(k, .48, .56)), b = bump(k, .62, .18); p.all.rotation.x = -a * .4 + b * .15; p.all.position.y += a * .25; p.armL.rotation.x = p.armR.rotation.x = -a * 1.5 + b * .3; p.head.rotation.y = 0; p.all.scale.y = 1 + a * .1 - b * .18; }
      else if (name === 'laugh') { p.throat.scale.setScalar(1 + abs(sin(k * PI * 4)) * 1.7 * w); p.head.rotation.x = -.3 * w; p.head.rotation.y = sin(k * PI * 2) * .4 * w; p.all.position.y += abs(sin(k * PI * 8)) * .06 * w; }
      else if (name === 'roar') { shout(p, k, w); p.throat.scale.setScalar(1 + 1.6 * w); } });
  },
  wyrm() { // our own: a dragon on its haunches, wings half open, with a fire going in its chest
    const R = rig(), c = '#b3262c', c2 = '#7c161f', pale = '#f0b070', bone = '#f6e6cc', hot = '#ff7a22';
    R.part('body', 0, 0, 0, (b) => {
      b.ball('flat', c, .52, [0, .66, -.16], { s: [.98, 1.08, 1.08], detail: 2, r: [-.3, 0, 0] }); b.ball('flat', c, .36, [0, 1.06, .02], { s: [1, 1.05, .95], detail: 2 });
      for (let i = 0; i < 5; i++) b.ball('flat', i % 2 ? '#e09a58' : pale, .3 - abs(i - 2) * .025, [0, .4 + i * .175, .2 + sin(i / 4 * PI) * .075], { s: [1, .42, .62], detail: 1 }); b.ball('glow', lit(hot, 1.5), .075, [0, 1.04, .36], { s: [1, 1.3, .5] });
      for (let i = 0; i < 5; i++) cone(b, c2, .09 - i * .006, .26 - i * .02, [0, 1.36 - i * .2, -.34 - i * .1 - (i > 2 ? .06 : 0)], [-.9 - i * .12, 0, 0], 4);
      pair((s) => { b.ball('flat', c, .29, [s * .42, .42, .02], { s: [.75, 1, 1.15], detail: 2 }); b.limb('flat', c2, [s * .5, .3, .12], [s * .5, .08, .2], .15, .13); b.ball('flat', c2, .16, [s * .5, .08, .3], { s: [1, .6, 1.35] }); for (const k of [-1, 0, 1]) cone(b, bone, .045, .17, [s * .5 + k * .1, .06, .55], [PI / 2, 0, 0], 5); });
    });
    pair((s) => R.part(s > 0 ? 'armL' : 'armR', s * .36, 1.04, .14, (b) => { b.limb('flat', c, [0, 0, 0], [s * .2, -.22, .14], .12, .095); b.limb('flat', c2, [s * .2, -.22, .14], [s * .12, -.26, .4], .09, .08); for (const k of [-1, 0, 1]) cone(b, bone, .035, .15, [s * .12 + k * .06, -.27, .5], [PI / 2 + .3, 0, 0], 5); }));
    pair((s) => R.part(s > 0 ? 'wingL' : 'wingR', s * .2, 1.22, -.24, (b) => {
      const W = [.46, .72], T = [[1.12, .62], [1.1, .08], [.8, -.34], [.36, -.42]], q = new THREE.Shape(); q.moveTo(0, 0); q.lineTo(...W); q.lineTo(...T[0]); T.slice(1).forEach(([x, y], i) => { const [a, d] = T[i]; q.quadraticCurveTo((a + x) / 2 * .84, (d + y) / 2 + .06, x, y); }); q.lineTo(0, -.12); q.closePath();
      const g = new THREE.ExtrudeGeometry(q, { depth: .025, bevelEnabled: false, curveSegments: 5 }); b.add(g, 'flat', '#d8553a', { r: [0, s > 0 ? 0 : PI, 0], p: [0, 0, 0] });
      b.limb('flat', c2, [0, 0, .01], [s * W[0], W[1], .01], .075, .05); for (const [x, y] of T) b.limb('flat', c2, [s * W[0], W[1], .01], [s * x, y, .01], .035, .015, { seg: 5 }); cone(b, bone, .05, .2, [s * W[0], W[1] + .1, .02], [0, 0, 0], 5);
    }));
    R.part('head', 0, 1.42, .12, (b) => {
      b.limb('flat', c, [0, -.2, -.06], [0, .14, .08], .22, .17, { seg: 9 }); b.ball('flat', c, .27, [0, .26, .14], { s: [1.02, .86, 1.1], detail: 2 }); b.box('flat', c, [.32, .17, .42], [0, .22, .46]); b.box('flat', c2, [.24, .07, .4], [0, .32, .44]); b.ball('flat', c, .1, [0, .3, .64], { s: [1.5, .8, .8] });
      pair((s) => { b.ball('flat', '#1b0d10', .028, [s * .08, .34, .71], {}); b.ball('flat', c2, .09, [s * .19, .4, .24], { s: [1, .55, 1.5], r: [.25, 0, s * .4] }); b.ball('glow', lit('#ffd23c', 1.7), .062, [s * .215, .33, .3], { s: [.7, 1, 1] }); b.box('flat', '#1b0d10', [.018, .085, .022], [s * .262, .33, .32]);
        b.limb('flat', bone, [s * .15, .42, .02], [s * .28, .66, -.16], .07, .045, { seg: 6 }); b.limb('flat', bone, [s * .28, .66, -.16], [s * .26, .88, -.14], .045, .008, { seg: 6 }); cone(b, bone, .045, .2, [s * .3, .28, -.02], [0, 0, -s * 1.9], 5); for (let i = 0; i < 4; i++) cone(b, '#fffaf0', .024, .09, [s * .14, .115, .36 + i * .09], [PI, 0, 0], 4); });
    });
    R.part('jaw', 0, 1.56, .32, (b) => { b.box('flat', c2, [.27, .07, .4], [0, -.05, .12]); b.box('glow', lit(hot, 1.6), [.2, .02, .32], [0, -.005, .1]); pair((s) => { for (let i = 0; i < 3; i++) cone(b, '#fffaf0', .02, .07, [s * .11, .015, .1 + i * .09], [0, 0, 0], 4); }); });
    R.part('tail', 0, .34, -.6, (b) => { const p = [[0, 0, 0], [.16, -.14, -.34], [.46, -.22, -.46], [.78, -.2, -.3], [.98, -.1, -.02]]; for (let i = 0; i < 4; i++) { b.limb('flat', i % 2 ? c2 : c, p[i], p[i + 1], .23 - i * .05, .18 - i * .045); if (i) cone(b, bone, .04, .13, [p[i][0], p[i][1] + .22 - i * .035, p[i][2]], [0, 0, 0], 4); } cone(b, c2, .13, .3, [1.04, -.04, .12], [1.2, 0, -.2], 4); });
    return R.end((t, p) => { const q = sin(t * 1.7), f = sin(t * 2.3); p.body.scale.y = 1 + q * .012; p.head.position.y = 1.42 + q * .025; p.head.rotation.set(q * .04, sin(t * .7) * .2, 0); p.jaw.position.y = 1.56 + q * .025; p.jaw.rotation.set(.16 + Math.max(0, sin(t * 1.1)) * .22, p.head.rotation.y, 0); p.wingL.rotation.set(0, .35 + f * .16, f * .07); p.wingR.rotation.set(0, -.35 - f * .16, -f * .07); p.armL.rotation.x = q * .08; p.armR.rotation.x = -q * .08; p.tail.rotation.y = sin(t * 1.2) * .16; }, (name, k, p, t, rage) => {
      const w = up(k), flap = (a, s) => { p.wingL.rotation.z = a * sin(s); p.wingR.rotation.z = -a * sin(s); }; p.armL.rotation.set(p.armL.rotation.x, 0, 0); p.armR.rotation.set(p.armR.rotation.x, 0, 0); p.head.position.z = .12; p.jaw.position.z = .32; p.body.rotation.x = 0; p.tail.rotation.x = 0; if (rage) { p.wingL.rotation.y -= .3; p.wingR.rotation.y += .3; flap(.18, t * 6); }
      const nod = (x, z) => { p.head.rotation.x += x; p.jaw.rotation.x += x; p.head.position.z += z; p.jaw.position.z += z; p.jaw.position.y -= x * .22; };
      if (name === 'claw') { for (const [o, at, s] of [[p.armR, .36, 1], [p.armL, .66, -1]]) { const a = bump(k, at - .16, .13), b = bump(k, at, .12); o.rotation.x = -a * 1.9 + b * .5; o.rotation.y = s * (b * 1.1 - a * .5); p.head.rotation.y += s * b * .3; } nod(.15 * w, .1 * w); }
      else if (name === 'breath') { const a = ease(k, 0, .3) * (1 - ease(k, .3, .38)), b = ease(k, .3, .38) * (1 - ease(k, .85, 1)); p.body.scale.y *= 1 + a * .09; nod(-a * .55 + b * .3, -a * .12 + b * .3); p.head.rotation.y = p.jaw.rotation.y = b * sin(k * 22) * .16; p.jaw.rotation.x += b * .5; p.wingL.rotation.y -= a * .5; p.wingR.rotation.y += a * .5; }
      else if (name === 'tail') { p.tail.rotation.y += -1.2 * bump(k, .25, .2) + 1.4 * bump(k, .55, .2); nod(.2 * w, 0); }
      else if (name === 'fly') { const a = ease(k, .04, .14) * (1 - ease(k, .9, .95)); p.wingL.rotation.y = lerp2(p.wingL.rotation.y, -.1, a); p.wingR.rotation.y = lerp2(p.wingR.rotation.y, .1, a); flap(.6 * a + .1, k * 75); p.body.rotation.x = .12 * a; p.tail.rotation.x = -.35 * a; nod(.4 * a, .1 * a); p.jaw.rotation.x += abs(sin(k * PI * 8.3)) * .4 * a; p.armL.rotation.x = p.armR.rotation.x = .7 * a; }
      else if (name === 'laugh') { nod(-.35 * w + sin(k * PI * 10) * .12 * w, 0); p.jaw.rotation.x += abs(sin(k * PI * 10)) * .4 * w; p.armR.rotation.x = -1.1 * w; p.armR.rotation.y = -.8 * w; p.body.scale.y *= 1 + sin(k * PI * 10) * .025 * w; p.tail.rotation.y = sin(k * 30) * .3 * w; }
      else if (name === 'roar') { nod(-.6 * w, .12 * w); p.jaw.rotation.x += .6 * w; p.head.rotation.z = sin(k * 70) * .05 * w; p.wingL.rotation.y = -.35 * w; p.wingR.rotation.y = .35 * w; flap(.35 * w, .9); p.armL.rotation.x = p.armR.rotation.x = -.9 * w; } if (name !== 'roar') p.head.rotation.z = 0;
    });
  },
};
export const makeMonster = (id, o) => { const g = MAKE[id](o); g.name = id; return g; };