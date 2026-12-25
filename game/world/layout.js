// Where everything stands in the garden.
import { S, lerp, smooth, fbm, clamp } from '../engine/util.js';
export * from '../engine/util.js';

export const E = S - 0.28; // line of the fences
// floors of the hollows in the four sides
export const POOL_Y = -3.0, BURROW_Y = -2.8, GEODE_Y = -2.45, MINE_Y = -3.6;
export const WATER_Y = -0.13;

export const HOUSE = { x: -1.7, z: -2.15, w: 4.6, d: 3.6, floor: 0.24, top: 2.3, rise: 1.8, door: -0.6, doorW: 0.98, doorH: 1.62 };
// The house lies under a hill. a: half its width, front and back: how far it reaches from the middle, h: its height
export const HILL = { a: 2.75, front: 2.42, back: 2.2, h: 3.5, p: 3.2 };
export function hillY(x, z) { // height of the turf there; 0 beside the hill
  const u = Math.abs(x - HOUSE.x) / HILL.a, w = z - HOUSE.z, k = 1 - u ** HILL.p - (w > 0 ? w / HILL.front : -w / HILL.back) ** HILL.p;
  return k <= 0 ? 0 : HILL.h * Math.sqrt(k);
}
export const OAK = { x: 3.15, z: -2.9 };
export const CHERRY = { x: -2.65, z: -2.65 }; // on top of the hill over the house
export const BEDS = [
  { x: -4.25, z: 4.2, w: 1.0, d: 1.5 },
  { x: -2.9, z: 4.2, w: 1.0, d: 1.5 },
  { x: -1.55, z: 4.2, w: 1.0, d: 1.5 },
];

// signed distance-like field of the pond and the stream that leaves it (< 0 is water)
export function pondD(x, z) {
  const dx = (x - 2.45) / 1.6, dz = (z - 2.45) / 1.4;
  const a = Math.atan2(dz, dx);
  const r = Math.hypot(dx, dz);
  const d1 = (r - 1 - 0.07 * Math.sin(3 * a + 1) - 0.05 * Math.sin(5 * a + 2)) * 1.4;
  const px = Math.max(0, 2.6 - x);
  const d2 = Math.hypot(px, z - 2.5) - 0.42;
  return Math.min(d1, d2);
}

// winding path from the door to the front edge
export const pathX = (z) => lerp(-2.3, 0.35, smooth(-0.3, 3.4, z)) + Math.sin(z * 1.3) * 0.12;
// and a smaller one from there to the swing
export const SIDE = [[-2.2, 0.62], [-1.0, 0.5], [0.3, 0.3], [1.2, -0.12], [2.0, -0.38], [2.55, -0.95]];
const sideD = (x, z) => { let d = 9; for (let i = 1; i < SIDE.length; i++) { const [a, b] = SIDE[i - 1], [c, e] = SIDE[i], u = c - a, v = e - b, k = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v)); d = Math.min(d, Math.hypot(x - a - u * k, z - b - v * k)); } return d - 0.26; };
export const pathD = (x, z) => Math.min(z < -0.45 ? 9 : Math.abs(x - pathX(z)) - 0.42, sideD(x, z));

export const houseD = (x, z) => Math.max(Math.abs(x - HOUSE.x) - HOUSE.w / 2, Math.abs(z - HOUSE.z) - HOUSE.d / 2);
export const bedD = (x, z) => Math.min(...BEDS.map((b) => Math.max(Math.abs(x - b.x) - b.w / 2, Math.abs(z - b.z) - b.d / 2)));

export function height(x, z) {
  const d = pondD(x, z);
  const edge = Math.min(S - Math.abs(x), S - Math.abs(z));
  const free = Math.min(houseD(x, z), bedD(x, z));
  const bump = (fbm(x * 0.7 + 20, z * 0.7 + 11) - 0.45) * 0.34 * smooth(0, 1.1, edge) * smooth(0, 0.9, free) * smooth(0.1, 0.9, d);
  return bump - 0.6 * smooth(0.15, -0.45, d);
}
