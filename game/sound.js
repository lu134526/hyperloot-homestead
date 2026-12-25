// All sound is made here while the game runs: a quiet tune, the garden around it, and a small noise for everything the hero does. No audio files.
import { deepSounds } from './sound-deep.js';
const hz = (m) => 440 * 2 ** ((m - 69) / 12), R = Math.random, between = (a, b) => a + R() * (b - a), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// ---------------------------------------------------------------- the tune: C major, slow, eight steps to a bar
const STEP = 60 / 74 / 2, BAR = STEP * 8;
const CHORDS = { C: [36, 55, 59, 64, 67], Am: [33, 55, 60, 64, 67], F: [41, 57, 60, 64, 67], G: [43, 55, 59, 62, 64], Em: [40, 55, 59, 62, 67], Dm: [38, 57, 60, 64, 65], Gs: [43, 57, 60, 62, 67] };
const A = ['C', 'Am', 'F', 'G'], B = ['F', 'Em', 'Dm', 'Gs', 'C', 'Am', 'Dm', 'G'];
// melodies: [step, note, length] with the steps counted through all bars of the part
const LINES = {
  one: [[0, 76, 3], [3, 79, 1], [4, 76, 4], [8, 72, 3], [11, 74, 1], [12, 76, 4], [16, 69, 3], [19, 72, 1], [20, 74, 2], [22, 72, 2], [24, 74, 6]],
  two: [[0, 76, 2], [2, 79, 2], [4, 84, 4], [8, 83, 2], [10, 79, 2], [12, 76, 4], [17, 81, 2], [19, 79, 1], [20, 76, 3], [23, 74, 1], [24, 71, 2], [26, 74, 5]],
  far: [[0, 81, 3], [3, 79, 1], [4, 76, 4], [8, 79, 3], [11, 76, 1], [12, 74, 4], [16, 77, 2], [18, 76, 2], [20, 74, 2], [22, 72, 2], [24, 74, 6], [32, 76, 3], [35, 79, 1], [36, 84, 4], [40, 81, 4], [44, 76, 4], [48, 77, 2], [50, 76, 2], [52, 74, 4], [56, 71, 3], [59, 74, 5]],
};
const FORM = [[A, null, 'soft'], [A, 'one', 'soft'], [A, 'two', 'soft'], [B, 'far', 'full'], [A, null, 'drops'], [A, 'one', 'drops'], [B, 'far', 'soft'], [A, 'two', 'full'], [A, null, 'drops']];

export function makeSound(ctx, level = { music: .6, nature: .6, fx: .7 }, echo = 1.8) {
  const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const filter = (type, f, q, to) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n; };
  const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -10; limit.ratio.value = 6; limit.attack.value = .004; limit.release.value = .2; limit.connect(ctx.destination);
  const LOUD = { music: 1.9, nature: 4.4, fx: 2.5 }, master = gain(.85, limit), bus = {}; for (const k in LOUD) bus[k] = gain(LOUD[k] * level[k] ** 2, master); // the three are balanced against each other here
  // a small wooden room, for a bit of air around the notes
  const room = ctx.createConvolver(); { const n = Math.floor(ctx.sampleRate * echo), b = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let low = 0; for (let i = 0; i < n; i++) { const k = i / n; low += ((R() * 2 - 1) - low) * (.5 - .42 * k); d[i] = low * (1 - k) ** 3; } } room.buffer = b; }
  const wet = { music: gain(.55, room), fx: gain(.22, room) }; { const back = { music: 1 }; room.connect(gain(back.music, master)); }
  bus.music.connect(wet.music); bus.fx.connect(wet.fx);
  const hiss = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate); { const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1; }

  // one note: sine or other wave, with a soft start and a fading end; `slide` is the pitch it ends on
  function tone(to, t, f, len, vol, { type = 'sine', slide = f, attack = .006, glide = len, detune = 0 } = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.detune.value = detune; o.frequency.setValueAtTime(f, t); if (slide !== f) o.frequency.exponentialRampToValueAtTime(slide, t + glide);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.setTargetAtTime(0, t + attack, Math.max(.01, (len - attack) / 4.5)); o.connect(g).connect(to); o.start(t); o.stop(t + len + .1); return o;
  }
  // a breath of noise through a filter that moves from f to slide
  function puff(to, t, f, len, vol, { slide = f, q = 1, type = 'bandpass', attack = .01 } = {}) {
    const s = ctx.createBufferSource(), n = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = hiss; s.loop = true; n.type = type; n.Q.value = q; n.frequency.setValueAtTime(f, t); if (slide !== f) n.frequency.exponentialRampToValueAtTime(slide, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.setTargetAtTime(0, t + attack, Math.max(.008, (len - attack) / 4)); s.connect(n).connect(g).connect(to); s.start(t, R() * 2.5); s.stop(t + len + .1);
  }

  // ---- instruments. Two places, each with its own tune: the island, and the dungeon under it
  const isle = gain(1, bus.music), cave = gain(0, bus.music), hall = gain(0, room); bus.nature.connect(hall);
  const warm = filter('lowpass', 1900, .3, isle), deep = filter('lowpass', 420, .3, isle), haze = filter('lowpass', 620, .4, isle);
  const keys = (t, m, len, v) => { const f = hz(m); tone(warm, t, f, len, v, { attack: .012 }); tone(warm, t, f * 2, len * .5, v * .22, { attack: .008 }); tone(warm, t, f, len, v * .5, { type: 'triangle', attack: .015, detune: 5 }); };
  const chime = (t, m, len, v) => { const f = hz(m); tone(isle, t, f, len, v, { attack: .004 }); tone(isle, t, f * 3.01, len * .28, v * .16, { attack: .002 }); tone(isle, t, f * 2, len * .5, v * .14, { attack: .003 }); };
  const bass = (t, m, len, v) => { tone(deep, t, hz(m), len, v, { type: 'triangle', attack: .03 }); };
  function pad(t, notes, len, v) { for (const m of notes) for (const d of [-7, 7]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = d; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + len * .4); g.gain.linearRampToValueAtTime(0, t + len * 1.25); o.connect(g).connect(haze); o.start(t); o.stop(t + len * 1.3); } }

  // ---- one bar of music at time t
  let part = 0, bar = 0;
  function playBar(t) {
    const [chords, line, dress] = FORM[part], notes = CHORDS[chords[bar]], late = () => R() * .018;
    bass(t + late(), notes[0] + (notes[0] < 36 ? 12 : 0), BAR * .7, .17); if (dress === 'full') bass(t + STEP * 5 + late(), notes[0] + (notes[0] < 36 ? 12 : 0) + 7, STEP * 3, .08);
    if (dress === 'drops') [1, 2, 3, 4, 3, 2, 4, 3].forEach((n, i) => { if (i === 0 || R() < .86) keys(t + i * STEP + late(), notes[n], 1.5, .05 + (i % 4 ? 0 : .014)); });
    else { notes.slice(1).forEach((m, i) => keys(t + i * .028 + late(), m, 3, .05)); if (R() < .75) notes.slice(2).forEach((m, i) => keys(t + STEP * 5 + i * .02 + late(), m, 1.6, .028)); }
    if (dress !== 'drops') pad(t, notes.slice(1, 4), BAR, dress === 'full' ? .013 : .008);
    if (line) for (const [s, m, len] of LINES[line]) if (s >= bar * 8 && s < bar * 8 + 8 && (s % 8 === 0 || R() < .93)) chime(t + (s - bar * 8) * STEP + (s % 2 ? STEP * .12 : 0) + late(), m, .7 + len * STEP * 1.1, .085 + (s % 8 ? 0 : .015));
    if (!line && R() < .45) { const five = [79, 81, 84, 86, 88], s = 2 + Math.floor(R() * 4); chime(t + s * STEP, five[Math.floor(R() * 5)], 2, .035); chime(t + (s + 1) * STEP, five[Math.floor(R() * 5)], 2, .025); }
    if (++bar >= chords.length) { bar = 0; part = (part + 1) % FORM.length; }
  }

  // ---- the garden: wind in the leaves, water, birds; indoors all of it is muffled and the fire crackles
  const wall = filter('lowpass', 9000, .2, bus.nature), loop = (to, f, q, type) => { const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; const g = gain(0, to); s.connect(filter(type, f, q, g)); s.start(0, R() * 2); return g; };
  const wind = loop(wall, 480, .5, 'lowpass'), brook = loop(wall, 1100, .7, 'bandpass'), fire = loop(bus.nature, 240, .5, 'lowpass'), shower = loop(wall, 1700, .3, 'bandpass'), patter = loop(wall, 520, .4, 'lowpass'); wind.gain.value = .05;
  { const o = ctx.createOscillator(); o.frequency.value = .09; o.connect(gain(.022, wind.gain)); o.start(); }
  const pan = (to, p) => { const n = ctx.createStereoPanner(); n.pan.value = clamp(p, -1, 1); n.connect(to); return n; };
  function bird(t) {
    const to = pan(wall, between(-.8, .8)), f = between(2300, 3600), v = between(.014, .032), kind = Math.floor(R() * 3), n = kind === 1 ? 5 : 2 + Math.floor(R() * 3);
    for (let i = 0; i < n; i++) { const at = t + i * (kind === 1 ? .085 : .17) + R() * .015, k = f * (kind === 2 ? 1 - i * .07 : 1 + (i % 2) * .12); tone(to, at, k, kind === 1 ? .07 : .14, v, { slide: k * (kind === 0 ? 1.28 : kind === 1 ? .82 : 1.12), attack: .015 }); }
  }
  const drip = (t, v = .03) => { const f = between(500, 1100); tone(pan(wall, between(.1, .6)), t, f, .09, v, { slide: f * 1.7 }); };
  const crackle = (t) => { for (let i = 0; i < 1 + R() * 3; i++) puff(bus.nature, t + R() * .25, between(1500, 4200), .025, between(.05, .16), { q: 2.5, attack: .001 }); };
  const cluck = (to, t, v, n = 2) => { for (let i = 0; i < n; i++) { const f = between(520, 640); tone(to, t + i * .15, f, .08, v, { type: 'triangle', slide: f * .68, attack: .008 }); puff(to, t + i * .15, 1500, .05, v * .35, { q: 3 }); } };
  const cricket = (t, near) => { const to = pan(wall, between(-.8, .8)), f = between(3900, 4500), n = 3 + Math.floor(R() * 3); for (let i = 0; i < n; i++) tone(to, t + i * .062, f, .045, .011 * near, { attack: .012 }); };
  let soak = 0, last = ctx.currentTime, nextCricket = 0, nextBar = 0, nextHalf = 0, nextEcho = 0, nextBird = 0, nextDrip = 0, nextSpark = 0;
  const down = { low: filter('lowpass', 480, .4, cave), soft: filter('lowpass', 900, .4, cave), open: gain(1, cave) }, rumble = loop(bus.nature, 120, .6, 'lowpass');
  function under({ mood, theme }, now, ahead) { // the dungeon: its tune, the hum of the rock, and now and then a sound from somewhere
    if (nextHalf < now) nextHalf = now + .08; while (nextHalf < now + (ahead > 2 ? ahead : .5)) { playCave(down, nextHalf, STEP, mood, theme); nextHalf += STEP * 4; }
    if (now > nextEcho) { const to = pan(bus.nature, between(-.8, .8)), t = now + .03; if (nextEcho) { if (theme === 1 || R() < .4) for (let i = 0; i < 1 + R() * 3; i++) { const f = between(500, 1200); tone(to, t + i * .16, f, .09, .05, { slide: f * 1.7 }); } else if (theme % 3 === 0) { const f = hz([93, 96, 100, 103][Math.floor(R() * 4)]); tone(to, t, f, 1.6, .012); tone(to, t, f * 2.76, .5, .004); } else { crackle(t); tone(to, t, 52, 1.6, .14, { slide: 40, attack: .6 }); } } nextEcho = now + between(1.4, 5); }
  }
  function around({ water = 0, inside = false, hens = 0, rain = 0, snow = 0, night = 0, camp = 0, ahead = 1.6, dungeon = null }, now = ctx.currentTime) { // called every frame
    const b = !!dungeon; isle.gain.setTargetAtTime(b ? 0 : 1, now, b ? .25 : .6); cave.gain.setTargetAtTime(b ? 1 : 0, now, b ? .5 : .25); hall.gain.setTargetAtTime(b ? .3 : 0, now, .4); wet.fx.gain.setTargetAtTime(b ? .42 : .22, now, .4); rumble.gain.setTargetAtTime(b ? dungeon.theme === 2 ? .3 : .2 : 0, now, .6);
    if (b) under(dungeon, now, ahead); else { if (nextBar < now) nextBar = now + .15; while (nextBar < now + ahead) { playBar(nextBar); nextBar += BAR; } }
    wall.frequency.setTargetAtTime(inside ? 700 : 9000, now, .4); brook.gain.setTargetAtTime(water * .055, now, .5); fire.gain.setTargetAtTime(inside ? .12 : camp * .1, now, .5);
    if (now > nextBird) { if (nextBird && !b && night < .5 && rain < .2) bird(now + .05); nextBird = now + between(3.5, 11) * (snow > .2 ? 2.5 : 1); }
    soak = clamp(soak + (now - last) * (rain > .05 ? 1 / 60 : -1 / 120), 0, 1); last = now; const wet2 = rain * (1 - .6 * soak); // only a murmur, for people who work with the game open, and within a minute it is quieter still
    shower.gain.setTargetAtTime(wet2 * .006, now, .8); patter.gain.setTargetAtTime(wet2 * (inside ? .02 : .014), now, .8); wind.gain.setTargetAtTime(b ? .02 : snow > .2 ? .03 : .05 - .03 * Math.min(1, rain), now, 1);
    if (now > nextCricket) { if (nextCricket && night > .5 && rain < .2 && snow < .2) cricket(now + .03, between(.5, 1)); nextCricket = now + between(.7, 2.6); }
    if (now > nextDrip) { if (water > .15) drip(now + .02, .035 * water); nextDrip = now + between(.12, .9); }
    if (now > nextSpark) { if (inside || camp > .3) crackle(now + .02); nextSpark = now + between(.15, 1.1); }
    if (hens && R() < .0012) cluck(pan(wall, hens.pan), now + .02, .05 * hens.near, 1 + Math.floor(R() * 3));
  }

  // ---------------------------------------------------------------- what the hero does. p: left (-1) to right (1), v: how near
  const FX = {
    step: (o, t, floor) => { if (floor === 'wood') { tone(o, t, between(120, 150), .07, .2, { slide: 80 }); puff(o, t, 700, .04, .08); } else puff(o, t, between(1500, 2300), .09, .13, { slide: 900, q: .8, attack: .015 }); },
    cast: (o, t) => { puff(o, t, 500, .45, .12, { slide: 3200, q: 1.4, attack: .2 }); [72, 76, 79, 84].forEach((m, i) => tone(o, t + .05 + i * .055, hz(m), .5, .05)); },
    cut: (o, t, n = 30) => { for (let i = 0; i < 4; i++) puff(o, t + i * .045 + R() * .02, between(2600, 5200), .11, .07 + Math.min(n, 90) * .0009, { slide: 1500, q: .7, attack: .006 }); tone(o, t, 190, .16, .1, { slide: 90 }); },
    throw: (o, t) => { puff(o, t + .1, 700, .3, .16, { slide: 2400, q: 1.6, attack: .13 }); for (let i = 0; i < 7; i++) puff(o, t + .3 + i * .045, 3400, .015, .05, { q: 5, attack: .001 }); },
    plop: (o, t) => { tone(o, t, 340, .13, .2, { slide: 820 }); puff(o, t, 1300, .14, .06); },
    bite: (o, t) => { tone(o, t, 420, .1, .16, { slide: 900 }); [84, 88].forEach((m, i) => tone(o, t + .08 + i * .09, hz(m), .3, .09)); },
    splash: (o, t) => { puff(o, t, 900, .5, .24, { slide: 2600, q: .5, attack: .02 }); for (let i = 0; i < 6; i++) { const f = between(600, 1300); tone(o, t + .1 + R() * .4, f, .07, .07, { slide: f * 1.6 }); } },
    fish: (o, t) => [72, 76, 79, 84].forEach((m, i) => { tone(o, t + i * .085, hz(m), .55, .11); tone(o, t + i * .085, hz(m) * 2, .3, .03); }),
    pick: (o, t) => { puff(o, t, 2200, .07, .1, { slide: 900 }); tone(o, t + .03, 280, .1, .2, { slide: 620 }); tone(o, t + .1, hz(76 + [0, 3, 5][Math.floor(R() * 3)]), .3, .07); },
    water: (o, t) => { puff(o, t, 3600, .9, .09, { slide: 2400, q: .5, attack: .12 }); for (let i = 0; i < 12; i++) { const f = between(900, 2100); tone(o, t + .1 + R() * .8, f, .05, .035, { slide: f * 1.4 }); } },
    zap: (o, t) => { for (let i = 0; i < 9; i++) tone(o, t + i * .05, hz([72, 76, 79, 83, 84, 88, 91, 95, 96][i]), .4, .05); tone(o, t, 260, .5, .05, { type: 'triangle', slide: 1100 }); },
    float: (o, t) => { const v = tone(o, t, 330, 1.9, .07, { slide: 520, attack: .3 }), w = ctx.createOscillator(); w.frequency.value = 7; w.connect(gain(22, v.frequency)); w.start(t); w.stop(t + 2); cluck(o, t + .15, .11, 3); cluck(o, t + 1.1, .08, 2); },
    land: (o, t) => { tone(o, t, 170, .2, .3, { slide: 62 }); puff(o, t, 500, .14, .16, { type: 'lowpass' }); cluck(o, t + .12, .15, 3); const f = 400; tone(o, t + .16, f, .1, .24, { slide: 1150 }); tone(o, t + .28, hz(88), .4, .07); },
    egg: (o, t) => { tone(o, t, 620, .07, .14, { slide: 480 }); [79, 84, 88].forEach((m, i) => tone(o, t + .05 + i * .07, hz(m), .4, .08)); },
    buzz: (o, t) => { for (let i = 0; i < 4; i++) { const f = between(190, 240); tone(o, t + i * .22, f, .26, .022, { slide: f * between(.9, 1.15) }); } },
    spark: (o, t) => { const f = between(900, 1200); tone(o, t, f, .18, .05, { slide: f * 1.8 }); tone(o, t + .05, f * 1.5, .2, .03, { slide: f * 2.4 }); puff(o, t, 3200, .08, .05, { q: 2, attack: .004 }); },
    clink: (o, t) => { const f = between(1150, 1400); tone(o, t, f, .22, .07); tone(o, t, f * 2.42, .12, .035); puff(o, t, 2600, .05, .09, { q: 2, attack: .002 }); },
    creak: (o, t, up) => { const f = up ? 330 : 270; tone(o, t, f, .28, .014, { type: 'sawtooth', slide: f * 1.22, attack: .08 }); },
    sleep: (o, t) => { puff(o, t, 420, 1.1, .1, { slide: 700, q: 1.2, attack: .5 }); },
    coins: (o, t, n = 1) => { for (let i = 0; i < clamp(1 + Math.round(Math.log2(n + 1)), 2, 7); i++) { const f = hz(88 + (i % 3) * 3) * between(.99, 1.01), at = t + i * .06; tone(o, at, f, .3, .07, { attack: .002 }); tone(o, at, f * 2.42, .12, .03, { attack: .001 }); } },
    better: (o, t) => { [60, 64, 67, 72, 76, 79, 84].forEach((m, i) => tone(o, t + i * .07, hz(m), .7, .085)); puff(o, t + .3, 3000, .7, .03, { slide: 7000, q: 1, attack: .3 }); },
    dress: (o, t) => { puff(o, t, 900, .2, .13, { slide: 2600, q: .6, attack: .05 }); puff(o, t + .13, 1800, .16, .08, { slide: 700, q: .6, attack: .03 }); [79, 83, 86, 91].forEach((m, i) => tone(o, t + .12 + i * .05, hz(m), .4, .035)); },
    tired: (o, t) => { tone(o, t, 330, .22, .09, { type: 'triangle', slide: 262 }); tone(o, t + .2, 262, .35, .09, { type: 'triangle', slide: 196 }); },
    rare: (o, t) => { [72, 76, 79, 84, 88, 91].forEach((m, i) => { tone(o, t + i * .09, hz(m), .9, .1); tone(o, t + i * .09, hz(m) * 2, .5, .03); }); [84, 88, 91, 96].forEach((m) => tone(o, t + .62, hz(m), 1.5, .05)); puff(o, t + .5, 4000, 1, .03, { slide: 8000, attack: .4 }); },
    meow: (o, t) => { const f = between(560, 660), to = filter('bandpass', 1300, .8, o); tone(to, t, f, .2, .22, { type: 'sawtooth', slide: f * 1.5, attack: .05 }); tone(to, t + .16, f * 1.5, .4, .24, { type: 'sawtooth', slide: f * .85, attack: .04 }); },
    purr: (o, t) => { const to = filter('lowpass', 380, .6, o); for (let i = 0; i < 2; i++) tone(to, t + i * .75, i ? 25 : 28, .85, .3, { type: 'sawtooth', attack: .2 }); },
    talk: (o, t, n = 4) => { for (let i = 0; i < clamp(Math.round(n / 4), 2, 6); i++) { const f = between(300, 420); tone(o, t + i * .085, f, .07, .07, { type: 'triangle', slide: f * between(.85, 1.2), attack: .01 }); } },
    chirp: (o, t) => { const f = between(2300, 2900); for (let i = 0; i < 4; i++) tone(o, t + i * .11, f * (1 + (i % 2) * .16), .09, .06, { slide: f * 1.3, attack: .012 }); },
    sizzle: (o, t) => { puff(o, t, 5200, 1.1, .05, { slide: 3800, q: .6, attack: .12 }); for (let i = 0; i < 7; i++) puff(o, t + R() * .9, between(2600, 4200), .025, .06, { q: 4, attack: .002 }); },
    boil: (o, t) => { for (let i = 0; i < 9; i++) { const f = between(260, 520); tone(o, t + R() * .9, f, .07, .05, { slide: f * 1.7 }); } },
    munch: (o, t) => { for (let i = 0; i < 2; i++) puff(o, t + i * .11, between(1500, 2300), .05, .1, { q: 1.6, attack: .004 }); },
    squeak: (o, t) => { [0, .13].forEach((d, i) => tone(o, t + d, 1500 + i * 260, .11, .07, { slide: 2300 + i * 200, attack: .01 })); },
    beat: (o, t, n = 0) => { tone(o, t, n % 2 ? 210 : 130, .1, .1, { slide: n % 2 ? 150 : 70 }); tone(o, t, hz([60, 67, 72, 67, 64, 67, 76, 72][n % 8]), .22, .05, { type: 'triangle' }); },
    hit: (o, t) => { puff(o, t, 1500, .09, .16, { slide: 500, q: .8, attack: .002 }); tone(o, t, 210, .11, .16, { slide: 90, attack: .002 }); },
    dull: (o, t) => { puff(o, t, 700, .07, .09, { slide: 350, q: .8, attack: .002 }); tone(o, t, 150, .08, .08, { slide: 100, attack: .002 }); },
    swish: (o, t) => { puff(o, t, 900, .16, .06, { slide: 2600, q: 1.2, attack: .05 }); },
    bolt: (o, t) => { const f = between(620, 760); tone(o, t, f, .2, .045, { type: 'triangle', slide: f * 1.9 }); },
    poof: (o, t) => { puff(o, t, 900, .3, .14, { slide: 300, q: .6, attack: .01 }); [67, 74].forEach((m, i) => tone(o, t + .04 + i * .07, hz(m), .3, .05)); },
    ouch: (o, t) => { tone(o, t, 300, .13, .11, { type: 'triangle', slide: 190 }); puff(o, t, 600, .07, .09, { attack: .003 }); },
    thud: (o, t) => { tone(o, t, 110, .3, .26, { slide: 46, attack: .004 }); puff(o, t, 300, .25, .14, { type: 'lowpass' }); },
    jump: (o, t) => { tone(o, t, 220, .22, .1, { slide: 560, attack: .02 }); },
    roar: (o, t) => { const to = filter('lowpass', 620, .8, o); tone(to, t, 120, .9, .28, { type: 'sawtooth', slide: 62, attack: .12 }); tone(to, t + .05, 127, .8, .2, { type: 'sawtooth', slide: 58, attack: .12 }); },
    gate: (o, t) => { puff(o, t, 260, .8, .2, { type: 'lowpass', slide: 160, attack: .08 }); tone(o, t, 74, .7, .12, { slide: 58, attack: .06 }); },
    page: (o, t) => { puff(o, t, 1800, .18, .1, { slide: 3600, q: .7, attack: .05 }); },
    click: (o, t) => { tone(o, t, 900, .04, .07, { slide: 620, attack: .002 }); },
  };
  const { FX: DEEP, playCave, TRIM } = deepSounds({ ctx, tone, puff, filter, gain, hz, between, clamp, R }); Object.assign(FX, DEEP);
  const before = {};
  function fx(name, { p = 0, v = 1, x, at = ctx.currentTime + .005 } = {}) { if (v < .03 || at - (before[name] ?? -9) < .035) return; before[name] = at; const g = gain(v * (TRIM[name] || 1), bus.fx); FX[name](pan(g, p), at, x); }
  return { fx, around, playBar, BAR, playCave: (t, mood, theme) => playCave(down, t, STEP, mood, theme), HALF: STEP * 4, names: Object.keys(FX), set(l) { for (const k in bus) if (k in l) bus[k].gain.setTargetAtTime(LOUD[k] * l[k] ** 2, ctx.currentTime, .05); } };
}

// ---------------------------------------------------------------- for the game: starts at the first click or key (browsers insist), is silent in a hidden tab
const level = { music: .6, nature: .6, fx: .7, on: true, behind: true }; // behind: music and nature go on while another tab or window is in front
 try { Object.assign(level, JSON.parse(localStorage.getItem('hl-sound')) || {}); } catch {}
let ctx = null, S = null; const real = () => (level.on ? { music: level.music, nature: level.nature, fx: level.fx } : { music: 0, nature: 0, fx: 0 }), awake = () => S && ctx.state === 'running' && (!document.hidden || level.behind);
const wake = () => { if (document.hidden || !level.on) return; if (!ctx) { try { ctx = new AudioContext({ latencyHint: 'interactive' }); S = makeSound(ctx, real()); } catch { return; } } if (ctx.state !== 'running') ctx.resume().catch(() => {}); };
for (const e of ['pointerdown', 'pointerup', 'keydown']) addEventListener(e, wake, true);
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (!level.behind) ctx?.suspend(); } else if (ctx) wake(); });
export const sound = {
  level, fx(name, o) { if (awake() && level.on && !document.hidden) S.fx(name, o); }, around(s) { if (awake() && level.on) S.around(s); },
  set(l) { Object.assign(level, l); try { localStorage.setItem('hl-sound', JSON.stringify(level)); } catch {} if (level.on) wake(); S?.set(real()); },
  hush() { level.on = false; ctx?.close(); ctx = S = null; }, // for good: this page is not the one that is played any more
  get state() { return ctx ? ctx.state : 'waiting'; },
};
