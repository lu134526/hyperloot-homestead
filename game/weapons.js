// The eighteen weapons of Loot, modelled after HyperLoot's CC0 item art. A weapon stands along +y with the grip at 0; books and the scroll float beside the hero.
import { THREE, surf, tube } from './kit.js';
import { mesh, node, flat, Paint } from './hero.js';
const { sin, cos, PI } = Math, TAU = PI * 2;

// Weapons are for the dungeon only; on the island he works with a pickaxe and a sickle.  type: which monsters it is good against, see MATCH.  tier: 1 to 4, a finer one costs more and gains more with every level
const W = (id, name, type, tier, _, glow) => ({ id, name, type, tier, glow });
export const WTOP = 10, hitOf = (w, l) => 9 + w.tier + (l - 1) * (2 + w.tier), raise = (w, l) => { const n = Math.round((2 + w.tier * 2) * (l > 1 ? 1.5 * 1.47 ** (l - 1) : 1)); return { eth: n, coins: Math.round(n * (2 + .5 * (l - 1)) / 5) * 5 }; }; // attack;  the price of the next level
export const WEAPONS = [
  W('shortsword', 'Short Sword', 'blade', 1, 10, '#5ff0ff'), W('falchion', 'Falchion', 'blade', 2, 17, '#4ff0e6'), W('scimitar', 'Scimitar', 'blade', 3, 25, '#48e6f2'), W('longsword', 'Long Sword', 'blade', 3, 27, '#6fd8ff'), W('katana', 'Katana', 'blade', 4, 37, '#8ff0ff'),
  W('club', 'Club', 'heavy', 1, 12, '#ffd84a'), W('quarterstaff', 'Quarterstaff', 'heavy', 1, 11, '#5fe0ff'), W('mace', 'Mace', 'heavy', 2, 19, '#6fe8ff'), W('maul', 'Maul', 'heavy', 3, 29, '#4ff0c8'), W('warhammer', 'Warhammer', 'heavy', 4, 40, '#48f0e0'),
  W('wand', 'Wand', 'wand', 1, 9, '#6fe4ff'), W('bonewand', 'Bone Wand', 'wand', 2, 15, '#c07bff'), W('ghostwand', 'Ghost Wand', 'wand', 3, 23, '#ff4a4a'), W('gravewand', 'Grave Wand', 'wand', 4, 34, '#5fd8ff'),
  W('book', 'Book', 'book', 1, 8, '#a45cff'), W('tome', 'Tome', 'book', 2, 14, '#48e6f2'), W('chronicle', 'Chronicle', 'book', 3, 22, '#ffc93c'), W('grimoire', 'Grimoire', 'book', 4, 33, '#48e6f2'),
];
// Four families of monsters. Every kind of weapon beats one of them, is poor against another, and does its normal work on the other two
export const FOES = { beast: 'Beasts', stone: 'Stone', spirit: 'Spirits', mage: 'Mages' }, STRONG = 1.5, WEAK = .7;
export const MATCH = { blade: ['Blade', 'beast', 'stone'], heavy: ['Heavy', 'stone', 'spirit'], wand: ['Wand', 'spirit', 'mage'], book: ['Book', 'mage', 'beast'] };
export const against = (w, foe) => foe === MATCH[w.type][1] ? STRONG : foe === MATCH[w.type][2] ? WEAK : 1;
// what each one is best at: many foes, one big foe, or foes that hit hard. Every floor has a mood of its own
export const MOODS = { crowd: ['crowds', 'Crowded', 'more foes, but weaker ones'], boss: ['bosses', 'Boss', 'one big foe'], danger: ['dangerous floors', 'Dangerous', 'foes hit harder'] };
export const ROLE = { shortsword: 'danger', falchion: 'boss', scimitar: 'crowd', longsword: 'crowd', katana: 'boss', club: 'danger', quarterstaff: 'danger', mace: 'boss', maul: 'crowd', warhammer: 'boss', wand: 'crowd', bonewand: 'boss', ghostwand: 'danger', gravewand: 'crowd', book: 'boss', tome: 'danger', chronicle: 'danger', grimoire: 'boss' };
export const LEARN = .7, learned = (own, best) => Math.max(own, Math.floor(best * LEARN)); // in the dungeon no weapon fights at less than this share of the best one's level
// and every single one has a trick of its own: name, what it says, and the numbers for the fight (times in seconds, the rest as shares)
export const TRICKS = {
  shortsword: ['Quick Cut', 'every 4th hit strikes twice', { every: 4, again: 1 }],
  falchion: ['Deep Cut', 'foes bleed for 3 s, 30% extra damage', { bleed: .3, time: 3 }],
  scimitar: ['Blade Dance', 'every hit in a row is 5% faster, up to 25%', { faster: .05, most: .25 }],
  longsword: ['Wide Sweep', 'foes next to the target take half the damage', { beside: .5 }],
  katana: ['First Strike', 'the first hit on every foe does double damage', { first: 2 }],
  club: ['Daze', '15% chance to stun for 1 s', { stun: .15, time: 1 }],
  quarterstaff: ['Guard', 'blocks 20% of all attacks', { block: .2 }],
  mace: ['Armour Break', 'every hit weakens the foe by 5%, up to 25%', { weaken: .05, most: .25 }],
  maul: ['Quake', 'every 5th hit shakes everyone nearby, 60% damage', { every: 5, around: .6 }],
  warhammer: ['Crush', '40% more damage while a foe has over half its HP', { over: .5, more: .4 }],
  wand: ['Spark', 'jumps to a second foe, 40% damage', { jump: .4 }],
  bonewand: ['Bone Friend', 'every 6th hit calls a helper for 5 s', { every: 6, time: 5, helper: .4 }],
  ghostwand: ['Soul Sip', '8% of the damage comes back as HP', { drain: .08 }],
  gravewand: ['Last Word', 'a beaten foe bursts, 50% damage nearby', { burst: .5 }],
  book: ['Focus', 'fights 15% faster at full HP', { faster: .15, full: true }],
  tome: ['Ward', 'starts every fight with a shield of 15% HP', { shield: .15 }],
  chronicle: ['Slow Time', 'foes are 25% slower', { slow: .25 }],
  grimoire: ['Curse', 'the target takes 20% more damage for 4 s', { curse: .2, time: 4 }],
};
// and a skill, which he uses by himself whenever it is ready: name, what it says, and how it goes. Some are one mighty blow, some are for a whole crowd.
// move: how he does it (hero.js);  fx: how it looks (deep.js);  dur: seconds;  at: when it hits, as shares of dur;  hit: damage, as shares of a normal attack;  r: how far round the target (me: round himself);  side: what the others get;  line: length of a wave;  every: how far through the room;  go: when he flies over there;  far: from how far away he starts
export const COOL = 10, SKILLS = {
  shortsword: ['Twin Dash', 'dashes through the foe and cuts twice', { move: 'dash', fx: 'slash', dur: .9, at: [.36, .6], go: [.2, .42], far: 2.6, hit: 1.4 }],
  falchion: ['Blood Spiral', 'spins with the blade out, everyone near him bleeds', { move: 'spin', turns: 2, fx: 'arc', dur: 1.1, at: [.32, .66], me: true, r: 1.5, hit: .65, bleed: .6 }],
  scimitar: ['Sand Whirl', 'a long whirl that cuts everyone near him three times', { move: 'spin', turns: 3, fx: 'arc', dur: 1.5, at: [.28, .5, .74], me: true, r: 1.6, hit: .5 }],
  longsword: ['Crescent Wave', 'sends a wave of light through everyone in its way', { move: 'sweep', fx: 'wave', dur: .95, at: [.5], line: 4, far: 2.2, hit: 1.35 }],
  katana: ['Flash Draw', 'gone in a flash. The mighty cut shows a moment later', { move: 'draw', fx: 'slash', dur: 1.35, at: [.7], go: [.32, .4], far: 2.8, hit: 3.1 }],
  club: ['Home Run', 'one big swing that sends the foe flying, stunned for 2 s', { move: 'bat', fx: 'slash', dur: 1, at: [.5], hit: 2.1, stun: 2, push: 1.1 }],
  quarterstaff: ['Staff Cyclone', 'whirls the staff and pushes everyone back', { move: 'spin', turns: 2, fx: 'arc', dur: 1.1, at: [.3, .65], me: true, r: 1.6, hit: .6, push: .5 }],
  mace: ['Skull Drop', 'jumps on the foe and breaks its armour, 25% weaker', { move: 'leap', fx: 'quake', dur: 1.15, at: [.56], go: [.18, .54], far: 2.6, hit: 2.4, weaken: .25 }],
  maul: ['Earthbreaker', 'leaps and shatters the floor, everyone around is stunned', { move: 'leap', fx: 'quake', dur: 1.25, at: [.56], go: [.18, .54], far: 2.6, r: 1.9, hit: 1.2, stun: .8 }],
  warhammer: ['Meteor Smash', 'somersault and a crushing blow, the others get a part of it', { move: 'flip', fx: 'quake', dur: 1.35, at: [.6], go: [.18, .58], far: 2.8, r: 1.6, hit: 2.7, side: .7 }],
  wand: ['Star Shower', 'six stars fall on whoever is there', { move: 'raise', fx: 'star', dur: 1.5, at: [.3, .4, .5, .6, .7, .8], shower: 4.5, hit: .5 }],
  bonewand: ['Bone Garden', 'bones shoot up under everyone near the foe', { move: 'plant', fx: 'spikes', dur: 1.2, at: [.52], r: 1.7, hit: 1.2, stun: .5 }],
  ghostwand: ['Soul Reaper', 'a red beam that drinks, 25% of it comes back as HP', { move: 'aim', fx: 'beam', dur: 1.4, at: [.35, .5, .65, .8], hit: .65, drain: .25 }],
  gravewand: ['Grave Call', 'cold light breaks out of the ground, the foes are cursed', { move: 'raise', fx: 'pillar', dur: 1.35, at: [.55], r: 1.8, hit: 1.35, curse: .15 }],
  book: ['Arcane Lance', 'reads one line, and it goes right through', { move: 'read', fx: 'beam', dur: 1.2, at: [.55], hit: 2.6 }],
  tome: ['Frozen Page', 'ice all around the foe, frozen for 1.5 s', { move: 'lift', fx: 'ice', dur: 1.3, at: [.55], r: 1.8, hit: .95, stun: 1.5 }],
  chronicle: ['Time Stop', 'the whole room stands still for 2.5 s', { move: 'lift', fx: 'clock', dur: 1.3, at: [.5], every: 9, hit: .55, stun: 2.5 }],
  grimoire: ['Black Comet', 'a comet for one, and the fire for the rest', { move: 'lift', fx: 'comet', dur: 1.6, at: [.72], r: 1.6, hit: 2.7, side: .6 }],
};
export const weapon = (id) => WEAPONS.find((w) => w.id === id) || null;

const kit = (g, glow) => {
  const mats = {}, mat = (c, r = .55, m = .1) => (mats[c + r + m] ||= flat(c, r, m, { flatShading: true, side: THREE.DoubleSide })), steel = (c = '#a9b0ba') => mat(c, .32, .75), gold = (c = '#d99a2e') => mat(c, .34, .8), lit = (c = glow, k = 1.5) => (mats['lit' + c + k] ||= flat('#000000', 1, 0, { emissive: c, emissiveIntensity: k }));
  const put = (geo, m) => { const o = mesh(geo, m); if (m.emissiveIntensity > 1) o.castShadow = false; g.add(o); return o; };
  return {
    mat, steel, gold, lit, put,
    cyl: (m, r0, r1, y0, y1, seg = 8, x = 0, z = 0) => put(new THREE.CylinderGeometry(r1, r0, y1 - y0, seg).translate(x, (y0 + y1) / 2, z), m),
    box: (m, w, h, d, x, y, z = 0, rz = 0) => put(new THREE.BoxGeometry(w, h, d).rotateZ(rz).translate(x, y, z), m),
    ball: (m, x, y, z, a, b = a, c = a) => put(new THREE.IcosahedronGeometry(1, 1).scale(a, b, c).translate(x, y, z), m),
    gem: (m, x, y, z, a, b = a, c = a) => put(new THREE.OctahedronGeometry(1).scale(a, b, c).translate(x, y, z), m),
    beam: (m, a, b, r0, r1 = .003, seg = 6) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), l = d.length(); return put(new THREE.CylinderGeometry(r1, r0, l, seg).translate(0, l / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate(...a), m); },
    swirl: (m, r, y0, y1, turns, w, r1 = r, a0 = 0) => { const q = []; for (let i = 0; i <= 40; i++) { const t = i / 40, a = a0 + t * turns * TAU, R = r + (r1 - r) * t; q.push([cos(a) * R, y0 + (y1 - y0) * t, sin(a) * R]); } return put(tube(q, w, 60, 5), m); },
    plate: (m, pts, d = .03) => { const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))); return put(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: d * .45, bevelSize: .012, bevelSegments: 1, steps: 1 }).translate(0, 0, -d / 2), m); },
  };
};
// outline of a blade: bend moves its tip sideways, wide(t) changes its breadth on the way up; a, b: from which side to which, -1..1
const outline = (y0, len, w, { bend = 0, wide = () => 1, a = -1, b = 1, tip = .12, lean = 0, n = 10 } = {}) => { const l = [], r = []; for (let i = 0; i <= n; i++) { const t = i / n, x = bend * t * t, h = w / 2 * wide(t); l.push([x + h * a, y0 + len * t]); r.unshift([x + h * b, y0 + len * t]); } return [...l, [bend * 1.12 + lean + (a + b) * w * .12, y0 + len + tip], ...r]; };
const runes = (K, y0, y1, n, d, x = () => 0, m = K.lit()) => { for (let i = 0; i < n; i++) { const t = i / (n - 1 || 1), y = y0 + (y1 - y0) * t; K.box(m, .02, .075, d, x(t), y, 0, i % 2 ? .45 : -.45); if (i % 2) K.box(m, .045, .016, d, x(t), y + .02, 0, .2); } };

const MAKE = {
  shortsword(K) {
    K.cyl(K.mat('#22262c', .8), .034, .04, -.12, .12); K.put(new THREE.TorusGeometry(.04, .016, 6, 12).translate(0, -.17, 0), K.steel());
    K.beam(K.steel('#7f8792'), [0, .13, 0], [-.2, .17, 0], .032, .022); K.beam(K.steel('#7f8792'), [0, .13, 0], [.2, .17, 0], .032, .022); for (const s of [-1, 1]) K.ball(K.steel(), s * .21, .17, 0, .032);
    K.gem(K.gold(), 0, .2, 0, .075, .09, .045); K.ball(K.lit(), 0, .19, .035, .026); K.ball(K.lit(), 0, .19, -.035, .026);
    K.plate(K.steel('#c3cad2'), outline(.2, .5, .13, { wide: (t) => 1 - .25 * t, tip: .2 })); runes(K, .3, .62, 4, .066, () => 0, K.lit('#d8f06a', 1.2));
  },
  longsword(K) {
    K.cyl(K.mat('#1c1b1f', .8), .034, .036, -.2, .12); K.put(new THREE.TorusGeometry(.038, .015, 6, 12).translate(0, -.25, 0), K.steel());
    for (const s of [-1, 1]) { K.beam(K.steel(), [0, .14, 0], [s * .27, .18, 0], .03, .022); K.ball(K.steel('#d0d6de'), s * .28, .18, 0, .03); }
    K.plate(K.steel('#9aa2ad'), outline(.15, .92, .13, { wide: (t) => t < .12 ? 1.25 - t * 2 : 1 - .3 * t, tip: .17 })); runes(K, .3, .9, 6, .066);
  },
  katana(K) {
    K.cyl(K.mat('#28303c', .8), .034, .034, -.22, .1); for (let i = 0; i < 5; i++) K.gem(K.gold(), 0, -.18 + i * .06, 0, .037, .018, .037); K.cyl(K.gold(), .036, .036, -.25, -.21); K.cyl(K.gold(), .085, .085, .1, .125, 12);
    K.plate(K.mat('#4a4448', .5, .5), outline(.13, 1.02, .085, { bend: .11, tip: .1, lean: .02 })); K.plate(K.steel('#eef3f7'), outline(.13, 1.02, .1, { bend: .11, a: -1.15, b: -.35, tip: .1, lean: .055 }), .02); runes(K, .28, .84, 5, .066, (t) => .012 + .07 * t * t);
  },
  falchion(K) {
    const o = K.gold('#d8761f'); K.cyl(K.mat('#5c2f1a', .8), .034, .036, -.18, .1); K.box(o, .26, .06, .07, .0, .13); K.beam(o, [.12, .13, 0], [.19, .22, 0], .03); K.put(tube([[-.13, .12, 0], [-.19, .02, 0], [-.15, -.14, 0], [0, -.21, 0]], .024, 20, 6), o); K.ball(o, .02, -.21, 0, .045, .035, .04); K.ball(K.lit(), 0, .13, .04, .028, .035, .02);
    const wide = (t) => .75 + .7 * sin(Math.min(1, t * 1.15) * PI * .62) - .2 * t; K.plate(K.mat('#454449', .45, .55), outline(.16, .68, .15, { bend: -.02, wide, tip: .16, lean: .05 })); K.plate(K.steel('#e4ded2'), outline(.16, .68, .15, { bend: -.02, wide, a: -1.15, b: -.5, tip: .16, lean: .09 }), .02); runes(K, .28, .72, 5, .066);
  },
  scimitar(K) {
    const o = K.gold('#e08a24'); K.cyl(K.mat('#16161a', .7), .032, .044, -.2, .1); for (const s of [-1, 1]) { K.beam(o, [0, .13, 0], [s * .24, .17, 0], .034, .02); K.ball(o, s * .25, .175, 0, .032); } K.gem(o, 0, .14, 0, .07, .09, .05); K.gem(K.lit('#3fb8ff'), 0, .14, .035, .035, .05, .03);
    K.plate(K.steel('#b4b9c0'), outline(.17, .9, .1, { bend: .34, wide: (t) => 1.05 - .35 * t, tip: .16, lean: .09 })); K.swirl(K.lit(), .1, .2, .55, 1, .011, .07);
  },
  club(K) {
    const o = K.gold('#c9982c'); K.cyl(K.mat('#1b1a1c', .7), .034, .04, -.28, .2); for (let i = 0; i < 6; i++) K.cyl(o, .043, .043, -.22 + i * .07, -.2 + i * .07); K.cyl(o, .05, .06, -.36, -.27); K.gem(K.lit('#3ff0c0'), 0, -.39, 0, .04, .05, .04);
    for (const s of [-1, 1]) { K.beam(K.mat('#4a4a50', .5, .5), [0, .18, 0], [s * .16, .08, 0], .04); K.beam(o, [0, .28, 0], [s * .16, .36, 0], .03); }
    K.cyl(o, .07, .115, .2, .75); K.cyl(o, .115, .05, .75, .86); K.gem(o, 0, .9, 0, .075, .13, .06); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + j * .6, y = .36 + j * .11; K.beam(K.mat('#4a4048', .45, .4), [cos(a) * .08, y, sin(a) * .08], [cos(a) * .2, y + .03, sin(a) * .2], .034); } K.swirl(K.lit(), .125, .25, .95, 1.5, .012, .1);
  },
  quarterstaff(K) {
    const o = K.gold('#c8882a'), s = K.mat('#33363d', .4, .5); K.cyl(s, .036, .036, -.62, .5); K.cyl(K.mat('#8a6a48', .9), .042, .042, -.1, .12); K.cyl(K.mat('#8a6a48', .9), .042, .042, .32, .46); for (const y of [-.66, -.74, -.8]) K.cyl(o, .045, .056, y - .04, y + .04); K.cyl(o, .05, .062, .5, .56);
    for (let i = 0; i < 4; i++) K.cyl(s, .078 - i * .008, .05 - i * .004, .57 + i * .1, .67 + i * .1, 6); K.gem(s, 0, 1.0, 0, .06, .09, .06); for (let i = 0; i < 5; i++) for (const a of [0, 2.1, 4.2]) K.box(K.lit(), .016, .05, .016, cos(a + i) * .07, .62 + i * .085, sin(a + i) * .07); runes(K, .16, .3, 2, .078); runes(K, -.5, -.18, 3, .078);
  },
  mace(K) {
    const s = K.steel('#8f98a4'); K.cyl(K.mat('#3a2c24', .8), .034, .034, -.32, .16); K.swirl(K.gold('#a8743a'), .037, -.3, .14, 5, .009); K.ball(s, 0, -.36, 0, .042); K.cyl(s, .024, .024, .15, .56); runes(K, .24, .48, 3, .055); K.cyl(s, .045, .045, .48, .52);
    K.cyl(s, .05, .05, .54, .84); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, m = K.plate(s, [[.03, .55], [.1, .58], [.145, .76], [.03, .84]], .02); m.geometry.rotateY(a); } K.cyl(K.lit(), .062, .062, .66, .7, 6); K.ball(s, 0, .88, 0, .06);
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, u = i % 2 ? .06 : -.02; K.beam(s, [0, .88, 0], [cos(a) * .23, .89 + u, sin(a) * .23], .026); } K.beam(s, [0, .9, 0], [0, 1.12, 0], .03);
  },
  maul(K) {
    const w = K.mat('#d59a55', .6), b = K.mat('#3c4a66', .4, .5); K.beam(w, [0, -.4, 0], [0, -.52, 0], .035); K.cyl(K.mat('#777b82', .4, .6), .028, .03, -.4, -.12); K.cyl(K.mat('#4c2320', .7), .036, .04, -.14, .42); K.swirl(K.lit(), .043, .04, .4, 1.5, .009); for (const y of [.44, .52, .6]) K.ball(w, 0, y, 0, .05, .045, .05);
    K.box(K.mat('#4a3a38', .5, .3), .3, .2, .2, -.02, .75); K.box(K.lit('#ff7a3c', 1.2), .13, .1, .212, 0, .75); K.box(K.mat('#4a3a38', .5, .3), .09, .06, .218, 0, .75);
    const h = K.cyl(b, .15, .12, 0, .14, 10); h.geometry.rotateZ(PI / 2).translate(-.15, .75, 0); const f = K.cyl(K.lit(), .09, .09, 0, .012, 6); f.geometry.rotateZ(PI / 2).translate(-.296, .75, 0); K.put(tube([[.12, .77, 0], [.24, .82, 0], [.31, .76, 0]], .04, 14, 6), b); K.beam(b, [.3, .78, 0], [.32, .67, 0], .04); K.beam(w, [0, .83, 0], [0, 1.06, 0], .04);
  },
  warhammer(K) {
    const o = K.gold('#b98a2a'), s = K.mat('#565962', .4, .5); K.gem(o, 0, -.42, 0, .065, .055, .065); K.cyl(K.mat('#26303a', .8), .034, .036, -.38, .02); K.cyl(K.steel('#8d929b'), .036, .036, .02, .18); K.cyl(o, .052, .052, .16, .21); K.cyl(K.mat('#17262c', .5), .042, .044, .2, .52); K.swirl(K.lit(), .048, .23, .5, 2, .009); K.cyl(o, .055, .065, .5, .57); K.cyl(s, .05, .05, .56, .66);
    K.box(s, .36, .24, .24, -.02, .77); for (const x of [-.18, .12]) K.box(o, .07, .275, .275, x, .77); K.box(o, .05, .22, .22, -.235, .77); K.box(K.lit(), .012, .13, .1, -.265, .77); K.box(o, .05, .16, .16, -.264, .77); K.gem(K.lit('#2ff0c0'), -.03, .77, .115, .05, .065, .03); K.gem(K.lit('#2ff0c0'), -.03, .77, -.115, .05, .065, .03); K.beam(o, [.15, .77, 0], [.3, .77, 0], .09, .02); K.cyl(s, .05, .07, .89, .96);
  },
  wand(K) {
    const o = K.gold('#f0a02a'); K.cyl(K.mat('#8e1c26', .5), .026, .036, -.72, .5); K.cyl(o, .012, .03, -.8, -.71); K.swirl(o, .044, -.35, .5, 2.5, .015, .05); K.gem(K.lit(), 0, .72, 0, .06, .1, .06); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU, q = []; for (let j = 0; j <= 8; j++) { const t = j / 8, r = .04 + .11 * sin(t * PI); q.push([cos(a + t * 1.6) * r, .5 + t * .4, sin(a + t * 1.6) * r]); } K.put(tube(q, .02, 24, 5), o); }
  },
  bonewand(K) {
    const b = K.mat('#d9ccb4', .75), g = K.gold('#a8823a'); K.cyl(b, .024, .04, -.6, .5); for (const y of [-.42, -.15, .3]) K.ball(b, 0, y, 0, .046, .035, .046); K.ball(b, 0, -.62, 0, .05); K.ball(K.lit(), 0, -.68, 0, .035);
    for (const [y, w] of [[.52, .22], [.82, .2]]) for (const s of [-1, 1]) { K.beam(b, [0, y, 0], [s * w * .75, y + .02, 0], .035, .024); K.beam(b, [s * w * .72, y + .01, 0], [s * w, y + .16, 0], .026); } K.gem(g, 0, .53, .0, .07, .08, .06); K.gem(K.lit(), 0, .53, .05, .035, .045, .025);
    K.ball(b, 0, .78, 0, .095, .1, .085); K.box(b, .1, .1, .1, 0, .68, .02); for (const s of [-1, 1]) { K.ball(K.lit(), s * .038, .775, .07, .026, .03, .022); K.box(K.mat('#2a1f2c'), .014, .06, .01, s * .025, .65, .072); } K.gem(g, 0, .88, 0, .06, .05, .05);
  },
  ghostwand(K) {
    const d = K.mat('#54474a', .8); K.swirl(d, .024, -.72, .45, 3, .022, .035); K.swirl(d, .024, -.72, .45, 3, .022, .035, PI); K.beam(d, [0, -.72, 0], [0, -.84, 0], .034); K.cyl(d, .02, .03, -.7, .5);
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; K.put(tube([[cos(a) * .03, .42, sin(a) * .03], [cos(a) * .115, .58, sin(a) * .115], [cos(a) * .06, .7, sin(a) * .06], [cos(a) * .11, .8, sin(a) * .11], [cos(a) * .07, .92, sin(a) * .07]], .022, 20, 5), d); K.beam(d, [cos(a) * .1, .6, sin(a) * .1], [cos(a) * .17, .7, sin(a) * .17], .02); } K.ball(K.lit(), 0, .88, 0, .088); K.ball(K.lit(), 0, .58, 0, .05);
  },
  gravewand(K) {
    const o = K.gold('#c4a53c'), d = K.mat('#252b38', .4, .4); K.beam(o, [0, -.68, 0], [0, -.8, 0], .03); K.cyl(K.mat('#3b3526', .5, .4), .024, .028, -.68, .1); K.cyl(o, .042, .042, .1, .15); K.cyl(d, .03, .036, .14, .5); K.swirl(K.lit(), .038, .18, .46, 2, .008); K.swirl(o, .05, .46, .58, 1, .016); K.beam(o, [0, .6, 0], [-.18, .66, 0], .03); K.beam(o, [0, .6, 0], [.18, .66, 0], .03);
    K.gem(K.lit(), 0, .8, 0, .1, .13, .07); for (const s of [-1, 1]) { K.beam(d, [0, .62, 0], [s * .14, .8, 0], .03, .03); K.beam(d, [s * .14, .8, 0], [0, .98, 0], .03, .03); K.beam(o, [0, .8, 0], [s * .22, .8, 0], .022, .022); K.gem(o, s * .24, .8, 0, .045, .06, .03); } K.beam(o, [0, .65, 0], [0, 1.04, 0], .022, .022); K.gem(o, 0, 1.07, 0, .05, .07, .03); K.gem(K.lit('#3ff0c8'), 0, .64, .03, .04, .05, .03);
  },
};

function openBook(id, bi, art) { // cover art on two boards, pages between them
  bi.rotation.set(.5, PI + .45, .12);
  const edge = flat(id === 'tome' ? '#d79a22' : id === 'grimoire' ? '#7b3524' : '#7c2130', .5, id === 'tome' ? .7 : .1), cover = new THREE.MeshStandardMaterial({ map: art['cover-' + id], emissiveMap: art['cover-' + id], emissive: '#fff', emissiveIntensity: .28, roughness: .45, metalness: .2 }), spine = new THREE.MeshStandardMaterial({ map: art['spine-' + id], roughness: .5 });
  for (const s of [-1, 1]) {
    const f = node('Board', s * .045, 0, 0); f.rotation.y = s * .62; bi.add(f);
    f.add(mesh(new THREE.BoxGeometry(.022, .4, .33).translate(0, 0, .165), edge, 'BoardCore'));
    const c = mesh(new THREE.PlaneGeometry(.32, .39), cover, 'Cover'); c.rotation.y = s * PI / 2; c.position.set(s * .0125, 0, .165); f.add(c);
  }
  bi.add(mesh(new THREE.BoxGeometry(.11, .4, .02).translate(0, 0, -.005), edge, 'SpineCore')); const sp = mesh(new THREE.PlaneGeometry(.1, .39), spine, 'Spine'); sp.rotation.y = PI; sp.position.z = -.016; bi.add(sp);
  const paper = flat('#cbbd97', .95, 0, { side: THREE.DoubleSide });
  for (let i = 0; i < 17; i++) { const a = (i / 16 - .5) * 1.12, l = .29 + .012 * sin(i * 5); bi.add(mesh(new THREE.BoxGeometry(.007, .36, l).translate(0, 0, l / 2).rotateY(a).translate((i / 16 - .5) * .075, 0, .004), paper, 'Page')); }
}
function scroll(bi, K) { // the Chronicle: an unrolled scroll with golden circles
  bi.rotation.set(-.1, .35, -.16); const p = new Paint(256, 384, '#cfae6c', .9), x = p.x; x.fillStyle = 'rgba(110,70,20,.16)'; for (let i = 0; i < 40; i++) x.fillRect((i * 97) % 256, (i * 57) % 384, 30, 2);
  p.line([[.08, .04], [.08, .96]], 5, '#a8792c').line([[.92, .04], [.92, .96]], 5, '#a8792c'); x.lineWidth = 6; for (const [a, b, r, f] of [[128, 110, 52, 0], [128, 110, 30, 1], [92, 210, 24, 1], [150, 236, 38, 0], [150, 236, 16, 1], [110, 316, 28, 0]]) { x.beginPath(); x.arc(a, b, r, 0, 7); if (f) { x.fillStyle = '#ffc420'; x.fill(); } else { x.strokeStyle = '#e09a14'; x.stroke(); } }
  const m = p.mat({}, 1); m.emissiveMap = m.map; m.emissive = new THREE.Color('#ffffff'); m.emissiveIntensity = .35;
  bi.add(mesh(surf((u, v) => [(u - .5) * .38, (v - .5) * .56, .05 * sin(v * PI * 2)], 4, 18), m, 'Parchment'));
  for (const s of [-1, 1]) { const r = K.cyl(K.mat('#cfae6c', .9), .045, .045, -.2, .2, 10); r.geometry.rotateZ(PI / 2).translate(0, s * .29, 0); for (const e of [-1, 1]) { K.ball(K.gold(), e * .24, s * .29, 0, .034); const c = K.cyl(K.gold(), .022, .022, -.03, .03, 8); c.geometry.rotateZ(PI / 2).translate(e * .21, s * .29, 0); } }
}
// into `hand`: a group for the fist; into `air`: a group that floats
export function arm(id, hand, air, art) {
  const w = weapon(id); if (!w) return null;
  if (w.type === 'book') {
    if (id === 'chronicle') scroll(air, kit(air, w.glow)); else openBook(id, air, art);
    const gp = mesh(new THREE.SphereGeometry(.05, 10, 8).scale(1.6, 2.6, .5).translate(0, 0, id === 'chronicle' ? -.08 : .2), flat('#000', 1, 0, { emissive: w.glow, emissiveIntensity: 1.5 }), 'BookGlow'); gp.castShadow = false; air.add(gp);
  } else MAKE[id](kit(hand, w.glow));
  return w;
}
export function sickle(g) {
  const K = kit(g, '#8f9cff'); K.cyl(K.mat('#8a5a34', .8), .03, .034, -.16, .16); K.cyl(K.steel('#7f8792'), .038, .038, .14, .2);
  K.plate(K.steel('#d3dae2'), [[.03, .18], [.05, .34], [-.02, .5], [-.17, .58], [-.33, .53], [-.43, .38], [-.31, .47], [-.17, .5], [-.06, .43], [-.02, .32], [-.03, .18]], .018);
}
export function pickaxe(g) {
  const K = kit(g, '#8f9cff'), s = K.steel('#aab4c4'); K.cyl(K.mat('#8a5a34', .8), .032, .036, -.3, .62); K.cyl(K.mat('#5a3a26', .8), .04, .04, -.12, .1); K.box(s, .12, .1, .1, 0, .6);
  for (const e of [-1, 1]) { K.beam(s, [e * .04, .61, 0], [e * .2, .58, 0], .05, .036); K.beam(s, [e * .19, .583, 0], [e * .36, .48, 0], .036); }
}
