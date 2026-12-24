// All colours of this world, and how it is lit. Early evening: warm sun, cool shade.
import { S, WIDE } from './layout.js';

export const C = {
  sand: '#f2cf96', wet: '#c99a6a', grass: '#8db56a', grass2: '#6d9a58', rock: '#b9a4a0', rock2: '#8d7f92', white: '#fff4e2', red: '#d8473f', dark: '#33283f', iron: '#575a72', wood: '#94603f', wood2: '#6d4433', wood3: '#c08a57', roof: '#4f7fb0', coat: '#ffc23d', skin: '#f0b48a',
  whale: '#4f7fc0', belly: '#e6eef5', water: '#2596c4', water2: '#5fcbe0', foam: '#f3ffff', ember: '#ffa84a', crab: '#ee6a48', pearl: '#bff4ff',
  gold: '#ffcf55', soul: '#9fe8ff', soul2: '#f2fdff', // the engine reads these three
};
export const STYLE = {
  studio: S, below: 6.5, hover: 1.2, wide: WIDE, middle: 0.9, pitch: 0.46, // studio: over the shared grey floor; below: how far down that floor is; middle: height the camera looks at
  ink: 0.034, inkColor: '#241a38', ramp: [0.14, 0.05, 0.78], tint: '#8a83b8', key: '#fff0d6', fill: '#4c4668', light: 0.14, paint: 0.26, rim: ['#ffd9a8', 0.5], glow: 1.25, sun: [-0.35, 0.72, 0.6], beams: 0.5, pool: 1.4,
  c: C,
};
