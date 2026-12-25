// The orange cat: naps on the bench, and in between runs about, chases the hens and the bunny, steals a fish now and then, and climbs the roof and the oak.
import * as THREE from 'three/webgpu';
import { U } from '../engine/shared.js';
import { HOUSE, hillY, OAK, S, clamp, lerp } from './layout.js';
import { Builder, cat, catLife, turn } from './critters.js';

const PI = Math.PI, R = Math.random, between = (a, b) => a + R() * (b - a), BENCH = [1.95, 0.375, 0.42], WALK = 0.75, RUN = 2.1;
const C = '#f0a050', D = '#d07c38', W = '#fff0d8';

function runner() { // looks along +z
  const g = new THREE.Group(), part = (x, y, z, f) => { const b = new Builder(); f(b); const m = b.build(); m.position.set(x, y, z); g.add(m); return m; };
  const torso = part(0, 0.23, -0.14, (b) => { b.ball('flat', C, 0.13, [0, 0.01, 0.14], { s: [0.82, 0.82, 1.65] }); for (const z of [0.02, 0.13, 0.24]) b.box('flat', D, [0.13, 0.03, 0.04], [0, 0.105, z]); b.ball('flat', W, 0.07, [0, -0.02, 0.29]); });
  const head = part(0, 0.36, 0.19, (b) => {
    b.ball('flat', C, 0.115, [0, 0, 0]); for (const s of [-1, 1]) { b.add(new THREE.ConeGeometry(0.045, 0.1, 4), 'flat', D, { p: [s * 0.062, 0.115, -0.01] }); b.box('flat', '#3a2028', [0.024, 0.036, 0.02], [s * 0.045, 0.02, 0.105]); }
    b.box('flat', W, [0.085, 0.045, 0.04], [0, -0.035, 0.1]); b.box('flat', '#e8708a', [0.026, 0.018, 0.02], [0, -0.014, 0.122]); b.box('flat', D, [0.03, 0.02, 0.05], [0, 0.105, 0.04]);
  });
  const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([s, e]) => part(s * 0.062, 0.2, e * 0.13, (b) => { b.box('flat', C, [0.052, 0.17, 0.056], [0, -0.075, 0]); b.box('flat', W, [0.056, 0.045, 0.075], [0, -0.178, 0.01]); }));
  const tail = part(0, 0.29, -0.32, (b) => { b.limb('flat', D, [0, 0, 0], [0, 0.15, -0.07], 0.032, 0.03, { seg: 5 }); b.limb('flat', D, [0, 0.14, -0.07], [0, 0.28, -0.03], 0.03, 0.026, { seg: 5 }); b.limb('flat', W, [0, 0.27, -0.03], [0, 0.34, 0.02], 0.026, 0.018, { seg: 5 }); });
  const f = new Builder(); f.ball('flat', '#ff9a4a', 0.06, [0, 0, 0], { s: [1.9, 0.8, 0.6] }); f.add(new THREE.ConeGeometry(0.05, 0.09, 4), 'flat', '#e8742c', { p: [0.14, 0, 0], r: [0, 0, PI / 2] }); f.box('flat', '#fff0d8', [0.05, 0.05, 0.075], [-0.02, 0, 0]); f.box('flat', '#2a2028', [0.018, 0.018, 0.08], [-0.075, 0.015, 0]);
  const fish = f.build(); fish.position.set(0, -0.06, 0.15); fish.visible = false; head.add(fish);
  g.rotation.order = 'YXZ'; g.scale.setScalar(1.15); return { g, torso, head, legs, tail, fish };
}

const up = (x, z) => [x, hillY(x, z) + 0.07, z], over = (x0, z0, x1, z1, v = 1) => Array.from({ length: 8 }, (_, i) => ({ p: up(lerp(x0, x1, (i + 1) / 8), lerp(z0, z1, (i + 1) / 8)), v })); // over the hill, along the turf
const EDGE = [0.5, -1.0], TOP = [-1.0, -1.9], ROOF = [{ p: [1.13, 0.64, -0.62], jump: 0.3 }, { p: up(...EDGE), jump: 0.35 }, ...over(...EDGE, ...TOP, 1.3)];
const oak = (x, y, z) => [OAK.x + x, y, OAK.z + z], IN = Math.atan2(-0.8, -0.6);
const TREE = [{ p: oak(0.31, 0.42, 0.23), jump: 0.1 }, { p: oak(0.2, 1.98, 0.2), climb: IN, v: 1.5 }, { p: oak(-0.22, 2.21, 0.5), jump: 0.12 }, { p: oak(-0.47, 2.53, 1.0), v: 0.7 }];

// two places where everybody can see him, and where he jumps down from there
const PORCH = [HOUSE.x + HOUSE.door, -0.3], SEATS = { porch: [-2.05, 1.05], nest: [3.35, -1.95] };

export function makeCat({ parent, route, free, floorAt, indoors, hens, bunny }) {
  const lie = cat(), run = runner(), events = [], todo = []; parent.add(lie, run.g);
  const o = { bodies: [lie, run.g], cat: lie, events, hero: null, high: '', seat: '', x: BENCH[0], y: BENCH[1], z: BENCH[2], a: 0.25, wait: between(40, 80), pause: 0, loot: false, larder: null, hungry: between(300, 600), saw: false }; // larder: whose fish he may take (main.js), hungry: seconds until he thinks of it again
  let step = null, ph = 0, sit = 0, pitch = 0, nap = true, last = '', onBench = true;

  const spot = () => { for (let i = 0; i < 30; i++) { const x = between(-S + 0.8, S - 0.8), z = between(-S + 0.8, S - 0.8); if (free(x, z) && !indoors(x, z)) return [x, z]; } return [1.1, 0.95]; };
  const beside = (x, z, d) => { for (let i = 0; i < 16; i++) { const a = R() * 6.28, p = x + Math.sin(a) * d, q = z + Math.cos(a) * d; if (free(p, q) && !indoors(p, q)) return [p, q]; } return null; };
  const later = (...l) => todo.push(...l), climb = (name, way, foot) => later({ go: foot, v: RUN }, { sit: 0.7 }, { high: name }, ...way);
  function down() { // from wherever he is up there
    if (o.seat) { const f = SEATS[o.seat]; o.seat = ''; later({ p: [f[0], floorAt(...f), f[1]], jump: 0.3 }, { high: '' }); return; }
    const roof = o.high === 'roof', way = roof ? ROOF : TREE;
    if (roof) later(...over(o.x, o.z, ...EDGE), { p: way[0].p, jump: 0.15 }); else later({ p: way[2].p, v: 0.8 }, { p: way[1].p, jump: 0.1 }, { p: way[0].p, climb: IN + PI, v: 1.5 });
    const f = roof ? [1.4, -0.2] : [3.75, -2.35]; later({ p: [f[0], floorAt(...f), f[1]], jump: 0.25 }, { high: '' });
  }
  function home() { later({ go: [1.2, 0.75], v: WALK }, { p: BENCH, jump: 0.25 }, { bench: true }); }
  const prey = () => bunny.out() && !['held', 'leave', 'land'].includes(bunny.state) && o.hero?.job?.kind !== 'bunny'; // whoever is after the bunny himself is left to it
  const far = () => { let b = spot(); for (let i = 0; i < 5; i++) { const s = spot(); if (Math.hypot(s[0] - o.x, s[1] - o.z) > Math.hypot(b[0] - o.x, b[1] - o.z)) b = s; } return b; };
  const PLAYS = {
    roof() { climb('roof', ROOF, [1.45, -0.2]); later({ sit: between(5, 9), face: 0.4 }, ...over(...TOP, ...PORCH, WALK), { seat: 'porch' }, { sit: between(8, 14), face: 0.35 }, { meow: true }, { lie: between(25, 50), face: 0.6 }); o.climbed = true; },
    tree() { climb('tree', TREE, [3.75, -2.35]); later({ sit: between(3, 6), face: 0.5 }, { p: oak(0.02, 1.88, 0.42), jump: 0.15 }, { seat: 'nest' }, { sit: between(8, 14), face: 0.45 }, { meow: true }, { lie: between(14, 28), face: 0.5 }); o.climbed = true; },
    hens() { const h = hens[Math.floor(R() * hens.length)]; later({ hunt: h, left: between(8, 13), near: 0.75, on() { if (h.air >= 0 || h.held) return true; if (h.flee > 0.8) return false; h.flee = 2.2; h.from = o; h.wait = 0.01; h.q = []; events.push('cluck'); return false; } }, { sit: between(3, 5) }, { meow: true }); },
    fish() { later({ hunt: o.hero, left: 14, near: 0.6, on() { if (o.larder?.take()) { o.loot = true; events.push('stole'); later({ go: far(), v: RUN * 1.1 }, { sit: 12, eat: true }, { ate: true }, { sit: 4 }, { meow: true }); } return true; } }); },
    zoom() { for (let i = 0; i < 4; i++) later({ go: spot(), v: RUN * 1.15 }); later({ sit: between(3, 6) }); },
    hero() { const h = o.hero, b = h && !indoors(h.x, h.z) && Math.abs(h.x) < S - 0.6 && Math.abs(h.z) < S - 0.6 && beside(h.x, h.z, 0.55); if (!b) return PLAYS.zoom(); later({ go: b, v: 1.2 }, { sit: between(5, 9), hero: true }, { meow: true }); },
    bunny() { const h = bunny; if (!prey()) return PLAYS.zoom(); let n = 0; later({ hunt: h, left: between(12, 18), near: 0.8, on() { if (!prey()) return true; if (h.scare(o)) { events.push('hiss'); if (++n > 2) return true; } return false; } }, { sit: between(3, 6) }, { meow: true }); },
  };
  function play(name) { const l = ['roof', 'roof', 'tree', 'tree', 'hens', 'hens', 'hens', 'zoom', 'hero', 'bunny'].filter((k) => k !== last); if (!name && o.hungry <= 0 && o.larder?.ready()) { name = 'fish'; o.hungry = between(1200, 2100); } last = name || l[Math.floor(R() * l.length)]; nap = false; if (onBench) { later({ p: [1.2, floorAt(1.2, 0.75), 0.75], jump: 0.2 }); onBench = false; } PLAYS[last](); }

  Object.assign(o, {
    play(name) { if (o.high) return; todo.length = 0; step = null; o.climbed = false; play(name); },
    // stays where he is to be stroked. False: he is up somewhere, and starts to climb down
    // he calls her in passing: she answers, and sometimes she comes along
    hail() { events.push('meow'); if (!o.high && o.pause <= 0 && !step?.hunt && step?.jump === undefined && !(Math.max(U.rain.value, U.fall.value) > 0.25) && R() < 0.6) { todo.length = 0; step = null; play('hero'); } },
    call() { if (step?.hunt) step = null; if (o.high || step?.p) { if (o.high && !o.coming) { todo.length = 0; if (step?.wait !== undefined) step = null; o.coming = true; if (o.seat || (o.high === 'roof' ? o.y > 1.6 : o.y > 2.15)) down(); else o.coming = false; } if (o.high || step?.jump !== undefined) return false; } o.pause = 14; return true; },
    update(time, dt, age, laid) {
      const bad = Math.max(U.rain.value, U.fall.value) > 0.25, night = U.night.value > 0.7; let v = 0, lying = false, eating = false, wantPitch = 0, jumping = 0; sit = Math.max(0, sit - dt * 5);
      o.hungry -= dt; if (!bunny.out()) o.saw = false; else if (!o.saw && prey()) { o.saw = true; if (nap && !bad && !night && o.pause <= 0 && R() < 0.55) { o.climbed = false; play('bunny'); } } // something white hops past
      if (lie.userData.joy > 0) o.pause = Math.max(o.pause, 0.8);
      if (o.pause > 0 && !o.high && step?.jump === undefined) { o.pause -= dt; lying = true; if (!onBench) o.y = floorAt(o.x, o.z); }
      else {
        o.pause = 0; if (bad && !nap && !o.rush && !o.high && step?.jump === undefined) { todo.length = 0; step = null; o.rush = true; home(); } // off to the umbrella
        if (bad && o.seat) { todo.length = 0; step = null; down(); } // nobody likes a wet roof
        if (!step) {
          const n = todo.shift();
          if (!n) { if (o.high) { down(); } else if (nap) { lying = true; if ((o.wait -= dt) <= 0) { if (bad) o.wait = 40; else { o.climbed = false; play(); } } } else if (!o.rush && R() < 0.5) play(); else home(); }
          else if (n.go) { const w = route(o.x, o.z, ...n.go); todo.unshift(...w.map(([x, z]) => ({ p: [x, floorAt(x, z), z], v: n.v, ground: true }))); }
          else if (n.p) { const d = Math.hypot(n.p[0] - o.x, n.p[1] - o.y, n.p[2] - o.z); step = { ...n, from: [o.x, o.y, o.z], t: 0, d: Math.max(0.05, n.jump !== undefined ? 0.28 + d * 0.22 : d / n.v) }; if (n.jump !== undefined) events.push('jump'); }
          else if (n.hunt) step = { ...n, re: 0, way: [] }; else if (n.ate) { if (o.loot) { o.loot = false; events.push('ate'); } }
          else if (n.sit) step = { ...n, wait: n.sit }; else if (n.lie) step = { ...n, wait: n.lie };
          else if (n.high !== undefined) { o.high = n.high; if (!n.high) o.coming = false; } else if (n.seat) o.seat = n.seat; else if (n.meow) events.push('meow');
          else if (n.bench) { if (o.loot) { o.loot = false; events.push('ate'); } nap = onBench = true; o.rush = false; o.wait = between(70, 160) * (night ? 3 : 1); o.a = 0.25; }
        }
        if (step?.p) {
          const s = step, k = clamp((s.t += dt) / s.d), dx = s.p[0] - s.from[0], dy = s.p[1] - s.from[1], dz = s.p[2] - s.from[2], flat = Math.hypot(dx, dz); o.x = lerp(s.from[0], s.p[0], k); o.z = lerp(s.from[2], s.p[2], k); o.y = s.ground ? floorAt(o.x, o.z) : lerp(s.from[1], s.p[1], k) + (s.jump !== undefined ? Math.sin(k * PI) * s.jump : 0);
          if (s.climb !== undefined) { o.a = turn(o.a, s.climb, 1 - Math.exp(-dt * 25)); wantPitch = dy > 0 ? -PI / 2 : PI / 2; } else if (flat > 0.02) { o.a = turn(o.a, Math.atan2(dx, dz), 1 - Math.exp(-dt * 12)); if (!s.ground) wantPitch = -Math.atan2(dy, flat) * (s.jump !== undefined ? 0.7 : 1); }
          v = s.v || 0; jumping = s.jump !== undefined ? 1 : 0; if (k >= 1) step = null;
        } else if (step?.hunt) { // after something that runs
          const s = step, t = s.hunt; s.left -= dt; if ((s.re -= dt) <= 0) { s.re = 0.45; s.way = route(o.x, o.z, t.x, t.z); }
          let go = RUN * 0.8 * dt; while (go > 0 && s.way.length) { const [x, z] = s.way[0], d = Math.hypot(x - o.x, z - o.z); if (d > 0.02) o.a = turn(o.a, Math.atan2(x - o.x, z - o.z), 1 - Math.exp(-dt * 12)); if (d <= go) { o.x = x; o.z = z; go -= d; s.way.shift(); } else { o.x += (x - o.x) / d * go; o.z += (z - o.z) / d * go; go = 0; } }
          o.y = floorAt(o.x, o.z); v = RUN * 0.8; if (s.left <= 0 || indoors(t.x, t.z) || Math.hypot(t.x - o.x, t.z - o.z) < s.near && s.on()) step = null;
        } else if (step) { if (step.eat) { eating = true; if (Math.floor(step.wait / 0.9) !== Math.floor((step.wait - dt) / 0.9)) events.push('munch'); } const f = step.hero && o.hero ? Math.atan2(o.hero.x - o.x, o.hero.z - o.z) : step.face; if (f !== undefined) o.a = turn(o.a, f, 1 - Math.exp(-dt * 6)); if (step.lie) lying = true; else sit = Math.min(1, sit + dt * 10); if ((step.wait -= dt) <= 0) step = null; }
      }
      // ---- the two bodies: one curled up, one on its feet
      const shown = age > 2.2 && !(o.high === 'roof' && laid > 0.03); lie.visible = shown && lying; run.g.visible = shown && !lying; o.shown = shown;
      lie.position.set(o.x, o.y + (onBench ? 0 : 0.02), o.z); lie.rotation.y = o.a; if (lying) catLife(lie, time, dt, bad && !o.high); else lie.userData.joy = 0;
      pitch += (wantPitch - pitch) * (1 - Math.exp(-dt * 14)); ph += dt * (v > 1.2 ? 15 : 9) * (v ? 1 : 0); const fast = v > 1.2, sw = v ? (fast ? 0.85 : 0.5) : 0;
      run.g.position.set(o.x, o.y + (fast ? Math.abs(Math.sin(ph)) * 0.05 : 0), o.z); run.g.rotation.set(pitch, o.a, 0);
      run.legs.forEach((l, i) => { const front = i < 2; l.rotation.x = jumping ? (front ? -0.9 : 0.9) : v ? Math.sin(ph + (fast ? (front ? 0 : 2.6) : [0, PI, PI, 0][i])) * sw : front ? 0 : -1.25 * sit; l.position.y = 0.2 - (front ? 0 : 0.12 * sit); l.position.z = front ? 0.13 - 0.02 * sit : -0.13 + 0.02 * sit; });
      run.torso.rotation.x = -0.72 * sit + (fast ? Math.sin(ph) * 0.09 : 0); run.torso.position.y = 0.23 - 0.1 * sit; run.head.position.set(0, 0.36 + 0.05 * sit, 0.19 - 0.06 * sit); run.head.rotation.set(-pitch * 0.35, sit * Math.sin(time * 0.7) * 0.6, 0); run.fish.visible = o.loot; if (eating) { run.head.rotation.set(0.55 + Math.sin(time * 9) * 0.16, 0, 0); run.head.position.y -= 0.06; } run.tail.position.y = 0.29 - 0.2 * sit; run.tail.rotation.set(jumping || fast ? -0.7 : -0.5 * sit, 0, Math.sin(time * (sit ? 1.6 : 5)) * 0.35);
    },
  });
  return o;
}
