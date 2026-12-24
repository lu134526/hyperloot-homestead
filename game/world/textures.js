import * as THREE from 'three/webgpu';
import { make, hex, mix, mul, SURFACE, spriteAtlas, stem, disc } from '../engine/textures.js';
import { S, H, TEXEL, OAK, rng, hash2, noise, fbm, clamp, smooth, pondD, pathD, houseD, bedD } from './layout.js';

// ---------------------------------------------------------------- lawn, seen from above
export const GREENS = ['#2c6040', '#3b7a42', '#4f9443', '#6bad48', '#8cc250'].map(hex);

export function groundTexture() {
  const N = S * 2 * TEXEL;
  const dirt = ['#6b4a38', '#80593f', '#976c49', '#ab8156'].map(hex);
  const soil = ['#3d2a2b', '#4d3530', '#5e4236'].map(hex);
  const sand = ['#8d7757', '#a89067', '#c2ab7c'].map(hex);
  const mud = ['#2c4b4c', '#38605a', '#54786a'].map(hex);
  return make(N, N, (set) => {
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = (i + 0.5) / TEXEL - S, z = (j + 0.5) / TEXEL - S;
      const h = hash2(i, j);
      const n = fbm(x * 0.75 + 3, z * 0.75 + 5);
      let c = GREENS[clamp(Math.floor((n - 0.2) * 7.5 + (h - 0.5) * 0.9), 0, 4)];
      const pd = pathD(x, z) + (noise(x * 4, z * 4) - 0.5) * 0.35;
      if (pd < 0) c = dirt[clamp(Math.floor(1.3 + (noise(x * 3, z * 3) - 0.3) * 3 + (h - 0.5)), 0, 3)];
      else if (pd < 0.1) c = GREENS[0];
      const bd = bedD(x, z);
      if (bd < 0) c = soil[Math.floor(((x * 3.2 + 50) % 1) * 1.6 + h * 1.3)] || soil[2];
      const w = pondD(x, z) + (noise(x * 5, z * 5) - 0.5) * 0.16;
      if (w < 0.17) c = sand[clamp(Math.floor(h * 1.7 + noise(x * 4, z * 4) * 1.8), 0, 2)];
      if (w < -0.1) c = mud[clamp(Math.floor(2.4 + w * 4 + h * 0.8), 0, 2)];
      // painted contact shade
      let ao = 1;
      ao *= 1 - 0.42 * (1 - smooth(-0.05, 0.5, houseD(x, z)));
      ao *= 1 - 0.38 * (1 - smooth(0.2, 1.0, Math.hypot(x - OAK.x, z - OAK.z)));
      ao = Math.round(ao * 9 + (h - 0.5) * 0.7) / 9;
      set(i, j, [c[0] * Math.pow(ao, 1.25), c[1] * ao, c[2] * Math.pow(ao, 0.75)]);
    }
  }, SURFACE);
}

// ---------------------------------------------------------------- the sides: earth, a buried ruin, and dark rock with crystal in it
const crust = ['#33222f', '#45303a', '#573c42'].map(hex);
const earth = ['#5a3a42', '#6f4748', '#85564f', '#9a6a58'].map(hex);
const brick = ['#4d4768', '#625b80', '#777097', '#8f88ae', '#aaa3c4'].map(hex);
const night = ['#211d3c', '#2d2850', '#3b3566', '#4c457e'].map(hex);
const GOLD = ['#8a5a28', '#e0a13a', '#ffd86a'].map(hex), TEAL = ['#2f6a72', '#4f9a96'].map(hex);
// what has been lost down there, one letter for every pixel
const INK = { k: '#1d1830', b: '#7a4a36', B: '#a26a45', g: '#e0a13a', y: '#ffe07a', w: '#e8e0d0', s: '#a8a0b8', c: '#4fe0f0', v: '#a86bf0', V: '#e8c8ff', r: '#e0483a', p: '#ff9a82' };
const LOST = {
  chest: ['.kkkkkkkk.', 'kBBBggBBBk', 'kBBBggBBBk', 'kgggyygggk', 'kbbbyybbbk', 'kbbbggbbbk', 'kbbbbbbbbk', '.kkkkkkkk.'],
  sword: ['......kk', '.....kwk', '....kwsk', 'kk.kwsk.', 'kgkwsk..', '.kgsk...', '..kgk...', '.kbkgk..', 'kbk.kk..', 'kk......'],
  skull: ['.kkkkk.', 'kwwwwwk', 'kwkwkwk', 'kwwwwwk', '.kwswk.', '.kkkkk.'],
  potion: ['..kkk..', '..kBk..', '..ksk..', '.krrrk.', 'krrprrk', 'krprrrk', '.kkkkk.'],
  coins: ['..kk....', '.kyyk...', '.kggkkk.', 'kkkkyyyk', 'kyykgggk', 'kggkkkkk', '.kk.....'],
  gem: ['.kkkkk.', 'kVvvvVk', 'kvVvVvk', '.kvVvk.', '..kvk..', '...k...'],
};
const RUNES = ['101111101', '010111010', '110011110', '011010110', '111010111'];
const HOLES = [[-1.35, 1.45, -2.9, -1.2], [-2.5, 1.7, -3.5, -1.1], [1, 1.2, -3.8, -1.3], [0.5, 1.8, -3.8, -1.1]]; // the hollow in each side: centre, half width, floor, top

export function sideTexture(face) {
  const W = S * 2 * TEXEL, HH = H * TEXEL, r = rng(100 + face * 17), at = (i) => face * W + i; // counted all the way round, so that everything lines up at the corners
  const wave = (i) => { const a = (at(i) / (W * 4)) * Math.PI * 2; return Math.sin(a * 3 + 1) * 2.4 + Math.sin(a * 8) * 1.4 + Math.sin(a * 17 + 2) * 0.8; };
  const TOP = 21, LOW = 42; // where the ruin begins and ends
  // the nearest of a scatter of points, and how far the second nearest is behind: clods of earth and slabs of rock
  const cells = (x, y, cw, ch, k) => { const cx = Math.floor(x / cw), cy = Math.floor(y / ch); let a = 99, b = 99, id = 0; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const n = cx + u, m = cy + v, h = hash2(n * 7 + k, m * 13 + k), dx = (n + 0.15 + h * 0.7) * cw - x, dy = ((m + 0.15 + hash2(m * 5 + k, n * 11) * 0.7) * ch - y) * (cw / ch), d = Math.hypot(dx, dy); if (d < a) { b = a; a = d; id = h; } else if (d < b) b = d; } return [b - a, id]; };
  return make(W, HH, (set) => {
    for (let j = 0; j < HH; j++) for (let i = 0; i < W; i++) {
      const p = at(i), y = Math.round(j + wave(i)), h = hash2(p, j), hole = noise(p * 0.085 + 40, j * 0.13);
      let c;
      const ruin = y >= TOP && y < LOW && hole < 0.6;
      if (y < 9) c = crust[clamp(Math.floor(h * 1.6 + noise(p * 0.3, y * 0.4) * 2), 0, 2)];
      else if (ruin) { // courses of old masonry, 4 high and 9 long
        const row = Math.floor((y - TOP) / 4), q = (y - TOP) % 4, u = p + (row % 2 ? 4 : 0), n = Math.floor(u / 9), e = ((u % 9) + 9) % 9, k = hash2(n, row + 60);
        if (q === 3 || e === 8) c = brick[0];
        else { let t = 1 + Math.floor(k * 2.4); if (q === 0) t++; if (e === 7) t--; c = k > 0.9 ? TEAL[q ? 0 : 1] : brick[clamp(t, 1, 4)]; if (h > 0.93) c = mul(c, 0.84); }
        if (row === 2) { const g = Math.floor(p / 7), s = ((p % 7) + 7) % 7; c = q === 3 ? brick[0] : brick[1]; if (s > 1 && s < 5 && q < 3 && RUNES[Math.floor(hash2(g, 5) * 5)][q * 3 + s - 2] === '1') c = GOLD[hash2(g, 9) > 0.35 ? 1 : 0]; } // a band of runes
      } else if (y < LOW) { const [gap, id] = cells(p, y, 7, 5, 3); c = gap < 0.9 ? earth[0] : earth[clamp(1 + Math.floor(id * 2.7 + (h > 0.9 ? 0.5 : 0)), 1, 3)]; if (y > TOP) c = mul(c, 0.86); }
      else { const [gap, id] = cells(p, y, 6, 15, 8); c = gap < 0.8 ? night[0] : night[clamp(1 + Math.floor(id * 2.6), 1, 3)]; if (h > 0.96) c = mul(c, 1.2); if (y === LOW) c = night[0]; }
      set(i, j, c);
    }
    // veins of crystal in the dark rock
    for (let k = 0; k < 5; k++) { let x = r() * W, y = 47 + r() * 8; const pal = (k % 2 ? ['#2a7f9c', '#4fe0f0', '#d8fbff'] : ['#6a35b8', '#a86bf0', '#ecd4ff']).map(hex), way = r() > 0.5 ? 1 : -1; for (let s = 0; s < 13 + r() * 12; s++) { set(x, y, pal[1]); set(x, y + 1, pal[0]); if (r() > 0.72) { set(x, y - 1, pal[2]); set(x + 1, y - 1, pal[1]); } x += way; y += r() > 0.6 ? 1 : r() > 0.7 ? -1 : 0; } }
    // nuggets
    for (let k = 0; k < 13; k++) { const x = r() * W, y = 44 + r() * (HH - 48); set(x, y, GOLD[2]); set(x + 1, y, GOLD[1]); set(x, y + 1, GOLD[1]); set(x + 1, y + 1, GOLD[0]); }
    // lost things, clear of the hollow
    const [hs, hw, h0, h1] = HOLES[face], taken = []; let n = 0;
    for (let t = 0; t < 200 && n < 6; t++) {
      const name = Object.keys(LOST)[(n + face * 2) % 6], art = LOST[name], w = art[0].length, x = Math.floor(6 + r() * (W - 12 - w)), y = Math.floor(12 + r() * (HH - 16 - art.length)), s = (x + w / 2) / TEXEL - S, d = -(y + art.length / 2) / TEXEL;
      if ((Math.abs(s - hs) < hw + 0.5 && d > h0 - 0.4 && d < h1 + 0.4) || taken.some((q) => Math.abs(q - x) < 20)) continue; taken.push(x); n++;
      art.forEach((line, v) => [...line].forEach((l, u) => { if (l !== '.') set(x + u, y + v, hex(INK[l])); }));
    }
    // roots
    for (let k = 0; k < 9; k++) { let x = r() * W, y = 6; const len = 7 + r() * 13; for (let s = 0; s < len; s++) { set(x, y, hex('#b88a70')); set(x + 1, y, hex('#5a3a42')); y++; if (r() > 0.55) x += r() > 0.5 ? 1 : -1; } }
    // turf over the rim, in square steps
    for (let i = 0; i < W; i++) {
      const p = at(i), b = Math.floor(p / 3), len = 4 + Math.floor(noise(b * 0.6, 4) * 5 + hash2(b, 3) * 4);
      for (let j = 0; j < len; j++) set(i, j, mul(GREENS[clamp(3 - Math.floor((j / len) * 4), 0, 4)], j === len - 1 ? 0.8 : 1));
      set(i, len, hex('#251824'));
    }
  }, SURFACE);
}

// ---------------------------------------------------------------- pixel sprites (16 x 16 cells, 8 x 2)
export const SPRITE = { daisy: 0, tulip: 1, lavender: 2, buttercup: 3, bluebell: 4, carrot: 5, tomato: 6, sunflower: 7, mushroom: 8, reed: 9, fern: 10, lily: 11, cabbage: 12, drip: 13, drip2: 14, rose: 15 };

// The sunflower's head for close-ups: two rings of petals round a seeded disc.
function sunflower(k, set) {
  const X = 112, Y = 16, cx = 8.5, cy = 12.4, pal = ['#c9701a', '#f09a22', '#ffc02e', '#ffdf5e'].map(hex), seed = ['#4a281c', '#6e3f28', '#8f5632'].map(hex);
  for (let j = 8.9 * k; j < 16 * k; j++) for (let i = 4 * k; i < 13 * k; i++) {
    const px = Math.floor(i), py = Math.floor(j), x = (px + 0.5) / k - cx, y = (py + 0.5) / k - cy, q = Math.hypot(x, y), a = Math.atan2(y, x);
    const front = 2.35 + 1.2 * Math.sqrt(Math.abs(Math.cos(a * 5))), back = 2.2 + 1.25 * Math.sqrt(Math.abs(Math.sin(a * 5)));
    const light = (y - x) / 4.5; // from the top left, as everywhere
    let c = null;
    if (q < 1.55) c = seed[clamp(Math.floor(1.1 + light * 2.2 + ((px + py) % 2) * 0.7 - (q > 1.25 ? 0.6 : 0)), 0, 2)];
    else if (q < front) c = pal[clamp(Math.floor(2.3 + light * 1.4 - (Math.abs(Math.cos(a * 5)) < 0.3 ? 1 : 0)), 0, 3)];
    else if (q < back) c = pal[light > 0 ? 1 : 0];
    if (c || Math.abs(x) > 0.55 || y > -1) set(X * k + px, Y * k + py, c);
  }
}

export const spriteTexture = () => spriteAtlas((cell) => {
    cell(0, (p) => { for (const [x, h] of [[3, 6], [8, 9], [12, 5]]) { stem(p, x, h); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) p(x + a, h + b, b < 0 ? '#d5d8ea' : '#ffffff'); p(x, h, '#ffc83d'); } p(7, 3, '#5fa347'); p(9, 4, '#5fa347'); });
    cell(1, (p) => { for (const [x, h, a, b] of [[3, 6, '#e8455a', '#ff7d7d'], [8, 9, '#f0683f', '#ffa05c'], [12, 6, '#e8455a', '#ff7d7d']]) { stem(p, x, h); for (let y = 0; y < 3; y++) { p(x - 1, h + y, b); p(x, h + y, a); p(x + 1, h + y, a); } p(x, h + 2, b); p(x - 1, 2, '#5fa347'); p(x + 1, 3, '#5fa347'); } });
    cell(2, (p) => { for (const [x, h] of [[2, 9], [5, 12], [8, 10], [11, 13], [14, 9]]) { stem(p, x, h - 5, '#6d9a5a'); for (let y = h - 5; y < h; y++) { p(x, y, y % 2 ? '#9a78e0' : '#7a58c4'); if (y % 2) p(x - 1, y, '#b99af2'); else p(x + 1, y, '#8c68d4'); } p(x, h, '#cdb4fa'); } });
    cell(3, (p) => { for (const [x, h] of [[4, 5], [8, 8], [11, 4]]) { stem(p, x, h); p(x, h, '#ffb52e'); p(x + 1, h, '#ffd94d'); p(x, h + 1, '#ffe98a'); p(x + 1, h + 1, '#ffd94d'); } });
    cell(4, (p) => { for (const [x, h] of [[4, 7], [9, 9], [12, 6]]) { stem(p, x, h); for (const [a, b, k] of [[-1, 0, '#6fb4ff'], [0, 0, '#4a8ef0'], [1, 0, '#4a8ef0'], [0, 1, '#a5d6ff'], [-1, -2, '#6fb4ff'], [1, -3, '#4a8ef0']]) p(x + a, h + b, k); } });
    cell(5, (p) => { p(7, 0, '#ff9142'); p(8, 0, '#e8702c'); p(7, 1, '#ffad5e'); p(8, 1, '#ff9142'); for (const [dx, h] of [[-4, 6], [-2, 9], [0, 11], [2, 9], [5, 6]]) for (let y = 2; y < h; y++) { const x = Math.round(7.5 + dx * (y / h)); p(x, y, y > h - 3 ? '#9bd45c' : '#4f9a45'); if (y % 2) p(x + 1, y, '#6fb84e'); } });
    cell(6, (p) => { for (let y = 0; y < 15; y++) p(8, y, '#9a6b45'); for (let y = 2; y < 14; y++) for (let x = 3; x < 14; x++) if (hash2(x, y + 60) > 0.38 && Math.abs(x - 8) < 5.5 - y * 0.18) p(x, y, hash2(x + 9, y) > 0.55 ? '#5fa84a' : '#38783f'); for (const [x, y] of [[5, 4], [10, 6], [6, 9], [10, 11]]) { p(x, y, '#d8382f'); p(x + 1, y, '#b52a35'); p(x, y + 1, '#ff7a5c'); p(x + 1, y + 1, '#e8483a'); } });
    cell(7, (p) => { stem(p, 8, 11, '#5a9a42'); for (const [x, y] of [[6, 4], [5, 4], [10, 6], [11, 6], [7, 4], [9, 6]]) p(x, y, '#6fb84e'); disc(p, 8, 12, 3, '#f09a22', '#ffc02e', '#ffdf5e'); for (const [x, y] of [[-2, 1], [1, 2], [2, -1], [-1, -2]]) p(8 + x, 12 + y, '#d9861c'); for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) p(8 + x, 12 + y, x + y < 0 || y < 0 ? '#4a281c' : '#6e3f28'); });
    cell(8, (p) => { for (const [x, h, w] of [[5, 4, 3], [11, 2, 2]]) { for (let y = 0; y < h; y++) { p(x, y, '#e8d8c0'); p(x + 1, y, '#bfa891'); } for (let y = 0; y < w; y++) for (let k = -w + y; k <= w - y + 1; k++) p(x + k, h + y, k < 0 ? '#ff6a5c' : k > w - 2 ? '#a82a45' : '#d83a45'); p(x - 1, h + 1, '#ffffff'); p(x + 1, h, '#ffe4e0'); } });
    cell(9, (p) => { for (const [x, h, k] of [[3, 12, 1], [6, 13, 0], [10, 15, 1], [13, 10, 0]]) { stem(p, x, h, '#7a9a4a'); if (k) for (let y = h - 4; y < h - 1; y++) { p(x, y, '#8a5636'); if (y > h - 4) p(x + 1, y, '#6b4030'); } } for (const [x, h] of [[1, 8], [5, 9], [8, 11], [12, 8], [15, 7]]) for (let y = 0; y < h; y++) p(x + (y > h * 0.6 ? 1 : 0), y, y > h - 3 ? '#b4cc62' : '#5f9048'); });
    cell(10, (p) => { for (const s of [-1, 1]) for (const [len, lift] of [[7, 0.35], [6, 0.9], [4, 1.7]]) for (let k = 0; k <= len; k++) { const x = Math.round(7.5 + s * k), y = Math.round(k * lift - (k * k) * 0.035 * (1 + lift) + 1); p(x, y, '#3f8a4a'); if (k % 2) { p(x, y + 1, '#74bf58'); p(x, y - 1, '#2f6a45'); } } });
    cell(11, (p) => { for (const [x, y, k] of [[5, 1, '#f3a0c4'], [10, 1, '#d8709c'], [6, 2, '#ffc6dc'], [9, 2, '#f3a0c4'], [7, 3, '#ffe6f0'], [8, 3, '#ffc6dc'], [7, 1, '#f3a0c4'], [8, 1, '#f3a0c4'], [7, 2, '#ffd34d'], [8, 2, '#ffb52e'], [6, 1, '#ffc6dc'], [9, 1, '#d8709c']]) p(x, y, k); });
    cell(12, (p) => { for (let y = 0; y < 9; y++) for (let x = 1; x < 15; x++) { const q = ((x - 7.5) / 6.8) ** 2 + ((y - 3) / 5.4) ** 2; if (q > 1) continue; const l = (7.5 - x) * 0.09 + (y - 3) * 0.16 + Math.sin(Math.hypot(x - 7.5, y - 4) * 2.2) * 0.35; p(x, y, l > 0.5 ? '#d3f0a0' : l > 0.1 ? '#a0d680' : l > -0.4 ? '#66ad68' : '#3f8258'); } });
    for (const id of [13, 14]) cell(id, (p) => { for (let x = 0; x < 16; x++) { const h = 4 + Math.floor(hash2(x + id * 31, 2) * 11 * (0.55 + 0.45 * Math.sin(x * 0.9 + id))); for (let y = 0; y < h; y++) p(x, 15 - y, y < 2 ? '#8cc250' : y < h * 0.5 ? '#5da046' : y < h - 1 ? '#3b7a42' : '#2c6040'); } });
    cell(15, (p) => { stem(p, 7, 7); for (const [x, y] of [[5, 3], [9, 4], [6, 4], [8, 5]]) p(x, y, '#4f9a45'); disc(p, 7, 9, 2, '#d85a8a', '#f583ab', '#ffc0d4'); p(7, 9, '#c04478'); disc(p, 12, 5, 1, '#d85a8a', '#f583ab', '#ffc0d4'); p(12, 3, '#4a8a3e'); p(11, 2, '#4a8a3e'); });
}, sunflower);

// five-tone ramps, dark to light, one row per plant
export const RAMP = { oak: 0, bush: 1, cherry: 2, ivy: 3, lime: 4, hedge: 5 };
export const RAMPS = [
  ['#1f4a43', '#2f6b45', '#4a8f46', '#6fa84a', '#9fc858'],
  ['#23513f', '#357a45', '#569c48', '#7ab250', '#a9cf62'],
  ['#8a3f6e', '#c05a86', '#ea86a8', '#ee9cb6', '#f8bfcf'],
  ['#1d453c', '#2a6044', '#3f7f48', '#62a24c', '#96c65a'],
  ['#3a6a3a', '#5c9440', '#86b94a', '#a9c958', '#d0e07a'],
  ['#1c4440', '#286048', '#3b7c50', '#5a9c58', '#8cc06a'],
];

// pond data for the water shader: r = distance to the shore, g = noise
export function pondTexture() {
  const N = S * 2 * TEXEL, P = 20;
  const wrapNoise = (x, y) => { // tiles every P cells, so the ripples can scroll for ever
    const xi = Math.floor(x), yi = Math.floor(y), u = smooth(0, 1, x - xi), v = smooth(0, 1, y - yi);
    const q = (a, b) => hash2(a % P, (b % P) + 500);
    return (q(xi, yi) * (1 - u) + q(xi + 1, yi) * u) * (1 - v) + (q(xi, yi + 1) * (1 - u) + q(xi + 1, yi + 1) * u) * v;
  };
  const t = make(N, N, (set) => {
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = (i + 0.5) / TEXEL - S, z = (j + 0.5) / TEXEL - S;
      set(i, j, [clamp(-pondD(x, z) / 1.5) * 255, wrapNoise((i / N) * P, (j / N) * P) * 255, hash2(i, j) * 255]);
    }
  }, { srgb: false, repeat: true, plain: true });
  t.magFilter = t.minFilter = THREE.LinearFilter; // a smooth field; the shader cuts it into hard shapes at screen resolution
  return t;
}
