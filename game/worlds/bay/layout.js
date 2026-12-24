// Where everything stands. Models, water and figures all read it, so a thing is moved here and nowhere else.
import { S as USUAL, fbm, smooth } from '../../engine/util.js';
export { rng, lerp, smooth, clamp, noise } from '../../engine/util.js';

export const S = 6.4, WIDE = S / USUAL;                    // half the width of the block, and how much wider than usual that is
export const TOWER = { x: -2.9, z: -2.9, stripe: 0.86 };   // on the cliff at the back
export const BAY = { x: 1.2, z: 1.0, rx: 3.7, rz: 3.5 };   // open towards the viewer
export const HUT = { x: 2.7, z: -4.3 };
export const SEA = 0.06;                                   // height of the water

export function height(x, z) {
  const edge = Math.min(S - Math.abs(x), S - Math.abs(z)), cliff = 1 - smooth(1.4, 3.3, Math.hypot(x - TOWER.x, z - TOWER.z)), bay = 1 - smooth(0.72, 1.08, Math.hypot((x - BAY.x) / BAY.rx, (z - BAY.z) / BAY.rz));
  return 0.32 + cliff * 1.7 + (fbm(x * 0.8 + 40, z * 0.8 + 40) - 0.5) * 0.35 * smooth(0, 1, edge) - bay * 1.2;
}
