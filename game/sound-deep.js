// The sounds of the dungeon, made while the game runs like all the others: a blow, a skill and its landing for each of the 18 weapons,
// a voice for each monster and boss, and the music of the fight. sound.js hands over its tools and plays what is in here.
export function deepSounds({ ctx, tone, puff, filter, gain, hz, between, clamp, R }) {
  // ---------------------------------------------------------------- building blocks
  const max0 = (t) => Math.max(ctx.currentTime, t);
  const whoosh = (o, t, len, a, b, v, q = 1.1) => puff(o, max0(t), a, len, v, { slide: b, q, attack: len * .45 }); // air, loudest in the middle
  const metal = (o, t, f, len, v) => [[1, 1, 1], [2.76, .5, .6], [5.4, .28, .35], [8.9, .12, .2]].forEach(([k, a, l]) => f * k < 15000 && tone(o, max0(t), f * k, len * l, v * a, { attack: .002 }));
  const boom = (o, t, f, len, v) => { t = max0(t); tone(o, t, f, len, v, { slide: f * .4, attack: .004 }); puff(o, t, f * 5, len * .7, v * .5, { type: 'lowpass', slide: f * 2, attack: .003 }); };
  const knock = (o, t, f, v) => { t = max0(t); tone(o, t, f, .07, v, { type: 'triangle', slide: f * .7, attack: .002 }); puff(o, t, f * 3, .025, v * .5, { q: 2, attack: .001 }); };
  const rocks = (o, t, n, span, v) => { for (let i = 0; i < n; i++) puff(o, max0(t + R() * span), between(250, 1100), between(.04, .1), v * between(.5, 1), { q: 1.4, attack: .002 }); };
  const glass = (o, t, n, span, v, lo = 2200, hi = 5200) => { for (let i = 0; i < n; i++) tone(o, max0(t + R() * span), between(lo, hi), between(.08, .25), v * between(.5, 1), { attack: .002 }); };
  const bones = (o, t, n, gap, v) => { for (let i = 0; i < n; i++) knock(o, t + i * gap + R() * gap * .4, between(620, 1250), v * between(.6, 1)); };
  const harp = (o, t, notes, gap, len, v) => notes.forEach((m, i) => { tone(o, max0(t + i * gap), hz(m), len, v, { attack: .004 }); tone(o, max0(t + i * gap), hz(m) * 2, len * .5, v * .25, { attack: .003 }); });
  const wobble = (osc, t, len, rate, depth) => { const w = ctx.createOscillator(); w.frequency.value = rate; w.connect(gain(depth, osc.frequency)); w.start(t); w.stop(t + len + .1); };
  const ghost = (o, t, f, to, len, v, rate = 6) => { t = max0(t); wobble(tone(o, t, f, len, v, { slide: to, attack: len * .3 }), t, len, rate, f * .035); tone(o, t, f * 1.5, len * .8, v * .25, { slide: to * 1.5, attack: len * .35 }); };
  const leaf = (o, t, v) => { puff(o, max0(t), 1700, .15, v, { slide: 3800, q: .7, attack: .05 }); puff(o, max0(t + .1), 3000, .07, v * .6, { q: 1, attack: .01 }); }; // a page turns
  // a throat: a rough buzz through one or two openings of the mouth
  function throat(o, t, { f, to = f * .7, len, v, mouth = 600, q = 1.4, rough = 0, type = 'sawtooth', attack = .04, air = 0 }) {
    t = max0(t); const form = filter('bandpass', mouth, q, o); let into = form;
    if (rough) { const g = gain(.55, form), l = ctx.createOscillator(); l.type = 'triangle'; l.frequency.value = rough; l.connect(gain(.45, g.gain)); l.start(t); l.stop(t + len + .1); into = g; }
    tone(into, t, f, len, v, { type, slide: to, attack }); tone(into, t, f * 1.01, len, v * .7, { type, slide: to * .99, attack }); if (air) puff(o, t, mouth * 1.6, len, air, { q: .7, slide: mouth, attack });
  }

  const FX = {};
  // ---------------------------------------------------------------- one ordinary attack. x.at: seconds until it lands, x.step: which stroke of the row this is
  const BLOW = {
    shortsword: (o, t, a, s) => { whoosh(o, t + a - .12, .15, 1800, 5200, .16, 1.4); if (s % 3 === 2) whoosh(o, t + a - .01, .13, 2400, 6000, .11, 1.4); metal(o, t + a, 1450, .16, .022); },
    falchion: (o, t, a) => { whoosh(o, t + a - .2, .26, 700, 2600, .24, .9); metal(o, t + a, 640, .3, .03); },
    scimitar: (o, t, a, s) => { whoosh(o, t + a - .24, .17, 1200, 4200, .15, 1.8); whoosh(o, t + a - .08, .2, 4200, 1500, .13, 1.8); tone(o, max0(t + a - .1), 980 + 60 * (s % 3), .3, .022, { slide: 1500, attack: .08 }); },
    longsword: (o, t, a) => { whoosh(o, t + a - .24, .32, 520, 2300, .26, .8); metal(o, t + a - .02, 520, .5, .036); },
    katana: (o, t, a, s) => { whoosh(o, t + a - .09, .12, 3200, 8500, .15, 2.2); metal(o, t + a - .06, 2100 + 160 * (s % 2), .4, .018); tone(o, max0(t + a - .08), 3400, .14, .014, { slide: 5200, attack: .03 }); },
    club: (o, t, a) => { whoosh(o, t + a - .22, .28, 260, 900, .3, .8); knock(o, t + a, 230, .2); },
    quarterstaff: (o, t, a) => { whoosh(o, t + a - .28, .17, 600, 1500, .17, 1.3); whoosh(o, t + a - .13, .17, 700, 1900, .2, 1.3); knock(o, t + a, 420, .13); },
    mace: (o, t, a) => { whoosh(o, t + a - .22, .28, 330, 1200, .25, .9); for (let i = 0; i < 4; i++) metal(o, t + a - .2 + i * .045, between(1700, 2600), .06, .012); boom(o, t + a, 130, .16, .13); },
    maul: (o, t, a) => { whoosh(o, t + a - .34, .42, 160, 640, .4, .7); boom(o, t + a, 92, .32, .3); rocks(o, t + a + .03, 3, .15, .06); },
    warhammer: (o, t, a) => { whoosh(o, t + a - .3, .38, 200, 850, .34, .8); boom(o, t + a, 110, .22, .22); metal(o, t + a, 390, .55, .045); },
    wand: (o, t, a, s) => { glass(o, t, 4, a, .02, 1500, 3000); const m = [76, 79, 83][s % 3]; tone(o, max0(t + a), hz(m), .28, .08, { type: 'triangle', slide: hz(m) * 1.9 }); puff(o, t + a, 3000, .12, .05, { slide: 6000, q: 1.5 }); },
    bonewand: (o, t, a) => { bones(o, t + a * .2, 3, a * .22, .07); knock(o, t + a, 780, .16); tone(o, max0(t + a), 330, .24, .07, { type: 'triangle', slide: 620 }); },
    ghostwand: (o, t, a, s) => { ghost(o, t + a * .4, 420 + 50 * (s % 2), 860, .45, .08, 9); puff(o, t + a, 1100, .3, .06, { slide: 2600, q: 2, attack: .08 }); },
    gravewand: (o, t, a) => { metal(o, t + a, 262, .8, .05); puff(o, t + a * .5, 380, .5, .1, { slide: 1500, q: 1.2, attack: .2 }); },
    book: (o, t, a, s) => { leaf(o, t + a * .3, .12); harp(o, t + a, s % 2 ? [81, 88] : [76, 83], .05, .4, .06); },
    tome: (o, t, a) => { leaf(o, t + a * .3, .12); glass(o, t + a, 5, .12, .035, 2400, 4600); tone(o, max0(t + a), 1250, .3, .045, { slide: 2100 }); },
    chronicle: (o, t, a, s) => { knock(o, t + a * .35, s % 2 ? 1500 : 1900, .06); knock(o, t + a * .85, s % 2 ? 1900 : 1500, .06); harp(o, t + a, [72, 84], .06, .6, .055); },
    grimoire: (o, t, a) => { leaf(o, t + a * .3, .11); throat(o, t + a * .7, { f: 95, to: 62, len: .5, v: .16, mouth: 420, rough: 17, attack: .1 }); tone(o, max0(t + a), 210, .3, .08, { type: 'triangle', slide: 470 }); },
  };
  for (const k in BLOW) FX['blow:' + k] = (o, t, { at = .4, step = 0 } = {}) => BLOW[k](o, t, at, step);

  // ---------------------------------------------------------------- skills: how one starts. d: seconds it takes, go: when he is on the move
  const spins = (o, t, d, n, a, b, v) => { for (let i = 0; i < n; i++) whoosh(o, t + d * (.08 + .72 * i / n), d * .72 / n * 1.25, a * (1 + i * .12), b * (1 + i * .12), v, 1.2); };
  const START = {
    shortsword: (o, t, d) => { metal(o, t, 1700, .3, .03); whoosh(o, t + d * .16, d * .28, 900, 6000, .26); },
    falchion: (o, t, d) => { metal(o, t, 700, .4, .04); spins(o, t, d, 2, 600, 2400, .28); },
    scimitar: (o, t, d) => { tone(o, t, 700, d * .9, .035, { slide: 1600, attack: d * .4 }); spins(o, t, d, 4, 900, 3400, .22); puff(o, t, 5200, d, .05, { q: .5, attack: d * .4 }); },
    longsword: (o, t, d) => { metal(o, t, 560, d, .045); puff(o, t, 400, d * .5, .13, { slide: 2600, q: 1.4, attack: d * .42 }); harp(o, t + d * .1, [64, 71, 76], .09, .5, .045); },
    katana: (o, t, d) => { puff(o, t, 5000, .16, .06, { slide: 8500, q: 2, attack: .1 }); metal(o, t + .1, 2300, d * .8, .035); whoosh(o, t + d * .3, .13, 2000, 9000, .32, 1.4); }, // the draw, the rush, and then nothing for a moment
    club: (o, t, d) => { tone(o, t, 150, d * .42, .1, { type: 'triangle', slide: 330, attack: d * .3 }); whoosh(o, t + d * .28, d * .3, 220, 1300, .42, .8); },
    quarterstaff: (o, t, d) => { spins(o, t, d, 6, 500, 1700, .22); },
    mace: (o, t, d) => { tone(o, t, 180, .3, .12, { slide: 480, attack: .03 }); for (let i = 0; i < 7; i++) metal(o, t + i * d * .07, between(1700, 2700), .07, .014); whoosh(o, t + d * .36, d * .24, 1400, 260, .3, .9); },
    maul: (o, t, d) => { throat(o, t, { f: 120, to: 210, len: d * .4, v: .13, mouth: 700, rough: 24 }); whoosh(o, t + d * .3, d * .3, 1000, 170, .42, .8); },
    warhammer: (o, t, d) => { spins(o, t, d * .7, 2, 300, 1300, .3); tone(o, t + d * .22, 1300, d * .36, .06, { slide: 330, attack: .08 }); },
    wand: (o, t, d) => { harp(o, t, [72, 76, 79, 84, 88, 91], d * .045, .7, .055); puff(o, t, 2600, d * .8, .045, { slide: 7000, q: 1, attack: d * .3 }); },
    bonewand: (o, t, d) => { bones(o, t, 9, d * .055, .1); tone(o, t, 110, d * .6, .13, { type: 'triangle', slide: 190, attack: d * .3 }); },
    ghostwand: (o, t, d) => { ghost(o, t, 260, 640, d * .45, .12, 7); tone(o, t + d * .3, 146, d * .6, .1, { type: 'sawtooth', slide: 164, attack: .08 }); ghost(o, t + d * .3, 780, 700, d * .6, .05, 13); },
    gravewand: (o, t, d) => { metal(o, t, 196, d * 1.2, .08); metal(o, t + d * .25, 233, d, .06); puff(o, t, 240, d * .6, .16, { slide: 1000, q: 1, attack: d * .45 }); },
    book: (o, t, d) => { leaf(o, t, .16); leaf(o, t + .12, .12); harp(o, t + .1, [69, 76, 81, 88], d * .09, .6, .055); tone(o, t + d * .15, 300, d * .42, .055, { type: 'triangle', slide: 1500, attack: d * .3 }); },
    tome: (o, t, d) => { leaf(o, t, .15); puff(o, t + .05, 1600, d * .55, .1, { slide: 6500, q: 1.6, attack: d * .42 }); glass(o, t + d * .1, 9, d * .45, .032); },
    chronicle: (o, t, d) => { leaf(o, t, .12); for (let i = 0; i < 5; i++) knock(o, t + d * .5 * (1 - .68 ** i) / .85, i % 2 ? 1500 : 2000, .1); tone(o, t, 900, d * .5, .05, { slide: 220, attack: d * .3 }); }, // a clock that runs down
    grimoire: (o, t, d) => { leaf(o, t, .13); throat(o, t, { f: 70, to: 98, len: d * .7, v: .2, mouth: 360, rough: 11, attack: d * .4 }); whoosh(o, t + d * .3, d * .48, 3600, 240, .3, 1.2); tone(o, t + d * .25, 1500, d * .48, .06, { slide: 160, attack: d * .2 }); },
  };
  // ... and how it lands. n: which of its hits
  const cuts = (f, v) => (o, t, n) => { whoosh(o, t, .13, f * (1 + n * .12), f * 2.6, v, 1.2); metal(o, t + .02, f * .8 * (1 + n * .1), .22, .03); };
  const LAND = {
    shortsword: cuts(2400, .22), falchion: (o, t, n) => { cuts(1100, .24)(o, t, n); puff(o, t + .03, 520, .16, .15, { slide: 260, q: 1 }); }, scimitar: cuts(1700, .18), quarterstaff: (o, t, n) => { knock(o, t, 360 + n * 50, .22); puff(o, t, 700, .25, .15, { slide: 1700, q: .7 }); },
    longsword: (o, t) => { metal(o, t, 440, .9, .06); puff(o, t, 700, .7, .26, { slide: 3600, q: .9, attack: .06 }); harp(o, t, [76, 83, 88], .03, .8, .05); },
    katana: (o, t) => { for (let i = 0; i < 5; i++) { whoosh(o, t + i * .05, .1, 3000 + i * 300, 8500, .2, 1.8); metal(o, t + i * .05, 1900 + i * 170, .3, .026); } boom(o, t + .05, 120, .3, .2); },
    club: (o, t) => { knock(o, t, 190, .4); boom(o, t, 120, .3, .3); tone(o, t + .06, 500, .5, .08, { slide: 1500, attack: .03 }); },
    mace: (o, t) => { boom(o, t, 100, .4, .36); metal(o, t, 510, .4, .05); rocks(o, t + .02, 6, .25, .12); },
    maul: (o, t) => { boom(o, t, 62, .9, .52); boom(o, t + .05, 98, .4, .28); rocks(o, t + .03, 14, .6, .16); puff(o, t, 170, .9, .26, { type: 'lowpass', attack: .02 }); },
    warhammer: (o, t) => { boom(o, t, 76, .6, .44); metal(o, t, 294, 1.1, .085); rocks(o, t + .03, 8, .35, .13); },
    wand: (o, t, n) => { const at = t + .26; tone(o, t, 2600, .26, .03, { slide: 900 }); harp(o, at, [[84, 91], [88, 93], [79, 88], [86, 91], [81, 88], [84, 96]][n % 6], .03, .5, .07); puff(o, at, 3600, .12, .07, { slide: 1200 }); },
    bonewand: (o, t) => { bones(o, t, 11, .028, .2); boom(o, t, 105, .3, .26); },
    ghostwand: (o, t, n) => { tone(o, t, 520 + n * 60, .2, .1, { type: 'sawtooth', slide: 240 }); ghost(o, t + .04, 620, 1100, .3, .05, 11); },
    gravewand: (o, t) => { metal(o, t, 131, 1.6, .11); [57, 64, 69, 72].forEach((m) => ghost(o, t, hz(m), hz(m) * 1.02, 1.1, .035, 5)); puff(o, t, 500, .8, .18, { slide: 2600, q: .8, attack: .05 }); },
    book: (o, t) => { tone(o, t, 1500, .5, .11, { type: 'sawtooth', slide: 380 }); harp(o, t, [81, 88, 93], .02, .9, .06); boom(o, t, 130, .25, .18); puff(o, t, 5200, .4, .1, { slide: 1500, q: .8 }); },
    tome: (o, t) => { glass(o, t, 18, .3, .06); puff(o, t, 6500, .5, .15, { slide: 2600, q: .8, attack: .004 }); boom(o, t, 140, .22, .18); glass(o, t + .4, 6, .7, .022, 3000, 6000); },
    chronicle: (o, t) => { metal(o, t, 262, 2.2, .1); harp(o, t + .05, [84, 79, 76, 72], .12, 1.2, .05); puff(o, t, 3000, 1.1, .09, { slide: 200, q: 1, attack: .02 }); },
    grimoire: (o, t) => { boom(o, t, 58, 1.1, .5); puff(o, t, 1800, 1, .3, { slide: 220, type: 'lowpass', attack: .01 }); throat(o, t, { f: 82, to: 40, len: .9, v: .2, mouth: 380, rough: 19 }); rocks(o, t + .1, 9, .6, .1); },
  };
  for (const k in START) { FX['skill:' + k] = (o, t, d = 1.2) => START[k](o, t, d); FX['land:' + k] = (o, t, n = 0) => LAND[k](o, t, n); }

  // ---------------------------------------------------------------- where it meets the monster: the weapon, and what the monster is made of. x: 1 strong, -1 weak
  Object.assign(FX, {
    'on:blade': (o, t, x = 0) => { puff(o, t, x < 0 ? 900 : 2400, .08, .15, { slide: 700, q: .8, attack: .002 }); if (x < 0) metal(o, t, 480, .08, .04); else metal(o, t, x ? 1250 : 980, .12, .025); },
    'on:heavy': (o, t, x = 0) => { boom(o, t, x > 0 ? 125 : 150, .18, x < 0 ? .14 : .25); knock(o, t, x > 0 ? 300 : 240, .14); },
    'on:wand': (o, t, x = 0) => { tone(o, t, x < 0 ? 380 : 900, .16, .09, { type: 'triangle', slide: x < 0 ? 240 : 420 }); if (x > 0) glass(o, t, 4, .06, .035); puff(o, t, 1800, .09, .09, { slide: 700 }); },
    'on:book': (o, t, x = 0) => { tone(o, t, x < 0 ? 300 : 620, .2, .09, { slide: x < 0 ? 200 : 310 }); puff(o, t, 2600, .12, .09, { slide: 900 }); if (x > 0) harp(o, t, [88, 93], .02, .3, .035); },
    'skin:beast': (o, t) => { tone(o, t, 190, .1, .13, { slide: 85, attack: .002 }); puff(o, t, 520, .07, .1, { type: 'lowpass', attack: .002 }); },
    'skin:stone': (o, t) => { knock(o, t, between(480, 640), .13); rocks(o, t + .01, 3, .08, .09); },
    'skin:spirit': (o, t) => { puff(o, t, 700, .2, .1, { slide: 1700, q: 1.8, attack: .02 }); tone(o, t, 520, .18, .035, { slide: 720, attack: .02 }); },
    'skin:mage': (o, t) => { puff(o, t, 1100, .1, .1, { slide: 500, q: .7 }); glass(o, t, 2, .05, .02, 1600, 2800); },
    'swipe:beast': (o, t) => { for (let i = 0; i < 3; i++) whoosh(o, t + .26 + i * .028, .1, 1500, 3600, .09, 1.6); },
    'swipe:stone': (o, t) => { whoosh(o, t + .16, .26, 170, 560, .22, .8); boom(o, t + .35, 105, .2, .15); },
    'swipe:spirit': (o, t) => { puff(o, t + .1, 500, .4, .12, { slide: 1500, q: 2.4, attack: .2 }); },
    'swipe:mage': (o, t) => { tone(o, t, 330, .36, .05, { type: 'triangle', slide: 880, attack: .2 }); glass(o, t + .12, 3, .2, .018, 1500, 2700); },
    stone: (o, t) => { knock(o, t, between(150, 190), .1); puff(o, t, 900, .05, .05, { q: 1, attack: .004 }); }, // a foot on the floor
    bossin: (o, t) => { boom(o, t, 55, 1.4, .42); boom(o, t + .5, 55, 1.4, .34); [45, 52, 57, 58].forEach((m) => { const to = filter('lowpass', 700, .5, o); tone(to, t, hz(m), 1.8, .09, { type: 'sawtooth', attack: .5 }); }); },
    bossout: (o, t) => { boom(o, t, 60, 1.6, .5); rocks(o, t, 12, .8, .12); harp(o, t + .35, [57, 64, 69, 73, 76, 81], .09, 1.4, .08); },
    won: (o, t) => { harp(o, t, [69, 73, 76, 81, 85], .09, 1.1, .075); boom(o, t, 110, .4, .15); },
    chest: (o, t) => { throat(o, t, { f: 210, to: 330, len: .4, v: .05, mouth: 1200, q: 4, rough: 31 }); knock(o, t + .38, 170, .2); harp(o, t + .45, [81, 85, 88, 93], .06, .8, .055); },
  });

  // ---------------------------------------------------------------- voices. p: pitch, l: length, v: loudness, f: what the pitch falls to at the end
  const syllables = (n, gap, run) => { for (let i = 0; i < n; i++) run(i, i * gap); };
  const VOICE = {
    rugrat: (o, t, { p, l, v, f }) => { syllables(l > 1.3 ? 1 : 3, .09, (i, d) => tone(o, t + d, (1350 + i * 160) * p, .1 * l, .09 * v, { type: 'triangle', slide: (1900 + i * 120) * p * f, attack: .01 })); puff(o, t, 3200, .2 * l, .03 * v, { q: 2 }); },
    flashbat: (o, t, { p, l, v, f }) => { syllables(4, .055, (i, d) => tone(o, t + d, 3300 * p, .06 * l, .05 * v, { slide: 2100 * p * f, attack: .005 })); syllables(3, .09, (i, d) => puff(o, t + d, 420, .08, .13 * v, { slide: 220, q: .7, attack: .025 })); },
    bear: (o, t, { p, l, v, f }) => throat(o, t, { f: 92 * p, to: 66 * p * f, len: .85 * l, v: .5 * v, mouth: 480 * p, rough: 23, attack: .1, air: .07 * v }),
    coldwallet: (o, t, { p, l, v, f }) => { throat(o, t, { f: 250 * p, to: 370 * p * f, len: .32 * l, v: .11 * v, mouth: 1500, q: 5, rough: 34 }); metal(o, t + .3 * l, 330 * p, .3, .06 * v); knock(o, t + .3 * l, 210, .16 * v); glass(o, t, 3, .3, .015 * v); },
    golem: (o, t, { p, l, v, f }) => { rocks(o, t, 7 * l, .45 * l, .16 * v); throat(o, t, { f: 62 * p, to: 48 * p * f, len: .6 * l, v: .42 * v, mouth: 260, rough: 15, attack: .07 }); },
    validator: (o, t, { p, l, v, f }) => { throat(o, t, { f: 108 * p, to: 84 * p * f, len: .6 * l, v: .34 * v, mouth: 400, q: 4.5, rough: 9, attack: .06 }); syllables(3, .11, (i, d) => metal(o, t + d + .05, between(700, 1100), .12, .022 * v)); },
    gasghost: (o, t, { p, l, v, f }) => { ghost(o, t, 430 * p, 560 * p * f, .6 * l, .1 * v, 6); puff(o, t, 600, .55 * l, .09 * v, { slide: 1900 * f, q: .8, attack: .12 }); },
    paperhands: (o, t, { p, l, v, f }) => { syllables(5, .05, (i, d) => puff(o, t + d + R() * .02, between(2600, 5200), .045, .11 * v, { q: .9, attack: .004 })); tone(o, t + .04, 760 * p, .24 * l, .07 * v, { type: 'triangle', slide: 980 * p * f, attack: .04 }); },
    lostkey: (o, t, { p, l, v, f }) => { for (let i = 0; i < 6; i++) metal(o, t + R() * .3, between(2100, 3300), .09, .018 * v); ghost(o, t, 290 * p, 235 * p * f, .8 * l, .13 * v, 4.5); },
    fud: (o, t, { p, l, v, f }) => syllables(l < .6 ? 1 : 3, .12, (i, d) => throat(o, t + d, { f: [230, 290, 250][i] * p, to: 190 * p * f, len: .11 * Math.max(1, l), v: .19 * v, mouth: [1100, 1700, 1300][i], q: 2.6, type: 'square', attack: .012 })),
    forkwitch: (o, t, { p, l, v, f }) => syllables(l < .6 ? 2 : 6, .095 * Math.max(.9, l * .8), (i, d) => throat(o, t + d, { f: (560 - i * 38) * p, to: (430 - i * 38) * p * f, len: .085, v: .21 * v, mouth: 1250, q: 2, attack: .01, air: .02 * v })),
    oracle: (o, t, { p, l, v, f }) => { [50, 57, 62, 66].forEach((m) => ghost(o, t, hz(m) * p * 1.5, hz(m) * p * 1.5 * f, .8 * l, .055 * v, 4)); metal(o, t + .1, 880 * p, .6 * l, .02 * v); },
    noun: (o, t, { p, l, v, f }) => { syllables(2, .15 * l, (i, d) => throat(o, t + d, { f: [196, 262][i] * p, to: [196, 262][i] * p * f, len: .2 * l, v: .24 * v, mouth: 900, q: 1, type: 'square', attack: .01 })); tone(o, t, 98 * p, .4 * l, .16 * v, { type: 'triangle', slide: 80 * f }); },
    toad: (o, t, { p, l, v, f }) => { syllables(l < .6 ? 1 : 2, .36 * l, (i, d) => throat(o, t + d, { f: (72 + i * 16) * p, to: 92 * p * f, len: .32 * l, v: .52 * v, mouth: 520, q: 1.8, rough: 41, attack: .03 })); tone(o, t + .1, 300, .12, .09 * v, { slide: 700 }); },
    skull: (o, t, { p, l, v, f }) => { bones(o, t, 7, .05 * l, .16 * v); syllables(3, .16 * l, (i, d) => throat(o, t + d, { f: (150 - i * 14) * p, to: 105 * p * f, len: .14 * l, v: .25 * v, mouth: 760, q: 1.2, type: 'square', attack: .008 })); },
    blit: (o, t, { p, l, v, f }) => [57, 60, 64, 69].forEach((m, i) => tone(filter('lowpass', 2400, .5, o), t + i * .07 * l, hz(f < .9 ? 69 - i * 5 : m) * p, .11 * l, .11 * v, { type: 'square', attack: .003 })),
    runner: (o, t, { p, l, v }) => { const to = filter('bandpass', 1500, .7, o); for (let i = 0; i < 11 * Math.max(.6, l); i++) tone(to, t + i * .033, [110, 220, 880, 1320, 165, 1760][Math.floor(R() * 6)] * p, .03, .15 * v, { type: 'square', attack: .001 }); puff(o, t + .1, 4200, .2 * l, .06 * v, { q: .6 }); },
    owl: (o, t, { p, l, v, f }) => [[0, .16], [.24, .12], [.42, .42]].slice(0, l < .6 ? 1 : 3).forEach(([d, n]) => { ghost(o, t + d * l, 390 * p, 320 * p * f, n * l + .08, .2 * v, 5); puff(o, t + d * l, 700, n * l, .05 * v, { q: 2, attack: .05 }); }),
    mfer: (o, t, { p, l, v, f }) => { for (let i = 0; i < 6; i++) knock(o, t + i * .06 + R() * .02, between(1300, 1900), .07 * v); throat(o, t + .12, { f: 150 * p, to: 112 * p * f, len: .45 * l, v: .24 * v, mouth: 620, q: 1.6, attack: .06 }); },
    goblin: (o, t, { p, l, v, f }) => syllables(l < .6 ? 1 : 4, .15 * Math.max(.8, l), (i, d) => throat(o, t + d, { f: [150, 118, 165, 104][i] * p, to: [118, 104, 118, 78][i] * p * f, len: .17 * l, v: .36 * v, mouth: [700, 480, 900, 420][i], q: 1.8, rough: 27, attack: .02 })),
    anon: (o, t, { p, l, v, f }) => { syllables(4, .1 * l, (i, d) => puff(o, t + d, [2800, 1500, 3600, 1100][i] * p, .13 * l, .15 * v, { q: 2.6, attack: .035 })); tone(o, t, 82 * p, .6 * l, .2 * v, { type: 'triangle', slide: 70 * f, attack: .1 }); },
    doll: (o, t, { p, l, v, f }) => { [88, 83, 87, 80].forEach((m, i) => { tone(o, t + i * .11 * l, hz(m) * p * (i % 2 ? .985 : 1) * (f < .9 ? 1 - i * .05 : 1), .5, .09 * v, { attack: .002 }); }); syllables(6, .035, (i, d) => knock(o, t + d, 2300, .035 * v)); ghost(o, t + .1, 610 * p, 580 * p * f, .5 * l, .05 * v, 7); },
    dart: (o, t, { p, l, v, f }) => { syllables(l < .6 ? 1 : 2, .2 * l, (i, d) => throat(o, t + d, { f: (150 + i * 40) * p, to: (230 + i * 60) * p * f, len: .16 * l, v: .42 * v, mouth: 820 + i * 300, q: 1.6, rough: 36, attack: .015 })); puff(o, t + .3 * l, 4600, .3 * l, .06 * v, { q: .7, attack: .08 }); },
  };
  VOICE.wyrm = (o, t, { p, l, v, f }) => { throat(o, t, { f: 118 * p, to: 58 * p * f, len: 1.05 * l, v: .5 * v, mouth: 680 * p, q: 1.1, rough: 29, attack: .09, air: .1 * v }); throat(o, t + .05, { f: 62 * p, to: 44 * p * f, len: 1.1 * l, v: .3 * v, mouth: 300, rough: 17, attack: .12 }); puff(o, t + .2 * l, 2600, .8 * l, .07 * v, { slide: 700, q: .6, attack: .2 }); };
  const MOOD = { wake: { p: 1, l: 1, v: .9, f: 1 }, attack: { p: 1.1, l: .85, v: 1, f: 1 }, hurt: { p: 1.28, l: .45, v: .75, f: .8 }, die: { p: .86, l: 1.5, v: 1, f: .45 } };
  for (const k in VOICE) FX['voice:' + k] = (o, t, mood = 'wake') => { const m = MOOD[mood], q = between(.94, 1.06); VOICE[k](o, t, { ...m, p: m.p * q }); };

  // ---------------------------------------------------------------- the music down there: A minor, half a bar at a time, so that it turns with the fight
  const ROOTS = [[33, 57, 60, 64], [33, 57, 60, 64], [41, 57, 60, 65], [38, 57, 62, 65], [33, 57, 60, 64], [36, 55, 60, 64], [38, 57, 62, 65], [40, 56, 59, 64]], RIFF = [[0, 3, 7, 3], [0, 7, 12, 7], [0, 3, 7, 10]], AIR = [69, 72, 74, 76, 79, 81]; let count = 0;
  function playCave(to, t, STEP, mood, theme) { // calm: nobody is awake.  fight: drums and a walking bass.  boss: all of it, and faster
    const c = ROOTS[Math.floor(count / 2) % 8], half = count++ % 2, S = STEP / 2, low = to.low, soft = to.soft, open = to.open, drum = (at, f, v) => { tone(low, at, f, .26, v, { slide: f * .45, attack: .004 }); puff(low, at, 300, .07, v * .4, { attack: .002 }); };
    if (!half) for (const m of c.slice(1)) for (const d of [-6, 6]) tone(soft, t, hz(m - (mood === 'boss' ? 12 : 0)), STEP * 9, mood === 'calm' ? .012 : .017, { type: 'sawtooth', attack: STEP * 2.5, detune: d });
    if (mood === 'calm') { if (!half) tone(low, t, hz(c[0] + 12), STEP * 7, .11, { type: 'triangle', attack: .2 }); if (R() < .5) { const m = AIR[Math.floor(R() * 6)] + (theme === 2 ? -12 : 0); tone(open, t + STEP * Math.floor(R() * 4), hz(m), 2.2, .035, { attack: .01 }); } return; }
    const boss = mood === 'boss', riff = RIFF[Math.floor(count / 8) % 3]; [[0, 1], [3, .6], [6, .8]].forEach(([s, v]) => drum(t + s * S, 105, (boss ? .34 : .25) * v)); if (half) drum(t + 7 * S, 140, boss ? .22 : .12); if (boss) [1, 2, 4, 5].forEach((s) => R() < .8 && drum(t + s * S, 165, .1));
    for (let s = 0; s < 8; s += boss ? 1 : 2) { const m = c[0] + 12 + riff[(boss ? s : s / 2) % 4]; tone(low, t + s * S, hz(m), S * 1.5, .1, { type: 'sawtooth', attack: .008 }); }
    for (let s = 1; s < 8; s += 2) puff(open, t + s * S, 6500, .04, boss ? .022 : .012, { q: .8, attack: .002 });
    if (R() < (boss ? .85 : .6)) { const a = c[1 + Math.floor(R() * 3)] + 12, b = c[1 + Math.floor(R() * 3)] + 12; for (const [s, m] of [[0, a], [3, b], [6, a]]) { tone(soft, t + s * S, hz(m), .5, .06, { type: 'triangle', attack: .01 }); tone(open, t + s * S, hz(m), .35, .016, { attack: .004 }); } }
    if (boss && !half && Math.floor(count / 2) % 4 === 0) for (const m of [57, 64, 69]) tone(soft, t, hz(m), STEP * 3, .045, { type: 'sawtooth', attack: .05 });
  }
  // measured once with the ear's own curve, so that no weapon and no monster drowns the others
  const TRIM = { 'blow:shortsword': 1.03, 'blow:falchion': 0.68, 'blow:scimitar': 1.02, 'blow:longsword': 0.59, 'blow:katana': 1.03, 'blow:club': 0.93, 'blow:quarterstaff': 0.99, 'blow:mace': 0.97, 'blow:maul': 0.84, 'blow:warhammer': 0.92, 'blow:wand': 0.76, 'blow:bonewand': 0.7, 'blow:ghostwand': 0.53, 'blow:gravewand': 1.27, 'blow:book': 0.56, 'blow:tome': 0.84, 'blow:chronicle': 0.62, 'blow:grimoire': 1.35, 'skill:shortsword': 0.8, 'land:shortsword': 1.84, 'skill:falchion': 0.85, 'land:falchion': 2.15, 'skill:scimitar': 0.79, 'land:scimitar': 2.46, 'skill:longsword': 1.18, 'land:longsword': 0.91, 'skill:katana': 0.79, 'land:katana': 1.5, 'skill:club': 0.95, 'land:club': 1.4, 'skill:quarterstaff': 1.48, 'land:quarterstaff': 2.8, 'skill:mace': 1.07, 'land:mace': 1.9, 'skill:maul': 0.89, 'land:maul': 1.2, 'skill:warhammer': 0.95, 'land:warhammer': 1.4, 'skill:wand': 0.62, 'land:wand': 1, 'skill:bonewand': 1.48, 'land:bonewand': 0.9, 'skill:ghostwand': 0.92, 'land:ghostwand': 2.03, 'skill:gravewand': 1.48, 'land:gravewand': 1.82, 'skill:book': 0.74, 'land:book': 0.78, 'skill:tome': 1.34, 'land:tome': 0.96, 'skill:chronicle': 1.21, 'land:chronicle': 1.09, 'skill:grimoire': 0.64, 'land:grimoire': 1.2, 'on:blade': 2.1, 'on:heavy': 1.9, 'on:wand': 1.13, 'on:book': 0.97, 'skin:beast': 2.4, 'skin:stone': 1.04, 'skin:spirit': 1.39, 'skin:mage': 1.53, 'swipe:beast': 1.09, 'swipe:stone': 1.38, 'swipe:spirit': 1.67, 'swipe:mage': 0.72, stone: 3.12, bossin: 1.2, bossout: 1.16, won: 0.73, chest: 0.72, 'voice:rugrat': 1.3, 'voice:flashbat': 1.85, 'voice:bear': 1.05, 'voice:coldwallet': 1.76, 'voice:golem': 1.5, 'voice:validator': 2.69, 'voice:gasghost': 0.7, 'voice:paperhands': 1.18, 'voice:lostkey': 1.17, 'voice:fud': 1.49, 'voice:forkwitch': 1.07, 'voice:oracle': 0.74, 'voice:noun': 1.06, 'voice:toad': 1.3, 'voice:skull': 1.13, 'voice:blit': 1.83, 'voice:runner': 1.2, 'voice:owl': 0.91, 'voice:mfer': 1.8, 'voice:goblin': 2, 'voice:anon': 2.4, 'voice:doll': 0.93, 'voice:dart': 1.7 };
  return { FX, playCave, TRIM };
}
