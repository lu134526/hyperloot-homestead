// A boss who comes up from the dungeon for a visit. Off duty nobody fights: they stroll, dance, scare the hens a little, and go home again.
// The skull is at home here: he looks for the hero, plays tag, and helps in the garden once they are friends. When somebody comes and what it brings is decided in main.js.
import * as THREE from 'three/webgpu';
import { S, clamp, lerp } from './layout.js';
import { makeMonster } from './monsters.js';
import { turn } from './critters.js';
import { WAYS } from './stairs.js';

const PI = Math.PI, R = Math.random, between = (a, b) => a + R() * (b - a), HOME = WAYS.cave.at, WALK = .85, RUN = 1.9;
export const TALL = { guest: 1.2, skull: 1.3 }; // how high they stand up here; down there they are giants
export const LINES = { // what they say on their day off
  noun: ['New day, new head.', 'Do these glasses suit me?'], toad: ['Croak. Nice pond.', 'A fine day for flies.'], blit: ['Beep. Hello, garden.', 'So many colours up here.'], runner: ['Zoom!', 'Just passing thr\u2014 through.'],
  owl: ['Hoo\u2026 is it bedtime?', 'So bright out here.'], mfer: ['typing\u2026', 'Any wifi up here?'], goblin: ['Got snacks?', 'Grass! Crunchy.'], anon: ['You never saw me.', 'Shh.'],
  doll: ['May I have this dance?', 'Who wound me up?'], dart: ['Ribbit. I mean, roar.', 'Do not lick me.'], wyrm: ['Warm enough for you?', 'I only breathe a little fire.'],
  skull: ['N0 f1ght1ng t0d4y. Pr0m1s3.', 'L00k, n0 l3gs!', 'N1c3 g4rd3n. 1337 / 10.', 'T0uch1ng gr4ss = 3l1t3.', '1 c4m3 f0r th3 h3ns.', '9m w021d! 9m h3n5!', 'w111 17 83 f233? Y0u2 g4rd3n 15.', 'Y0u 423 n0w 234dy, 4n0n.', '4r7 l1v35 0nch41n. 1 l1v3 h3r3.'],
};
export const CLOSE = { // what they only say to a friend
  noun: ['I saved this head for you.', 'You get me. All of me.'], toad: ['My lily pad is your lily pad.', 'I hopped all the way for you.'], blit: ['You are my fifth colour.', 'Beep. That means friend.'], runner: ['I slowed down. For you.', 'Race you to the pond!'],
  owl: ['I stay awake for you.', 'Wise birds pick good friends.'], mfer: ['afk. With you.', 'You are in my top 1 friends.'], goblin: ['I share snack. Only with you.', 'You smell nice. Like grass.'], anon: ['You may know my name. It is Anon.', 'I trust you. Tell no one.'],
  doll: ['You wind me up. Nicely.', 'One more dance, dear friend?'], dart: ['You may pet the king.', 'For you, zero poison.'], wyrm: ['I toast your bread if you like.', 'You are worth more than gold.'],
  skull: ['Y0u 4r3 my b3st h00m4n.', 'Fr13nds > l00t.', '1 t0ld th3 wh0l3 dung30n 4b0ut y0u.', 'My h0m3 1s y0ur h0m3. 1t 1s d4rk.'],
};
export const GIFT = { noun: ['eggs', 5], toad: ['fish', 4], blit: ['grass', 60], runner: ['veg', 20], owl: ['fish', 4], mfer: ['comb', 3], goblin: ['grass', 60], anon: ['comb', 3], doll: ['eggs', 5], dart: ['fish', 4], wyrm: ['veg', 20], skull: ['eggs', 5] }; // what each of them likes, and how much of it
export const THANKS = { noun: 'For me? All my heads thank you!', toad: 'Croak! My favourite!', blit: 'Beep beep! Yum.', runner: 'Whoa. Best stop today!', owl: 'Hoo! How thoughtful.', mfer: 'ok that is actually nice', goblin: 'Mine? MINE! Thank you.', anon: 'I was never this happy.', doll: 'Oh! How lovely.', dart: 'A gift fit for a king!', wyrm: 'Into my hoard it goes!', skull: 'F0r m3?! Th4nk y0u!' };
export const leet = (s) => s.replace(/!?\bg([mn])\b/gi, (q, c) => (c === 'm' ? '!9m' : '9n')).replace(/[aeio]/gi, (c) => ({ a: 4, e: 3, i: 1, o: 0 })[c.toLowerCase()]); // whatever he says goes through this, so that no plain word slips out
export const MOTTO = 'H4v3 y0u !9m t0d4y?'; // the skull asks everybody, all the time
export const LEET = { slow: 'T00 sl0w!', more: '0n3 m0r3!', got: 'Y0u g0t m3!', neat: '4ll n34t!', bye: '9n! S33 y0u s00n.', gift: 'F0r y0u, my fr13nd!', help: 'H3lp3d y0u!' }; // he talks in leet: numbers for some of the letters

export function makeGuest({ parent, route, free, floorAt, indoors, hens }) {
  const events = [], todo = [];
  const o = { on: false, id: '', g: null, events, hero: null, x: 0, y: 0, z: 0, a: 0, tall: 1.2, left: 0, love: 0, tags: 0, met: false, leaving: false, held: 0, look: .42, lawn: null }; // lawn(): a patch of tall grass;  held: seconds he stays with the hero;  look: where the camera is, dancers face it
  let step = null, ph = 0, size = 0, k0 = 1, act = '', hop = 0, spin = 0, last = '', out = false;

  const inside = (x, z) => Math.abs(x) < S - .7 && Math.abs(z) < S - .7 && free(x, z) && !indoors(x, z);
  const seen = (x, z) => { const a = Math.sin(o.look), b = Math.cos(o.look); for (let d = .4; d < 3; d += .4) for (const w of [-.45, .45]) { const p = x + a * d + b * w, q = z + b * d - a * w; if (Math.abs(p) < S - .5 && Math.abs(q) < S - .5 && (indoors(p, q) || !free(p, q))) return false; } return true; }; // nothing stands between him and the camera
  const spot = (far = 1.5) => { for (let i = 0; i < 40; i++) { const x = between(-S + .9, S - .9), z = between(-S + .9, S - .9); if (inside(x, z) && Math.hypot(x - o.x, z - o.z) > far && (i > 28 || seen(x, z))) return [x, z]; } return [1.1, .95]; };
  const beside = (h, d) => { for (let i = 0; i < 16; i++) { const a = o.look + (i % 2 ? -1 : 1) * (PI / 2 - (i >> 1) * .2), x = h.x + Math.sin(a) * d, z = h.z + Math.cos(a) * d; if (inside(x, z)) return [x, z]; } return null; };
  const near = () => o.hero && !indoors(o.hero.x, o.hero.z) && Math.abs(o.hero.x) < S - .5 && Math.abs(o.hero.z) < S - .5;
  const later = (...l) => todo.push(...l), stop = () => { todo.length = 0; step = null; act = ''; };
  const PLAYS = {
    look() { later({ go: spot() }, { act: '', t: between(3, 6) }, { say: true }); },
    hop() { later({ go: spot() }, { say: true }, { act: 'hop', t: between(2, 3.5) }); },
    dance() { later({ go: spot() }, ...(o.id === 'skull' ? [{ say: true }] : []), { act: 'dance', t: between(5, 9) }); },
    hens() { const h = hens[Math.floor(R() * hens.length)]; later({ hunt: h, t: 9 }, { act: 'hop', t: 1.6 }); },
    hero() { const p = near() && beside(o.hero, 1.05); if (!p) return PLAYS.look(); later({ go: p }, { greet: true }, { act: 'hop', t: 1.4, hero: true }, { act: 'dance', t: o.id === 'skull' ? 9 : 4, hero: true }); },
    help() { const p = o.lawn?.(o); if (!p) return PLAYS.hop(); later({ go: p }, { act: 'spin', t: 2.4 }, { mow: true }, { act: 'hop', t: 1 }); }, // friends lend a hand
  };
  function play() {
    const skull = o.id === 'skull', l = (skull ? ['hero', 'hens', 'hens', 'dance', 'hop', ...(o.love >= 3 ? ['help', 'help', 'help'] : [])] : ['look', 'look', 'hop', 'dance', 'hens', 'hero', ...(o.love >= 3 ? ['hero', 'help', 'help'] : [])]).filter((k) => k !== last); last = l[Math.floor(R() * l.length)]; PLAYS[last]();
  }
  function gone() { o.on = false; parent.remove(o.g); o.g.traverse((m) => m.isMesh && m.geometry.dispose()); o.g = null; stop(); events.push('gone'); } // the materials are shared with the island

  Object.assign(o, {
    come(id, love = 0) {
      if (o.on) return; const m = makeMonster(id), box = new THREE.Box3().setFromObject(m), v = box.getSize(new THREE.Vector3()), tall = id === 'skull' ? TALL.skull : TALL.guest;
      k0 = Math.min(tall / box.max.y, 1.7 / Math.max(v.x, v.z)); o.tall = box.max.y * k0; m.traverse((q) => { if (q.isMesh) q.castShadow = q.receiveShadow = true; });
      stop(); Object.assign(o, { on: true, id, g: m, x: HOME[0], z: HOME[1], a: -PI / 2, love, tags: 0, met: false, leaving: false, held: 0, left: id === 'skull' ? 190 + love * 15 : between(110, 150) }); o.y = floorAt(o.x, o.z); size = 0; out = false; last = 'hero'; parent.add(m); o.hat?.(m); o.gift = false;
      later({ act: 'hop', t: 1.2 }, { go: [-S + .95, -4.4] }, { up: true }); PLAYS.hero();
    },
    leave() { if (!o.on || o.leaving) return; stop(); o.leaving = true; later({ bye: true }, { act: 'hop', t: 1.2 }, { go: HOME }, { end: true }); },
    outside: () => o.on && out && !o.leaving, running: () => step?.v === RUN || todo.some((n) => n.v === RUN),
    dodge() { // tag: off he goes, a few steps further
      o.tags++; stop(); let best = null, top = -9; for (let i = 0; i < 24; i++) { const a = R() * 6.28, d = between(1.8, 3), x = o.x + Math.sin(a) * d, z = o.z + Math.cos(a) * d; if (!inside(x, z)) continue; const q = Math.hypot(x - o.hero.x, z - o.hero.z) - (seen(x, z) ? 0 : 6); if (q > top) { top = q; best = [x, z]; } }
      later({ act: 'hop', t: .35 }); if (best) later({ go: best, v: RUN }); later({ act: 'hop', t: 20, hero: true });
    },
    stay(t, how = '') { stop(); o.held = t; act = how; }, // stands still, looks at the hero
    wait() { stop(); later({ act: '', t: 12, hero: true }); }, // the hero is on his way
    update(time, dt, age) {
      if (!o.on) return; const g = o.g; g.visible = age > 2.2; o.left -= dt; if (o.left <= 0 && !o.leaving && o.held <= 0) o.leave();
      let v = 0, face = null; const hero = () => Math.atan2(o.hero.x - o.x, o.hero.z - o.z);
      if (o.held > 0) { face = hero(); if ((o.held -= dt) <= 0) act = ''; }
      else {
        if (!step) {
          const n = todo.shift(); act = '';
          if (!n) play(); else if (n.go) step = { ...n, way: route(o.x, o.z, ...n.go) }; else if (n.hunt) step = { ...n, way: [], re: 0 }; else if (n.act !== undefined) { step = n; act = n.act; }
          else if (n.up) { out = true; events.push('up'); } else if (n.greet) events.push('greet'); else if (n.say) events.push('say'); else if (n.mow) events.push('mow'); else if (n.bye) events.push('bye'); else if (n.end) { step = { end: true }; }
        }
        if (step?.way) {
          const s = step, t = s.hunt; if (t) { s.t -= dt; if ((s.re -= dt) <= 0) { s.re = .5; s.way = route(o.x, o.z, t.x, t.z); } }
          v = s.v || (t ? 1.35 : WALK); let go = v * dt; while (go > 0 && s.way.length) { const [x, z] = s.way[0], d = Math.hypot(x - o.x, z - o.z); if (d > .02) face = Math.atan2(x - o.x, z - o.z); if (d <= go) { o.x = x; o.z = z; go -= d; s.way.shift(); } else { o.x += (x - o.x) / d * go; o.z += (z - o.z) / d * go; go = 0; } }
          if (t) { if (s.t <= 0 || indoors(t.x, t.z)) step = null; else if (Math.hypot(t.x - o.x, t.z - o.z) < .9 && t.air < 0 && !t.held && !(t.flee > .8)) { t.flee = 2.2; t.from = o; t.wait = .01; t.q = []; events.push('cluck'); } } else if (!s.way.length) step = null;
        } else if (step?.end) { size -= dt * 1.8; if (size <= 0) { gone(); return; } }
        else if (step) { if (step.hero && o.hero) face = hero(); if ((step.t -= dt) <= 0) step = null; }
      }
      if (act === 'dance') face = o.look;
      // ---- the body: he bounces along, whatever he has for feet
      if (!step?.end) size = Math.min(1, size + dt * 1.6); if (face !== null) o.a = turn(o.a, face, 1 - Math.exp(-dt * 9)); o.y += (floorAt(o.x, o.z) - o.y) * (1 - Math.exp(-dt * 14));
      ph += dt * (v ? 5 + v * 3.5 : act === 'dance' ? 7 : 6.5); const jump = v ? .07 : act === 'hop' ? .16 : act === 'dance' ? .05 : 0; hop += (jump - hop) * (1 - Math.exp(-dt * 10));
      const b = Math.abs(Math.sin(ph)), dance = act === 'dance' ? 1 : 0; spin = act === 'spin' ? spin + dt * 11 : lerp(spin % (PI * 2), 0, 1 - Math.exp(-dt * 8)); const k = k0 * (.001 + clamp(size) * (1 + Math.sin(clamp(size) * PI) * .25));
      g.position.set(o.x + Math.cos(o.a) * Math.sin(ph / 2) * .1 * dance, o.y + b * hop, o.z - Math.sin(o.a) * Math.sin(ph / 2) * .1 * dance); g.rotation.set(v ? .1 : 0, o.a + spin + dance * Math.sin(ph / 2) * .45, dance * Math.sin(ph) * .13); g.scale.set(k * (1 + (.5 - b) * hop * .5), k * (1 - (.5 - b) * hop * .7), k * (1 + (.5 - b) * hop * .5));
      g.userData.pose(time * (dance ? 1.6 : 1));
    },
  });
  return o;
}
