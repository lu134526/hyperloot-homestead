// The moves of the ten bosses: what each of them does besides a plain blow, in which order, and what it has to say. The rules are in fight.js, the pictures in deep.js and monsters.js.
// dur: seconds;  at: when something happens, as a share of dur;  warn: he may get out of the way shortly before;  near: only when he stands this close;  fix: from here on it no longer turns;  air: up in the air from, to
const { hypot, atan2, sin, cos, PI } = Math;
const ahead = (m, h, c) => cos(atan2(h.x - m.x, h.z - m.z) - m.a) > c;
const past = (F, m, h, more, o) => { const d = hypot(h.x - m.x, h.z - m.z) || 1; F.rush(m, h.x + (h.x - m.x) / d * more, h.z + (h.z - m.z) / d * more, o); }; // straight through him and out on the other side
const behind = (F, m, h, l) => { for (const a of [PI, 2.4, -2.4, 1.6, -1.6, .8, -.8]) { const x = h.x + sin(h.a + a) * l, z = h.z + cos(h.a + a) * l; if (F.clear(x, z, m.r + .1)) { m.x = x; m.z = z; m.a = atan2(h.x - x, h.z - z); return; } } };
const leapOn = (F, m, h, r, t, k, kind, up) => { const d = hypot(h.x - m.x, h.z - m.z) || 1, l = Math.max(0, d - .55 - m.r * .5) / d; F.zone(m, h.x, h.z, r, t, k, kind); F.rush(m, m.x + (h.x - m.x) * l, m.z + (h.z - m.z) * l, { all: t, up, end: () => F.say('quake', { m }) }); };
const around = (F, m, d, r, k) => { F.say('ring', { x: m.x, z: m.z, r, bad: true }); if (d < r + .1) F.pain(m.hit * k, m); };
const grab = (F, m, h, t, word) => { if (h.safe > 0) { F.say('dodged', { m }); return false; } h.held = t; h.stroke = 0; F.say('caught', { m, word }); return true; };
const roar = (words) => ({ dur: 1.5, at: [.35], words, run(F, m) { F.say('roar', { m }); F.shove(m, 1); } }), laugh = (words, dur = 1.6) => ({ dur, at: [], words });

export const LORDS = {
  noun: { hue: '#ffd23c',
    slam: { dur: 1.3, at: [.55], warn: true, near: 2.6, name: 'Motion passed!', words: ['All in favour? Me.', 'The vote is one to zero.'], run(F, m, d) { around(F, m, d, 2.3, 1); F.say('quake', { m }); } },
    sold: { dur: 2, at: [.12, .3, .48], name: 'Going, going, gone!', words: ['Going once, going twice...', 'Sold! To the floor.'], run(F, m, d, h, n) { F.zone(m, h.x + (n ? F.rnd() - .5 : 0) * 1.6, h.z + (n ? F.rnd() - .5 : 0) * 1.6, .75, .9, .7, 'gavel'); } },
    glasses: { dur: 1.5, at: [.5, .62, .74], fix: .34, warn: true, name: 'Square stare', run(F, m, d, h, n) { if (!n) F.say('beam', { m, a: m.a, c: '#ff5a5a' }); if (ahead(m, h, .94)) F.pain(m.hit * .36, m); } },
    laugh: laugh(['New day, new head.', 'My glasses cost more than your house.', 'I am worth one of me.']), roar: roar(['One a day. Forever!']) },
  toad: { hue: '#7cf07a',
    tongue: { dur: 1.2, at: [.45], warn: true, near: 3.4, name: 'Tongue! Weapon gone', run(F, m, d, h) { F.say('tongue', { m, c: '#ff7a90' }); if (h.safe > 0) { F.say('dodged', { m }); return; } h.lost = 2.6; F.move(h, m.x, m.z, Math.max(0, d - m.r - .5), .28); F.pain(m.hit * .5, m); } },
    bubbles: { dur: 2, at: [.2, .34, .48, .62], name: 'Swamp soup', words: ['Soup is ready.', 'Mind the green ones.'], run(F, m, d, h, n) { F.zone(m, h.x + (n % 2 ? F.rnd() - .5 : 0) * 2.4, h.z + (n % 2 ? F.rnd() - .5 : 0) * 2.4, .7, 1, .55, 'swamp'); } },
    belly: { dur: 1.7, at: [.3], name: 'Belly flop!', words: ['Cannonball!'], run(F, m, d, h) { leapOn(F, m, h, 1.15, .75, 1.05, 'land', 1.9); } },
    laugh: laugh(['Ribbit. That was wisdom.', 'Patience, small lunch.', 'I was told there would be flies.']), roar: roar(['Who touched my swamp?']) },
  blit: { hue: '#5f8cff',
    crash: { dur: 1.9, at: [.72], warn: true, near: 2.8, name: 'Fatal error', words: ['Loading... 99%...', 'Do not unplug me.'], run(F, m, d) { around(F, m, d, 2.5, 1.15); F.say('blast', { m, c: ['#3f5bff', '#ff6a5a', '#ffe88a'] }); } },
    rain: { dur: 2.1, at: [.15, .27, .39, .51, .63], name: 'Pixel rain', words: ['Big pixels. Big problems.'], run(F, m, d, h, n) { const u = .95; F.zone(m, Math.round(h.x / u + (n % 2 ? (F.rnd() - .5) * 2.4 : 0)) * u, Math.round(h.z / u + (n % 2 ? (F.rnd() - .5) * 2.4 : 0)) * u, .62, .85, .55, 'pixel'); } },
    flip: { dur: 1.5, at: [.4, .55, .7], name: 'Upside down', run(F, m) { F.fling(m, m.hit * .34); } },
    laugh: laugh(['Have you tried turning yourself off?', 'Four colours are plenty.', 'Insert another hero.']), roar: roar(['Rebooting in angry mode!']) },
  runner: { hue: '#ff4fa8',
    dash: { dur: 2.1, at: [.2, .45, .7], warn: 'all', name: 'Zero to hero', words: ['Catch me!', 'Blink and you miss me.'], run(F, m, d, h) { past(F, m, h, 1.7, { all: .26, hit: .46, r: .62, zip: true }); } },
    lap: { dur: 2.2, at: [.3, .5, .7, .9], name: 'Victory lap', words: ['One lap! Two laps!', 'Keep turning, you look great.'], tick(F, m, h, dt, k) { if (k > .92) return; m.lap ??= atan2(m.x - h.x, m.z - h.z); m.lap += dt * 6.4; const l = 1.75, lim = 3.6 - m.r, x = Math.max(-lim, Math.min(lim, h.x + sin(m.lap) * l)), z = Math.max(-lim, Math.min(lim, h.z + cos(m.lap) * l)), s = Math.min(1, dt * 14); m.a = atan2(x - m.x, z - m.z); m.x += (x - m.x) * s; m.z += (z - m.z) * s; }, run(F, m, d, h, n) { if (n < 3) F.fling(m, m.hit * .24); else { m.lap = undefined; m.a = atan2(h.x - m.x, h.z - m.z); F.say('zip', { m, x: h.x, z: h.z }); if (d < 2.3) F.pain(m.hit * .5, m); } } },
    whip: { dur: 1, at: [.5], warn: true, near: 2.3, run(F, m, d, h) { F.say('beam', { m, a: m.a, c: '#ff4fa8', l: 2.2 }); if (d < 2.5 && ahead(m, h, .7)) F.pain(m.hit * .95, m); } },
    laugh: laugh(['Too slow!', 'I lapped you. Twice.', 'Is that your running face?']), roar: roar(['Second gear!']) },
  owl: { hue: '#9ab0ff',
    gust: { dur: 1.4, at: [.4, .62], warn: true, near: 3, name: 'Night wind', run(F, m, d, h) { F.say('gust', { m }); if (d < 3.2 && ahead(m, h, .4)) { F.pain(m.hit * .42, m); if (h.safe <= 0) F.move(h, h.x * 2 - m.x, h.z * 2 - m.z, .7, .28); } } },
    dive: { dur: 2.4, at: [.36, .52], air: [.06, .55], name: 'Silent dive', words: ['Look up.'], run(F, m, d, h, n) { if (!n) { F.zone(m, h.x, h.z, 1, .75, 1.1, 'land'); m.goal = [h.x, h.z]; return; } const [x, z] = m.goal, q = hypot(x - m.x, z - m.z) || 1, l = Math.max(0, q - .6) / q; F.rush(m, m.x + (x - m.x) * l, m.z + (z - m.z) * l, { all: .34, end: () => F.say('quake', { m }) }); } },
    moon: { dur: 2, at: [.2, .34, .48, .62], name: 'Moonfall', words: ['It is past your bedtime.'], run(F, m, d, h, n) { F.zone(m, h.x + (n % 2 ? F.rnd() - .5 : 0) * 2.2, h.z + (n % 2 ? F.rnd() - .5 : 0) * 2.2, .7, .9, .6, 'moon'); } },
    stare: { dur: 1.6, at: [.35, .75], warn: true, near: 3, name: 'Look at me', run(F, m, d, h, n) { if (!n) { m.has = grab(F, m, h, .7, 'So sleepy...'); return; } if (m.has && d < 3.2) F.pain(m.hit * .6, m); } },
    laugh: laugh(['Whooo asked?', 'I can see your whole back from here.', 'Hoo hoo. No.'], 1.9), roar: roar(['You woke me. Bad idea.']) },
  mfer: { hue: '#6fd0f5',
    caps: { dur: 1.9, at: [.25, .37, .49, .61, .73], name: 'CAPS LOCK', words: ['I AM NOT SHOUTING', 'per my last message', 'typing...'], run(F, m) { F.fling(m, m.hit * .27); } },
    roll: { dur: 1.9, at: [.3, .65], warn: 'all', name: 'Chair race', words: ['wheee', 'worth getting up. almost'], run(F, m, d, h) { past(F, m, h, 1.4, { all: .45, hit: .62, r: .72 }); } },
    smoke: { dur: 1.5, at: [.5, .66], fix: .4, warn: true, near: 2.6, name: 'Smoke break', run(F, m, d, h) { F.say('flame', { m, a: m.a, c: ['#34323e', '#4c4a58'] }); if (d < 3 && ahead(m, h, .75)) F.pain(m.hit * .45, m); } },
    laugh: laugh(['not reading all that', 'k', 'brb. never mind, still here'], 1.8), roar: roar(['ok now i am slightly annoyed']) },
  goblin: { hue: '#b8c86a',
    junk: { dur: 1.8, at: [.2, .4, .6], name: 'Take my trash!', words: ['Free stuff! Catch!', 'Is good sock. Only one hole.'], run(F, m, d, h, n) { F.zone(m, h.x + (n ? F.rnd() - .5 : 0) * 1.5, h.z + (n ? F.rnd() - .5 : 0) * 1.5, .7, .85, .62, 'junk'); } },
    tantrum: { dur: 1.7, at: [.25, .5, .75], warn: true, near: 2.2, name: 'Tantrum!', words: ['MINE! MINE! MINE!'], run(F, m, d) { around(F, m, d, 1.7, .42); } },
    burp: { dur: 1.5, at: [.5, .62], fix: .42, warn: true, near: 2.6, name: 'BUUURP', run(F, m, d, h) { F.say('flame', { m, a: m.a, c: ['#3f5c14', '#66791f'] }); if (d < 3 && ahead(m, h, .75)) F.pain(m.hit * .45, m); } },
    laugh: laugh(['Heh. You smell clean. Eww.', 'Kiss the big one. The big toe!', 'Me not ugly. You blurry.'], 1.9), roar: roar(['GRAAAH! No more snacks for you!']) },
  anon: { hue: '#8ef0c0',
    vanish: { dur: 1.7, at: [.14, .5, .68], name: 'Who?', words: ['You never saw me.', 'No name. No face. No refunds.'], run(F, m, d, h, n) { if (n < 2) { F.say('blink', { m, c: ['#8ef0c0', '#2f4a4f', '#e0a83c'] }); m.gone = !n; if (n) { behind(F, m, h, 1.15); F.say('blink', { m, c: ['#8ef0c0', '#e0a83c'] }); F.react(m, false, true); } return; } if (d < 1.9) F.pain(m.hit * 1.1, m); } },
    rug: { dur: 1.5, at: [.3], name: 'Rug pull!', words: ['Nice rug you stand on.', 'Trust me.'], run(F, m, d, h) { F.zone(m, h.x, h.z, .95, .8, .75, 'rug', (q) => { q.held = .6; q.stroke = 0; }); } },
    offer: { dur: 2, at: [.2, .32, .44, .56], name: 'Free samples', words: ['Limited offer!', 'Sign here. And here.'], run(F, m, d, h, n) { F.zone(m, h.x + (n % 2 ? F.rnd() - .5 : 0) * 2.4, h.z + (n % 2 ? F.rnd() - .5 : 0) * 2.4, .68, .9, .55, 'coins'); } },
    laugh: laugh(['Source? A friend told me.', 'I am three people. Or none.', 'My lawyer is also me.']), roar: roar(['Now it is personal. Whose? No idea.']) },
  doll: { hue: '#ff8aa8',
    whirl: { dur: 2.2, at: [.18, .45, .72], warn: 'all', name: 'Pirouette', words: ['And one, and two!'], run(F, m, d, h) { past(F, m, h, 1.2, { all: .5, hit: .5, r: .8 }); } },
    fans: { dur: 1.4, at: [.35, .5, .65], name: 'Paper fans', run(F, m) { F.fling(m, m.hit * .36); } },
    waltz: { dur: 1.9, at: [.28, .8], warn: true, near: 2.4, name: 'May I have this dance?', tick(F, m, h, dt, k) { if (!m.has || k < .28 || k > .8) return; m.lap = (m.lap ?? atan2(h.x - m.x, h.z - m.z)) + dt * 5; const x = m.x + sin(m.lap) * 1.05, z = m.z + cos(m.lap) * 1.05; if (F.clear(x, z, .28)) { h.x = x; h.z = z; } h.a = atan2(m.x - h.x, m.z - h.z); m.a = h.a + PI; }, run(F, m, d, h, n) { if (!n) { m.lap = undefined; m.has = d < 2.6 && grab(F, m, h, 1.05, 'Dance!'); if (m.has) F.pain(m.hit * .15, m); return; } if (m.has) { m.has = false; h.held = 0; F.pain(m.hit * .7, m); F.move(h, h.x * 2 - m.x, h.z * 2 - m.z, 1.1, .28); } } },
    laugh: laugh(['Do not touch. I am antique.', 'You step like a wardrobe.', 'Tick. Tock. Tick.'], 1.8), roar: roar(['You CRACKED me!']) },
  dart: { hue: '#ffc23c',
    pounce: { dur: 2.2, at: [.16, .5], name: 'Royal visit', words: ['Make way!', 'Hop hop, peasant.'], run(F, m, d, h) { leapOn(F, m, h, .95, .6, .72, 'land', 1.5); } },
    spit: { dur: 1.7, at: [.3, .45, .6], name: 'Royal spit', words: ['Do not lick me.'], run(F, m, d, h, n) { F.zone(m, h.x + (n ? F.rnd() - .5 : 0) * 1.8, h.z + (n ? F.rnd() - .5 : 0) * 1.8, .7, .8, .42, 'venom', () => { for (const t of [1, 2]) F.later.push({ t, run: () => F.pain(m.hit * .1, null) }); }); } },
    decree: { dur: 1.4, at: [.55], warn: true, near: 2.5, name: 'Bow!', words: ['By order of me!'], run(F, m, d) { around(F, m, d, 2.3, .95); F.say('blast', { m, c: ['#ffc23c', '#2f6fe8'] }); } },
    laugh: laugh(['The crown is real. The frog is realer.', 'Kiss me. I dare you.', 'I rule this puddle.']), roar: roar(['Off with his boots!']) },
};
// the order, before and after half of the life is gone. 'hit' is the plain blow. A move that cannot reach him is left out
export const ORDER = {
  noun: [['hit', 'slam', 'hit', 'glasses', 'laugh', 'sold'], ['glasses', 'hit', 'sold', 'slam', 'hit']],
  toad: [['hit', 'tongue', 'hit', 'bubbles', 'laugh', 'belly'], ['belly', 'hit', 'tongue', 'bubbles', 'hit']],
  blit: [['hit', 'flip', 'hit', 'rain', 'laugh', 'crash'], ['crash', 'hit', 'rain', 'flip', 'hit']],
  runner: [['hit', 'dash', 'hit', 'whip', 'laugh', 'lap'], ['dash', 'hit', 'lap', 'whip', 'dash', 'hit']],
  owl: [['hit', 'gust', 'hit', 'moon', 'laugh', 'dive'], ['stare', 'hit', 'dive', 'gust', 'moon', 'hit']],
  mfer: [['hit', 'hit', 'caps', 'laugh', 'smoke', 'roll'], ['caps', 'hit', 'roll', 'smoke', 'hit']],
  goblin: [['hit', 'junk', 'hit', 'burp', 'laugh', 'tantrum'], ['tantrum', 'hit', 'burp', 'junk', 'hit']],
  anon: [['hit', 'vanish', 'hit', 'offer', 'laugh', 'rug'], ['vanish', 'hit', 'rug', 'offer', 'hit']],
  doll: [['hit', 'whirl', 'hit', 'fans', 'laugh', 'waltz'], ['whirl', 'hit', 'waltz', 'fans', 'hit']],
  dart: [['hit', 'pounce', 'hit', 'spit', 'laugh', 'decree'], ['pounce', 'hit', 'decree', 'spit', 'hit']],
};
export const LINES = { // when they meet him, when he is nearly beaten, when they win, and when they lose
  noun: { wake: ['Today\'s lot: one small hero.', 'Do I hear one coin? No?'], low: ['Final bid?'], won: ['Sold as seen.'], lost: ['Fine. I will be somebody else tomorrow.'] },
  toad: { wake: ['Hrrm. Visitors. Crunchy ones.', 'Wipe your feet. It is a swamp, but still.'], low: ['You look nicely marinated.'], won: ['Sit. Croak. Learn.'], lost: ['The student... is slippery.'] },
  blit: { wake: ['Press any key to lose.', 'Hello, world. Goodbye, you.'], low: ['Low battery?'], won: ['Game over. Please wait 8 hours.'], lost: ['It worked on my machine.'] },
  runner: { wake: ['Finally! Somebody to race.', 'Ready, set, too late.'], low: ['You need a breather?'], won: ['First place! You were also there.'], lost: ['I tripped. That does not count.'] },
  owl: { wake: ['Hoo goes there?', 'It is rude to wake the moon.'], low: ['Your eyes are closing.'], won: ['Good night, little mouse.'], lost: ['Fine. Five more minutes...'] },
  mfer: { wake: ['ugh. ok. one sec', 'did you just poke me'], low: ['you ok? anyway'], won: ['gg i guess'], lost: ['whatever. i was afk'] },
  goblin: { wake: ['Ooh! Shiny head!', 'You bring snack? You ARE snack!'], low: ['Heh. Soft now.'], won: ['Me win! Me take hat!'], lost: ['No fair! You washed!'] },
  anon: { wake: ['Who sent you? Do not tell me.', 'We never had this meeting.'], low: ['Your account is almost empty.'], won: ['Nobody beat you. Literally.'], lost: ['You got the wrong guy. Again.'] },
  doll: { wake: ['Oh! A partner. A clumsy one.', 'Wind me up. See what happens.'], low: ['You are out of step.'], won: ['Curtain.'], lost: ['My spring... has... stopped.'] },
  dart: { wake: ['Kneel. Lower. No, lower.', 'Who let this in without a crown?'], low: ['You turned a lovely green.'], won: ['Long live me!'], lost: ['I demand a rematch and a towel.'] },
};
