// Nibbles, who lives in the burrow under the vegetables. A thief at first, and a friend later on.
import * as THREE from 'three/webgpu';
import { U } from '../engine/shared.js';
import { S, E, BURROW_Y, BEDS, bedD, clamp, lerp } from './layout.js';
import { Builder, turn } from './critters.js';
import { HOPS } from './stairs.js';

const PI = Math.PI, R = Math.random, between = (a, b) => a + R() * (b - a);
export const BUNNY = { id: 'nibbles', name: 'Nibbles', a: '#fff4e6', rare: 'Uncommon', hint: 'Has an eye on your vegetables' };
export const TRUST = 5; // hearts it takes to become a friend
const HOME = [-1.72, BURROW_Y + 0.05, S - 0.75], RIM = [-2.22, -0.34, S + 0.13], IN = [-2.22, 5.12];

function model() {
  const g = new THREE.Group(), b = new Builder(), c = '#fff4e6';
  b.ball('flat', c, 0.24, [0, 0.2, 0], { s: [0.9, 0.85, 1.05] }); b.ball('flat', '#ffffff', 0.08, [0, 0.2, -0.26]);
  b.ball('flat', c, 0.17, [0, 0.46, 0.12]); b.box('flat', '#f59ab0', [0.05, 0.035, 0.03], [0, 0.45, 0.285]);
  for (const s of [-1, 1]) { b.box('flat', '#3a2230', [0.035, 0.055, 0.03], [s * 0.08, 0.5, 0.26]); b.ball('flat', c, 0.08, [s * 0.12, 0.05, 0.17], { s: [0.8, 0.6, 1.3] }); }
  g.add(b.build());
  const ears = [-1, 1].map((s) => { const e = new Builder(); e.box('flat', c, [0.08, 0.3, 0.05], [0, 0.14, 0]); e.box('flat', '#f7b0c0', [0.04, 0.2, 0.02], [0, 0.14, 0.03]); const m = e.build(); m.position.set(s * 0.07, 0.58, 0.08); g.add(m); return m; });
  const q = new Builder(); q.cyl('flat', '#8f4ae0', 0.155, 0.135, 0.07, [0, 0.335, 0.075], { seg: 10 }); q.box('flat', '#a86bf0', [0.09, 0.15, 0.04], [0.05, 0.26, 0.225], { r: [0.2, 0, 0.15] }); q.ball('flat', '#ffc84a', 0.03, [0, 0.33, 0.225]); const scarf = q.build(); g.add(scarf);
  const v = new Builder(); v.add(new THREE.ConeGeometry(0.05, 0.26, 6), 'flat', '#f58a3c', { p: [0, 0.38, 0.33], r: [0, 0, PI / 2] }); v.box('flat', '#6bad48', [0.1, 0.03, 0.05], [0.17, 0.38, 0.33]); const loot = v.build(); g.add(loot);
  g.userData = { ears, scarf, loot }; return g;
}

// states: home, up (climbing), raid, eat, romp, flee, tired, held, leave, down, pet
export function makeBunny({ parent, route, free, floorAt, indoors, chores }) {
  const g = model(), events = [], q = []; parent.add(g); g.position.set(...HOME); g.rotation.y = 0.25;
  const y0 = (x, z) => (bedD(x, z) < 0 ? 0.17 : floorAt(x, z));
  const o = { g, events, state: 'home', x: HOME[0], z: HOME[2], a: 0.25, wait: between(45, 90), pal: { love: 0, tame: false, stole: 0 }, hero: null, dodges: 0, dig: between(200, 360), full: 0 };
  let hop = null, speed = 0.9, plant = null, bites = 0, munch = 0, cheer = 0, tour = 0; // tour: places he still wants to see up here

  const stop = () => { q.length = 0; hop = null; };
  const over = (points) => { for (const p of points) q.push(p); };
  function walk(points) { // along the ground, in hops
    let [x, z] = q.length ? [q[q.length - 1][0], q[q.length - 1][2]] : [o.x, o.z];
    for (const [a, b] of points) { const n = Math.max(1, Math.ceil(Math.hypot(a - x, b - z) / 0.42)); for (let i = 1; i <= n; i++) { const u = lerp(x, a, i / n), w = lerp(z, b, i / n); q.push([u, y0(u, w), w]); } x = a; z = b; }
  }
  const nearest = () => { const l = chores.plants.filter((p) => p.g >= 1); return l.sort((a, b) => Math.hypot(a.x - o.x, a.z - o.z) - Math.hypot(b.x - o.x, b.z - o.z))[0]; };
  function nextPlant() {
    if (tour > 0 && (bites <= 0 || R() < 0.55)) return romp(); plant = bites > 0 ? nearest() : null; if (!plant) return tour > 0 ? romp() : leave(); o.state = 'raid'; speed = 0.9;
    const a = Math.atan2(o.x - plant.x, o.z - plant.z); walk([[plant.x + Math.sin(a) * 0.3, plant.z + Math.cos(a) * 0.3]]);
  }
  function romp() { // off to some other corner of the island, for clover and a look round
    tour--; plant = null; for (let i = 0; i < 30; i++) { const x = between(-S + 0.8, S - 0.8), z = between(-S + 0.8, S - 0.8); if (free(x, z) && !indoors(x, z) && Math.hypot(x - o.x, z - o.z) > 2) { o.state = 'romp'; speed = 1.1; o.wait = between(6, 11); walk(route(o.x, o.z, x, z)); return; } } leave();
  }
  function rise() { stop(); o.state = 'up'; speed = 0.85; o.peek = between(1.6, 3); over(HOPS); q.push(RIM); }
  function leave(fast = false) { stop(); o.state = 'leave'; speed = fast ? 1.9 : 1.0; plant = null; const direct = Math.abs(o.x + 2.9) < 2.2 && o.z > 3.2, p = direct ? [] : route(o.x, o.z, -2.22, 3.05); walk([...p, [-2.22, 3.3], IN]); }
  function sink() { o.state = 'down'; speed = 1.2; q.push([RIM[0], -0.2, RIM[2]]); over([...HOPS].reverse()); q.push(HOME); }
  function flee(h = o.hero, rest = 14) { // to somewhere open, away from the hero, or from the cat
    stop(); o.state = 'flee'; speed = 1.95; let best = null, top = -9;
    for (let i = 0; i < 24; i++) { const a = R() * 6.28, d = h === o.hero ? between(1.4, 2.8) : between(2, 3.8), x = o.x + Math.sin(a) * d, z = o.z + Math.cos(a) * d; if (!free(x, z) || indoors(x, z) || Math.abs(x) > S - 0.7 || Math.abs(z) > S - 0.7) continue; const k = Math.hypot(x - h.x, z - h.z) - d * 0.3; if (k > top) { top = k; best = [x, z]; } }
    if (best) walk(route(o.x, o.z, ...best)); if (!q.length) o.state = 'tired'; o.wait = o.rest = rest;
  }
  const calm = () => Math.max(U.rain.value, U.fall.value) < 0.25;

  Object.assign(o, {
    out: () => !['home', 'up', 'down'].includes(o.state), stealing: () => ['raid', 'eat', 'romp', 'flee', 'tired'].includes(o.state),
    scare(who) { if (!['raid', 'eat', 'romp', 'tired', 'pet'].includes(o.state)) return false; flee(who, 7); return true; },
    dodge() { if (o.pal.tame || o.dodges <= 0 || !['raid', 'eat', 'romp'].includes(o.state)) return false; o.dodges--; flee(); return true; },
    hold() { stop(); o.state = 'held'; plant = null; }, drop(x, z) { o.x = x; o.z = z; if (o.pal.tame) { o.state = 'pet'; o.wait = 3; } else leave(); },
    cheer(s = 2) { cheer = s; }, rise() { if (o.state === 'home') { bites = 1 + Math.floor(R() * 2); tour = 3 + Math.floor(R() * 2); o.dodges = R() < 0.5 ? 1 : 0; rise(); } }, leave, soon() { o.dig = Math.min(o.dig, 14); },
    update(time, dt, age) {
      g.visible = age > 2.2; const u = g.userData, tame = o.pal.tame, good = calm(), day = U.night.value < 0.75, held = o.state === 'held'; let moving = !!(hop || q.length) && !held, rear = 0;
      cheer = Math.max(0, cheer - dt); u.scarf.visible = !!tame; u.loot.visible = !tame && o.pal.stole > 0 && ['leave', 'down'].includes(o.state) && !held;
      // ---- what next?
      if (o.state === 'home') { if ((o.wait -= dt) <= 0) { if (good && (tame ? day : chores.plants.filter((p) => p.g >= 1).length >= 4)) o.rise(); else o.wait = 20; } }
      else if (o.state === 'up' && !moving) { if ((o.peek -= dt) <= 0) { q.push([IN[0], y0(...IN), IN[1]]); o.state = 'land'; } }
      else if (o.state === 'land' && !moving) { events.push('in'); if (tame) { o.state = 'pet'; o.wait = 1; } else nextPlant(); }
      else if (o.state === 'raid' && !moving) { if (!plant || plant.g < 1) nextPlant(); else { o.state = 'eat'; munch = 0; } }
      else if (o.state === 'eat') {
        rear = 0.25; munch += dt; o.a = turn(o.a, Math.atan2(plant.x - o.x, plant.z - o.z), 1 - Math.exp(-dt * 8)); if (plant.g < 1) nextPlant();
        else if (munch > 5) { chores.eat(plant); events.push({ ate: plant }); o.pal.stole = Math.min(9, (o.pal.stole || 0) + 1); bites--; nextPlant(); } else if (Math.floor(munch / 0.8) !== Math.floor((munch - dt) / 0.8)) events.push({ munch: plant });
      } else if (o.state === 'romp') { if (!good) leave(); else if (!moving) { rear = 0.2; if ((o.wait -= dt) <= 0) nextPlant(); } }
      else if (o.state === 'flee' && !moving) { o.state = 'tired'; o.wait = o.rest; }
      else if (o.state === 'tired') { if ((o.wait -= dt) <= 0) { if (tame) { o.state = 'pet'; o.wait = 2; } else if (good) nextPlant(); else leave(); } }
      else if (o.state === 'leave' && !moving) { events.push('gone'); q.push([RIM[0], -0.2, RIM[2]]); sink(); }
      else if (o.state === 'down' && !moving) { o.state = 'home'; o.wait = tame ? 40 : between(90, 210); }
      else if (o.state === 'pet') {
        if (!good || !day) { if (!moving) leave(); } else {
          const h = o.hero, far = Math.hypot(h.x - o.x, h.z - o.z), near = !indoors(h.x, h.z) && Math.abs(h.x) < S - 0.3 && Math.abs(h.z) < S - 0.3;
          if ((o.dig -= dt) <= 0 && !moving) { rear = -0.35; if (o.dig < -3) { o.dig = between(420, 720); cheer = 1.5; events.push({ dug: [o.x, o.z] }); } }
          else if (!moving && (o.wait -= dt) <= 0) {
            speed = far > 3 ? 1.35 : 0.95; o.wait = between(3, 9); const c = near && far > 1.6 ? h : o, r = near && far > 1.6 ? 1.1 : 1.3;
            for (let i = 0; i < 12; i++) { const a = R() * 6.28, d = between(0.7, r), x = c.x + Math.sin(a) * d, z = c.z + Math.cos(a) * d; if (Math.abs(x) < S - 0.7 && Math.abs(z) < S - 0.7 && free(x, z) && !indoors(x, z)) { walk(route(o.x, o.z, x, z)); break; } }
          }
        }
      }
      // ---- one hop after another
      let y = g.position.y, air = 0;
      if (!held) {
        if (!hop && q.length) { const to = q.shift(), from = [o.x, y, o.z], d = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]); hop = { from, to, t: 0, d: Math.max(0.2, d / speed), up: from[1] < -0.1 && to[1] > -0.1 || from[1] > -0.1 && to[1] < -0.1 ? 0.85 : 0.1 + d * 0.16, yaw: Math.hypot(to[0] - from[0], to[2] - from[2]) > 0.03 ? Math.atan2(to[0] - from[0], to[2] - from[2]) : o.a }; }
        if (hop) { hop.t += dt; const k = clamp(hop.t / hop.d); o.x = lerp(hop.from[0], hop.to[0], k); o.z = lerp(hop.from[2], hop.to[2], k); air = Math.sin(k * PI); y = lerp(hop.from[1], hop.to[1], k) + air * hop.up; o.a = turn(o.a, hop.yaw, 1 - Math.exp(-dt * 14)); if (k >= 1) hop = null; }
        else if (o.state === 'up' || o.state === 'home') o.a = turn(o.a, o.state === 'up' ? PI : 0.25, 1 - Math.exp(-dt * 6));
        else if (['tired', 'pet'].includes(o.state) && o.hero && Math.hypot(o.hero.x - o.x, o.hero.z - o.z) < 3 && rear >= 0) o.a = turn(o.a, Math.atan2(o.hero.x - o.x, o.hero.z - o.z), 1 - Math.exp(-dt * 3));
        if (cheer > 0 && !hop) y = y0(o.x, o.z) + Math.abs(Math.sin(time * 9)) * 0.16;
        g.position.set(o.x, y, o.z); g.rotation.set(rear < 0 ? -rear + Math.sin(time * 16) * 0.12 : rear * Math.abs(Math.sin(time * 9)) - air * 0.2, o.a, 0);
        if (!hop && cheer <= 0 && o.out()) g.position.y = y0(o.x, o.z);
      }
      const puff = o.state === 'tired' ? 9 : 2.4; g.scale.set(1, 1 + Math.sin(time * puff) * (o.state === 'tired' ? 0.06 : 0.025) + air * 0.08, 1);
      u.ears.forEach((e, i) => { e.rotation.z = (i ? -0.12 : 0.12) + Math.pow(Math.max(0, Math.sin(time * 0.9 + i * 0.7)), 24) * 0.5 * (i ? -1 : 1) + (o.state === 'tired' ? (i ? -0.6 : 0.6) : 0); e.rotation.x = -0.15 - air * 0.7; });
    },
  });
  return o;
}
