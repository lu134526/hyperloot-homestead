// What the animals do together: a chick gets on the cat's back and rides along.
// (The nap of the cat and the bunny, and the cat in front of the portal, are in cat.js and bunny.js.)
import { U } from '../engine/shared.js';
import { clamp, lerp } from './layout.js';
import { turn } from './critters.js';

const PI = Math.PI, between = (a, b) => a + Math.random() * (b - a), UP = 0.5;

export function makeBuddies({ hens, tom, bunny, route, floorAt, free }) {
  let next = between(50, 120), rider = null;
  const bad = () => Math.max(U.rain.value, U.fall.value) > 0.25, seat = () => [tom.x, tom.y + (tom.lying ? 0.25 : 0.43), tom.z], good = () => tom.shown && !tom.high && !tom.leaping && tom.speed <= 1.2 && !bad();
  const foot = () => { // where a chick can stand next to him
    if (tom.y > 0.3) return [1.2, 0.75]; for (let i = 0; i < 12; i++) { const a = Math.random() * 6.28, x = tom.x + Math.sin(a) * 0.42, z = tom.z + Math.cos(a) * 0.42; if (free(x, z)) return [x, z]; } return [tom.x, tom.z];
  };
  function board() {
    const h = hens.filter((q) => q.lead >= 0 && !q.ride && q.air < 0)[Math.floor(Math.random() * 2)]; if (!h || rider || !good() || !tom.lying) return false;
    const way = route(h.x, h.z, ...foot()); let phase = 'go', t = 0, stay = between(16, 28), from = null, to = null; rider = h; tom.wait = Math.max(tom.wait, 34);
    h.ride = (h, dt, time, pop) => {
      t += dt; let y = floorAt(h.x, h.z), flap = 0; const { top, legs } = h.g.userData;
      if (phase === 'go') {
        const p = way[0]; if (!good() || t > 25) return end(h); if (!p) { if (Math.hypot(tom.x - h.x, tom.z - h.z) > 1.1) return end(h); phase = 'up'; t = 0; from = [h.x, y, h.z]; }
        else { const dx = p[0] - h.x, dz = p[1] - h.z, d = Math.hypot(dx, dz), v = Math.min(d, 0.8 * dt); if (d < 0.05) way.shift(); else { h.x += dx / d * v; h.z += dz / d * v; h.a = turn(h.a, Math.atan2(dx, dz), 1 - Math.exp(-dt * 9)); } y += Math.abs(Math.sin(t * 13)) * 0.045; flap = Math.sin(t * 13) * 0.7; }
      }
      if (phase === 'up') { const k = clamp(t / UP), s = seat(); h.x = lerp(from[0], s[0], k); h.z = lerp(from[2], s[2], k); y = lerp(from[1], s[1], k) + Math.sin(k * PI) * 0.3; h.a = turn(h.a, Math.atan2(s[0] - from[0], s[2] - from[2]), 1 - Math.exp(-dt * 12)); flap = Math.sin(t * 40) * 0.8; if (k >= 1) { phase = 'sit'; t = 0; tom.events.push('taxi'); } }
      else if (phase === 'sit') { [h.x, y, h.z] = seat(); y += Math.sin(time * 1.7) * 0.008 - 0.02; h.a = turn(h.a, (tom.lying ? tom.a - PI / 2 : tom.a) + Math.sin(time * 0.7) * 0.5, 1 - Math.exp(-dt * 7)); if (t > stay || !good()) { phase = 'down'; t = 0; from = [h.x, y, h.z]; to = foot(); } }
      else if (phase === 'down') { const k = clamp(t / UP); h.x = lerp(from[0], to[0], k); h.z = lerp(from[2], to[1], k); y = lerp(from[1], floorAt(...to), k) + Math.sin(k * PI) * 0.22; flap = Math.sin(t * 40) * 0.8; if (k >= 1) end(h); }
      h.g.position.set(h.x, y, h.z); h.g.rotation.set(0, h.a, phase === 'sit' ? Math.sin(time * 2.1) * 0.05 : 0); h.g.scale.setScalar(h.k * pop); top.rotation.x = phase === 'sit' ? Math.sin(time * 1.3) * 0.06 : 0; top.scale.y = 1 + Math.sin(time * 2.2) * 0.02; legs.forEach((l, i) => { l.rotation.x = i ? flap : -flap; });
    };
    return true;
  }
  function end(h) { h.ride = null; rider = null; const m = hens[h.lead]; h.q = route(h.x, h.z, m.x, m.z); }
  return {
    board, get rider() { return rider; }, soon() { next = 0; },
    update(dt) { if ((next -= dt) > 0) return; next = board() ? between(150, 280) : 12; },
  };
}
