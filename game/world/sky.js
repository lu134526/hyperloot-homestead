// Day and night, at random or by the clock of the computer, and the weather: sunshine, rain and snow.
import * as THREE from 'three/webgpu';
import { attribute, vec3, vec4, float, sin, cos, fract, floor, mix, step, smoothstep, max, abs, color, positionGeometry, varying } from 'three/tsl';
import { U, cards, cardMesh, camRight, noOutline } from '../engine/shared.js';
import { seeds, place, additive } from '../engine/particles.js';
import { HOUSE, HILL, S, rng, clamp, lerp} from './layout.js';

// The light at certain hours; in between it changes gradually.
//   key: sun or moon;  sky, earth: light from above and below;  rays, pool, beam: the shafts of light;  room: tint of the studio floor;  lamp, glow: how bright lamps and windows are
const NIGHT = { key: '#86aaff', power: 1.7, rim: '#6a7cff', rimPower: 0.6, sky: '#5468c8', earth: '#30305c', skyPower: 1.15, rays: ['#5f80d8', '#bcd2ff'], pool: [0.5, 0.75, 1.3], beam: 0.6, room: [0.5, 0.62, 1.05], lamp: 1.9, glow: 1.2, night: 1 };
const DAWN = { key: '#ffb49c', power: 2.7, rim: '#ff9ac4', rimPower: 0.6, sky: '#a49cf0', earth: '#74587c', skyPower: 1.25, rays: ['#ff9e90', '#ffdccb'], pool: [2.4, 1.7, 1.8], beam: 0.95, room: [1.15, 0.92, 1.2], lamp: 1.2, glow: 1.05, night: 0.3 };
const DAY = { key: '#ffe8c6', power: 4.5, rim: '#ffc4b0', rimPower: 0.45, sky: '#acc8ff', earth: '#98836f', skyPower: 1.7, rays: ['#ffe0ac', '#fff8e4'], pool: [3.2, 3.0, 2.6], beam: 0.8, room: [2.7, 3.0, 3.3], lamp: 0.6, glow: 0.85, night: 0 };
const GOLD = { key: '#ffd9a0', power: 4.1, rim: '#ff8fa8', rimPower: 0.55, sky: '#9fb4ff', earth: '#8f6a78', skyPower: 1.4, rays: ['#ffc47c', '#ffefc8'], pool: [3.4, 2.7, 1.9], beam: 1, room: [1.8, 1.6, 1.5], lamp: 1, glow: 1, night: 0 };
const DUSK = { key: '#ff9a66', power: 3.1, rim: '#ff6a9a', rimPower: 0.75, sky: '#8e80e0', earth: '#7c4c6c', skyPower: 1.15, rays: ['#ff8a4e', '#ffd2a4'], pool: [3.2, 1.7, 1.1], beam: 1.1, room: [1.7, 1.0, 1.15], lamp: 1.5, glow: 1.1, night: 0.4 };
const HOURS = [[0, NIGHT], [5, NIGHT], [6.3, DAWN], [8.5, DAY], [15, DAY], [16.8, GOLD], [18.3, DUSK], [19.6, NIGHT], [24, NIGHT]];
const COLORS = ['key', 'rim', 'sky', 'earth', 'ray0', 'ray1'], NUMBERS = ['power', 'rimPower', 'skyPower', 'beam', 'lamp', 'glow', 'night', 'p0', 'p1', 'p2', 'r0', 'r1', 'r2', 'turn'];
for (const f of [NIGHT, DAWN, DAY, GOLD, DUSK]) { [f.ray0, f.ray1] = f.rays; [f.p0, f.p1, f.p2] = f.pool; [f.r0, f.r1, f.r2] = f.room; for (const k of COLORS) f[k] = new THREE.Color(f[k]); }
const GREY = { key: new THREE.Color('#b4c6e6'), sky: new THREE.Color('#93a6cc') };

// Time and weather at random: every round deals four cards in a new order, and each lies there for a different while. So nothing can be foreseen, and nothing stays away for long.
const TIMES = [[6.2, 8.6], [10, 15], [16.9, 18.7], [21, 27.5]], KINDS = ['clear', 'rain', 'clear', 'snow'], ROUND = { time: 60 * 60, weather: 56 * 60 }; // a time of day stays for 11 to 20 minutes, a kind of weather for 10 to 19
export function deal(cards, round, now, seed) { // the card that lies there now, for how long already, and a number that belongs to it
  const n = Math.floor(now / round), hand = (k) => { const r = rng((k % 100000) * 7919 + seed), l = cards.map((_, i) => i); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } const twin = (i) => cards.indexOf(cards[i]) !== cards.lastIndexOf(cards[i]), t = l.filter(twin), o = l.filter((i) => !twin(i)); return { l: t.length ? t.flatMap((i, k) => [i, o[k]]) : l, r }; }; // sunshine lies in the pack twice: always something else in between
  const { l, r } = hand(n), last = hand(n - 1).l.at(-1); if (l[0] === last) [l[0], l[1]] = [l[1], l[0]]; // never the same twice in a row
  const long = cards.map(() => 0.8 + r() * 0.4), sum = long.reduce((a, b) => a + b); let t = now - n * round, i = 0; while (i < cards.length - 1 && t >= long[i] / sum * round) t -= long[i++] / sum * round;
  return { card: cards[l[i]], t, k: clamp(t / (long[i] / sum * round)), luck: (long[i] - 0.8) / 0.4 };
}
const PICK = { day: 12, sunset: 18.2, night: 22 };

export function makeSky() {
  const choice = { time: 'random', weather: 'auto' }; try { const old = JSON.parse(localStorage.getItem('hl-sky')) || {}; if (!old.seed && old.time === 'auto') delete old.time; Object.assign(choice, old); } catch {} // from before the time could be random
  choice.seed ||= 1 + Math.floor(Math.random() * 1e6); const keep = () => { try { localStorage.setItem('hl-sky', JSON.stringify(choice)); } catch {} }; keep();
  const now = {}, want = { turn: 0 }; for (const k of COLORS) { now[k] = new THREE.Color(); want[k] = new THREE.Color(); }
  const rain = rainfall(), drops = splashes(), snow = snowfall(), group = new THREE.Group(); group.add(rain, drops, snow);
  let fresh = true, hurry = 0; // hurry: seconds in which the light follows quickly, after a choice
  const sky = {
    group, choice, now, kind: 'clear', rain: 0, snow: 0, hour: 12, clock: () => Date.now(),
    set(o) { Object.assign(choice, o); hurry = 6; keep(); },
    update(dt, warm = false) {
      const d = new Date(sky.clock()), now2 = d.getTime() / 1000, part = choice.time === 'random' ? deal(TIMES, ROUND.time, now2, choice.seed) : null, h = sky.hour = part ? lerp(...part.card, part.k) % 24 : PICK[choice.time] ?? d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600, air = deal(KINDS, ROUND.weather, now2, choice.seed + 77); hurry = Math.max(0, hurry - dt);
      const [kind, much] = choice.weather === 'auto' ? [air.card, air.card === 'clear' ? 0 : 0.6 + air.luck * 0.4] : [choice.weather, 0.85]; sky.kind = kind;
      const near = (v, to, up, down = up) => fresh ? to : v < to ? Math.min(to, v + dt / up) : Math.max(to, v - dt / down);
      sky.rain = near(sky.rain, kind === 'rain' ? much : 0, 14); sky.snow = near(sky.snow, kind === 'snow' ? much : 0, 14);
      U.rain.value = sky.rain; U.fall.value = sky.snow; U.wet.value = near(U.wet.value, kind === 'rain' ? 1 : 0, 25, 70); U.snow.value = near(U.snow.value, kind === 'snow' ? 1 : 0, 75, kind === 'rain' ? 40 : 150); // snow settles slowly and melts even slower
      // light of this hour
      let i = 0; while (h >= HOURS[i + 1][0] && i < HOURS.length - 2) i++; const [h0, a] = HOURS[i], [h1, b] = HOURS[i + 1], k = clamp((h - h0) / (h1 - h0));
      for (const n of COLORS) want[n].copy(a[n]).lerp(b[n], k); for (const n of NUMBERS) if (n !== 'turn') want[n] = lerp(a[n], b[n], k);
      want.turn = h > 6 && h < 18.5 ? lerp(-0.45, 0.45, (h - 6) / 12.5) : lerp(0.45, -0.45, ((h + 24 - 18.5) % 24) / 11.5); // the sun wanders, and so does the moon
      const c = Math.max(sky.rain, sky.snow * 0.65); // clouds
      want.power *= 1 - 0.5 * c; want.beam *= 1 - 0.85 * c; want.lamp *= 1 + 0.35 * c; want.skyPower *= 1 + 0.12 * c; want.key.lerp(GREY.key, c * 0.65 * (1 - want.night)); want.sky.lerp(GREY.sky, c * 0.5 * (1 - want.night)); for (const n of ['r0', 'r1', 'r2']) want[n] *= 1 - 0.25 * c;
      const e = fresh ? 1 : 1 - Math.exp(-dt * (part && part.t < 70 && !hurry ? 0.07 : 0.9)); // one time of day melts slowly into the next
      for (const n of COLORS) now[n].lerp(want[n], e); for (const n of NUMBERS) now[n] = fresh ? want[n] : now[n] + (want[n] - now[n]) * e;
      U.night.value = now.night; U.beam.value = now.beam; U.rayDim.value.copy(now.ray0); U.rayLit.value.copy(now.ray1); U.pool.value.set(now.p0, now.p1, now.p2); U.room.value.set(now.r0, now.r1, now.r2);
      rain.visible = drops.visible = warm || sky.rain > 0.01; snow.visible = warm || sky.snow > 0.01; fresh = false; // while the world loads both are drawn once, so nothing stutters when the weather turns
    },
  };
  return sky;
}

// how far something falls: down to the lawn, or to the roof (also while the roof is lifted off: it never rains into the room)
const landing = (x, z) => { const w = z.sub(HOUSE.z), k = abs(x.sub(HOUSE.x)).div(HILL.a).pow(HILL.p).add(max(w.div(HILL.front), w.div(-HILL.back)).pow(HILL.p)).oneMinus(); return mix(float(0.02), max(k, 0).sqrt().mul(HILL.h).add(0.12), step(0.001, k)); };
const TOP = 8.5, t = U.time;

function rainfall() {
  const n = 900, a = attribute('iA', 'vec4'), m = additive(), x = a.x.mul(2).sub(1).mul(S), z = a.z.mul(2).sub(1).mul(S);
  const y = fract(a.y.sub(t.mul(a.w.mul(0.3).add(1.05)))).mul(TOP), ground = landing(x, z);
  const on = step(fract(a.w.mul(17.3)), U.rain).mul(step(ground, y)), lean = vec3(0.1, 1, 0.03);
  m.positionNode = vec3(x, 0, z).add(lean.mul(y.add(positionGeometry.y.mul(0.46).add(0.2)))).add(camRight().mul(positionGeometry.x.mul(max(U.px, 0.014)))).mul(on);
  m.colorNode = vec4(color('#a9c8f0').mul(varying(smoothstep(TOP, TOP - 2.5, y)).mul(mix(float(0.55), float(0.34), U.night))), 1);
  return cardMesh(cards(n, { iA: [seeds(n, 21), 4] }), m, false);
}

// drops that jump up where the rain lands; every time somewhere else
function splashes() {
  const n = 260, a = attribute('iA', 'vec4'), m = additive(), k = t.mul(a.w.mul(0.5).add(1.6)).add(a.y.mul(9)), turn = floor(k), age = fract(k);
  const x = fract(a.x.add(turn.mul(0.7548))).mul(2).sub(1).mul(S - 0.1), z = fract(a.z.add(turn.mul(0.5698))).mul(2).sub(1).mul(S - 0.1), up = age.mul(age.oneMinus()).mul(0.55);
  const side = sin(a.y.mul(90)).mul(age).mul(0.09), on = step(fract(a.w.mul(31.7)), U.rain).mul(step(age, 0.8));
  m.positionNode = place(vec3(x.add(side), landing(x, z).add(0.05).add(up), z.add(cos(a.y.mul(90)).mul(age).mul(0.09))), max(U.px, 0.02).mul(1.6).mul(on));
  m.colorNode = vec4(color('#cfe6ff').mul(mix(float(0.75), float(0.45), U.night)), 1);
  return cardMesh(cards(n, { iA: [seeds(n, 22), 4] }), m, false);
}

function snowfall() {
  const n = 620, a = attribute('iA', 'vec4'), m = new THREE.MeshBasicNodeMaterial();
  const y = fract(a.y.sub(t.mul(a.w.mul(0.035).add(0.06)))).mul(TOP), sway = t.mul(a.x.mul(0.6).add(0.7)).add(a.z.mul(40));
  const x = a.x.mul(2).sub(1).mul(S).add(sin(sway).mul(0.28)), z = a.z.mul(2).sub(1).mul(S).add(cos(sway.mul(0.8)).mul(0.22));
  const on = step(fract(a.w.mul(17.3)), U.fall).mul(step(landing(x, z), y)).mul(step(abs(x), S)).mul(step(abs(z), S)).mul(smoothstep(TOP, TOP - 1.5, y));
  m.positionNode = place(vec3(x, y, z), max(U.px.mul(1.6), 0.03).mul(fract(a.w.mul(5.1)).mul(0.9).add(0.7)).mul(on));
  m.colorNode = vec4(mix(color('#ffffff'), color('#a9bdf0'), U.night), 1); m.mrtNode = noOutline();
  return cardMesh(cards(n, { iA: [seeds(n, 23), 4] }), m, false);
}
