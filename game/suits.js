// More sets after HyperLoot's CC0 item art: Ornate, Holy, Plate, Ring Mail, Studded Leather, Hard Leather, Royal (Crown and Shirt) and Wayfarer.
// Same skeleton and same five slots as in gear.js, so every piece goes with every other.
import { THREE, rng, lerp, smooth, surf, tube } from './kit.js';
import { mesh, node, flat, memo, Paint, onRobe } from './hero.js';
import { CHEST, WAIST, HEAD, HAND, FOOT, M, GOLD, DARK, WINE, JOINT, TAN, horn, cone, ball, edge, torso, shell, fit, collar, bareArm, shine } from './gear.js';
const { sin, cos, PI, abs, max, min, sqrt } = Math, TAU = PI * 2, two = { side: THREE.DoubleSide };

// ---------------------------------------------------------------- materials
const curl = (p, x, y, sx, sy, d, a0, turns, w, ink, glint) => { const q = []; for (let i = 0; i <= 30; i++) { const t = i / 30, a = a0 + d * t * turns, R = (1 - t) ** .8 + .05; q.push([x + R * sx * cos(a), y + R * sy * sin(a)]); } p.line(q, w, ink, { up: -1 }); if (glint) p.line(q.map(([a, b]) => [a + .004, b - .006]), w * .35, glint); };
function curls(p, n, ny, ink, glint, w = 6) { for (let i = 0; i < n; i++) for (let j = 0; j < ny; j++) { const x = (i + .5) / n, y = (j + .5) / ny; for (const s of [-1, 1]) { curl(p, x + s * .22 / n, y + .06 / ny, .22 / n, .3 / ny, s, s > 0 ? PI : 0, 7.6, w, ink, glint); curl(p, x + s * .33 / n, y - .3 / ny, .12 / n, .15 / ny, -s, s > 0 ? PI * .6 : PI * .4, 6.4, w, ink, glint); } } }
const metal = (id, base, { rough = .36, shiny = .75, swirls = 0, ny = 1, cracks = 0, ink = 'rgba(28,28,30,.8)', glint = 'rgba(255,255,255,.35)' } = {}) => memo('sm-' + id, () => { // plate: steel, enamel or bronze, with engraved curls or old cracks
  const r = rng(id.length * 13 + swirls), p = new Paint(512, 512, base, rough); p.y.fillStyle = `rgb(0,${rough * 255 | 0},${shiny * 255 | 0})`; p.y.fillRect(0, 0, 512, 512); p.grain(420, .1, r);
  if (swirls) curls(p, swirls, ny, ink, glint);
  for (let i = 0; i < cracks; i++) { let a = (i + .2 + .5 * r()) / cracks, b = .3 + r() * .6; const q = [[a, b]]; for (let j = 0; j < 4; j++) q.push([a += (r() - .5) * .05, b -= .04 + r() * .06]); p.line(q, 3.5, ink, { up: -1 }).line(q.map(([u, v]) => [u + .004, v]), 1.5, glint); }
  return p.mat(two, 1.4);
});
const hide = (id, base, { stitch, seam = [1, 1], swirls = 0, ny = 1, quilt = 0, rough = .62, ink = 'rgba(40,18,10,.8)' } = {}) => memo('sh-' + id, () => { // leather: stitches along the edges, curls, or a quilted pattern. seam: stitches along the sides and along top and bottom
  const r = rng(id.length * 17 + quilt), p = new Paint(512, 512, base, rough); p.grain(1100, .12, r);
  for (let i = 0; i < 18; i++) { const a = r(), b = r(); p.line([[a, b], [a + (r() - .5) * .08, b + (r() - .5) * .06]], 1.6, ink); }
  if (quilt) for (let i = -quilt; i < quilt * 2; i++) { p.line([[i / quilt, 0], [(i + 1) / quilt + .1, 1]], 3, ink, { up: -1 }); p.line([[(i + 1) / quilt + .1, 0], [i / quilt, 1]], 3, ink, { up: -1 }); }
  if (swirls) curls(p, swirls, ny, ink, 'rgba(255,214,180,.35)');
  if (stitch) { const n = 34; for (let i = 0; i < n; i++) { const a = (i + .15) / n, b = (i + .7) / n; if (seam[1]) for (const v of [.09, .91]) p.line([[a, v], [b, v]], 5, stitch, { up: 1 }); if (seam[0] && i % 2) for (const u of [.045, .955]) p.line([[u, a], [u, a + 1.1 / n]], 5, stitch, { up: 1 }); } }
  return p.mat(two, 1.3);
});
const STEEL = () => metal('steel', '#a3a6a6'), ENGRAVED = () => metal('engraved', '#9b9d99', { swirls: 4 }), SCROLL = () => metal('scroll', '#9b9d99', { swirls: 2 }), PALE = () => metal('pale', '#c3c6c8', { cracks: 7, rough: .4, shiny: .6 }), BRIGHT = () => metal('bright', '#d3d6d8', { rough: .3, shiny: .65 });
const IVORY = () => metal('ivory', '#ece2ca', { rough: .3, shiny: .12, ink: 'rgba(130,104,70,.5)' }), SEAM = () => memo('s-seam', () => flat('#a8946c', .5, .1, two)), WARM = () => metal('warm', '#a39a86', { rough: .4, shiny: .55 }), BRONZE = () => metal('bronze', '#b9ae90', { rough: .34, shiny: .65 });
const RED = () => memo('s-red', () => flat('#b32a2f', .55, .05, two)), BLACK = () => memo('s-black', () => flat('#1b1b20', .8, 0, two));
const BLUE = () => hide('blue', '#2f7394', { stitch: '#bfe6f2', ink: 'rgba(8,32,46,.7)' }), BLUEHEM = () => hide('bluehem', '#2f7394', { stitch: '#bfe6f2', seam: [0, 1], ink: 'rgba(8,32,46,.7)' }), NAVY = () => memo('s-navy', () => flat('#174257', .7, 0, two));
const PAD = () => hide('pad', '#a5493f', { quilt: 14, ink: 'rgba(70,18,16,.7)' }), PADRIM = () => memo('s-padrim', () => flat('#b4584c', .8, 0, two)), OCHRE = () => hide('ochre', '#8f5f2c', { quilt: 9 }), OCHRERIM = () => memo('s-ochrerim', () => flat('#6d441c', .8, 0, two)), UMBER = () => hide('umber', '#6e3f2c', {}), UMBERRIM = () => memo('s-umberrim', () => flat('#8a5640', .85, 0, two));
const weave = (id, base, draw, rough = .9) => memo('sw-' + id, () => { const r = rng(id.length * 23), p = new Paint(1024, 512, base, rough); p.folds(16, .14, r).grain(900, .1, r); draw(p); return p.mat(two, 1.4); });
const LATTICE = () => weave('lattice', '#2c4350', (p) => { for (let i = -2; i < 16; i++) for (const d of [0, .008]) { p.gold([[i / 14 + d, 0], [(i + 2) / 14 + d, 1]], 4); p.gold([[(i + 2) / 14 + d, 0], [i / 14 + d, 1]], 4); } });
const DIAMOND = () => weave('diamond', '#232c2e', (p) => { for (let j = 0; j < 5; j++) for (let i = 0; i < 7; i++) { const x = (i + (j % 2) * .5) / 7, y = .16 + j * .13, k = 1 - j * .13; for (const m of [1, .6]) p.line([[x, y - .11 * m * k], [x + .06 * m * k, y], [x, y + .11 * m * k], [x - .06 * m * k, y]], 4, `rgba(214,164,66,${.9 - j * .14})`, { close: 1 }); } p.gold([[0, .03], [1, .03]], 9); });
const SHIRT = () => weave('shirt', '#ecd3d3', (p) => { for (let i = 0; i < 64; i++) p.line([[i / 64, 0], [i / 64, 1]], 2, 'rgba(120,80,90,.4)'); }), VEST = () => weave('vest', '#9c1519', (p) => { for (const [y, k] of [[.05, 1], [.2, .8], [.78, 1]]) for (let i = 0; i < 6; i++) { const q = []; for (let j = 0; j <= 14; j++) { const a = j / 14 * PI; q.push([(i + .5 + .5 * cos(a)) / 6, y + .17 * k * sin(a)]); } p.gold(q, 7); } });
const RINGS = () => memo('s-rings', () => { const p = new Paint(1024, 512, '#141417', .8), nx = 22, ny = 6, w = 1024 / nx, h = 512 / ny; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) for (const [k, c, l] of [[p.x, '#55585d', .2], [p.x, '#c9ccd0', .09], [p.y, 'rgb(0,90,210)', .2], [p.z, '#e4e4e4', .17]]) { k.strokeStyle = c; k.lineWidth = w * l; k.beginPath(); k.ellipse((i + (j % 2) * .5) * w, j * h, w * .43, h * .48, 0, 0, 7); k.stroke(); } return p.mat(two, 2); });
const NET = () => memo('s-net', () => { const p = new Paint(1024, 512, '#17171a', .8); for (let i = -4; i < 40; i++) for (const s of [0, 1]) { const q = [[i / 36, s], [(i + 1.6) / 36, .5], [(i + 4) / 36, 1 - s]]; p.line(q, 11, '#5d6066'); p.line(q, 6, '#d9dcdf', { up: 1, rough: .35 }); } return p.mat(two, 2); });
const RINGSCALE = () => M.scale('ringscale', '#35373b', '#141416', '#b9bcc0', 22, 4);

// ---------------------------------------------------------------- shapes
const vee = (th, w) => max(0, 1 - abs(th) / w);
// a band all round the body. lo(th): its lower edge, lip: how far that edge stands off
const band = (lo, hi, off, lip = 0, full = 0) => (u, v) => { const th = (u - .5) * TAU, y = lerp(lo(th), hi, v); return onRobe(th, y, off + lip * (1 - v) ** 2 + full * sin(PI * v)); };
const frame = (Q, { n = 24, m = 8, left = 1, right = 1, top = 0 } = {}) => { const q = []; if (left) for (let j = m; j > 0; j--) q.push(Q(0, j / m)); for (let i = 0; i <= n; i++) q.push(Q(i / n, 0)); if (right) for (let j = 1; j <= m; j++) q.push(Q(1, j / m)); if (top) for (let i = n - 1; i > 0; i--) q.push(Q(i / n, 1)); return q; };
const trim = (Q, r, mat, name = 'Trim', o) => { const q = frame(Q, o); return mesh(tube(q, r, q.length * 2, 5, !!o?.top), mat, name); };
function pauldron(sh, s, { R = .155, top = .13, drop = .05, out = .06, y = 0, r = .012 }, mat, rim, name = 'Pauldron') { // a rounded plate over the shoulder, drawn out to the side
  const C = (u, v) => { const th = (u - .5) * TAU, a = v * PI / 2, x = s * sin(th), o = max(0, x), c = cos(a) ** .8; return [s * (x * (R + out * o ** 1.5) * c + .006), y + top * sin(a) - (drop + .035 * o * o) * c, cos(th) * (R + .004 - .02 * o ** 3) * c]; };
  sh.add(mesh(surf(C, 40, 12, true), mat, name), mesh(edge(C, 0, r, 40), rim, name + 'Rim')); return C;
}
const turned = (prof, squash = 1) => (u, v) => { const th = (u - .5) * TAU, n = prof.length - 1, i = min(n - 1, Math.floor(v * n)), t = v * n - i, r = lerp(prof[i][0], prof[i + 1][0], t); return [r * sin(th), lerp(prof[i][1], prof[i + 1][1], t), r * cos(th) * squash]; };
const hoop = (r, w, y, squash = 1) => new THREE.TorusGeometry(r, w, 6, 26).rotateX(PI / 2).scale(1, 1, squash).translate(0, y, 0);
const arms = (N, w, f) => { for (const [L, s] of [['R', -1], ['L', 1]]) { bareArm(N, L, w); f(N['shoulder' + L], s, N['elbow' + L]); } };
const studs = (T, list, r, mat) => list.forEach((p) => T.add(mesh(new THREE.SphereGeometry(r, 8, 6).translate(...p), mat, 'Stud')));

// ---------------------------------------------------------------- chest
Object.assign(CHEST, {
  ornate(N, T) {
    const S = STEEL(), G = GOLD();
    T.add(mesh(surf(torso(() => .74), 56, 14, true), S, 'OrnateChestplate'));
    for (const s of [-1, 1]) for (const [lo, hi, off] of [[.62, .82, .02], [.74, .93, .038]]) { const Q = shell(s * .4, s * PI, (k) => lo + .05 * max(0, -k) ** 2, () => hi, off, .045); T.add(mesh(surf(Q, 30, 6), S, 'Tasset'), trim(Q, .012, G, 'TassetTrim', { right: 0 })); }
    const F = shell(-.56, .56, (k) => .55 + .23 * abs(k), () => .9, .055, .03); T.add(mesh(surf(F, 22, 8), metal('fluted', '#a9aba6'), 'Point'), trim(F, .014, G, 'PointTrim'));
    const B = band((th) => .95 - .075 * vee(th, .8), 1.44, .024, .014, .02); T.add(mesh(surf(B, 88, 14, true), ENGRAVED(), 'Breastplate'), mesh(edge(B, 0, .019, 88), G, 'BreastTrim'));
    const V = shell(-.42, .42, (k) => 1.17 + .15 * abs(k), () => 1.4, .052); T.add(mesh(surf(V, 14, 6), G, 'Throat')); for (const [a, y] of [[0, 1.2], [-.09, 1.25], [.09, 1.25], [-.18, 1.29], [.18, 1.29]]) T.add(mesh(ball(...onRobe(a, y, .053), .012), DARK(), 'ThroatHole'));
    // the small figure on the breast
    const at = (x, y, o = .05) => onRobe(x, y, o), L = BRIGHT(); T.add(mesh(ball(...at(0, 1.125, .056), .023), L, 'FigureHead'), mesh(horn([at(0, 1.1), at(0, 1.05, .056), at(0, 1.01)], .03, .02), L, 'Figure'));
    for (const s of [-1, 1]) T.add(mesh(horn([at(s * .07, 1.085), at(s * .13, 1.045), at(s * .13, .995)], .013, .008), L, 'FigureArm'), mesh(horn([at(s * .035, 1.03), at(s * .045, .97), at(s * .05, .92)], .017, .01), L, 'FigureLeg'));
    arms(N, 1.14, (sh, s) => { pauldron(sh, s, { R: .14, top: .06, drop: .13, out: .05 }, S, G); pauldron(sh, s, { R: .168, top: .155, drop: .055, out: .085, r: .017 }, SCROLL(), G); });
  },
  holy(N, T) { // ivory plates that lie over each other like the tail of a crab
    const I = IVORY(), G = GOLD(), E = SEAM();
    T.add(mesh(surf(torso(() => .76), 56, 12, true), I, 'HolyChestplate'));
    for (const s of [-1, 1]) { const Q = shell(s * .3, s * PI, (k) => .635 + .05 * max(0, -k) ** 2, () => .92, .012, .085); T.add(mesh(surf(Q, 32, 8), I, 'HipPlate'), trim(Q, .015, G, 'HipTrim', { right: 0, m: 3 })); }
    const F = shell(-.36, .36, (k) => .53 + .25 * abs(k), () => .9, .045, .02); T.add(mesh(surf(F, 18, 8), I, 'Point'), trim(F, .008, E, 'PointEdge'));
    for (const [lo, hi, off] of [[(th) => .87 - .05 * vee(th, .9), 1.06, .022], [(th) => .955 + .065 * vee(th, .7) ** .7, 1.15, .033], [(th) => 1.06 + .075 * vee(th, .8) ** .7, 1.44, .042]]) { const Q = band(lo, hi, off, .012, hi > 1.2 ? .012 : 0); T.add(mesh(surf(Q, 88, 8, true), I, 'Lame'), mesh(edge(Q, 0, .0075, 88), E, 'LameEdge')); }
    for (const [a, y] of [[-.17, 1.2], [.17, 1.2], [0, 1.235]]) T.add(mesh(ball(...onRobe(a, y, .056), .015, .015, .008), E, 'Emblem')); T.add(mesh(tube([onRobe(0, 1.235, .057), onRobe(0, 1.15, .058)], .005, 6, 5), E, 'EmblemLine'));
    arms(N, 1.05, (sh, s) => { sh.add(mesh(ball(0, .005, 0, .128, .12, .13), WINE(), 'ShoulderCloth')); pauldron(sh, s, { R: .15, top: .14, drop: .1, out: .06, r: .016 }, I, G); });
  },
  plate(N, T) { // a round, plain cuirass that has seen many fights
    const P = PALE(), G = GOLD();
    T.add(mesh(surf(torso(() => .76), 48, 10, true), P, 'PlateMail'));
    const K = band((th) => .665 - .075 * vee(th, 1.5), .93, .012, .1); T.add(mesh(surf(K, 72, 9, true), P, 'Skirt'), mesh(edge(K, 0, .019, 80), G, 'SkirtTrim'));
    const B = band((th) => .925 - .035 * vee(th, 1.2), 1.44, .012, 0, .055); T.add(mesh(surf(B, 72, 16, true), P, 'Cuirass'), mesh(edge(B, 0, .018, 80), G, 'WaistTrim'));
    const ridge = []; for (let i = 0; i <= 12; i++) ridge.push(B(.5, i / 12)); T.add(mesh(tube(ridge, .008, 24, 5), BRIGHT(), 'Ridge'));
    const C = band((th) => 1.235 - .03 * cos(th), 1.44, .062, .004); T.add(mesh(surf(C, 72, 6, true), BRIGHT(), 'Gorget'), mesh(edge(C, 0, .008, 72), JOINT(), 'GorgetEdge'));
    arms(N, 1.1, (sh, s) => pauldron(sh, s, { R: .155, top: .14, drop: .095, out: .05, r: .015 }, P, G));
  },
  ring(N, T) {
    const R = RED(), K = BLACK();
    T.add(mesh(surf(torso(() => .72), 48, 10, true), K, 'RingMail'));
    const zig = (th) => abs(((th / TAU * 6 + 100.5) % 1) * 2 - 1), S = band((th) => .6 + .13 * zig(th), .9, .022, .045); T.add(mesh(surf(S, 96, 8, true), RINGSCALE(), 'Points'), mesh(edge(S, 0, .013, 96), R, 'PointTrim'));
    const B = band((th) => .87 - .02 * cos(th), 1.3, .026, .004, .018); T.add(mesh(surf(B, 72, 10, true), RINGS(), 'Rings'), mesh(edge(B, 0, .015), R, 'RingTrim'));
    // a mantle of crossed wire over the shoulders
    const C = (u, v) => { const th = (u - .5) * TAU, k = 1 - v, y0 = 1.165 - .035 * cos(th * 2), rr = lerp(.17, .375, k ** .7); return [rr * sin(th), lerp(y0, 1.46, v), rr * lerp(.95, .82, k) * cos(th) + .012]; }; T.add(mesh(surf(C, 80, 10, true), NET(), 'Mantle'), mesh(edge(C, 0, .02, 80), R, 'MantleTrim'));
    arms(N, 1.08, (sh) => { const Q = turned([[.128, -.2], [.118, -.1], [.095, -.02], [.03, .02]]); sh.add(mesh(surf(Q, 26, 4, true), K, 'Sleeve'), mesh(hoop(.129, .015, -.2), R, 'SleeveTrim')); });
  },
  studded(N, T, body) { // the shape of the leather cuirass, with rows of steel studs
    CHEST.leather(N, T, body); const S = M.steel(), row = (y, off, n, a = PI) => Array.from({ length: n }, (_, i) => onRobe(lerp(-a, a, (i + .5) / n), y, off)), full = (y) => .042 * sin(PI * min(1, max(0, (y - .84) / .6))) ** .8;
    for (const [y, n, o] of [[1.27, 18, .014], [1.115, 20, .012], [1.005, 20, .014]]) studs(T, row(y, o + full(y), n), .0135, S);
    for (const s of [-1, 1]) studs(T, Array.from({ length: 8 }, (_, i) => onRobe(s * lerp(.5, 2.9, i / 7), .79, .057)), .0135, S);
    for (const s of [-1, 1]) studs(T, Array.from({ length: 5 }, (_, i) => onRobe(s * .37, .85 - i * .065, .055)), .012, S);
    for (const [L, s] of [['R', -1], ['L', 1]]) studs(N['shoulder' + L], [-1.1, -.55, 0, .55, 1.1].map((a) => [s * (.006 + .205 * cos(a) ** .8), .005 - .02 * cos(a), .15 * sin(a)]), .0135, S);
  },
  hard(N, T) { // pieces of blue leather, sewn, patched and buttoned together
    const B = BLUE(), H = BLUEHEM(), D = NAVY(), S = M.steel();
    T.add(mesh(surf(torso(() => .7), 48, 10, true), D, 'HardLeatherArmor'));
    for (const s of [-1, 1]) { const Q = shell(s * .13, s * PI, () => .6, () => .88, .016, .085); T.add(mesh(surf(Q, 32, 7), B, 'SkirtPanel'), trim(Q, .0085, D, 'PanelEdge', { right: 0 })); studs(T, Array.from({ length: 9 }, (_, i) => Q((i + .5) / 9, .06)), .011, S); T.add(mesh(ball(...Q(.05, .22), .02), S, 'Button')); }
    const W = band(() => .9, 1.32, .02, .004, .014); T.add(mesh(surf(W, 72, 8, true), H, 'Belly'));
    for (const s of [-1, 1]) { const Q = (u, v) => onRobe(s * lerp(1.45, -.5, u), lerp(1.17, .93, u ** .8) + (v - .5) * .085, .043 + (s > 0 ? .007 : 0)); T.add(mesh(surf(Q, 24, 2), H, 'CrossBand')); }
    const G = band(() => .845, .935, .046); T.add(mesh(surf(G, 72, 2, true), H, 'BeltBand'), mesh(edge(G, 0, .009), D, 'BeltEdge'), mesh(edge(G, 1, .009), D, 'BeltEdge'));
    const F = shell(-.92, .92, (k) => 1.04 + .24 * abs(k), () => 1.42, .054, .006); T.add(mesh(surf(F, 26, 8), hide('bib', '#357c9d', { ink: 'rgba(8,32,46,.7)' }), 'Bib'), trim(F, .01, D, 'BibEdge'));
    { const q = frame((u, v) => F(lerp(.05, .95, u), lerp(.09, 1, v)), { left: 0, right: 0, n: 30 }), white = memo('s-thread', () => flat('#d3eef6', .8)); for (let i = 1; i < q.length; i += 2) T.add(mesh(tube([q[i - 1], q[i]].map(([x, y, z]) => [x, y, z + .004]), .0045, 2, 4), white, 'Stitch')); }
    for (const y of [1.215, 1.15]) for (const d of [-1, 1]) T.add(mesh(tube([onRobe(-.07, y - d * .016, .064), onRobe(.07, y + d * .016, .064)], .0065, 3, 5), DARK(), 'Cross'));
    arms(N, 1.05, (sh, s) => { [[.142, -.075, .05], [.155, -.025, .07], [.16, .03, .055]].forEach(([R, y, out], i) => pauldron(sh, s, { R, y, out, top: .1, drop: .06, r: .0085 }, H, D)); studs(sh, [[s * .1, .075, .11], [s * .17, .02, .085]], .017, S); });
  },
  royal(N, T) { // a striped shirt under an open waistcoat of red and gold
    const C = SHIRT(), G = GOLD(), white = memo('s-white', () => flat('#f3ecea', .9, 0, two));
    const P = band(() => .66, 1.48, .004, .03, .012); T.add(mesh(surf(P, 64, 14, true), C, 'Shirt'), mesh(edge(P, 0, .011), white, 'ShirtHem'));
    for (const s of [-1, 1]) { const Q = shell(s * .4, s * PI, (k) => .8 - .02 * k, () => 1.43, .03, .03); T.add(mesh(surf(Q, 34, 12), VEST(), 'Vest'), trim(Q, .0155, G, 'VestTrim', { right: 0 })); }
    for (const y of [1.17, 1.04]) { const q = []; for (let i = 0; i <= 12; i++) { const k = i / 6 - 1; q.push(onRobe(k * .47, y - .055 * (1 - k * k), .05)); } T.add(mesh(tube(q, .0105, 26, 6), G, 'Rope')); for (const p of [q[0], q[12]]) T.add(mesh(ball(...p, .02), G, 'RopeEye')); }
    arms(N, .98, (sh, s, el) => {
      const Q = (u, v) => { const th = (u - .5) * TAU, y = lerp(-.3, .1, v), r = v > .62 ? .134 * sqrt(max(0, 1 - ((v - .62) / .38) ** 2)) : lerp(.112, .134, smooth(0, .62, v)) + .006 * sin(v * 24 + th * 2); return [r * sin(th), y, r * cos(th)]; }; sh.add(mesh(surf(Q, 28, 14, true), C, 'Sleeve'));
      el.add(mesh(surf(turned([[.104, -.1], [.128, -.085], [.128, -.035], [.112, .02]]), 26, 6, true), C, 'RolledCuff'), mesh(hoop(.113, .017, -.095), white, 'CuffRoll'));
      const A = (u, v) => { const a = (u - .5) * TAU, r = lerp(.137, .148, v); return [s * lerp(-.045, .02, v), r * cos(a) - .02, r * sin(a)]; }; sh.add(mesh(surf(A, 30, 2, true), VEST(), 'Armhole'), mesh(edge(A, 1, .012, 36), G, 'ArmholeTrim'));
    });
  },
});

// ---------------------------------------------------------------- waist: worn round the neck. The Royal one is a silk sash and comes out of hero.js
const ringed = (body, P, mat, lower, upper, r0, r1, name) => body.add(mesh(surf(P, 80, 18, true), mat, name), mesh(edge(P, 0, r0, 72), lower, 'BeltTrim'), mesh(edge(P, 1, r1, 72), upper, 'BeltRim'));
Object.assign(WAIST, {
  ornate(N, body) { ringed(body, collar(fit(N, .88, [[.37, 1.27], [.355, 1.305], [.295, 1.38], [.264, 1.45], [.272, 1.505]])), LATTICE(), GOLD(), GOLD(), .014, .018, 'OrnateBelt'); },
  holy(N, body) { // HyperLoot's War Belt: a steel collar with a dark cloak
    const P = collar(fit(N, .88, [[.345, 1.3], [.3, 1.37], [.268, 1.44], [.285, 1.505]]), (th) => .13 * smooth(.5, .05, abs(th))), G = GOLD(); ringed(body, P, STEEL(), G, G, .026, .015, 'WarBelt');
    for (let i = 0; i < 16; i++) { const p = P((i + .5) / 16, 0), k = 1.06, d = i === 7 || i === 8 ? .085 : .06; body.add(mesh(cone([p[0] * 1.02, p[1], p[2] * 1.02], [p[0] * k, p[1] - d, p[2] * k], .032, 4), G, 'Fringe')); }
    const back = N.back = node('BackCloth', 0, 1.2, -.27), len = 1.0; body.add(back);
    const Q = (u, v) => { const w = lerp(.4, .21, v), a = (u - .5) * 2; return [-a * w, -len * (1 - v) - .025 * cos(a * 5) * (1 - v), -.25 * (1 - v) ** .55 + .1 * a * a * (1 - v * .3) + .018 * sin(a * 9) * (1 - v) - .015]; }, q = []; for (let i = 0; i <= 26; i++) q.push(Q(i / 26, 0));
    back.add(mesh(surf(Q, 26, 16).translate(0, .16, .07), DIAMOND(), 'Cloak'), mesh(tube(q, .008, 52, 5).translate(0, .16, .07), G, 'CloakHem'));
  },
  plate(N, body) { ringed(body, collar(fit(N, .88, [[.36, 1.275], [.335, 1.32], [.29, 1.4], [.282, 1.5]]), (th) => .17 * smooth(.62, .04, abs(th))), BRIGHT(), GOLD(), JOINT(), .019, .012, 'PlatedBelt'); },
  ring(N, body) { ringed(body, collar(fit(N, .88, [[.385, 1.265], [.35, 1.315], [.295, 1.39], [.27, 1.46], [.275, 1.5]])), BLUEHEM(), NAVY(), hide('bluerim', '#3f88ab'), .013, .02, 'HeavyBelt'); const P = onRobe(.45, 1.27, .11); for (const d of [-1, 1]) body.add(mesh(tube([[P[0] - .03, P[1] - .022 * d, P[2]], [P[0] + .025, P[1] + .022 * d, P[2] - .01]], .009, 3, 5), DARK(), 'Patch')); },
  studded(N, body) { const P = collar(fit(N, .87, [[.36, 1.28], [.33, 1.33], [.288, 1.4], [.265, 1.46], [.268, 1.5]]), (th) => .13 * smooth(.2, .12, abs(th))); ringed(body, P, PAD(), PADRIM(), PADRIM(), .024, .026, 'StuddedLeatherBelt'); studs(body, Array.from({ length: 14 }, (_, i) => { const p = P((i + .5) / 14, .22); return [p[0] * 1.015, p[1], p[2] * 1.015]; }), .013, M.steel()); },
  hard(N, body) { ringed(body, collar(fit(N, .87, [[.375, 1.265], [.35, 1.31], [.298, 1.385], [.27, 1.45], [.262, 1.505]])), hide('russet', '#a9653f', { swirls: 6 }), UMBERRIM(), UMBERRIM(), .013, .017, 'HardLeatherBelt'); },
});

// ---------------------------------------------------------------- head. Ornate and Plate close over the face and bring their own eyes
function helm({ lo = 1.41, chin = .055, hi = 1.86, R = .2, nose = .032, dome = .5, pow = 2.4 }) {
  const low = (th) => lo - chin * max(0, cos(th)) ** 5, P = (u, v, off = 0) => { const th = (u - .5) * TAU, f = max(0, cos(th)), k = v < dome ? 1 : sqrt(max(0, 1 - ((v - dome) / (1 - dome)) ** pow)), b = lerp(.965, 1, smooth(0, .4, v)); return [(R + off) * k * b * sin(th), lerp(low(th), hi, v), (R + .012 + nose * f ** 4 + off) * k * b * cos(th) + .008]; };
  return { P, at: (th, y, off = 0) => P(th / TAU + .5, (y - low(th)) / (hi - low(th)), off) };
}
const path = (at, list, off, r, mat, name, closed = false, seg = list.length * 8) => mesh(tube(list.map(([a, y]) => at(a, y, off)), r, seg, 6, closed), mat, name);
const eyes = (H, at, a, y, colour) => { for (const s of [-1, 1]) { const e = mesh(ball(...at(s * a, y, .006), .021, .018, .009), shine(colour, 1.8), 'Eyes'); e.castShadow = false; H.add(e); } };
Object.assign(HEAD, {
  ornate(N, H) {
    const { P, at } = helm({ chin: .085, hi: 1.87, nose: .045 }), S = STEEL(), G = GOLD();
    H.add(mesh(surf(P, 60, 26, true), S, 'OrnateHelm'), mesh(edge(P, 0, .015, 72), G, 'HelmTrim'), path(at, [[0, 1.34], [0, 1.45], [0, 1.6], [0, 1.72], [0, 1.8]], .006, .017, G, 'Ridge'));
    for (const s of [-1, 1]) {
      H.add(mesh(surf((u, v) => at(s * lerp(.09, .62, u), 1.632 + .035 * u + (v - .5) * .085 * sin(PI * lerp(.1, .95, u)) ** .7, .007), 14, 4), DARK(), 'Visor'));
      H.add(path(at, [[0, 1.725], [s * .16, 1.672], [s * .42, 1.7], [s * .72, 1.735]], .011, .017, G, 'Brow'), path(at, [[s * .08, 1.6], [s * .25, 1.578], [s * .46, 1.6], [s * .7, 1.68]], .01, .014, G, 'Cheek'), path(at, [[s * .46, 1.595], [s * .52, 1.555], [s * .44, 1.515], [s * .32, 1.525], [s * .33, 1.56]], .01, .011, G, 'Scroll'));
      H.add(path(at, [[0, 1.815], [s * .35, 1.765], [s * .8, 1.76], [s * 1.3, 1.775]], .006, .015, G, 'BrowBand'), path(at, [[s * 1.35, 1.42], [s * 1.35, 1.6], [s * 1.35, 1.76]], .008, .022, G, 'SidePost'));
      for (const a of [.2, .31, .42]) H.add(mesh(surf((u, v) => at(s * (a + (u - .5) * .045), 1.425 + .02 * a + v * .065, .005), 2, 3), DARK(), 'Slit'));
    }
    eyes(H, at, .3, 1.64, '#ffd76a');
    // the tall fin
    const fin = (u, v) => { const a = lerp(-.62, 1.0, u), h = .205 + v * lerp(.17, .05, u) * smooth(0, .12, u) ** .5; return [0, 1.655 + h * cos(a), -h * sin(a) + .01]; }; for (const x of [-.013, .013]) H.add(mesh(surf(fin, 20, 3).translate(x, 0, 0), S, 'Fin')); H.add(mesh(tube([...Array(5)].map((_, i) => fin(.02, i / 4)).concat([...Array(12)].map((_, i) => fin((i + 1) / 12, 1))), .016, 40, 6), G, 'FinTrim'));
  },
  holy(N, H) { // HyperLoot's Ancient Helm: open in front, the mask looks out
    const S = STEEL(), G = GOLD(), R = (y) => .214 - .012 * smooth(1.6, 1.4, y), open = (y) => lerp(.5, .82, smooth(1.585, 1.605, y)), pt = (th, y, off = 0) => [(R(y) + off) * sin(th), y, (R(y) + .004 + off) * cos(th) + .008], m = (th) => { const t = min(1, abs(th) / .82); return 1.745 + .065 * sin(PI * min(1, t * 1.05)) ** .8 - .03 * t * t; };
    H.add(mesh(surf((u, v) => { const y = lerp(1.385, 1.77, v), a = open(y); return pt(lerp(a, TAU - a, u), y - .035 * (1 - v) ** 4 * smooth(1.4, .5, min(lerp(a, TAU - a, u), TAU - lerp(a, TAU - a, u)))); }, 52, 22), S, 'AncientHelm'));
    H.add(mesh(surf((u, v) => { const th = (u - .5) * TAU, y0 = abs(th) < .82 ? m(th) : 1.715, a = v * PI / 2, c = cos(a) ** .75; return [.214 * c * sin(th), lerp(y0, 1.925, sin(a)), .218 * c * cos(th) + .008]; }, 72, 14, true), S, 'HelmDome'));
    const q = [[.5, 1.36], [.5, 1.45], [.5, 1.585], [.82, 1.61], [.8, 1.69]].map(([a, y]) => pt(a, y, .004)); for (let i = 0; i <= 16; i++) { const th = lerp(.72, -.72, i / 16); q.push(pt(th, m(th), .004)); } q.push(...[[-.8, 1.69], [-.82, 1.61], [-.5, 1.585], [-.5, 1.45], [-.5, 1.36]].map(([a, y]) => pt(a, y, .004)));
    H.add(mesh(tube(q, .017, 120, 6), G, 'HelmTrim')); const hem = []; for (let i = 0; i <= 40; i++) { const a = lerp(.5, TAU - .5, i / 40); hem.push(pt(a, 1.385 - .035 * smooth(1.4, .5, min(a, TAU - a)))); } H.add(mesh(tube(hem, .012, 80, 5), G, 'HelmHem'));
  },
  plate(N, H) { // HyperLoot's Great Helm
    const { P, at } = helm({ lo: 1.42, chin: .065, hi: 1.82, R: .198, nose: .03, dome: 2 }), S = metal('bucket', '#a7a59f', { cracks: 5 }), G = GOLD(), K = DARK();
    H.add(mesh(surf(P, 56, 12, true), S, 'GreatHelm'), mesh(edge(P, 0, .009, 72), JOINT(), 'HelmEdge'));
    const top = turned([[.208, 1.795], [.212, 1.84], [.206, 1.885]], 1.06); H.add(mesh(surf(top, 48, 4, true), STEEL(), 'TopBand'), mesh(new THREE.CylinderGeometry(.205, .205, .012, 40).scale(1, 1, 1.06).translate(0, 1.88, 0), S, 'Lid'), mesh(edge(top, 0, .007, 48), JOINT(), 'BandEdge')); studs(H, Array.from({ length: 14 }, (_, i) => { const a = (i + .5) / 14 * TAU; return [.213 * sin(a), 1.84, .226 * cos(a)]; }), .014, BRIGHT());
    for (const s of [-1, 1]) {
      H.add(mesh(surf((u, v) => at(s * lerp(.06, .66, u), 1.665 + (v - .5) * .062, .006), 12, 2), K, 'Visor'), path(at, [[s * .06, 1.697], [s * .35, 1.7], [s * .62, 1.695], [s * .7, 1.665], [s * .62, 1.635], [s * .35, 1.63], [s * .06, 1.633]], .008, .0125, G, 'VisorTrim'));
      for (const [a, ys] of [[.2, [1.47, 1.515, 1.56]], [.34, [1.49, 1.535, 1.58]], [.48, [1.5, 1.545, 1.59]], [.62, [1.52, 1.565]]]) for (const y of ys) H.add(mesh(ball(...at(s * a, y, 0), .008), K, 'Hole'));
    }
    eyes(H, at, .3, 1.665, '#7ff0ff'); const bar = (u, v) => at(lerp(-1, 1, u) * lerp(.075, .055, v) * (v > .92 ? (1 - v) / .08 : 1), lerp(1.415, 1.79, v), .016); H.add(mesh(surf(bar, 4, 14), G, 'Bar'), mesh(ball(...at(0, 1.44, .018), .012), K, 'BarRivet'));
  },
  ring(N, H) { // HyperLoot's Helm: a round cap with a nose guard
    const T = metal('teal', '#587f86', { rough: .5, shiny: .45, cracks: 5 }), S = STEEL(), D = (u, v) => { const th = (u - .5) * TAU, a = v * PI / 2; return [.216 * cos(a) * sin(th), 1.76 + .2 * sin(a), .222 * cos(a) * cos(th) + .004]; }, B = turned([[.226, 1.715], [.229, 1.755], [.224, 1.8]], 1.03);
    H.add(mesh(surf(D, 48, 14, true), T, 'Helm'), mesh(surf(B, 48, 4, true), S, 'HelmBand'), mesh(edge(B, 0, .009, 48), S, 'BandEdge'), mesh(edge(B, 1, .009, 48), S, 'BandEdge'));
    const r = []; for (let i = 0; i <= 20; i++) { const a = lerp(.12, PI - .12, i / 20); r.push([0, 1.76 + .204 * sin(a), .226 * cos(a) + .004]); } H.add(mesh(tube(r, .012, 40, 6), S, 'HelmRidge')); studs(H, Array.from({ length: 12 }, (_, i) => { const a = (i + .5) / 12 * TAU; return [.231 * sin(a), 1.757, .238 * cos(a)]; }), .014, memo('s-bluestud', () => flat('#6fa3b3', .3, .6)));
    H.add(mesh(surf((u, v) => { const a = (u - .5) * 2, w = .034 * sqrt(max(0, 1 - max(0, (.3 - v) / .3) ** 2)); return [a * w, lerp(1.64, 1.76, v), .238 - .012 * a * a - .01 * (1 - v)]; }, 8, 8), S, 'NoseGuard'));
  },
  studded(N, H) { // HyperLoot's War Cap: a kettle hat on a leather strap
    const S = metal('kettle', '#9ea1a6', { rough: .28, cracks: 4 }), dome = (u, v) => { const th = (u - .5) * TAU, a = v * PI / 2; return [.21 * cos(a) ** .85 * sin(th), 1.765 + .21 * sin(a), .215 * cos(a) ** .85 * cos(th)]; }, brim = turned([[.335, 1.7], [.3, 1.722], [.25, 1.75], [.208, 1.785]], 1.03);
    H.add(mesh(surf(dome, 48, 14, true), S, 'WarCap'), mesh(surf(brim, 56, 6, true), S, 'Brim'), mesh(edge(brim, 0, .01, 56), BRIGHT(), 'BrimEdge'), mesh(hoop(.212, .009, 1.785, 1.03), JOINT(), 'DomeSeam'));
    for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * TAU, q = []; for (let j = 0; j <= 8; j++) { const p = dome(a / TAU + .5, j / 8 * .92); q.push([p[0] * 1.01, p[1], p[2] * 1.01]); } H.add(mesh(tube(q, .006, 16, 5), JOINT(), 'Rib')); studs(H, [.12, .5].map((v) => { const p = dome(a / TAU + .5 + .035, v); return [p[0] * 1.015, p[1], p[2] * 1.015]; }), .012, BRIGHT()); }
    H.add(mesh(tube([[-.2, 1.74, .04], [-.205, 1.62, .07], [-.165, 1.48, .13], [0, 1.395, .185], [.165, 1.48, .13], [.205, 1.62, .07], [.2, 1.74, .04]], .0125, 48, 6), TAN(), 'ChinStrap'));
  },
  hard(N, H) { // HyperLoot's Cap, with a black feather
    const C = weave('cap', '#8d565c', () => {}, .96), D = memo('s-capband', () => flat('#6d3e45', .95, 0, two)), g = new THREE.SphereGeometry(1, 36, 18), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), th = Math.atan2(x, z); p.setXYZ(i, x * (.262 + .008 * sin(th * 5)), y * .098 + .02 * sin(x * 3 + 1) * max(0, y), z * (.25 + .008 * cos(th * 4))); } g.computeVertexNormals();
    H.add(mesh(g.rotateX(-.1).rotateZ(.2).translate(-.025, 1.868, -.012), C, 'Cap'), mesh(surf(turned([[.196, 1.755], [.206, 1.79], [.2, 1.84]], 1.03), 40, 4, true), D, 'CapBand'), mesh(hoop(.198, .013, 1.757, 1.03), D, 'CapRim'));
    const q = (t) => [.19 + .17 * t, 1.83 + .2 * t - .05 * t * t, .05 - .2 * t], F = memo('s-feather', () => flat('#15151a', .7, 0, two)); H.add(mesh(surf((u, v) => { const c = q(v), w = .042 * sin(PI * min(1, v * .92 + .08)) ** .6 * (u - .5) * 2 * (1 + .12 * sin(v * 60)); return [c[0] - w * .6, c[1] + w * .75, c[2] - .012 * (u - .5) ** 2]; }, 4, 40), F, 'Feather'), mesh(tube([q(0), q(.5), q(1)], .005, 16, 5), memo('s-quill', () => flat('#4a4a52', .6)), 'Quill'));
  },
  royal(N, H) {
    const G = GOLD(), B = turned([[.206, 1.765], [.21, 1.8], [.222, 1.85]], 1.03), gem = memo('s-sapphire', () => flat('#2f9bf0', .12, .1, { emissive: '#1a6fd0', emissiveIntensity: .5, flatShading: true }));
    H.add(mesh(surf(B, 56, 5, true), memo('s-goldband', () => flat('#c9821c', .35, .9, two)), 'Crown'), mesh(edge(B, 0, .017, 56), G, 'CrownRim'), mesh(edge(B, 1, .012, 56), G, 'CrownRim'), mesh(surf((u, v) => { const th = (u - .5) * TAU, a = v * PI / 2; return [.2 * cos(a) * sin(th), 1.81 + .085 * sin(a), .205 * cos(a) * cos(th)]; }, 32, 8, true), weave('velvet', '#7c1218', () => {}, .95), 'CrownVelvet'));
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, d = (r, y) => [r * sin(a), y, r * 1.03 * cos(a)], b = a + PI / 8, e = (r, y) => [r * sin(b), y, r * 1.03 * cos(b)], g = d(.226, 1.808);
      H.add(mesh(horn([d(.218, 1.845), d(.232, 1.92), d(.266, 2.0)], .036, .008, 12, 8), G, 'Spike'), mesh(ball(...d(.27, 2.012), .019), G, 'SpikeBall'), mesh(new THREE.OctahedronGeometry(1).scale(.017, .032, .017).translate(...e(.23, 1.895)), G, 'Lily'), mesh(new THREE.OctahedronGeometry(1).scale(.021, .031, .021).translate(...g), gem, 'Sapphire')); }
  },
});

// ---------------------------------------------------------------- hands and feet
const cuff = (ha, prof, mat, rims, name) => { ha.add(mesh(surf(turned(prof), 26, prof.length * 2, true), mat, name)); for (const [r, w, y, m] of rims) ha.add(mesh(hoop(r, w, y), m, 'CuffRing')); }, plateOn = (ha, mat) => ha.add(mesh(ball(0, -.07, -.03, .083, .072, .047), mat, 'HandPlate'));
const knuckles = (ha, mat) => { for (let f = 0; f < 4; f++) ha.add(mesh(ball((f - 1.5) * .043, -.118, -.018, .021, .018, .022), mat, 'Knuckle')); };
Object.assign(HAND, {
  ornate(ha) { cuff(ha, [[.092, -.02], [.1, .03], [.097, .1]], STEEL(), [[.099, .011, -.01, JOINT()], [.103, .011, .04, JOINT()], [.098, .014, .1, BRIGHT()]], 'OrnateGauntlets'); plateOn(ha, STEEL()); knuckles(ha, BRIGHT()); },
  holy(ha) { cuff(ha, [[.09, -.02], [.098, .04], [.106, .1]], IVORY(), [[.107, .015, .1, GOLD()], [.092, .01, -.015, GOLD()]], 'HolyGauntlets'); plateOn(ha, IVORY()); knuckles(ha, IVORY()); },
  plate(ha) { const W = WARM(), P = (u, v) => { const th = (u - .5) * TAU, r = lerp(.09, .122, v) * (1 + .05 * abs(sin(th * 3))); return [r * sin(th), lerp(-.02, .1 + .03 * cos(th * 2), v), r * cos(th)]; }; ha.add(mesh(surf(P, 36, 5, true), W, 'Gauntlets'), mesh(edge(P, 1, .008, 36), JOINT(), 'CuffRing'), mesh(hoop(.094, .012, 0), JOINT(), 'CuffRing')); plateOn(ha, W); knuckles(ha, W); },
  ring(ha) { cuff(ha, [[.088, -.025], [.098, .03], [.124, .115]], BRONZE(), [[.124, .009, .115, BRONZE()], [.091, .009, -.015, JOINT()]], 'HeavyGloves'); studs(ha, Array.from({ length: 8 }, (_, i) => { const a = (i + .5) / 8 * TAU; return [.121 * sin(a), .092, .121 * cos(a)]; }), .008, JOINT()); plateOn(ha, BRONZE()); },
  studded(ha) { cuff(ha, [[.092, -.02], [.1, .035], [.102, .105]], M.tooled(3), [[.103, .013, .105, TAN()], [.094, .011, -.012, TAN()]], 'StuddedLeatherGloves'); studs(ha, Array.from({ length: 9 }, (_, i) => { const a = (i + .5) / 9 * TAU; return [.103 * sin(a), .045, .103 * cos(a)]; }), .0115, M.steel()); },
  hard(ha, s) { cuff(ha, [[.092, -.02], [.102, .04], [.104, .105]], OCHRE(), [[.104, .013, .105, OCHRERIM()], [.095, .013, 0, OCHRERIM()]], 'HardLeatherGloves'); ha.add(mesh(new THREE.BoxGeometry(.03, .026, .02).translate(s * .07, 0, -.075), M.steel(), 'Buckle')); },
  royal(ha) { const D = memo('s-darkglove', () => flat('#54483d', .75, 0, two)); cuff(ha, [[.088, -.02], [.096, .04], [.102, .09]], D, [[.102, .012, .09, D]], 'Gloves'); },
});
const shaft = (kn, prof, mat, rims, name) => { kn.add(mesh(surf(turned(prof, 1.05), 30, prof.length * 3, true), mat, name)); for (const [r, w, y, m] of rims) kn.add(mesh(hoop(r, w, y, 1.05), m, 'BootTrim')); }, toecap = (kn, mat, name = 'ToeCap') => kn.add(mesh(surf((u, v) => { const th = (u - .5) * PI * 1.05, a = v * PI / 2, c = cos(a) ** .55; return [.13 * c * sin(th), -.345 + .117 * sin(a), (.118 + .135 * max(0, cos(th))) * c * cos(th) + .024]; }, 18, 8), mat, name));
Object.assign(FOOT, {
  ornate(kn) { const Q = (u, v) => { const th = (u - .5) * TAU, r = lerp(.124, .143, v); return [r * sin(th), lerp(-.2, .0 + .045 * max(0, cos(th)) ** 6, v), r * cos(th) * 1.05]; }; kn.add(mesh(surf(Q, 40, 8, true), SCROLL(), 'OrnateGreaves'), mesh(edge(Q, 1, .012, 40), BRIGHT(), 'BootTrim'), mesh(edge(Q, 0, .01, 40), BRIGHT(), 'BootTrim')); shaft(kn, [[.12, -.265], [.118, -.2]], GOLD(), [], 'AnkleBand'); toecap(kn, STEEL()); },
  holy(kn) { shaft(kn, [[.118, -.27], [.122, -.15], [.134, -.02]], IVORY(), [[.13, .008, -.09, SEAM()]], 'HolyGreaves'); shaft(kn, [[.137, -.055], [.142, .0]], GOLD(), [[.141, .013, .0, GOLD()]], 'GreaveTop'); toecap(kn, IVORY()); kn.add(mesh(hoop(.123, .012, -.235, 1.1).rotateX(.18), GOLD(), 'BootStrap')); },
  plate(kn) { const W = WARM(); shaft(kn, [[.118, -.27], [.124, -.16], [.134, -.07]], W, [], 'Greaves'); shaft(kn, [[.142, -.1], [.15, -.05], [.144, .005]], metal('fold', '#b0a792', { rough: .45, shiny: .45, cracks: 8 }), [[.144, .009, .005, JOINT()], [.142, .009, -.1, JOINT()]], 'GreaveFold'); toecap(kn, W); },
  ring(kn, s) { const U = UMBER(), E = UMBERRIM(); shaft(kn, [[.119, -.27], [.126, -.15], [.136, -.03]], U, [[.14, .026, -.005, E], [.137, .011, -.055, E]], 'HeavyBoots'); for (let i = 0; i < 3; i++) kn.add(mesh(new THREE.CapsuleGeometry(.008, .05, 3, 6).rotateZ(PI / 2 + .3).translate(0, -.1 - i * .045, .138 - i * .004), memo('s-lace', () => flat('#c9a27c', .8)), 'Lace')); },
  studded(kn) { const Q = [[.119, -.27], [.126, -.15], [.138, 0]]; shaft(kn, Q, M.tooled(3), [[.139, .014, 0, TAN()], [.123, .012, -.2, TAN()]], 'StuddedLeatherBoots'); const V = (u) => { const a = (u - .5) * 2; return [.139 * sin(a * 1.2), -.055 - .055 * (1 - abs(a)), .146 * cos(a * 1.2) + .003]; }; kn.add(mesh(tube([...Array(9)].map((_, i) => V(i / 8)), .011, 20, 5), TAN(), 'Chevron')); studs(kn, Array.from({ length: 10 }, (_, i) => { const a = (i + .5) / 10 * TAU; return [.128 * sin(a), -.155, .134 * cos(a)]; }), .0115, M.steel()); },
  hard(kn, s) { shaft(kn, [[.119, -.27], [.126, -.15], [.137, 0]], OCHRE(), [[.138, .015, 0, OCHRERIM()]], 'HardLeatherBoots'); for (const y of [-.06, -.125]) kn.add(mesh(new THREE.BoxGeometry(.022, .032, .075).translate(s * (.138 + (y + .06) * .08), y, .01), OCHRERIM(), 'BootStrap'), mesh(new THREE.BoxGeometry(.01, .024, .024).translate(s * (.151 + (y + .06) * .08), y, .01), M.steel(), 'Buckle')); },
  royal(kn) { const W = memo('s-maroon', () => flat('#7d3540', .85, 0, two)), Z = (u, v) => { const th = (u - .5) * TAU, r = lerp(.15, .137, v); return [r * sin(th), lerp(-.1 - .022 * abs(sin(th * 4)), 0, v), r * cos(th) * 1.05]; }; kn.add(mesh(surf(Z, 48, 5, true), W, 'Shoes'), mesh(edge(Z, 0, .007, 48), memo('s-shoeedge', () => flat('#a85a64', .8)), 'BootTrim'), mesh(edge(Z, 1, .013, 40), W, 'BootTrim')); },
});

// ---------------------------------------------------------------- Wayfarer: the item art that no other set has. Leather Cap, Leather Armor, Leather Belt, Wool Gloves, Wool Shoes
const STRAP = () => hide('strap', '#92703a', { ink: 'rgba(58,38,10,.75)', rough: .5 }), STRAPRIM = () => memo('s-straprim', () => flat('#b08d50', .6, 0, two)), PATCH = () => hide('patch', '#4d3513', { stitch: '#b89a52', seam: [0, 1] });
const knit = (id, base) => weave(id, base, (p) => { for (let i = 0; i < 30; i++) { const q = []; for (let j = 0; j <= 18; j++) q.push([j / 18, i / 28 - .02 + .03 * sin(j * .8 + i * .22) + .018 * sin(j * 1.9 + i)]); p.line(q, 3, 'rgba(92,66,38,.5)', { up: -1 }); } }, .95), WOOL = () => knit('wool', '#cdb78f'), WOOLRIM = () => memo('s-woolrim', () => flat('#dbc9a6', .95, 0, two));
const patch = (th, y, w, h, turn, off) => surf((u, v) => { const a = (u - .5) * w, b = (v - .5) * h; return onRobe(th + (a * cos(turn) - b * sin(turn)) / .27, y + a * sin(turn) + b * cos(turn), off); }, 8, 3);
CHEST.wayfarer = (N, T) => { // straps of leather wound round the body, held by darker patches
  const S = STRAP(), E = STRAPRIM(), K = PATCH();
  T.add(mesh(surf(torso(() => .75), 48, 12, true), BLACK(), 'LeatherArmor'));
  for (const [y, h, tilt, turn, off, lip] of [[.665, .16, .012, .4, .014, .05], [.8, .125, .022, 2.6, .022, .008], [.905, .135, .018, .3, .03, .004], [1.03, .1, .03, 2.2, .026, .002], [1.125, .1, .026, -.3, .032, .002], [1.225, .11, .03, 1.2, .026, 0]]) {
    const Q = (u, v) => { const th = (u - .5) * TAU; return onRobe(th, y + tilt * sin(th + turn) + h * v, off + lip * (1 - v) ** 2 + .006 * sin(PI * v)); }; T.add(mesh(surf(Q, 72, 5, true), S, 'Strap'), mesh(edge(Q, 0, .0065, 72), E, 'StrapEdge'), mesh(edge(Q, 1, .0065, 72), E, 'StrapEdge')); }
  for (const [th, y, w, h, turn] of [[-.62, .93, .13, .036, -.12], [-.18, .95, .12, .036, -.25], [.02, .895, .14, .036, .2], [.55, .925, .2, .038, -.25], [-.12, .8, .036, .12, .25], [.85, .8, .034, .11, -.1], [2.6, .92, .16, .036, .2]]) T.add(mesh(patch(th, y, w, h, turn, .046), K, 'Patch'));
  arms(N, 1.04, (sh, s) => { pauldron(sh, s, { R: .142, y: -.03, top: .1, drop: .08, out: .05, r: .008 }, S, E); pauldron(sh, s, { R: .155, y: .015, top: .12, drop: .05, out: .085, r: .009 }, hide('flap', '#94745a', { ink: 'rgba(58,38,20,.6)' }), E); });
};
WAIST.wayfarer = (N, body) => { const S = STRAP(), E = STRAPRIM(); for (const [prof, tilt] of [[[[.385, 1.262], [.352, 1.315], [.315, 1.37]], .008], [[[.318, 1.375], [.29, 1.42], [.272, 1.47], [.275, 1.51]], -.012]]) { const P0 = collar(fit(N, .87, prof)), P = (u, v) => { const p = P0(u, v); p[1] += tilt * sin((u - .5) * TAU); return p; }; ringed(body, P, S, E, E, .01, .01, 'LeatherBelt'); }
  const at = collar(fit(N, .9, [[.36, 1.3], [.32, 1.37], [.298, 1.44]])); for (const u of [.565, .605]) body.add(mesh(surf((a, b) => at(u + (a - .5) * .024 + (b - .5) * .03, b), 3, 6), PATCH(), 'Patch')); };
HEAD.wayfarer = (N, H) => { // a leather cap down to the jaw, tied under the chin
  const C = weave('coif', '#ad4a33', (p) => { for (let i = 0; i < 9; i++) p.line([[i / 9 + .05, 0], [i / 9 + .05, 1]], 5, 'rgba(60,18,10,.75)', { up: -1 }); for (let i = 0; i < 60; i++) p.line([[i / 60, .3 * (i % 3) / 2], [i / 60 + .004, .55 + .2 * (i % 4) / 3]], 2, 'rgba(255,170,140,.28)'); }, .75), E = memo('s-coifrim', () => flat('#c2614a', .8, 0, two));
  const P = (n, v, k = 1) => { const a = n * lerp(A, PI, smooth(.12, .5, v)), f = lerp(.9, PI, v), q = sin(f) ** (f > PI / 2 ? .8 : 1), up = cos(a), low = up > 0 ? .25 : .235; return [.21 * k * q * sin(a) * (1 + .05 * max(0, -up)), 1.618 + low * k * q * up, .212 * k * cos(f) + .006 + .012 * sin(f) * max(0, up)]; }, A = 2.45; // n: from jaw (-1) over the top to the other jaw (1). Open below the chin, closed behind
  H.add(mesh(surf((u, v) => P(1 - u * 2, 1 - v), 60, 24), C, 'LeatherCap'), mesh(surf((u, v) => P(u * 2 - 1, (1 - v) * .85, .955), 48, 14), memo('s-coifin', () => flat('#35120c', .95, 0, two)), 'CapLining'));
  const rim = []; for (let i = 0; i <= 40; i++) rim.push(P(i / 20 - 1, 0)); H.add(mesh(tube(rim, .0165, 90, 6), E, 'CapRim')); const hem = [[], []]; for (let i = 0; i <= 10; i++) { hem[0].push(P(1, i / 20)); hem[1].push(P(-1, i / 20)); } hem.forEach((q) => H.add(mesh(tube(q, .011, 24, 5), E, 'CapHem')));
  const j = rim[0], k = rim[40]; H.add(mesh(tube([j, [j[0] * .62, j[1] - .052, j[2] + .03], [0, 1.375, .19], [k[0] * .62, k[1] - .052, k[2] + .03], k], .007, 40, 5), E, 'Strings')); for (const s of [-1, 1]) H.add(mesh(tube([[0, 1.375, .19], [s * .03, 1.362, .2], [s * .036, 1.33, .2]], .0085, 10, 5), E, 'Bow')); H.add(mesh(ball(0, 1.375, .193, .013), E, 'Knot'));
};
HAND.wayfarer = (ha) => { cuff(ha, [[.092, -.025], [.106, .03], [.104, .1]], WOOL(), [[.103, .016, .1, WOOLRIM()], [.095, .012, -.02, WOOLRIM()]], 'WoolGloves'); ha.add(mesh(ball(0, -.075, -.004, .095, .09, .062), WOOL(), 'WoolPalm')); };
FOOT.wayfarer = (kn) => { shaft(kn, [[.122, -.28], [.126, -.18], [.128, -.1]], WOOL(), [], 'WoolShoes'); shaft(kn, [[.143, -.135], [.155, -.08], [.15, -.01]], WOOL(), [[.147, .018, -.005, WOOLRIM()], [.143, .012, -.135, WOOLRIM()]], 'WoolFold'); toecap(kn, WOOL()); };