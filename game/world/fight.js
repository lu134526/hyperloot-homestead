// The rules of the dungeon: what waits on a floor, who hits whom and how hard. No pictures here (they are in deep.js),
// so a whole floor can also be played in a blink, to tell how hard it will be.
import { WEAPONS, weapon, hitOf, against, TRICKS, SKILLS, COOL, ROLE, MATCH } from '../weapons.js';
import { MONSTERS, BOSSES, SPECIAL, monster } from './monsters.js';
import { LORDS, ORDER, LINES } from './lords.js';

const { hypot, atan2, sin, cos, min, max, round, floor: down, PI } = Math;
export const ROOM = 3.6, START = [0.2, 3.2], DOOR = [1.2, -3.35], CHEST = [0.3, -0.6];
const TYPE = { blade: [1.05, 1.5], heavy: [1.15, 2], wand: [2.9, 1.7], book: [2.5, 1.85] }; // how far a weapon reaches, and seconds for one attack. A slow one hits as much harder
// hp and damage as shares of the floor's;  seconds between attacks;  speed;  reach;  size;  colour of what it throws
const KIND = {
  rugrat: [.6, .6, 1.5, 1.4, .8, .34], flashbat: [.8, .9, 1.9, 1.8, .8, .34], bear: [2, 1.5, 2.4, .6, 1, .5], coldwallet: [.9, .9, 1.9, .7, .85, .42], golem: [1.4, 1.2, 2.3, .6, 1, .5], validator: [1.6, 1.4, 2.1, .75, 1.15, .42],
  gasghost: [.7, .7, 1.6, 1, .8, .34], paperhands: [.95, 1, 1.7, 1.2, .85, .4], lostkey: [1.3, 1.3, 2.2, .8, 1.05, .4], fud: [.65, .7, 2, .7, 2.6, .34, '#ff5ad0'], forkwitch: [1, 1, 2.2, .7, 2.6, .38, '#c08aff'], oracle: [1.2, 1.4, 2.5, .7, 2.9, .42, '#7ff0ff'],
  noun: [6, 1.6, 1.8, .8, 1.2, .5], toad: [7, 1.7, 2.3, .5, 1.75, .85], skull: [6.4, 2.25, 1.9, .8, 2.6, .6, '#3dffa8'], blit: [6.5, 1.6, 2.1, .6, 1.3, .65], runner: [5.5, 1.3, 1.4, 1.5, 1.1, .42], owl: [5.8, 1.55, 2.2, .9, 1.35, .65],
  mfer: [6.5, 1.5, 1.7, .5, 2.4, .6, '#6fd0f5'], goblin: [5, 1.3, 2, 1, 1.25, .6], anon: [4.5, 1.3, 1.9, .9, 1.2, .5], doll: [6, 1.5, 2, .8, 1.25, .6], dart: [6, 1.5, 2.2, .7, 1.3, .7], wyrm: [6.8, 1.68, 2.2, .75, 1.6, .75, '#ff8a3c'],
};
const HEADS = { shark: 'beast', brick: 'stone', ghost: 'spirit', wizard: 'mage' }, HALF = { beast: 'stone', stone: 'mage', spirit: 'beast', mage: 'spirit' };
export const BOSS_EVERY = 10, bossOn = (f) => f % BOSS_EVERY ? null : BOSSES[(f / BOSS_EVERY - 1) % BOSSES.length]; // one after the other, and then from the start
// once in a while somebody else stands there. It is rolled anew every time he steps onto a boss floor, so going in and out again finds them
export const SPECIAL_ODDS = .25, rollSpecial = (f, r = Math.random) => f % BOSS_EVERY || r() >= SPECIAL_ODDS ? null : SPECIAL[down(r() * SPECIAL.length)].id;
const blend = (a, b) => { let h = Math.imul(a, 374761393) + Math.imul(b, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return (h ^ h >>> 16) >>> 0; };
export const EASE = { crowd: [.82, .86], danger: [.97, 1.28], boss: [1.05, 1.03] }; // life and damage of the foes on such a floor
const late = (f) => max(0, f - BOSS_EVERY * BOSSES.length); // below the last boss it only gets harder
// the first fifty floors are for everybody, so that every player gets to meet the bosses. From there to floor 70 it grows as hard as it was meant to be
export const GENTLE = [50, 70], soft = (f) => min(1, max(0, (GENTLE[1] - f) / (GENTLE[1] - GENTLE[0]))), LORD = { wyrm: [.85, .78], skull: [.74, .67] }; // LORD: life and damage of the two special bosses on the gentle floors
export const lifeAt = (f) => (88 + 5.9 * (f - 1) + 16 * late(f)) * (1 - .2 * soft(f)), painAt = (f) => (1 + .15 * (f - 1) ** .6 + .06 * late(f)) * (1 - .22 * soft(f));
// power: the attack of his two strongest weapons and half the HP of the armour he wears. Every floor asks for some, and lets nobody in with less
export const powerOf = (arms, armour) => round(arms.map(({ id, lv }) => hitOf(weapon(id), lv)).sort((a, b) => b - a).slice(0, 2).reduce((a, b) => a + b, 0) + armour / 2);
export const needAt = (f) => f < 4 ? 0 : min(198, round((20 + 5.3 * (f - 1) ** .75) * (1 - .15 * soft(f))));
// level: from the monsters he beats. Each one brings a little more HP and damage
export const LEVELS = 50, LEVEL_HP = 3, mightAt = (l) => 1 + .01 * (l - 1), expFor = (l) => round(10 * l ** 1.6 + 18), expOf = (m, f) => m.copy || m.split && m.id === 'forkwitch' ? 0 : max(1, round((1.5 + .25 * f) * m.max / lifeAt(f)));
export function levelAt(xp) { let l = 1; while (l < LEVELS && xp >= expFor(l)) xp -= expFor(l++); return { level: l, xp, next: l < LEVELS ? expFor(l) : 0 }; }
const dice = (seed) => { let s = (seed * 7919 + 13) % 2147483647 || 1; for (let i = 0; i < 4; i++) s = s * 16807 % 2147483647; return () => (s = s * 16807 % 2147483647) / 2147483647; };

// who waits on this floor. The same seed gives the same guests, so that the sign at the door tells the truth
export function planFloor(f, seed = 1, special = null) {
  const r = dice(f * 131 + seed * 977), fam = ['beast', 'stone', 'spirit', 'mage'], a = fam.splice(down(r() * 4), 1)[0], b = fam[down(r() * 3)], n = min(7, 4 + down((f + 1) / 4)), first = max(1, round(n * (.6 + r() * .2))), foes = [];
  const tier = () => { const q = r(); return f >= 7 && q < .3 ? 3 : f >= 3 && q < .65 ? 2 : 1; }, of = (foe) => { const t = tier(); return { id: MONSTERS.find((m) => m.foe === foe && m.tier === t).id, foe }; };
  const who = special ? monster(special) : bossOn(f);
  if (who) { const head = Object.keys(HEADS)[down(r() * 4)], foe = who.foe === 'any' ? HEADS[head] : who.foe === 'two' ? 'stone' : who.foe; foes.push({ id: who.id, foe, boss: true, head: who.id === 'noun' ? head : undefined }); for (let i = 0; i < min(3, 1 + down(f / 30)); i++) foes.push(of(i % 2 ? b : foe)); }
  else for (let i = 0; i < n; i++) foes.push(of(i < first ? a : b));
  const q = r(), mood = who ? 'boss' : f < 4 ? '' : q < .4 ? 'crowd' : q < .75 ? 'danger' : ''; if (mood === 'crowd') for (let i = 0; i < 2; i++) foes.push(of(i ? b : a));
  const liked = WEAPONS.filter((w) => MATCH[w.type][1] === foes[0].foe), star = special ? planFloor(f, seed).star : liked[blend(f, seed) % liked.length].id; // star: the favourite of this floor
  const mix = {}; for (const m of foes) { const k = KIND[m.id][0]; mix[m.foe] = (mix[m.foe] || 0) + k; } const all = Object.values(mix).reduce((p, q) => p + q, 0); for (const k in mix) mix[k] /= all;
  return { floor: f, seed, foes, mix, mood, star, boss: who?.id || null, special: special || null, theme: down((f - 1) / BOSS_EVERY) % 4 };
}
export const prize = (f, boss, r = Math.random) => ({ eth: max(1, down((.5 + .22 * min(f, 10) + .06 * max(0, f - 10)) * (boss ? 4 : 1) * (.85 + r() * .3) + r())), coins: round((2 + min(f, 10) + .3 * max(0, f - 10)) * (boss ? 3 : 1) * (.85 + r() * .3)) }); // what lies in the chest
// which of two weapons he takes against a family: always the one that beats it. If both do or neither does, the one that hits harder
export const hits = (a) => a.hit || hitOf(a.w, a.lv), ahead = (a, b, foe) => { const p = against(a.w, foe), q = against(b.w, foe); return p > 1 !== q > 1 ? p > 1 : hits(a) * p >= hits(b) * q; };
// the two weapons that do most against such a mix of families
export function bestPair({ mix, mood }, arm) { // arm(id): { id, lv, hit }, how he would use it here
  const all = WEAPONS.map((w) => ({ ...arm(w.id), w })), likes = (a) => ROLE[a.id] === mood ? 1.2 : 1; let best = null, top = -1;
  for (const p of all) for (const q of all) { if (p === q) continue; let n = 0; for (const f in mix) { const u = ahead(p, q, f) ? p : q; n += mix[f] * hits(u) * likes(u) * against(u.w, f); } n = n * (p.w.type === q.w.type ? .97 : 1) + 1e-3 * (hits(p) + hits(q)); if (n > top + 1e-9) { top = n; best = [p, q]; } }
  const main = Object.keys(mix).sort((p, q) => mix[q] - mix[p])[0]; return best.sort((a, b) => hits(b) * against(b.w, main) - hits(a) * against(a.w, main)).map((a) => a.id);
}

// he sees a blow coming and gets out of its way.  [seconds, how far, which way: 0 on the spot, 1 back, 2 to the side]
export const DODGE = { duck: [.52, .12, 2], sway: [.52, 0, 0], hop: [.5, .75, 1], side: [.52, .8, 2], back: [.64, 1.05, 1], wheel: [.64, 1.1, 2] }, QUICK = .62, HURTS = 1.6; // QUICK: how often he manages;  HURTS: what does hit him hurts that much more, so that the floors stay as hard as they were

// the bosses fight with moves of their own; those of the ten on the boss floors are in lords.js, here are the two special ones.  dur: seconds;  at: when it happens, as a share of dur;  warn: he may get out of the way that long before
export const MOVES = { ...LORDS,
  wyrm: {
    claw: { dur: 1, at: [.36, .66], warn: true, run(F, m, d) { if (d < m.reach + .7) F.pain(m.hit * .55, m); } },
    breath: { dur: 1.7, at: [.36, .5, .64, .78], fix: .22, warn: true, run(F, m, d, h) { const a = atan2(h.x - m.x, h.z - m.z) - m.a; F.say('flame', { m, a: m.a }); if (d < 4 && cos(a) > .87) F.pain(m.hit * .36, m); } },
    tail: { dur: 1.1, at: [.5], warn: true, run(F, m, d) { F.say('ring', { x: m.x, z: m.z, r: 2.2, bad: true }); if (d < 2.4) F.pain(m.hit * 1.05, m); } },
    fly: { dur: 4, at: [.2, .32, .44, .56, .68, .93], air: [.1, .92], name: 'Fire rain', run(F, m, d, h, n) { if (n < 5) { F.zone(m, n % 2 ? h.x + (F.rnd() - .5) * 2 : h.x, n % 2 ? h.z + (F.rnd() - .5) * 2 : h.z, .85, .95, .8, 'fire'); return; } F.say('ring', { x: m.x, z: m.z, r: 2.4, bad: true }); F.say('quake', { m }); if (d < 2.3) F.pain(m.hit * .9, m); } },
    laugh: { dur: 1.5, at: [], words: ['Ha! That tickled.', 'Medium or well done?', 'Did somebody order toast?', 'I have naps older than you.', 'Blow on it. It helps.'] },
    roar: { dur: 1.5, at: [.35], run(F, m) { F.say('roar', { m }); F.shove(m, 1.1); } },
  },
  skull: {
    fists: { dur: 1.3, at: [.3, .55, .8], run(F, m, d, h, n) { if (n < 2 || m.rage) F.fling(m, m.hit * .46); } },
    gm: { dur: 1.5, at: [.55], warn: true, name: '9m w021d!', run(F, m, d) { F.say('ring', { x: m.x, z: m.z, r: 3.1, bad: true }); F.say('gm', { m }); if (d < 3) F.pain(m.hit * .95, m); } },
    drop: { dur: 2.2, at: [.2, .32, .44, .56, .68], name: '4irdr0p!', words: ['w111 17 83 f233? N0.', 'F233 m1n7! C47ch!', 'Fr33 l00t. F0r my h4nd5.'], run(F, m, d, h, n) { F.zone(m, h.x + (n % 2 ? F.rnd() - .5 : 0) * 2.6, h.z + (n % 2 ? F.rnd() - .5 : 0) * 2.6, .7, .95, .75, 'coins'); } },
    chain: { dur: 1.9, at: [.25, .4], warn: true, name: '0nch41n!', words: ['Y0u 423 0nch41n n0w.', 'N0 g45, n0 w4y 0u7.'], run(F, m, d, h, n) { if (n) { F.zone(m, h.x, h.z, .9, 1.45, 1, 'fist'); return; } if (h.safe > 0) { F.say('dodged', { m }); return; } h.held = .95; h.stroke = 0; F.say('chains', { m }); F.pain(m.hit * .2, m); } },
    glitch: { dur: 1.3, at: [.3, .62], words: ['8ug? F34tur3.', 'B3h1nd y0u, 4n0n.', 'L4g? 5k1ll 155u3.'], run(F, m, d, h, n) { if (n) { F.fling(m, m.hit * .6); return; } F.say('blink', { m }); for (const a of [PI, 2.4, -2.4, 1.6, -1.6]) { const x = h.x + sin(h.a + a) * 1.7, z = h.z + cos(h.a + a) * 1.7; if (F.clear(x, z, m.r + .1)) { m.x = x; m.z = z; m.a = atan2(h.x - x, h.z - z); break; } } F.say('blink', { m }); } },
    laugh: { dur: 1.5, at: [], words: ['L0L. L00t th15.', '5k1ll 155u3.', 'Y0u d1d n07 54y 9m.', 'NGM1.', 'H4v3 y0u 7r13d h4v1n9 l3g5?'] },
    roar: { dur: 1.6, at: [.35], words: ['y0u 423 n07 234dy 4n0n'], run(F, m) { F.say('roar', { m }); F.shove(m, 1.1); } },
  },
};
const PLAN = { ...ORDER, // the order, before and after half of the life is gone. A move that cannot reach him is left out
  wyrm: [['claw', 'breath', 'claw', 'tail', 'breath', 'laugh'], ['breath', 'claw', 'fly', 'tail', 'claw', 'breath', 'tail']],
  skull: [['fists', 'gm', 'fists', 'glitch', 'drop', 'laugh'], ['fists', 'chain', 'glitch', 'drop', 'gm', 'fists', 'glitch']],
};
export const TAUNT = { ...LINES, // what they say when they meet him, when he is nearly beaten, and at the end
  wyrm: { wake: ['Who rings at nap time?', 'Oh good. Lunch walks in.', 'You smell like snack.'], low: ['Crispy!', 'You look a bit overcooked.'], won: ['Zzz. Shut the door, please.', 'Come back with sauce.'], lost: ['Fine. Take the gold. Not the pillow.', 'I was tired anyway.'] },
  skull: { wake: ['9m w021d. 9n y0u.', 'H4v3 y0u !9m t0d4y?', 'y0u 423 n07 234dy 4n0n'], low: ['NGM1.', 'P4p32 h4nd5?'], won: ['9n, 4n0n. 7ry 4941n.', 'G3t g00d. S4y 9m.'], lost: ['0k. Y0u 423 1337.', 'R35p3c7, 4n0n. 9n.'] },
};

// played by hand.  REST: so many seconds without a key or a finger, and he looks after himself again;  PERFECT: how fresh a block has to be to stop everything;  a block costs breath, and out of breath he has to wait
export const REST = 12, PERFECT = .24, ROLL = .95;

export class Fight {
  // hero: { hp, max, arms: [{ id, lv }, ...], gift, sips, might, guard, pace }.  solid: circles [x, z, radius] that stand about
  constructor(plan, hero, { solid = [], night = 0, rnd = Math.random } = {}) {
    this.plan = plan; this.solid = solid; this.rnd = rnd; this.night = night; this.t = 0; this.events = []; this.later = []; this.phase = 'fight'; this.over = 0; this.pick = null; this.goal = null; this.keys = null; this.helper = null; this.zones = []; this.manual = false; this.still = 0; this.fist = this.wall = false; this.ask = {}; this.pin = -1; this.fine = 0;
    const arms = hero.arms.filter((a) => weapon(a.id)).map((a) => ({ ...a, w: weapon(a.id), trick: TRICKS[a.id][2], skill: SKILLS[a.id][2], cool: COOL * .4, n: 0 }));
    this.h = { x: START[0], z: START[1], a: PI, v: 0, hp: hero.hp, max: hero.max, arms, hand: 0, gift: hero.gift || {}, sips: hero.sips || 0, sipped: 0, cd: .3, stroke: 0, dur: .9, might: hero.might || 1, guard: hero.guard || 0, pace: hero.pace || 1, done: false, row: 0, lost: 0, target: null, skill: null, combo: 0, shield: 0, dodge: null, safe: 0, wary: 0, rush: 0, held: 0, side: 0, drift: 1, flip: 1, block: false, up: 0, wind: 1, daze: 0, roll: 0 };
    for (const a of arms) if (a.trick.shield) this.h.shield = max(this.h.shield, a.trick.shield * hero.max);
    this.foes = plan.foes.map((o) => this.make(o)); this.spread();
  }
  make(o, small = 1) {
    const [hp, hit, every, speed, reach, r, shot] = KIND[o.id], f = this.plan.floor, sleepy = o.id === 'owl' && this.night < .5, [life, pain] = EASE[this.plan.mood] || [1, 1], [tame, kind] = (LORD[o.id] || [1, 1]).map((k) => 1 - (1 - k) * soft(f)), big = (o.boss ? 1.3 : 1) * life * tame;
    return { ...o, lord: !!o.boss && !!MOVES[o.id], hue: MOVES[o.id]?.hue || shot || '#ffd45e', step: 0, def: monster(o.id), hp: lifeAt(f) * hp * small * big, max: lifeAt(f) * hp * small * big, hit: painAt(f) * pain * kind * hit * small * (o.boss ? 1.35 : 1), every: every * (o.id === 'owl' && this.night >= .5 ? .8 : 1), speed, reach, r: r * (small < 1 ? .75 : 1), size: small < 1 ? .72 : 1, shot, x: 0, z: 0, a: 0, cd: .6 + this.rnd() * .8, swing: -1, awake: false, sleepy, stun: 0, bleed: 0, weak: 0, curse: 0, struck: false, flinch: 0, back: 0, n: 0, dead: 0 };
  }
  clear(x, z, r = .3) { return Math.abs(x) < ROOM - r && Math.abs(z) < ROOM - r && this.solid.every(([a, b, q]) => hypot(x - a, z - b) > q + r); }
  spread() { // in small groups, away from the way in
    let g = null, left = 0; for (const m of this.foes) {
      for (let i = 0; i < 80; i++) {
        if (m.boss) { m.x = .2; m.z = -1.4; break; } if (left <= 0) { g = [(this.rnd() - .5) * 5, -2.6 + this.rnd() * 3.2]; left = 2 + down(this.rnd() * 2); }
        const a = this.rnd() * 6.28, d = .3 + this.rnd() * (.6 + i * .04); m.x = g[0] + cos(a) * d; m.z = g[1] + sin(a) * d; if (this.clear(m.x, m.z, m.r + .1) && this.foes.every((o) => o === m || !(o.x || o.z) || hypot(o.x - m.x, o.z - m.z) > o.r + m.r + .1) && hypot(m.x - START[0], m.z - START[1]) > 2.5) break;
      } if (!m.boss) left--; m.a = this.rnd() * 6.28;
    }
  }
  speak(m, list) { if (list?.length) this.say('speech', { m, text: list[down(this.rnd() * list.length)] }); }
  zone(m, x, z, r, t, k, kind, then) { // a place where something is about to come down: everybody can see it
    const lim = ROOM - .2; x = max(-lim, min(lim, x)); z = max(-lim, min(lim, z)); this.zones.push({ x, z, r, t, hit: m.hit * k, m, kind, then, seen: this.rnd() < .66 }); this.say('warn', { x, z, r, t, kind });
  }
  fling(m, n) { const h = this.h, t = .15 + hypot(h.x - m.x, h.z - m.z) * .12; this.say('shot', { from: m, to: h, color: m.shot, t }); this.later.push({ t, run: () => this.pain(n, m) }, { t: max(0, t - .22), run: () => this.react(m, true) }); }
  shove(m, l) { const h = this.h; if (hypot(h.x - m.x, h.z - m.z) < 2.6) { h.stroke = 0; this.move(h, h.x * 2 - m.x, h.z * 2 - m.z, l, .28); } }
  rush(m, x, z, { all = .3, hit = 0, r = .7, up = 0, zip = false, end = null } = {}) { // off to another place in no time. hit: what it does to him if he stands in the way;  up: how high it jumps
    const lim = ROOM - m.r - .05; x = max(-lim, min(lim, x)); z = max(-lim, min(lim, z)); let k = 1; while (k > .1 && !this.clear(m.x + (x - m.x) * k, m.z + (z - m.z) * k, m.r * .8)) k -= .12; if (k <= .1) k = 0; const h = this.h, a = [m.x, m.z], b = [m.x + (x - m.x) * k, m.z + (z - m.z) * k], u = b[0] - a[0], v = b[1] - a[1], l = u * u + v * v;
    if (l > .01) m.a = atan2(u, v); m.path = { a, b, t: 0, all, hit, r, up, end, at: l > .01 ? max(0, min(1, ((h.x - a[0]) * u + (h.z - a[1]) * v) / l)) : 0 }; if (zip) this.say('zip', { m, x: b[0], z: b[1] }); else if (up) this.say('leap', { m, low: true });
  }
  glide(m, dt) { const p = m.path; if (!p) return; p.t = min(1, p.t + dt / p.all); const s = p.up ? p.t : p.t * p.t * (3 - 2 * p.t), h = this.h; m.x = p.a[0] + (p.b[0] - p.a[0]) * s; m.z = p.a[1] + (p.b[1] - p.a[1]) * s; m.lift = p.up * sin(p.t * PI); if (p.hit && s >= p.at) { const x = p.a[0] + (p.b[0] - p.a[0]) * p.at, z = p.a[1] + (p.b[1] - p.a[1]) * p.at, n = p.hit; p.hit = 0; if (hypot(h.x - x, h.z - z) < p.r + .25) this.pain(m.hit * n, m); } if (p.t >= 1) { m.path = null; m.lift = 0; p.end?.(); } }
  start(m, name) { m.path = null; m.lift = 0; m.gone = m.air = m.has = false; m.lap = undefined; if (name === 'hit') { m.swing = 0; m.cd = m.every * (m.rage ? .85 : 1); this.say('growl', { m }); if (this.mine) this.say('ready', { m }); return; } const q = MOVES[m.id][name]; m.move = { name, q, t: 0, n: 0, told: 0 }; if (q.name) this.say('trick', { name: q.name, m, bad: true }); if (q.words && (LORDS[m.id] ? name === 'laugh' || name === 'roar' || this.rnd() < .5 : true)) this.speak(m, q.words); else if (name !== 'laugh') this.say('growl', { m }); }
  lord(m, dt, d) { // the turn of a special boss
    const h = this.h, o = m.move; this.glide(m, dt); if (!o) {
      if (m.cd > 0) return false; const list = PLAN[m.id][m.rage ? 1 : 0]; for (let i = 0; i < list.length; i++) { const name = list[m.step++ % list.length]; if (name === 'hit' && d > m.reach + (m.shot ? 0 : m.r * .4) + .02 || d > (MOVES[m.id][name]?.near || 9) || name === 'claw' && d > m.reach + .5 || name === 'tail' && d > 2.2 || name === 'gm' && d > 2.7 || name === 'laugh' && h.hp > h.max * .97) continue; this.start(m, name); return true; } return false;
    }
    const q = o.q; o.t += dt / q.dur / (m.rage ? .88 : 1); m.air = !!q.air && o.t > q.air[0] && o.t < q.air[1]; if (!(q.fix && o.t > q.fix) && !m.path && !q.tick) this.turn(m, atan2(h.x - m.x, h.z - m.z), dt * 5); q.tick?.(this, m, h, dt, o.t);
    if (q.warn && o.told < q.at.length && o.t >= q.at[o.told] - .24 / q.dur) { if (!o.told++ || q.warn === 'all') this.react(m, false, true); if (this.mine) this.say('ready', { m }); } if (m.air && !m.path) this.move(m, .2, -1.2, dt * 1.2, m.r);
    while (o.n < q.at.length && o.t >= q.at[o.n]) q.run(this, m, hypot(h.x - m.x, h.z - m.z), h, o.n++); if (o.t >= 1 && !m.path) { m.move = null; m.air = m.gone = false; m.cd = m.every * (LORDS[m.id] ? m.rage ? .4 : .55 : m.rage ? .42 : .68); } return true;
  }
  say(type, o = {}) { this.events.push({ type, ...o }); }
  get arm() { return this.h.arms[this.h.hand]; }
  alive() { return this.foes.filter((m) => !m.dead); }
  move(o, x, z, d, r) { // one step, round what stands there
    const q = hypot(x - o.x, z - o.z); if (q < 1e-4) return 0; const k = min(d, q); let nx = o.x + (x - o.x) / q * k, nz = o.z + (z - o.z) / q * k;
    for (const [a, b, s] of this.solid) { const e = hypot(nx - a, nz - b), w = s + r; if (e < w && e > 1e-4) { const side = Math.sign((x - o.x) * (b - o.z) - (z - o.z) * (a - o.x)) || 1; nx = a + (nx - a) / e * w; nz = b + (nz - b) / e * w; nx += (nz - b) / w * -side * k * -.7; nz += (nx - a) / w * side * k * -.7; } }
    const lim = ROOM - r * .6; nx = max(-lim, min(lim, nx)); nz = max(-lim, min(lim, nz)); const went = hypot(nx - o.x, nz - o.z); o.x = nx; o.z = nz; return went;
  }
  turn(o, a, k) { let d = (a - o.a) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; o.a += d * min(1, k); }

  // ---- played by hand
  get mine() { return this.manual && this.still < REST; }
  press(k, t = k === 'skill' ? 1.4 : .35) { this.still = 0; this.ask[k] = t; }
  choose(i) { const h = this.h; if (!h.arms[i] || h.skill || this.phase === 'beaten') return false; this.still = 0; this.pin = i; if (i === h.hand) return true; h.hand = i; h.stroke = 0; h.cd = max(h.cd, .2); h.row = 0; this.say('swap', { by: true }); return true; }
  rearm(i, a) { // another weapon out of the bag. Its skill has to gather first, so that nobody gets it for nothing
    const h = this.h, was = h.arms[i], w = weapon(a.id); if (!was || !w || h.skill) return false; h.arms[i] = { ...a, w, trick: TRICKS[a.id][2], skill: SKILLS[a.id][2], cool: max(was.cool, COOL * .5), n: 0 }; h.stroke = 0; h.cd = max(h.cd, .35); h.row = 0; this.pin = h.hand = i; return true;
  }
  own(dt) { // what the player asks for, before anything else happens
    const h = this.h, q = this.ask; for (const k in q) q[k] -= dt; h.roll -= dt; h.daze -= dt; if (h.counter > 0) h.counter -= dt; if (this.fist || this.wall || this.keys) this.still = 0;
    if (q.dodge > 0 && h.roll <= 0 && h.held <= 0 && !h.skill && !h.dodge) { q.dodge = 0; this.roll(); }
    const on = this.wall && this.phase === 'fight' && h.held <= 0 && h.lost <= 0 && h.daze <= 0 && !h.skill && !h.dodge && !(h.stroke > .36); if (on && !h.block) { h.up = 0; h.stroke = 0; } h.block = on; if (on) h.up += dt; else h.wind = min(1, h.wind + dt * .3);
  }
  roll() { // where the keys point, or away from the foe
    const h = this.h, m = h.target && !h.target.dead ? h.target : null, k = this.keys, l = k ? hypot(k[0], k[1]) || 1 : 1, x = k ? k[0] / l : m ? -sin(atan2(m.x - h.x, m.z - h.z)) : -sin(h.a), z = k ? k[1] / l : m ? -cos(atan2(m.x - h.x, m.z - h.z)) : -cos(h.a); let to = null; for (const e of [1.35, 1, .6]) if (this.clear(h.x + x * e, h.z + z * e)) { to = [h.x + x * e, h.z + z * e]; break; }
    const f = x * sin(h.a) + z * cos(h.a), s = x * cos(h.a) - z * sin(h.a); let kind = to ? f < -.6 ? (h.flip = -h.flip) > 0 ? 'back' : 'hop' : 'wheel' : 'duck', at = m || { x: h.x + sin(h.a), z: h.z + cos(h.a) }, side = s < 0 ? -1 : 1; if (to && f > .6) { h.a = atan2(-z, x); at = { x: h.x + sin(h.a) * 9, z: h.z + cos(h.a) * 9 }; side = 1; }
    h.dodge = { kind, t: 0, side, from: [h.x, h.z], to, m: at }; h.block = false; h.stroke = 0; h.safe = .45; h.v = 0; h.roll = ROLL; this.goal = null; this.say('dodge', { kind });
  }
  byHand(live, speed, dt) { // the player says when. Whoever is near and in front of him is meant. Returns where to walk
    const h = this.h, q = this.ask, k = this.keys, l = k ? hypot(k[0], k[1]) || 1 : 1, far = (m) => hypot(m.x - h.x, m.z - h.z) - m.r * .5, like = (m) => far(m) - (k ? ((m.x - h.x) * k[0] + (m.z - h.z) * k[1]) / l / (far(m) + .5) * .9 : 0) - (m === h.target ? .35 : 0); if (this.pick?.dead) this.pick = null;
    const m = this.pick || live.reduce((a, b) => like(b) < like(a) ? b : a); if (h.target !== m) { h.target = m; h.row = 0; } const [reach, every] = TYPE[this.arm.w.type], d = hypot(m.x - h.x, m.z - h.z), close = [[m.x, m.z], reach * .85 + m.r * .6]; let go = null;
    if (q.skill > 0) { if (this.arm.cool > 0) { q.skill = 0; this.say('notyet'); } else if (this.begin(m, d, reach, true)) { q.skill = 0; return 'skill'; } else if (!k) go = close; }
    else if ((this.fist || q.hit > 0) && !h.block) { if (d > reach + m.r * .7) { if (!k) go = close; } else if (h.cd <= 0 && h.lost <= 0) { q.hit = 0; this.goal = null; this.cut(every); return null; } }
    if (go) { this.goal = null; if (q.hit > 0) q.hit += dt * .8; } if (h.block || !go && !k && !this.goal && d < 4) this.turn(h, atan2(m.x - h.x, m.z - h.z), dt * 10); return go;
  }
  cut(every) { const h = this.h, q = this.arm.trick; let fast = 1; if (q.faster && q.most) fast += min(q.most, h.row * q.faster); if (q.full && h.hp > h.max * .995) fast += q.faster; const all = every / fast; h.dur = min(.95, all * .85); h.cd = all; h.stroke = .001; h.combo++; h.done = false; this.say('wind', { at: h.dur * .36 }); }

  // ---- what he does to them
  wound(m, n, kind = '') {
    if (m.dead) return; if (m.air || m.gone) n *= .4; if (!m.awake && m.lord && LORDS[m.id]) { m.cd = max(m.cd, .9); this.speak(m, TAUNT[m.id].wake); } n *= (1 + m.weak) * (m.curse > 0 ? 1 + this.cursed : 1) * (m.boss ? this.h.gift.boss || 1 : this.h.gift.monster || 1); m.hp -= n; m.awake = true; m.sleepy = false; m.flinch = .22; this.say('hit', { m, n: max(1, round(n)), kind });
    if (m.hp <= 0) { m.dead = 1e-6; m.hp = 0; m.move = m.path = null; m.lift = 0; m.gone = false; if (m.lord) { this.zones = []; this.h.held = 0; this.speak(m, TAUNT[m.id].lost); } this.say('die', { m }); const b = this.arm.trick.burst; if (b && kind !== 'burst') { this.say('trick', { name: 'Last Word', m }); for (const o of this.near(m, 1.5)) this.wound(o, this.base() * b, 'burst'); } return; }
    if (m.lord && !m.rage && m.hp < m.max / 2) { m.rage = true; m.step = 0; m.swing = -1; this.start(m, 'roar'); if (m.id === 'wyrm') this.speak(m, ['Now I am warmed up!', 'That was my good scale!']); }
    if (m.id === 'runner' && !m.turned && m.hp < m.max / 2) { m.turned = true; m.foe = HALF[m.foe]; this.say('shift', { m }); }
    if (m.id === 'forkwitch' && !m.split && m.hp < m.max * .4) { m.split = true; const t = this.make({ id: m.id, foe: m.foe }, .5); Object.assign(t, { x: m.x + .5, z: m.z + .2, split: true, awake: true }); t.hp = t.max = m.hp; this.foes.push(t); this.say('born', { m: t }); }
    if (m.id === 'anon' && !m.copy && !m.split && m.hp < m.max * .7) { m.split = true; for (const e of [-1, 1]) { const t = this.make({ id: m.id, foe: m.foe }); Object.assign(t, { x: m.x + e * .9, z: m.z + .2, copy: true, awake: true }); t.hp = t.max = lifeAt(this.plan.floor) * .3; t.hit *= .3; this.foes.push(t); this.say('born', { m: t }); } }
    if (m.id === 'paperhands' && !m.fled && m.hp < m.max / 2) { m.fled = true; m.back = 1.6; }
  }
  near(m, r) { return this.foes.filter((o) => o !== m && !o.dead && hypot(o.x - m.x, o.z - m.z) < r + o.r); }
  base() { const a = this.arm; return this.h.might * hits(a) * TYPE[a.w.type][1] / 1.5; }
  strike(m) {
    const a = this.arm, q = a.trick, k = against(a.w, m.foe), h = this.h; let n = this.base() * k * (.9 + this.rnd() * .2); a.n++; h.row++; if (h.counter > 0) { n *= 1.7; h.counter = 0; this.say('trick', { name: 'Counter!', m }); }
    const kind = k > 1 ? 'strong' : k < 1 ? 'weak' : '', name = TRICKS[a.id][0], show = () => this.say('trick', { name, m });
    if (q.first && !m.struck) { n *= q.first; show(); } m.struck = true; if (q.over && m.hp > m.max * q.over) n *= 1 + q.more; if (q.weaken) m.weak = min(q.most, m.weak + q.weaken); if (q.curse) { m.curse = q.time; this.cursed = q.curse; }
    this.wound(m, n, kind); if (q.drain) h.hp = min(h.max, h.hp + n * q.drain);
    if (q.again && a.n % q.every === 0) { show(); this.later.push({ t: .16, run: () => this.wound(m, n, kind) }); } if (q.bleed && !m.dead) { m.bleed = q.time; m.drip = n * q.bleed / q.time; }
    if (q.beside) for (const o of this.near(m, .9)) this.wound(o, n * q.beside / k * against(a.w, o.foe)); if (q.around && a.n % q.every === 0) { show(); this.say('ring', { x: m.x, z: m.z, r: 1.6 }); for (const o of this.near(m, 1.6)) this.wound(o, n * q.around / k * against(a.w, o.foe)); }
    if (q.jump) { const o = this.near(m, 2.2)[0]; if (o) { this.say('shot', { from: m, to: o, color: a.w.glow, t: .15 }); this.later.push({ t: .15, run: () => this.wound(o, n * q.jump / k * against(a.w, o.foe)) }); } }
    if (q.stun && this.rnd() < q.stun && !m.dead) { m.stun = m.boss ? q.time / 2 : q.time; m.swing = -1; show(); } if (q.helper && a.n % q.every === 0) { show(); this.helper = { left: q.time, cd: .4, x: h.x, z: h.z, hit: this.base() * q.helper }; }
  }
  // ---- skills
  crowd(m, q) { // whom it would reach
    const h = this.h, live = this.alive(), c = q.me ? h : m; if (q.every) return live; if (q.shower) return live.filter((o) => hypot(o.x - h.x, o.z - h.z) < q.shower);
    if (q.line) { const d = hypot(m.x - h.x, m.z - h.z) || 1, u = (m.x - h.x) / d, v = (m.z - h.z) / d; return live.filter((o) => { const x = o.x - h.x, z = o.z - h.z, f = x * u + z * v; return o === m || f > -.2 && f < q.line + o.r && Math.abs(x * v - z * u) < .7 + o.r; }); }
    return q.r ? live.filter((o) => o === m && !q.me || hypot(o.x - c.x, o.z - c.z) < q.r + o.r) : [m];
  }
  begin(m, d, reach, force = false) { // starts it, if it is ready and not wasted
    const h = this.h, a = this.arm, q = a.skill; if (a.cool > 0 || h.lost > 0 || h.held > 0 || d > max(q.far || 0, reach) + m.r * .7) return false; const list = this.crowd(m, q), one = this.base() * against(a.w, m.foe); if (!list.length || !force && !m.boss && list.length < 3 && list.reduce((n, o) => n + o.hp, 0) < one * 1.6) return false;
    let to = null; if (q.go) { const u = (m.x - h.x) / (d || 1), v = (m.z - h.z) / (d || 1), past = q.move === 'dash' || q.move === 'draw' ? 1 : -1; to = [m.x + u * past * (m.r + .75), m.z + v * past * (m.r + .75)]; if (!this.clear(to[0], to[1], .3)) to = past > 0 && this.clear(m.x - u * (m.r + .6), m.z - v * (m.r + .6), .3) ? [m.x - u * (m.r + .6), m.z - v * (m.r + .6)] : null; }
    h.skill = { id: a.id, q, t: 0, n: 0, m, from: [h.x, h.z], to, past: !!to && q.move === 'dash' && (to[0] - m.x) * (m.x - h.x) + (to[1] - m.z) * (m.z - h.z) > 0 }; a.cool = COOL; h.v = 0; this.say('skill', { name: SKILLS[a.id][0], text: SKILLS[a.id][1], m, q }); return true;
  }
  perform(dt) {
    const h = this.h, k = h.skill, q = k.q; k.t += dt / q.dur; if (k.m.dead) { const l = this.alive(); if (l.length) k.m = l.reduce((a, b) => hypot(b.x - h.x, b.z - h.z) < hypot(a.x - h.x, a.z - h.z) ? b : a); }
    if (k.to) { let s = max(0, min(1, (k.t - q.go[0]) / (q.go[1] - q.go[0]))); s = s * s * (3 - 2 * s); h.x = k.from[0] + (k.to[0] - k.from[0]) * s; h.z = k.from[1] + (k.to[1] - k.from[1]) * s; } if (k.t < (q.go ? q.go[0] : .5)) this.turn(h, atan2(k.m.x - h.x, k.m.z - h.z), dt * 14);
    while (k.n < q.at.length && k.t >= q.at[k.n]) { k.n++; this.land(k); } if (k.t >= 1) { h.skill = null; if (k.past) h.a -= PI; h.cd = max(h.cd, .25); }
  }
  land(k) { // one hit of it
    const h = this.h, q = k.q, a = this.arm, hand = h.hand, as = (run) => () => { const now = h.hand; h.hand = hand; run(); h.hand = now; }; let list = this.crowd(k.m, q).filter((o) => !o.dead); if (q.shower && list.length) list = [list[down(this.rnd() * list.length)]]; this.say('land', { q, m: k.m, list, color: a.w.glow, n: k.n, x: q.me ? h.x : k.m.x, z: q.me ? h.z : k.m.z });
    for (const o of list) { const hit = q.hit * (q.side && o !== k.m ? q.side : 1); if (q.shower) this.later.push({ t: .28, run: as(() => this.smite(o, hit, q)) }); else this.smite(o, hit, q); }
  }
  smite(o, hit, q) {
    if (o.dead) return; const h = this.h, k = against(this.arm.w, o.foe), n = this.base() * hit * k * (.9 + this.rnd() * .2); o.struck = true; if (q.stun) { o.stun = max(o.stun, o.boss ? q.stun / 2 : q.stun); o.swing = -1; } if (q.weaken) o.weak = max(o.weak, q.weaken); if (q.curse) { this.cursed = max(this.cursed || 0, q.curse); o.curse = 4; } if (q.bleed) { o.bleed = 3; o.drip = n * q.bleed / 3; }
    if (q.push && !o.boss) this.move(o, o.x * 2 - h.x, o.z * 2 - h.z, q.push, o.r); this.wound(o, n, k > 1 ? 'strong' : k < 1 ? 'weak' : ''); if (q.drain) h.hp = min(h.max, h.hp + n * q.drain);
  }
  // ---- and they to him
  react(m, shot = false, big = false) { // a blow is on its way: he ducks, sways, hops, turns aside or goes head over heels
    const h = this.h; if (this.phase !== 'fight' || h.held > 0 || h.skill || h.dodge || h.wary > 0 || h.stroke > 0 && h.stroke < .5 || this.keys || this.mine || this.rnd() > QUICK) return;
    const far = TYPE[this.arm.w.type][0] > 2, q = this.rnd(), a = atan2(m.x - h.x, m.z - h.z); let kind = shot ? q < .3 ? 'side' : q < .52 ? 'wheel' : q < .76 ? 'duck' : 'sway' : big ? q < .5 ? 'back' : q < .8 ? 'hop' : 'wheel' : far ? q < .35 ? 'hop' : q < .6 ? 'back' : q < .8 ? 'side' : 'duck' : q < .32 ? 'duck' : q < .56 ? 'sway' : q < .74 ? 'side' : q < .9 ? 'hop' : 'back';
    let s = h.flip = -h.flip, to = null; const spot = (e) => { const [, l, w] = DODGE[kind], u = w === 1 ? -sin(a) : cos(a) * e, v = w === 1 ? -cos(a) : -sin(a) * e; return [h.x + u * l, h.z + v * l]; };
    if (DODGE[kind][1] > .2) { to = spot(s); if (!this.clear(...to)) { s = -s; to = spot(s); } if (!this.clear(...to)) { kind = this.rnd() < .5 ? 'duck' : 'sway'; to = null; } } if (kind === 'duck') to = spot(s);
    h.dodge = { kind, t: 0, side: s, from: [h.x, h.z], to, m }; h.stroke = 0; h.safe = .4; h.v = 0; h.wary = 1.15; this.say('dodge', { kind });
  }
  pain(n, m) {
    const h = this.h, g = h.arms[h.hand].trick.block; if (this.phase !== 'fight') return; if (h.safe > 0 && m) { if (this.mine) { if (h.counter <= 0) this.fine++; h.counter = 2; } this.say('dodged', { m }); if (h.rush < -3) { h.rush = .9; h.combo = down(h.combo / 3) * 3 + 2; } return; } if (h.block && h.up < PERFECT) { this.fine++; this.say('perfect', { m }); h.up = 0; h.counter = 2; h.rush = .6; h.combo = down(h.combo / 3) * 3 + 2; if (m && !m.dead && hypot(m.x - h.x, m.z - h.z) < 3) { m.stun = max(m.stun, m.boss ? .5 : 1.1); m.swing = -1; } return; } if (h.block) { h.wind -= .28; n *= .22; if (h.wind <= 0) { h.wind = 0; h.block = false; h.daze = 1.8; this.say('broken'); } else this.say('block'); } else if (g && this.rnd() < g) { this.say('block'); return; } n *= (.85 + this.rnd() * .3) * (1 - h.guard) * HURTS;
    if (h.shield > 0) { const s = min(h.shield, n); h.shield -= s; n -= s; if (n < .5) { this.say('ward'); return; } } h.hp -= n; this.say('hurt', { n: max(1, round(n)), m }); const lord = this.foes.find((o) => o.lord && !o.dead); if (lord && !lord.low && h.hp > 0 && h.hp < h.max * .35) { lord.low = true; this.speak(lord, TAUNT[lord.id].low); } if (h.hp <= 0) { if (lord) this.speak(lord, TAUNT[lord.id].won); h.hp = 0; this.phase = 'beaten'; h.skill = null; this.over = 0; this.say('beaten'); }
  }
  swipe(m) { // one attack of a monster
    const h = this.h, d = hypot(h.x - m.x, h.z - m.z); m.n++; const crowd = m.id === 'gasghost' ? 1 + .1 * this.near(m, 1.6).filter((o) => o.id === 'gasghost').length : 1;
    const throwAt = (n, c, t = .15 + d * .12) => { this.say('shot', { from: m, to: h, color: c, t }); this.later.push({ t, run: () => this.pain(n, m) }, { t: max(0, t - .22), run: () => this.react(m, true) }); };
    if (m.id === 'blit') { const p = m.n % 3; if (p === 1) { this.say('ring', { x: m.x, z: m.z, r: 1.9, bad: true }); if (d < 2.1) this.pain(m.hit * 1.1, m); return; } if (p === 2) { throwAt(m.hit * .5, '#5f8cff'); throwAt(m.hit * .5, '#ff9a5c', .5); return; } }
    if (m.id === 'dart' && d < m.reach + .55) { this.pain(m.hit * .7, m); for (const t of [1, 2, 3]) this.later.push({ t, run: () => this.pain(m.hit * .12, null) }); return; }
    if (m.shot) return throwAt(m.hit * crowd, m.shot); if (d < m.reach + .55) this.pain(m.hit * crowd, m); if (m.id === 'flashbat') m.back = .8;
  }
  drink() { const h = this.h; if (h.sips < 1 || h.hp >= h.max || this.phase === 'beaten') return false; h.sips--; h.hp = min(h.max, h.hp + h.max * .5); h.sipped = 3; this.say('drink'); return true; }
  better(m) { // the right weapon in his hand, before every single attack
    const h = this.h; if (this.pin >= 0) { if (h.arms[this.pin] && h.hand !== this.pin && !h.stroke) this.choose(this.pin); return; } if (h.arms.length > 1 && !h.stroke && !ahead(this.arm, h.arms[1 - h.hand], m.foe)) { h.hand = 1 - h.hand; h.cd = max(h.cd, .2); h.row = 0; this.say('swap', { m }); }
  }

  update(dt) {
    this.t += dt; const h = this.h; for (const l of this.later) l.t -= dt; const due = this.later.filter((l) => l.t <= 0); if (due.length) { this.later = this.later.filter((l) => l.t > 0); for (const l of due) l.run(); }
    for (const m of this.foes) if (m.dead) m.dead += dt; if (this.phase === 'beaten') { this.over += dt; h.v = 0; return; }
    h.cd -= dt; for (const a of h.arms) a.cool -= dt; h.sipped -= dt; h.safe -= dt; h.wary -= dt; h.rush -= dt; if (h.lost > 0) h.lost -= dt; if (h.held > 0) h.held -= dt; if (this.manual) { if (this.phase === 'fight') this.still += dt; if (this.mine) this.own(dt); else h.block = false; }
    for (const z of this.zones) if ((z.t -= dt) <= 0) { this.say('boom', z); if (hypot(h.x - z.x, h.z - z.z) < z.r + .12) { const free = h.safe <= 0 && !h.block; this.pain(z.hit, z.m); if (free) z.then?.(h); } } if (this.zones.length) this.zones = this.phase === 'fight' ? this.zones.filter((z) => z.t > 0) : []; if (h.hp < h.max * .3 && h.sipped <= 0 && this.phase === 'fight') this.drink();
    const live = this.alive(); if (this.phase === 'fight' && !live.length) { this.phase = 'chest'; this.goal = null; this.pick = null; h.target = null; this.later = []; this.over = 0; h.hp = min(h.max, h.hp + h.max * .22); this.say('clear'); }
    this.hero(dt, live); for (const m of live) this.beast(m, dt); this.friend(dt, live);
    for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) { const a = live[i], b = live[j], d = hypot(a.x - b.x, a.z - b.z) || .01, w = a.r + b.r; if (d < w) { const k = (w - d) / d * .5 * min(1, dt * 8), x = (a.x - b.x) * k, z = (a.z - b.z) * k; if (!a.boss) { a.x += x; a.z += z; } if (!b.boss) { b.x -= x; b.z -= z; } } }
  }
  hero(dt, live) {
    const h = this.h, speed = 1.35 * (h.gift.speed || 1) * h.pace * (h.rush > 0 ? 2.1 : 1); let to = null, stop = .05, want = 0; const mine = this.mine;
    if (h.skill) { this.perform(dt); h.v += -h.v * (1 - Math.exp(-dt * 10)); return; }
    if (h.dodge) { const o = h.dodge, m = o.m; o.t += dt / DODGE[o.kind][0]; if (o.to) { const x = max(0, min(1, (o.t - .08) / .6)), s = x * x * (3 - 2 * x); h.x = o.from[0] + (o.to[0] - o.from[0]) * s; h.z = o.from[1] + (o.to[1] - o.from[1]) * s; } this.turn(h, atan2(m.x - h.x, m.z - h.z), dt * 9); h.side = 0; if (o.t >= 1) { h.dodge = null; h.cd = min(h.cd, .05); } return; }
    let glide = 0; if (h.stroke > 0) {
      const a = this.arm, m = h.target; if (m) this.turn(h, atan2(m.x - h.x, m.z - h.z), dt * 12); h.stroke += dt / h.dur;
      if (!h.done && h.stroke > .36) { h.done = true; if (m && !m.dead) { const far = a.w.type === 'wand' || a.w.type === 'book'; if (far) { const t = .1 + hypot(m.x - h.x, m.z - h.z) * .09; this.say('shot', { from: h, to: m, color: a.w.glow, t, mine: true }); const hand = h.hand; this.later.push({ t, run: () => { if (m.dead) return; const now = h.hand; h.hand = hand; this.strike(m); h.hand = now; } }); } else this.strike(m); } this.say('swing'); }
      if (mine && this.keys && !(h.held > 0)) this.move(h, h.x + this.keys[0], h.z + this.keys[1], speed * .45 * dt, .28); if (h.stroke >= 1) h.stroke = 0;
    } else if (this.keys) { to = [h.x + this.keys[0], h.z + this.keys[1]]; this.goal = null; }
    else if (this.goal) { to = this.goal; if (hypot(to[0] - h.x, to[1] - h.z) < .12) { this.goal = null; to = null; } }
    else if (this.phase === 'chest' && (this.over += dt) < 1.5) { } // a moment to be proud of himself
    else if (this.phase === 'chest') { to = CHEST; stop = .75; if (hypot(CHEST[0] - h.x, CHEST[1] - h.z) < .85) { this.phase = 'open'; this.over = 0; this.say('chest'); to = null; } }
    else if (this.phase === 'open') { this.turn(h, atan2(CHEST[0] - h.x, CHEST[1] - h.z), dt * 8); if ((this.over += dt) > 2.6) this.phase = 'door'; }
    else if (this.phase === 'door') { to = DOOR; if (hypot(DOOR[0] - h.x, DOOR[1] - h.z) < .25) { this.phase = 'gone'; this.say('next'); to = null; } }
    if (mine && this.phase === 'fight' && !h.stroke && live.length) { const go = this.byHand(live, speed, dt); if (go === 'skill') return; if (go) { to = go[0]; stop = go[1]; } if (h.stroke) to = null; }
    else if (this.phase === 'fight' && !h.stroke && live.length) {
      if (this.pick?.dead) this.pick = null; const awake = live.filter((m) => m.awake), far = (m) => hypot(m.x - h.x, m.z - h.z), next = (awake.length ? awake : live).reduce((p, q) => far(q) < far(p) ? q : p), old = h.target, m = this.pick || (old && !old.dead && old.awake && far(old) < far(next) + .5 ? old : next); if (h.target !== m) { h.target = m; h.row = 0; }
      this.better(m); const [reach, every] = TYPE[this.arm.w.type], d = far(m), q = this.arm.trick; if (!this.keys && !this.goal && this.begin(m, d, reach)) return;
      if (d > reach + m.r * .7) { if (!to) { to = [m.x, m.z]; stop = reach * .85 + m.r * .6; } } else if (h.cd <= 0 && h.lost <= 0 && !this.keys) { this.cut(every); if (!this.goal) to = null; }
      if (!to) { this.turn(h, atan2(m.x - h.x, m.z - h.z), dt * 8); if (m.awake && h.cd > .08 && !h.stroke) { // light on his feet: round the foe while he waits for his moment
        if ((h.swap = (h.swap || .6) - dt) <= 0) { h.swap = .45 + this.rnd() * .6; h.drift = -h.drift; } const a = atan2(h.x - m.x, h.z - m.z) + h.drift * .3, x = m.x + sin(a) * d, z = m.z + cos(a) * d; if (h.held > 0) glide = 0; else if (this.clear(x, z)) { this.move(h, x, z, .75 * dt, .28); glide = h.drift; } else h.drift = -h.drift; } }
    }
    let fast = h.block ? .45 : 1; if (!mine && !this.keys && !this.goal) { const z = this.zones.find((q) => q.seen && q.t < .8 && hypot(h.x - q.x, h.z - q.z) < q.r + .22); if (z) { // out of the marked place, whatever he was doing
      let a = atan2(h.x - z.x, h.z - z.z); for (const e of [0, .9, -.9, 1.8, -1.8, PI]) { const x = z.x + sin(a + e) * (z.r + .4), y = z.z + cos(a + e) * (z.r + .4); if (this.clear(x, y, .3)) { to = [x, y]; stop = .04; fast = 1.7; break; } } } }
    if (h.held > 0) to = null;
    if (to) { const d = hypot(to[0] - h.x, to[1] - h.z); if (d > stop) { if (!h.block) this.turn(h, atan2(to[0] - h.x, to[1] - h.z), dt * 10); if (this.move(h, to[0], to[1], min(speed * fast * dt, d - stop + .01), .28) > speed * dt * .2) want = 1; } }
    h.v += (want - h.v) * (1 - Math.exp(-dt * 10)); h.side += (glide - h.side) * (1 - Math.exp(-dt * 12));
  }
  beast(m, dt) {
    const h = this.h, d = hypot(h.x - m.x, h.z - m.z); m.flinch = max(0, m.flinch - dt); if (m.curse > 0) m.curse -= dt; if (m.bleed > 0) { m.bleed -= dt; m.drop = (m.drop || 0) + m.drip * dt; if (m.drop >= max(1, m.drip * .6)) { const n = m.drop; m.drop = 0; this.wound(m, n, 'bleed'); if (m.dead) return; } }
    if (m.stun > 0) { m.stun -= dt; return; } if (this.phase !== 'fight') return;
    if (!m.awake) { if (!m.sleepy && m.id !== 'mfer' && d < (m.boss ? 3 : 1.9) || this.near(m, 1.2).some((o) => o.awake && !m.boss)) { m.awake = true; m.cd = max(m.cd, .5); if (m.lord) { m.cd = 1.4; this.speak(m, TAUNT[m.id].wake); } } return; }
    const slow = 1 - (this.arm.trick.slow || 0); m.cd -= dt * slow * (m.id === 'goblin' ? 1 + (1 - m.hp / m.max) : 1); this.turn(m, atan2(h.x - m.x, h.z - m.z), dt * 6);
    if (m.lord && m.swing < 0) { if (this.lord(m, dt * slow, d) || m.swing >= 0) return; if (d > m.reach + (m.shot && m.id !== 'wyrm' ? 0 : m.r * .4)) this.move(m, h.x, h.z, min(m.speed * (m.rage ? 1.35 : 1) * dt * slow, d - m.reach - (LORDS[m.id] && !m.shot ? m.r * .4 : 0) + .02), m.r); return; }
    if (m.swing >= 0) { const was = m.swing; m.swing += dt * slow / (this.mine ? .95 : .7); if (was < .23 && m.swing >= .23 && !m.shot && d < m.reach + .9) this.react(m, false, m.id === 'blit' && m.n % 3 === 0); if (was < .5 && m.swing >= .5) this.swipe(m); if (m.swing >= 1) m.swing = -1; return; }
    if (m.back > 0) { m.back -= dt; this.move(m, m.x * 2 - h.x, m.z * 2 - h.z, m.speed * .9 * dt * slow, m.r); return; }
    const reach = m.reach + (m.shot ? 0 : m.r * .4); if (d > reach) this.move(m, h.x, h.z, min(m.speed * dt * slow, d - reach + .02), m.r); else if (m.cd <= 0) { m.swing = 0; m.cd = m.every; this.say('growl', { m }); if (this.mine) this.say('ready', { m }); }
  }
  friend(dt, live) { // the little helper made of bones
    const f = this.helper; if (!f) return; f.left -= dt; f.cd -= dt; if (f.left <= 0 || !live.length) { this.helper = null; return; } const m = live.reduce((p, q) => hypot(q.x - f.x, q.z - f.z) < hypot(p.x - f.x, p.z - f.z) ? q : p), d = hypot(m.x - f.x, m.z - f.z); f.a = atan2(m.x - f.x, m.z - f.z);
    if (d > .7 + m.r) { f.x += (m.x - f.x) / d * 2 * dt; f.z += (m.z - f.z) / d * 2 * dt; } else if (f.cd <= 0) { f.cd = .9; this.wound(m, f.hit, 'help'); }
  }
}
// plays the floor through a few times without showing it. Returns the share of wins, and how much life was left on average
export function guess(plan, hero, solid = [], night = 0, times = 5) {
  let won = 0, left = 0, secs = 0; for (let i = 0; i < times; i++) { const f = new Fight(plan, { ...hero, sips: 0 }, { solid, night, rnd: dice(plan.floor * 17 + i * 101 + 5) }); while (f.phase === 'fight' && f.t < 240) { f.update(.08); f.events.length = 0; } if (f.phase !== 'beaten' && f.phase !== 'fight') { won++; left += f.h.hp / f.h.max; } secs += f.t; }
  return { won: won / times, left: won ? left / won : 0, secs: secs / times };
}
