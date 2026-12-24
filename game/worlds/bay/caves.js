// The four sides below the bay, and what lies in their hollows.
import { crystals } from '../../engine/cel/shapes.js';
import { faceTurn } from '../../engine/cel/block.js';
import { S, rng } from './layout.js';
import { C } from './style.js';

// one hollow per side, all four are needed: f side, s centre, y floor, w half width, h, d depth, c colour, round
export const CAVES = [
  { f: 0, s: 0.4, y: -3.4, w: 3.2, h: 2.3, d: 1.9, c: '#4a4468' }, { f: 1, s: -1.2, y: -3.3, w: 1.9, h: 2.2, d: 1.8, c: '#5a4450' },
  { f: 2, s: 1.0, y: -3.5, w: 2.6, h: 1.7, d: 1.8, c: '#3f4a6a' }, { f: 3, s: 0, y: -3.2, w: 1.5, h: 2.4, d: 1.7, c: '#54405a', round: true },
];

export function furnish(b) { // modelled in front of side 0, then turned to its own side
  const r = rng(7), on = (f, draw) => { b.m.copy(faceTurn(f)); draw(); b.m.identity(); };
  on(0, () => { // the ribs of an old ship, crystals growing round it
    const z = S - 0.75; b.ball('earth', C.wet, 1, [0.4, -3.5, z], { s: [2.8, 0.3, 0.8], ink: 0 }); b.limb('wood', C.wood2, [-1.1, -3.1, z], [1.7, -3.15, z], 0.16, 0.12);
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const x = -0.95 + i * 0.5, h = [1.15, 1.35, 0.75, 1.3, 1.1, 0.6][i]; b.tube('wood', i % 2 ? C.wood : C.wood3, [[x, -3.12, z], [x + 0.03, -3.0 + h * 0.3, z + s * 0.42], [x + 0.08, -3.0 + h, z + s * 0.48]], 0.075, 0.045); }
    crystals(b, [2.8, -3.35, S - 1.0], [-0.2, 1, 0.3], ['#3fa9c9', '#7fe0f0', '#e8ffff'], 6, 1.1, r, 0.6); crystals(b, [-2.1, -3.35, S - 0.9], [0.3, 1, 0.4], ['#7a55c0', '#b58af0', '#f0dcff'], 5, 0.9, r, 0.6);
  });
  on(1, () => { // the chest
    const x = -1.2, z = S - 0.8; b.box('wood', C.wood, [1.4, 0.6, 0.8], [x, -2.95, z]); b.box('wood', C.wood3, [1.44, 0.22, 0.84], [x, -2.35, z - 0.42], { r: [-1.1, 0, 0] }); for (const s of [-1, 1]) b.box('gold', C.gold, [0.12, 0.64, 0.84], [x + s * 0.5, -2.95, z]);
    for (let i = 0; i < 46; i++) { const inside = i < 24; b.cyl('gold', i % 4 ? C.gold : C.ember, 0.11, 0.11, 0.04, [x + (r() - 0.5) * (inside ? 1.1 : 2.6), inside ? -2.62 + r() * 0.14 : -3.22, inside ? z + (r() - 0.5) * 0.5 : z + 0.35 + r() * 0.35], { r: [r() - 0.5, 0, r() - 0.5], ink: 0.5 }); }
    b.halo(C.gold, 1.6, [x, -2.5, z]);
  });
  on(2, () => { // glowing mushrooms
    for (let i = 0; i < 9; i++) { const x = 1.0 + (i - 4) * 0.5, h = 0.35 + ((i * 7) % 5) * 0.16, z = S - 0.6 - (i % 3) * 0.3, c = i % 2 ? C.pearl : '#b9a0ff'; b.limb('stem', C.white, [x, -3.4, z], [x + 0.05, -3.4 + h, z], 0.07, 0.05); b.ball('glow', c, 0.2, [x + 0.05, -3.4 + h, z], { s: [1.2, 0.6, 1.2], ink: 0.6 }); b.halo(c, 0.6, [x, -3.4 + h, z]); }
  });
  on(3, () => { // a pearl in its shell
    b.ball('shell', '#f3c6d8', 0.8, [0, -2.7, S - 0.9], { s: [1.1, 0.25, 0.9] }); b.ball('shell', '#e59fc0', 0.85, [0, -2.1, S - 1.2], { s: [1.1, 0.95, 0.25], r: [-0.35, 0, 0] }); b.ball('glow', C.pearl, 0.3, [0, -2.35, S - 0.75]); b.halo(C.pearl, 1.7, [0, -2.35, S - 0.75]);
  });
}
