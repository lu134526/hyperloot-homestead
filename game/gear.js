// The Demon, Dragon and Chain Mail armour, modelled from HyperLoot's CC0 item art. The Divine set is cloth and lives in hero.js.
// Every builder adds its part to the same skeleton, so any piece goes with any other.
import { THREE, rng, lerp, smooth, surf, tube, curve } from './kit.js';
import { mesh, node, flat, memo, Paint, onRobe, hoodP } from './hero.js';
const { sin, cos, PI, abs, max, min, sqrt } = Math, TAU = PI * 2;

// ---------------------------------------------------------------- materials
const two = { side: THREE.DoubleSide };
const M = {
  goo: () => memo('goo', () => flat('#17131b', .16, .15, two)),
  bone: () => memo('bone', () => { const r = rng(5), p = new Paint(256, 256, '#dccfae', .7); for (let i = 0; i < 34; i++) { const a = r(), b = r() * .8, l = .15 + r() * .4; p.line([[a, b], [a + (r() - .5) * .08, b + l / 2], [a + (r() - .5) * .08, b + l]], 1 + r() * 2.5, `rgba(120,92,62,${.15 + r() * .3})`, { up: -1 }); } return p.grain(500, .16, r).mat(two, 1.4); }),
  scale: (id, base, dark, light, nx, ny) => memo('scale' + id, () => { // overlapping pointed scales, drawn from the lowest row up so that upper rows lie on top
    const p = new Paint(512, 512, dark, .5), w = 512 / nx, h = 512 / ny;
    for (let j = ny; j >= -1; j--) for (let i = -1; i <= nx; i++) {
      const x = (i + (j % 2 ? .5 : 0)) * w + w / 2, y = j * h, shape = (k) => { k.beginPath(); k.moveTo(x - w * .5, y); k.lineTo(x - w * .46, y + h * .8); k.quadraticCurveTo(x - w * .2, y + h * 1.25, x, y + h * 1.5); k.quadraticCurveTo(x + w * .2, y + h * 1.25, x + w * .46, y + h * .8); k.lineTo(x + w * .5, y); k.closePath(); };
      const g = p.x.createLinearGradient(0, y, 0, y + h * 1.5); g.addColorStop(0, dark); g.addColorStop(.45, base); g.addColorStop(1, light);
      shape(p.x); p.x.fillStyle = g; p.x.fill(); p.x.strokeStyle = dark; p.x.lineWidth = w * .07; p.x.stroke();
      const q = p.z.createLinearGradient(0, y, 0, y + h * 1.5); q.addColorStop(0, '#404040'); q.addColorStop(1, '#e8e8e8'); shape(p.z); p.z.fillStyle = q; p.z.fill();
    }
    return p.mat(two, 2.6);
  }),
  red: () => M.scale('red', '#a92f32', '#4d1015', '#e0635a', 14, 9),
  pale: () => M.scale('pale', '#c98283', '#6d2b30', '#f3c3ba', 12, 8),
  hide: () => memo('hide', () => { const r = rng(8), p = new Paint(256, 256, '#a3282d', .5); for (let i = 0; i < 9; i++) p.line([[0, i / 9], [1, i / 9]], 7, '#5a1217', { up: -1 }); return p.grain(500, .14, r).mat(two, 1.8); }),
  mail: () => memo('mail', () => { // rows of linked rings
    const nx = 36, ny = 15, p = new Paint(1024, 1024, '#141416', .8), s = 1024 / nx, t = 1024 / ny; // wide canvas squeezed round the body: rings end up round
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = (i + (j % 2) * .5) * s, y = j * t; for (const [k, c, w] of [[p.x, '#4b4d52', .3], [p.x, '#d5d8dc', .13], [p.y, 'rgb(0,90,215)', .3], [p.z, '#e0e0e0', .24]]) { k.strokeStyle = c; k.lineWidth = s * w; k.beginPath(); k.ellipse(x, y, s * .46, t * .5, 0, j % 2 ? .5 : 3.6, j % 2 ? 5 : 8.2); k.stroke(); } }
    return p.mat(two, 2);
  }),
  leather: () => memo('leather', () => { const r = rng(4), p = new Paint(256, 256, '#7c3238', .75); p.grain(900, .16, r); for (const b of [.05, .95]) p.line([[0, b], [1, b]], 4, '#3f1519', { up: -1 }); return p.mat(two, 1.2); }),
  tooled: (n = 0, ny = 1) => memo(['tooled', n, ny].join(), () => { // n: how many pairs of long curls lie side by side, 0 for plain leather
    const r = rng(12 + n), p = new Paint(512, 512, '#80503c', .46); p.grain(500, .07, r); for (let i = 0; i < 26; i++) { const a = r(), b = r(); p.line([[a, b], [a + (r() - .5) * .07, b + (r() - .5) * .05]], 1.4, 'rgba(52,26,18,.4)'); }
    for (const [y0, y1] of [[512, 400], [0, 70]]) { const k = p.x.createLinearGradient(0, y0, 0, y1); k.addColorStop(0, 'rgba(40,16,10,.6)'); k.addColorStop(1, 'rgba(40,16,10,0)'); p.x.fillStyle = k; p.x.fillRect(0, min(y0, y1), 512, abs(y1 - y0)); }
    const curl = (x, y, s, d, a0, turns) => { const q = []; for (let i = 0; i <= 34; i++) { const t = i / 34, a = a0 + d * t * turns, R = s * (1 - t) ** .8 + .012; q.push([x + R * cos(a) / max(1, n), y + R * sin(a) / ny]); } p.line(q, 6, 'rgba(56,27,18,.85)', { up: -1 }); p.line(q.map(([a, b]) => [a + .005, b - .006]), 2, 'rgba(226,164,130,.4)'); };
    for (let i = 0; i < n; i++) for (let j = 0; j < ny; j++) { const x = (i + .5) / n, y = (j + .5) / ny; for (const s of [-1, 1]) { curl(x + s * .22 / n, y + .06 / ny, .25, s, s > 0 ? PI : 0, 7.6); curl(x + s * .33 / n, y - .3 / ny, .13, -s, s > 0 ? PI * .6 : PI * .4, 6.4); } }
    return p.mat(two, 1.5);
  }),
  knit: () => memo('knit', () => { const r = rng(14), p = new Paint(512, 512, '#8f463d', .92); for (let i = 0; i < 30; i++) { p.line([[i / 30, 0], [i / 30, 1]], 3, 'rgba(60,20,18,.5)', { up: -1 }); p.line([[(i + .4) / 30, 0], [(i + .4) / 30, 1]], 5, 'rgba(214,132,116,.13)'); } return p.grain(1500, .1, r).mat(two, 1); }),
  steel: () => memo('steel', () => { const r = rng(6), p = new Paint(256, 256, '#a4a7ac', .34); p.y.fillStyle = 'rgb(0,90,190)'; p.y.fillRect(0, 0, 256, 256); return p.grain(350, .14, r).mat(two, .8); }),
};
const BROWN = () => memo('brown', () => flat('#5c3425', .5, 0, two)), CUFF = () => memo('cuffhide', () => flat('#6a4a2a', .8, 0, two)), BOOT = () => memo('boothide', () => { const r = rng(15), p = new Paint(256, 256, '#7d5531', .8); for (let i = 0; i < 9; i++) p.line([[.62, i / 9], [.65, i / 9 + .05]], 4, '#3c2614', { up: -1 }); p.line([[.635, 0], [.635, 1]], 2.5, '#4a2f18', { up: -1 }); return p.grain(700, .07, r).mat(two, 1.2); });
const TAN = () => memo('tan', () => flat('#a4583f', .75, 0, two)), GOLD = () => memo('gold', () => flat('#e2a02c', .3, .92, two)), DARK = () => memo('dark', () => flat('#09080b', .6, 0, two)), WINE = () => memo('wine', () => flat('#5a1319', .5, .1, two)), IVORY = () => memo('ivory', () => flat('#f0d6cb', .5, 0, two)), ARM = () => memo('arm', () => flat('#66686d', .42, .75)), JOINT = () => memo('joint', () => flat('#8b8d92', .38, .8));
const shine = (c, k = 1.6) => memo('shine' + c, () => flat('#000000', 1, 0, { emissive: c, emissiveIntensity: k }));

// ---------------------------------------------------------------- shapes
// a tube that gets thinner, for horns, ribs, tusks and tails
function horn(pts, r0, r1 = .003, seg = 14, rad = 8) {
  const c = curve(pts), f = c.computeFrenetFrames(seg), P = c.getSpacedPoints(seg);
  return surf((u, v) => { const i = Math.round(v * seg), a = u * TAU, r = lerp(r0, r1, v ** 1.25), n = f.normals[i], b = f.binormals[i], p = P[i]; return [p.x + r * (cos(a) * n.x + sin(a) * b.x), p.y + r * (cos(a) * n.y + sin(a) * b.y), p.z + r * (cos(a) * n.z + sin(a) * b.z)]; }, rad, seg, true);
}
const drip = (x, y, z, len, r) => new THREE.LatheGeometry([[0, -len - r], [r * .8, -len - r * .6], [r, -len], [r * .6, -len * .7], [r * .5, -len * .35], [r * 1.1, .012], [0, .02]].map(([a, b]) => new THREE.Vector2(a, b)), 7).translate(x, y, z);
const cone = (at, to, r, seg = 6) => { const a = new THREE.Vector3(...at), d = new THREE.Vector3(...to).sub(a), l = d.length(); return new THREE.ConeGeometry(r, l, seg).translate(0, l / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate(...at); };
const ball = (x, y, z, a, b = a, c = a) => new THREE.SphereGeometry(1, 16, 12).scale(a, b, c).translate(x, y, z);
const edge = (P, v, r, n = 72) => { const q = []; for (let i = 0; i < n; i++) q.push(P(i / n, v)); return tube(q, r, n * 2, 5, true); };
const torso = (hem, off = 0, top = 1.48) => (u, v) => { const th = (u - .5) * TAU, y = lerp(hem(th), top, v); return onRobe(th, y, off); };
// part of a shell round the body: angles a0..a1, heights from lo(k) to hi(k) with k in -1..1 across it
const shell = (a0, a1, lo, hi, off, flare = 0) => (u, v) => { const k = u * 2 - 1, y = lerp(lo(k), hi(k), v); return onRobe(lerp(a0, a1, u), y, off + flare * (1 - v) ** 2); };
const fit = (N, k, prof) => prof.map(([a, b]) => [N.bulk ? a * 1.07 : N.slim ? a * k : a, b]);
const collar = (prof, notch) => (u, v) => { const th = (u - .5) * TAU, n = prof.length - 1, i = min(n - 1, Math.floor(v * n)), t = v * n - i, r = lerp(prof[i][0], prof[i + 1][0], t), y = lerp(prof[i][1], prof[i + 1][1], t) - (notch ? notch(th) * v ** 1.5 : 0); return [r * sin(th), y - .03 * cos(th), r * .97 * cos(th) + .012]; };

export { M, GOLD, DARK, WINE, JOINT, TAN, horn, cone, ball, edge, torso, shell, fit, collar, bareArm, shine }; // suits.js builds more sets from the same parts
function bareArm(N, L, w = 1) { // w: how thick
  N['shoulder' + L].add(mesh(new THREE.CapsuleGeometry(.074 * w, .15, 5, 14).translate(0, -.13, 0), ARM(), 'UpperArm'), mesh(ball(0, -.27, 0, .078 * w), JOINT(), 'ElbowJoint'));
  N['elbow' + L].add(mesh(new THREE.CylinderGeometry(.066 * w, .07 * w, .24, 14).translate(0, -.13, 0), ARM(), 'Forearm'), mesh(new THREE.TorusGeometry(.069 * w, .013, 6, 18).rotateX(PI / 2).translate(0, -.11, 0), JOINT(), 'ArmRing'));
}

// ---------------------------------------------------------------- chest
export const CHEST = {
  demon(N, T) { // a big body of black goo, with the ribs of something else around it
    const r = rng(21), hem = (th) => .63 + .04 * sin(th * 5 + 1) + .03 * sin(th * 9), P = (u, v) => { const th = (u - .5) * TAU, y = lerp(hem(th), 1.48, v); return onRobe(th, y, .05 * (1 - v) ** 2 + .016 * sin(th * 6 + y * 9) * (1 - v)); };
    T.add(mesh(surf(P, 80, 30, true), M.goo(), 'DemonHusk'), mesh(edge(P, 0, .03), M.goo(), 'HuskHem'));
    for (let i = 0; i < 19; i++) { const p = P((i + r() * .7) / 19, 0); T.add(mesh(drip(p[0], p[1], p[2], .04 + r() * r() * .22, .018 + r() * .016), M.goo(), 'Drip')); }
    // folds of goo that sag over the belly, and one more curtain of drops half way down
    for (const [y, k] of [[.97, .034], [.82, .052]]) { const low = (th) => y + .045 * sin(th * 3 + y * 20) + .025 * sin(th * 7 + 2), Q = (u, v) => { const th = (u - .5) * TAU; return onRobe(th, lerp(low(th), y + .24, v), k * smooth(1, .15, v)); }; T.add(mesh(surf(Q, 80, 8, true), M.goo(), 'Fold'), mesh(edge(Q, 0, .013), M.goo(), 'FoldEdge')); for (let i = 0; i < 10; i++) { const p = Q((i + r() * .8) / 10, 0); T.add(mesh(drip(...p, .03 + r() * .08, .016 + r() * .012), M.goo(), 'Drip')); } }
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const y = 1.29 - i * .098, q = []; for (let j = 0; j <= 9; j++) { const t = j / 9, th = s * lerp(2.95, .2 + .05 * i, t); q.push(onRobe(th, y + .045 * sin(t * PI) - .055 * t, .02)); } T.add(mesh(horn(q, .047, .017, 20, 9), M.bone(), 'Rib')); }
    T.add(mesh(ball(...onRobe(0, 1.13, .015), .034, .075, .028), M.bone(), 'Sternum'));
    for (let i = 0; i < 6; i++) T.add(mesh(ball(...onRobe(PI, 1.33 - i * .105, .015), .048, .038, .046), M.bone(), 'Spine'));
    for (const [a, y, k] of [[-.5, .86, 1], [.6, .77, .9]]) { const p = onRobe(a, y, .05), q = onRobe(a, y - .004, .092); T.add(mesh(ball(...p, .058 * k), memo('eyeball', () => flat('#e9ece4', .15)), 'Eyeball'), mesh(ball(...q, .025 * k), DARK(), 'Pupil')); }
    for (const [a, y] of [[.18, .8], [.3, .75], [-.05, .73]]) T.add(mesh(ball(...onRobe(a, y, .058), .032, .018, .016), M.bone(), 'Tooth'));
    for (const [L, s] of [['R', -1], ['L', 1]]) {
      const sh = N['shoulder' + L]; bareArm(N, L, 1.32);
      sh.add(mesh(ball(0, .01, 0, .165, .155, .17), M.goo(), 'HuskShoulder'), mesh(new THREE.CapsuleGeometry(.108, .07, 5, 16).translate(0, -.1, 0), M.goo(), 'HuskSleeve'));
      // splinters of bone fan out of each shoulder
      for (const [x, y, z, k] of [[.05, .13, .08, .95], [.1, .09, .02, 1.25], [.12, .02, .09, 1], [.13, -.03, -.01, 1.05], [.08, .09, -.09, 1.05], [.11, .0, -.1, .85]]) sh.add(mesh(horn([[s * x, y, z], [s * (x + .1 * k), y + .035, z * 1.25], [s * (x + .23 * k), y + .11 * k, z * 1.6]], .05 * k), M.bone(), 'ShoulderSpike'));
      for (const [x, z, l] of [[.09, .1, .1], [.1, -.06, .15], [.02, .13, .07], [.12, .03, .07], [-.03, -.12, .09]]) sh.add(mesh(drip(s * x, -.11, z * .85, l, .018), M.goo(), 'Drip'));
    }
  },
  dragon(N, T) { // HyperLoot's Dragonskin Armor on a big, broad body
    const trim = WINE(), rose = memo('rose', () => flat('#c9807c', .45, .05, two)), hide = M.hide(), line = (Q, n, v = 0) => { const q = []; for (let i = 0; i <= n; i++) q.push(Q(i / n, v)); return q; };
    T.add(mesh(surf(torso(() => .78), 64, 24, true), M.red(), 'DragonskinArmor'));
    const F = shell(-.52, .52, (k) => .5 + .27 * abs(k) ** 1.15, () => .98, .03, .02); T.add(mesh(surf(F, 18, 10), M.red(), 'Tasset'), mesh(tube(line(F, 18), .015, 36, 5), trim, 'TassetTrim'));
    // two layers of plates over the hips, open at the front
    for (const s of [-1, 1]) for (const [lo, hi, off, m, t] of [[.68, .84, .03, hide, trim], [.75, .99, .05, hide, rose]]) { const Q = shell(s * .26, s * PI, (k) => lo + .07 * smooth(-.4, -1, k), (k) => hi - .08 * smooth(-.2, -1, k), off, .035); T.add(mesh(surf(Q, 30, 6), m, 'Fauld'), mesh(tube(line(Q, 30), .016, 60, 5), t, 'FauldTrim')); }
    for (const [y, r, m] of [[.79, .018, trim], [.84, .02, hide]]) { const Q = shell(-.42, .42, (k) => y + .14 * abs(k), () => y, .066); T.add(mesh(tube(line(Q, 16), r, 32, 6), m, 'Chevron')); }
    // breastplate of pale scales in a thick collar of hide
    const V = shell(-1.2, 1.2, (k) => .99 + .25 * abs(k) ** 1.1, () => 1.42, .022); T.add(mesh(surf(V, 28, 12), M.pale(), 'Breastplate'));
    for (const [d, r, m] of [[0, .034, hide], [-.036, .013, trim], [.034, .011, rose]]) { const Q = shell(-1.2 + d * .5, 1.2 - d * .5, (k) => .99 + d + .25 * abs(k) ** 1.1, () => 1.42, .03); T.add(mesh(tube(line(Q, 28), r, 60, 7), m, 'BreastTrim')); }
    for (const [L, s] of [['R', -1], ['L', 1]]) {
      const sh = N['shoulder' + L]; bareArm(N, L, 1.32);
      [[.212, .02], [.204, -.055], [.19, -.125]].forEach(([R, y], i) => { const G = (u, v) => { const th = (u - .5) * TAU, a = v * PI / 2; return [R * cos(a) * sin(th) + s * .02, y - .03 + R * .8 * sin(a) - .035 * s * sin(th) * cos(a), R * cos(a) * cos(th)]; }; sh.add(mesh(surf(G, 30, 9, true), hide, 'Pauldron'), mesh(edge(G, 0, .017, 32), i === 1 ? trim : rose, 'PauldronTrim')); });
      for (const [x, z, k] of [[.16, .05, 1], [.07, -.07, .72]]) sh.add(mesh(horn([[s * x, .1, z], [s * (x + .08 * k), .17, z * 1.1], [s * (x + .1 * k), .15 + .2 * k, z * 1.2]], .046 * k), IVORY(), 'ShoulderHorn'));
    }
  },
  leather(N, T) { // a cuirass of smooth leather that follows the chest, pointed seams over the belly, a plate on each hip and a long flap in front
    const trim = BROWN(), line = (Q, v = 0, n = 40) => { const q = []; for (let i = 0; i <= n; i++) q.push(Q(i / n, v)); return q; }, vee = (th) => max(0, 1 - abs(th) / .85), full = (y) => .042 * sin(PI * min(1, max(0, (y - .84) / .6))) ** .8;
    const plate = (lo, hi, dip, lip) => (u, v) => { const th = (u - .5) * TAU, y = lerp(lo - dip * vee(th), hi, v); return onRobe(th, y, .006 + full(y) + lip * (1 - v) ** 2); };
    T.add(mesh(surf(torso(() => .74, -.004, 1.44), 56, 14, true), M.tooled(), 'LeatherArmor'));
    for (const [lo, hi, dip, lip] of [[.87, 1.04, .02, .008], [.965, 1.14, .055, .012], [1.07, 1.24, .065, .013]]) { const Q = plate(lo, hi, dip, lip); T.add(mesh(surf(Q, 80, 6, true), M.tooled(), 'Belly'), mesh(edge(Q, 0, .0065, 80), trim, 'Seam')); }
    // the breast: two broad curves that meet over the point below
    const low = (th) => 1.185 - .035 * cos(th * 2) * (abs(th) < 1.6 ? 1 : -1) + .03 * vee(th) ** 2, B = (u, v) => { const th = (u - .5) * TAU, y = lerp(low(th), 1.44, v); return onRobe(th, y, .012 + full(y) + .014 * (1 - v) ** 2); }; T.add(mesh(surf(B, 80, 10, true), M.tooled(4), 'Breastplate'), mesh(edge(B, 0, .008, 80), trim, 'Seam'));
    // hips: two smooth plates on each side, open in front and behind
    for (const s of [-1, 1]) for (const [lo, hi, off, flare, a] of [[.655, .82, .012, .032, .06], [.74, .93, .024, .036, 0]]) { const Q = shell(s * (.34 + a), s * PI, (k) => lo + .045 * max(0, -k) ** 3, () => hi, off, flare); T.add(mesh(surf(Q, 34, 7), M.tooled(), 'HipPlate'), mesh(tube([Q(0, 1), ...line(Q, 0, 34)], .0075, 90, 5), trim, 'HipSeam')); }
    const F = shell(-.44, .44, (k) => .435 + .12 * abs(k), () => .9, .05, 0), rim = [...[...line(F, 0, 24)]]; for (let i = 1; i <= 10; i++) rim.push(F(1, i / 10)); const left = []; for (let i = 0; i <= 10; i++) left.push(F(0, i / 10)); T.add(mesh(surf(F, 24, 12), M.tooled(1, 2), 'Flap'), mesh(tube(rim, .01, 90, 5), trim, 'FlapSeam'), mesh(tube(left, .01, 30, 5), trim, 'FlapSeam'));
    for (const [L, s] of [['R', -1], ['L', 1]]) {
      const sh = N['shoulder' + L]; bareArm(N, L, 1.12);
      // one curved plate over the shoulder, drawn out to a blunt point at the outside
      const C = (u, v) => { const th = (u - .5) * TAU, a = v * PI / 2, x = s * sin(th), out = max(0, x), c = cos(a) ** .8; return [s * (x * (.15 + .085 * out ** 1.5) * c + .006), .012 + .115 * sin(a) - (.05 + .03 * out ** 2) * c, cos(th) * (.158 - .03 * out ** 3) * c]; };
      sh.add(mesh(surf(C, 40, 12, true), M.tooled(2), 'ShoulderPlate'), mesh(edge(C, 0, .009, 40), trim, 'ShoulderSeam'), mesh(ball(s * -.03, .098, .075, .014, .014, .01), M.steel(), 'Rivet'));
    }
  },
  chain(N, T) {
    const P = (u, v) => { const th = (u - .5) * TAU, y = lerp(.66, 1.48, v); return onRobe(th, y, .02 * (1 - v) ** 2 + .012 * sin(th * 7) * (1 - v) ** 2); };
    T.add(mesh(surf(P, 72, 22, true), M.mail(), 'ChainMail'), mesh(edge(P, 0, .017), TAN(), 'MailHem'));
    { const q = []; for (let i = 0; i <= 10; i++) q.push(onRobe(.3 - .1 * i / 10, lerp(.67, .98, i / 10), .026)); T.add(mesh(tube(q, .012, 20, 5), TAN(), 'MailSlit')); }
    const lo = (th) => 1.0 + .05 * cos(th * 2) - .02, V = (u, v) => { const th = (u - .5) * TAU, y = lerp(lo(th), 1.4, v); return onRobe(th, y, .024); };
    T.add(mesh(surf(V, 64, 8, true), M.leather(), 'LeatherVest'), mesh(edge(V, 0, .013), WINE(), 'VestTrim'));
    for (const s of [-1, 1]) for (const b of [0, PI]) { const Q = (u, v) => onRobe(b + s * lerp(.75, -.45, u) * (b ? -1 : 1), lerp(1.4, 1.05, u) + (v - .5) * .075, .034 + (s > 0 ? .008 : 0)); T.add(mesh(surf(Q, 20, 2), M.leather(), 'VestStrap')); }
    T.add(mesh(new THREE.TorusGeometry(.036, .012, 6, 16).translate(...onRobe(.02, 1.17, .055)), M.steel(), 'Buckle'));
    for (const [L, s] of [['R', -1], ['L', 1]]) {
      const sh = N['shoulder' + L]; bareArm(N, L);
      const S = (u, v) => { const th = (u - .5) * TAU, y = lerp(-.185, .08, v), R = v > .6 ? .122 * sqrt(max(0, 1 - ((v - .6) / .4) ** 2)) : lerp(.13, .122, v / .6); return [R * sin(th), y, R * cos(th)]; };
      sh.add(mesh(surf(S, 28, 12, true), M.mail(), 'MailSleeve'), mesh(edge(S, 0, .014, 32), TAN(), 'SleeveTrim'));
      const G = (u, v) => { const th = (u - .5) * TAU, a = v * PI / 2; return [.146 * cos(a) * sin(th) + s * .012, -.04 + .135 * sin(a), .146 * cos(a) * cos(th)]; };
      sh.add(mesh(surf(G, 28, 8, true), M.steel(), 'Spaulder'), mesh(edge(G, 0, .012, 32), JOINT(), 'SpaulderRim'));
      for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; sh.add(mesh(ball(s * .012 + .145 * sin(a), -.018, .145 * cos(a), .01), GOLD(), 'Rivet')); }
    }
  },
};

// ---------------------------------------------------------------- waist: HyperLoot wears these round the neck
export const WAIST = {
  demon(N, body) {
    const P = collar(fit(N, .8, [[.3, 1.29], [.36, 1.305], [.352, 1.345], [.268, 1.37], [.262, 1.41], [.272, 1.46], [.25, 1.49]]));
    body.add(mesh(surf(P, 56, 24, true), M.bone(), 'DemonhideBelt'), mesh(edge(P, 1, .032, 48), M.goo(), 'BeltGoo'));
    const r = rng(3); for (let i = 0; i < 12; i++) { const p = P((i + r() * .5) / 12, .94); body.add(mesh(drip(p[0] * 1.06, p[1] + .01, p[2] * 1.06, .02 + r() * .08, .02), M.goo(), 'Drip')); }
  },
  dragon(N, body) {
    const P = collar(fit(N, .74, [[.365, 1.275], [.33, 1.33], [.29, 1.4], [.272, 1.46], [.292, 1.5]]), (th) => .17 * smooth(.55, .05, abs(th)));
    body.add(mesh(surf(P, 64, 16, true), M.red(), 'DragonskinBelt'), mesh(edge(P, 0, .017), WINE(), 'BeltTrim'), mesh(edge(P, 1, .017), M.hide(), 'BeltRim'));
    const z0 = N.slim ? -.14 : -.2, back = N.back = N.tail = node('Tail', 0, .76, z0); body.add(back);
    const pts = [[0, 0, 0], [.01, -.09, -.17], [.09, -.22, -.33], [.27, -.31, -.38], [.47, -.24, -.33], [.62, -.21, -.27], [.72, -.36, -.23], [.79, -.53, -.21]];
    back.add(mesh(horn(pts, .108, .006, 44, 12), M.hide(), 'DragonTail'));
    const c = curve(pts); for (let i = 2; i < 14; i++) { const t = i / 14.5, p = c.getPointAt(t), d = c.getTangentAt(t), n = new THREE.Vector3(0, 1, -.35); n.addScaledVector(d, -n.dot(d)).normalize(); const R = lerp(.108, .006, t ** 1.25); back.add(mesh(cone(p.clone().addScaledVector(n, R * .7).toArray(), p.clone().addScaledVector(n, R + .07 * (1.1 - t * .6)).addScaledVector(d, .03).toArray(), .032 * (1.15 - t * .7), 4), WINE(), 'TailSpine')); }
  },
  leather(N, body) { // a high collar that lies on the shoulders
    const P = collar(fit(N, .86, [[.36, 1.27], [.35, 1.305], [.3, 1.36], [.262, 1.42], [.25, 1.47], [.262, 1.515]])); body.add(mesh(surf(P, 64, 18, true), M.tooled(5), 'LeatherBelt'), mesh(edge(P, 0, .01, 64), BROWN(), 'BeltTrim'), mesh(edge(P, 1, .014, 48), BROWN(), 'BeltRim'));
  },
  chain(N, body) {
    const P = collar(fit(N, .85, [[.36, 1.28], [.325, 1.33], [.285, 1.4], [.262, 1.46], [.262, 1.5]]), (th) => .13 * smooth(.2, .13, abs(th)));
    body.add(mesh(surf(P, 80, 16, true), M.steel(), 'MeshBelt'), mesh(edge(P, 0, .024), JOINT(), 'BeltRim'), mesh(edge(P, 1, .024, 90), JOINT(), 'BeltRim'));
    for (let i = 0; i < 12; i++) { const u = (i + .5) / 12, q = []; for (let j = 0; j <= 6; j++) { const p = P(u + .012 * sin(j / 6 * PI), .06 + j / 6 * .8); q.push([p[0] * 1.012, p[1], p[2] * 1.012]); } body.add(mesh(tube(q, .008, 12, 4), JOINT(), 'BeltFlute')); }
  },
};

// ---------------------------------------------------------------- head. Positions are those of the whole figure.
export const HEAD = {
  demon(N, H) { // an upright helm, open at the face: goo shell, bone cheek guards, a brow of crossed horns with a small skull
    const G = M.goo(), B = M.bone(), O = memo('oldbone', () => flat('#6b5a4b', .6, 0, two)), r = rng(9), open = .88;
    const wall = (u, v) => { const th = lerp(open, TAU - open, u), y = lerp(1.4, 1.82, v), R = lerp(.176, .208, v) + .011 * sin(th * 9 + v * 4) * sin(v * PI); return [R * sin(th), y, R * cos(th) * .98 - .004]; };
    const top = (u, v) => { const th = (u - .5) * TAU, k = v < .12 ? 1 : sqrt(max(0, 1 - ((v - .12) / .88) ** 2)), R = (.212 + .009 * sin(th * 7) * (1 - v)) * k; return [R * sin(th), lerp(1.765, 1.89, v) + .008 * sin(th * 5) * (1 - v), R * cos(th) * .98]; };
    H.add(mesh(surf(wall, 48, 12), G, 'DemonCrown'), mesh(surf(top, 48, 12, true), G, 'CrownTop'), mesh(edge(top, 0, .013), G, 'CrownRim'));
    for (const a of [.12, .2, .3, .42, .55, .68, .8, .88]) { const p = wall(a, .03); H.add(mesh(drip(p[0], p[1] + .01, p[2], .02 + r() * .06, .016), G, 'Drip')); }
    for (const [a, R] of [[2.2, .024], [2.7, .02], [PI, .026], [-2.7, .02], [-2.2, .024]]) { const q = []; for (let i = 0; i <= 6; i++) { const t = i / 6, R2 = lerp(.21, .186, t) + .004; q.push([R2 * sin(a + .06 * sin(t * 5)), lerp(1.8, 1.45, t), R2 * cos(a + .06 * sin(t * 5))]); } H.add(mesh(horn(q, R, .012, 14, 7), G, 'GooRidge')); }
    for (const s of [-1, 1]) {
      // great horns lean out and turn in at the tip, with a prong on the outside and a slim horn within
      H.add(mesh(horn([[s * .16, 1.74, .08], [s * .235, 1.8, .06], [s * .285, 1.9, .03], [s * .295, 2.03, .02], [s * .262, 2.19, .04]], .068, .003, 20, 10), B, 'GreatHorn'));
      H.add(mesh(horn([[s * .22, 1.78, .04], [s * .3, 1.82, .03], [s * .345, 1.89, .02], [s * .35, 1.98, .03]], .036, .003), B, 'Prong'));
      H.add(mesh(horn([[s * .12, 1.86, .15], [s * .165, 1.91, .15], [s * .18, 1.98, .14], [s * .205, 2.07, .13]], .032, .004), B, 'Horn'));
      // brow
      H.add(mesh(horn([[s * .215, 1.8, .06], [s * .18, 1.805, .15], [s * .1, 1.83, .215], [s * .01, 1.85, .232]], .038, .018, 18, 8), O, 'Brow'));
      H.add(mesh(horn([[s * .2, 1.85, .08], [s * .15, 1.865, .16], [s * .07, 1.885, .205]], .032, .014, 14, 8), O, 'BrowTop'));
      // cheek guard, ending in a tusk that curls under the mask
      H.add(mesh(horn([[s * .2, 1.81, .11], [s * .197, 1.7, .135], [s * .198, 1.6, .135], [s * .165, 1.52, .175], [s * .1, 1.5, .225]], .034, .005, 22, 8), B, 'CheekTusk'));
      H.add(mesh(horn([[s * .195, 1.63, .1], [s * .222, 1.56, .11], [s * .215, 1.47, .13]], .027, .004), B, 'CheekSpike'));
      H.add(mesh(horn([[s * .035, 1.9, .235], [s * .078, 1.915, .24], [s * .08, 1.975, .235]], .018, .003), B, 'SkullHorn'), mesh(ball(s * .021, 1.893, .283, .013, .017, .011), DARK(), 'SkullSocket'));
      for (const [x, y, z, l] of [[.225, 1.79, .04, .11], [.21, 1.78, -.06, .16], [.245, 1.83, .05, .05]]) H.add(mesh(drip(s * x, y, z, l, .014), G, 'Drip'));
    }
    H.add(mesh(ball(0, 1.9, .242, .046, .05, .042), B, 'Skull'), mesh(ball(0, 1.852, .262, .026, .036, .026), B, 'SkullSnout'), mesh(ball(0, 1.862, .288, .008, .012, .005), DARK(), 'SkullNose'));
  },
  dragon(N, H) { // a dragon's upper jaw worn as a cap: the robot's own eyes glow under the teeth and its steel chin stays bare
    const K = M.hide(), I = IVORY(), Wn = WINE(), plate = JOINT();
    const cap = (u, v) => { const th = (u - .5) * TAU, f = max(0, cos(th)), b = max(0, -cos(th)), y = lerp(1.672 + .022 * f ** 6 - .15 * b ** .7, 1.885, v), k = v < .35 ? 1 : sqrt(max(0, 1 - ((v - .35) / .65) ** 2)), R = .192 * k + .035 * (1 - v) ** 3 * abs(sin(th)) + .066 * f ** 3 * (1 - smooth(.3, .72, v)); return [R * sin(th), y, R * cos(th) + .006]; };
    H.add(mesh(surf(cap, 56, 20, true), K, 'DragonsCrown'), mesh(edge(cap, 0, .014), Wn, 'CrownRim'));
    // face below the jaw
    const face = (R, y0, y1, a) => surf((u, v) => { const th = (u - .5) * 2 * a; return [R * sin(th), lerp(y0, y1, v), R * cos(th)]; }, 26, 4);
    H.add(mesh(face(.166, 1.41, 1.6, 1.5), plate, 'Chin'), mesh(face(.17, 1.585, 1.7, 1.2), memo('ember', () => flat('#c2532a', .4, .5, two)), 'EyeBand'));
    for (const x of [-.09, .09]) H.add(mesh(new THREE.BoxGeometry(.006, .17, .008).translate(x, 1.5, .142), DARK(), 'ChinSeam'));
    H.add(mesh(ball(0, 1.635, .172, .013), shine('#ffb27a', 1.2), 'BrowLight'));
    for (const s of [-1, 1]) {
      const e = mesh(ball(s * .062, 1.632, .164, .031, .031, .02), shine('#ff3b38', 1.7), 'Eyes'); e.castShadow = false;
      H.add(e, mesh(new THREE.TorusGeometry(.034, .008, 6, 20).translate(s * .062, 1.632, .168), memo('ember2', () => flat('#e8894a', .35, .6)), 'EyeRing'));
      H.add(mesh(new THREE.SphereGeometry(1, 16, 12).scale(.046, .025, .03).rotateZ(s * .35).translate(s * .1, 1.782, .204), DARK(), 'Socket'));
      H.add(mesh(horn([[s * .02, 1.785, .25], [s * .085, 1.825, .215], [s * .16, 1.85, .11]], .034, .02), K, 'BrowRidge'), mesh(horn([[s * .05, 1.74, .245], [s * .12, 1.735, .205], [s * .19, 1.75, .1]], .022, .012), K, 'CheekRidge'));
      H.add(mesh(ball(s * .03, 1.735, .268, .024, .02, .02), K, 'Nostril'), mesh(ball(s * .032, 1.733, .286, .009, .011, .006), DARK(), 'NostrilHole'));
      H.add(mesh(horn([[s * .1, 1.83, .03], [s * .17, 1.87, .01], [s * .2, 1.97, 0], [s * .255, 2.11, -.01]], .05, .004, 18, 10), K, 'GreatHorn'));
      H.add(mesh(horn([[s * .16, 1.76, .02], [s * .275, 1.785, 0], [s * .325, 1.88, -.01], [s * .33, 2.01, -.02]], .044, .004, 18, 10), K, 'SideHorn'));
      for (const [pts, n] of [[[[.1, 1.83, .03], [.17, 1.87, .01], [.2, 1.97, 0], [.255, 2.11, -.01]], .05], [[[.16, 1.76, .02], [.275, 1.785, 0], [.325, 1.88, -.01], [.33, 2.01, -.02]], .044]]) { const c = curve(pts.map(([x, y, z]) => [s * x, y, z])); for (const t of [.35, .5, .64, .77]) { const g = new THREE.TorusGeometry(lerp(n, .004, t ** 1.25), .005, 5, 14); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), c.getTangentAt(t))); H.add(mesh(g.translate(...c.getPointAt(t).toArray()), Wn, 'HornRing')); } }
      H.add(mesh(horn([[s * .19, 1.695, .07], [s * .26, 1.69, .08], [s * .325, 1.715, .07]], .028), I, 'CheekSpike'));
      for (const [th, l, w] of [[.5, .055, .017], [.72, .075, .02], [1, .045, .016], [1.3, .035, .014]]) { const p = cap(s * th / TAU + .5, 0); H.add(mesh(cone([p[0] * .96, p[1] + .008, p[2] * .96], [p[0] * .93, p[1] - l, p[2] * .95], w), I, 'UpperFang')); }
    }
    H.add(mesh(new THREE.OctahedronGeometry(1).scale(.022, .045, .014).rotateX(-.5).translate(0, 1.815, .235), GOLD(), 'BrowGem'));
    for (let i = 0; i < 4; i++) { const p = cap(0, .25 + i * .2), n = new THREE.Vector3(0, max(.2, p[1] - 1.72), p[2]).normalize(); H.add(mesh(cone(p, [0, p[1] + n.y * .075, p[2] + n.z * .075], .028, 4), Wn, 'CrownSpine')); }
  },
  leather(N, H) { // a knitted hood, tight round the head: only the face is free, the rest goes into the collar
    const K = M.knit(), P = (a, v, k = 1) => { const f = lerp(.88, PI, v), q = sin(f) ** (f > PI / 2 ? .82 : 1), up = cos(a); return [.206 * k * q * sin(a), 1.612 + (up > 0 ? .25 : .27) * k * q * up, .212 * k * cos(f) + .006 + .012 * sin(f) * max(0, up)]; }; // a: once round the face, v: 0 at the face, 1 behind
    H.add(mesh(surf((u, v) => P((.5 - u) * TAU, 1 - v), 64, 26, true), K, 'Hood'), mesh(surf((u, v) => P((u - .5) * TAU, (1 - v) * .75, .95), 48, 12, true), memo('hoodin', () => flat('#3a1715', .95, 0, two)), 'HoodLining'));
    const rim = []; for (let i = 0; i < 48; i++) rim.push(P(i / 48 * TAU, 0)); H.add(mesh(tube(rim, .0155, 96, 6, true), memo('hoodrim', () => flat('#9a5044', .9)), 'HoodRim'));
    H.add(mesh(surf((u, v) => { const th = (u - .5) * TAU, R = lerp(.2, .19, v); return [R * sin(th), lerp(1.34, 1.52, v) - .1 * smooth(.3, 1, cos(th)), R * .95 * cos(th) - .005]; }, 40, 6, true), K, 'HoodNeck'));
  },
  chain(N, H) {
    const S = M.steel(), g = GOLD(), P = (u, v, off = 0) => { const th = (u - .5) * TAU, f = max(0, cos(th)), y = lerp(1.41 - .055 * f ** 5, 1.86, v), k = v < .5 ? 1 : sqrt(max(0, 1 - ((v - .5) / .5) ** 2.4)), b = lerp(.97, 1, smooth(0, .4, v)); return [(.198 + off) * k * b * sin(th), y, ((.21 + .032 * f ** 4) + off) * k * b * cos(th) + .008]; };
    H.add(mesh(surf((u, v) => P(u, v), 56, 26, true), S, 'FullHelm'), mesh(edge(P, 0, .013), g, 'HelmTrim'));
    const line = (f, r, m, n = 24) => { const q = []; for (let i = 0; i <= n; i++) q.push(f(i / n * 2 - 1)); return mesh(tube(q, r, n * 2, 5), m, 'HelmLine'); };
    const at = (th, y, off) => P(th / TAU + .5, (y - (1.41 - .055 * max(0, cos(th)) ** 5)) / (1.86 - (1.41 - .055 * max(0, cos(th)) ** 5)), off);
    H.add(line((k) => at(k * 1.25, 1.775 - .085 * smooth(0, .8, abs(k)) + .035 * smooth(.16, 0, abs(k)), .007), .014, g));
    for (const s of [-1, 1]) H.add(line((k) => at(s * lerp(.95, 1.2, (k + 1) / 2), lerp(1.43, 1.7, (k + 1) / 2), .006), .011, g, 10), mesh(new THREE.CylinderGeometry(.052, .058, .03, 14).rotateZ(PI / 2).translate(s * .205, 1.64, 0), M.leather(), 'HelmEar'), mesh(ball(s * .222, 1.64, 0, .014), g, 'Rivet'));
    H.add(mesh(surf((u, v) => { const k = u * 2 - 1; return at(k * .72, 1.635 + .018 * k * k + (v - .5) * .06 * sqrt(max(.02, 1 - k ** 6)), .006); }, 24, 3), DARK(), 'Visor'));
    for (const s of [-1, 1]) { const e = mesh(ball(...at(s * .3, 1.638, .006), .022, .02, .009), shine('#7ff0ff', 1.8), 'VisorEye'); e.castShadow = false; H.add(e); }
    H.add(line((k) => at(0, lerp(1.4, 1.59, (k + 1) / 2), .004), .007, JOINT(), 8));
    H.add(mesh(surf((u, v) => { const a = lerp(-.55, 1.2, u), h = .225 + v * .085 * sin(u * PI) ** .6; return [0, 1.655 + h * cos(a) * .95, h * sin(a) + .01]; }, 18, 2), S, 'Crest'));
  },
};

// ---------------------------------------------------------------- hands and feet: what goes over the glove and the boot
export const HAND = {
  demon(ha, s) {
    const G = M.goo(), B = M.bone(); ha.add(mesh(new THREE.CylinderGeometry(.088, .096, .11, 14).translate(0, .03, 0), G, 'DemonsHands'));
    for (const [a, l] of [[-.9, .16], [0, .19], [.9, .16], [2.4, .13]]) ha.add(mesh(horn([[.08 * sin(a), -.02, -.08 * cos(a)], [.105 * sin(a), .06, -.105 * cos(a)], [.14 * sin(a), l, -.14 * cos(a)]], .036), B, 'WristBone'));
    for (let f = 0; f < 3; f++) ha.add(mesh(cone([(f - 1) * .045, -.09, -.045], [(f - 1) * .055, -.13, -.13], .02), B, 'Knuckle'));
    for (const [x, z, l] of [[.05, .06, .08], [-.05, -.05, .13]]) ha.add(mesh(drip(x, -.03, z, l, .013), G, 'Drip'));
  },
  dragon(ha, s) {
    ha.add(mesh(new THREE.CylinderGeometry(.092, .098, .1, 16).translate(0, .04, 0), M.pale(), 'DragonskinGloves'));
    for (const y of [.09, -.01]) ha.add(mesh(new THREE.TorusGeometry(.095, .012, 6, 20).rotateX(PI / 2).translate(0, y, 0), WINE(), 'CuffRing'));
    for (let f = 0; f < 3; f++) ha.add(mesh(cone([(f - 1) * .045, -.07, -.045], [(f - 1) * .05, -.05, -.095], .024, 4), M.red(), 'Knuckle'));
  },
  leather(ha, s) {
    ha.add(mesh(new THREE.CylinderGeometry(.106, .094, .125, 18).translate(0, .045, 0), CUFF(), 'LeatherGloves')); for (const [y, R] of [[.107, .107], [-.012, .097]]) ha.add(mesh(new THREE.TorusGeometry(R, .012, 6, 22).rotateX(PI / 2).translate(0, y, 0), BOOT(), 'CuffRing'));
    ha.add(mesh(ball(0, -.07, -.03, .083, .072, .047), BOOT(), 'HandPlate'));
  },
  chain(ha, s) {
    ha.add(mesh(new THREE.CylinderGeometry(.09, .096, .11, 16).translate(0, .04, 0), M.mail(), 'ChainGloves'));
    for (const y of [.095, -.015]) ha.add(mesh(new THREE.TorusGeometry(.094, .012, 6, 20).rotateX(PI / 2).translate(0, y, 0), TAN(), 'CuffRing'));
    ha.add(mesh(ball(0, -.07, -.03, .08, .07, .045), M.leather(), 'HandPlate'));
  },
};
export const FOOT = {
  demon(kn, s) {
    for (const a of [-1, 1]) for (const [b, h, r] of [[.6, .1, .05], [1.5, .13, .055], [2.4, .1, .045]]) { const th = a * b; kn.add(mesh(horn([[.095 * sin(th), -.25, .1 * cos(th)], [.118 * sin(th), -.14, .124 * cos(th)], [.145 * sin(th), h - .1, .15 * cos(th)]], r * .8), M.bone(), 'DemonhideBoots')); }
    for (const [x, z, l] of [[.1, .08, .06], [-.1, .06, .09], [.02, .13, .07]]) kn.add(mesh(drip(x, -.13, z, l, .015), M.goo(), 'Drip'));
  },
  dragon(kn, s) {
    const band = (y0, y1, r0, r1, m, n) => kn.add(mesh(surf((u, v) => { const th = (u - .5) * TAU, r = lerp(r0, r1, v); return [r * sin(th), lerp(y0, y1, v), r * cos(th) * 1.05]; }, 26, 4, true), m, n));
    band(-.17, .01, .117, .137, M.red(), 'DragonskinBoots'); band(-.245, -.165, .113, .119, M.pale(), 'BootBand');
    for (const [y, r] of [[.01, .137], [-.17, .121], [-.245, .116]]) kn.add(mesh(new THREE.TorusGeometry(r, .013, 6, 24).rotateX(PI / 2).scale(1, 1, 1.05).translate(0, y, 0), WINE(), 'BootTrim'));
  },
  leather(kn, s) { // wide boots, sewn at the side
    const Q = (u, v) => { const th = (u - .5) * TAU, r = lerp(.118, .142, v) + .004 * sin(v * 14); return [r * sin(th), lerp(-.27, .0, v), r * cos(th) * 1.05]; }; kn.add(mesh(surf(Q, 28, 8, true), BOOT(), 'LeatherBoots'));
    for (const [y, r, w] of [[.0, .142, .018], [-.255, .121, .013]]) kn.add(mesh(new THREE.TorusGeometry(r, w, 6, 26).rotateX(PI / 2).scale(1, 1, 1.05).translate(0, y, 0), CUFF(), 'BootTrim'));
  },
  chain(kn, s) {
    kn.add(mesh(surf((u, v) => { const th = (u - .5) * TAU, r = lerp(.112, .13, v); return [r * sin(th), lerp(-.26, -.01, v), r * cos(th) * 1.05]; }, 26, 5, true), M.mail(), 'ChainBoots'));
    for (const [y, r] of [[-.01, .13], [-.255, .113]]) kn.add(mesh(new THREE.TorusGeometry(r, .015, 6, 24).rotateX(PI / 2).scale(1, 1, 1.05).translate(0, y, 0), TAN(), 'BootTrim'));
  },
};

// ---------------------------------------------------------------- nothing worn: the robot's own body
CHEST.bare = (N, T, body) => {
  const hem = () => .74, P = torso(hem, -.02, 1.42), core = memo('core', () => flat('#4b4d53', .5, .6, two));
  T.add(mesh(surf(P, 40, 12, true), core, 'Core')); for (const v of [.02, .24, .42]) T.add(mesh(edge(P, v, .014, 40), JOINT(), 'Rib'));
  T.add(mesh(surf(shell(-.95, .95, (k) => 1.04 + .05 * k * k, (k) => 1.34 - .05 * k * k, .012), 18, 8), ARM(), 'Breastplate')); T.add(mesh(ball(...onRobe(0, 1.18, .025), .045, .045, .02), shine('#5fd8ff', 1.3), 'Heart'));
  T.add(mesh(new THREE.CylinderGeometry(.075, .1, .14, 14).translate(0, 1.4, 0), ARM(), 'Neck'));
  for (const L of ['L', 'R']) { bareArm(N, L); N['shoulder' + L].add(mesh(ball(0, 0, 0, .105), JOINT(), 'ShoulderCap')); }
};
WAIST.bare = HAND.bare = FOOT.bare = () => {};
HEAD.bare = (N, H) => { for (const s of [-1, 1]) H.add(mesh(new THREE.CylinderGeometry(.05, .05, .04, 12).rotateZ(PI / 2).translate(s * .15, 1.6, 0), JOINT(), 'Ear')); H.add(mesh(ball(0, 1.83, 0, .024), shine('#5fd8ff', 1.3), 'Lamp'), mesh(new THREE.CylinderGeometry(.01, .014, .06, 6).translate(0, 1.8, 0), JOINT(), 'Aerial')); };

// ---------------------------------------------------------------- wings, for a whole set: an arm of bone, four fingers, and skin between them. The demon has only the bones left
export function wings(N, body, bare) {
  const K = bare ? M.bone() : WINE(), I = bare ? M.bone() : IVORY(), skin = bare ? M.goo() : memo('wingskin', () => { const r = rng(17), p = new Paint(256, 256, '#8e1d1e', .7); for (let i = 0; i < 26; i++) { let a = r(), b = r(); const q = [[a, b]]; for (let j = 0; j < 4; j++) q.push([a += (r() - .5) * .14, b += .07]); p.line(q, 2, 'rgba(30,4,8,.55)', { up: 1 }); } return p.grain(500, .14, r).mat({ ...two, emissive: '#7a1408', emissiveIntensity: .4 }, 1); });
  const W = N.wings = node('Wings', 0, 1.27, -.27); W.scale.setScalar(bare ? 1.12 : 1.18); body.add(W);
  for (const [L, s] of [['R', -1], ['L', 1]]) {
    const w = N['wing' + L] = node('Wing' + L, s * .13, 0, 0), V = (x, y, z) => new THREE.Vector3(s * x, y, z), wrist = V(.4, .46, -.16), tips = [V(.92, .3, -.2), V(.86, -.14, -.25), V(.62, -.5, -.24), V(.3, -.62, -.16), V(.02, -.34, -.03)]; W.add(w);
    w.add(mesh(horn([[0, 0, .02], [s * .13, .16, -.08], [s * .27, .36, -.14], wrist.toArray()], .062, .036, 16, 9), K, 'WingArm'), mesh(horn([wrist.toArray(), [s * .41, .56, -.14], [s * .36, .64, -.08]], .04), I, 'WingClaw'));
    if (bare) w.add(mesh(ball(...wrist.toArray(), .055), K, 'Knuckle'), mesh(ball(s * .13, .16, -.08, .062), K, 'Knuckle'));
    const ray = (i, t) => { const p = wrist.clone().lerp(tips[i], t), b = sin(PI * t) * .05; p.y += b * (i < 2 ? 1 : .4); p.x += s * b * (i < 4 ? 1 : 0); return p; };
    for (let i = 0; i < 4; i++) {
      w.add(mesh(horn([0, .3, .65, 1].map((t) => ray(i, t).toArray()), bare ? .031 : .026, bare ? .009 : .005, 16, 7), K, 'WingFinger'), mesh(cone(ray(i, .97).toArray(), ray(i, 1).addScaledVector(tips[i].clone().sub(wrist).normalize(), bare ? .11 : .07).toArray(), bare ? .017 : .013), I, 'FingerClaw'));
      if (bare) { for (const t of [.34, .68]) w.add(mesh(ball(...ray(i, t).toArray(), .036 - t * .012), K, 'Knuckle')); }
      const deep = bare ? .3 + .1 * (i % 2) : 1; // of the demon's skin only rags hang near the wrist
      w.add(mesh(surf((u, v) => { const k = v * deep * (1 - (bare ? .55 : .2) * sin(PI * u)), a = ray(i, k), b = ray(i + 1, k); a.lerp(b, u); a.z -= .05 * sin(PI * u) * v; return a.toArray(); }, 10, 10), skin, 'WingSkin'));
    }
  }
}
