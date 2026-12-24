// Two dances, shared by Kilativ and the hero. moves(kind, t) says where every joint is t seconds into one of them.
// arms: [shoulder forwards, shoulder outwards, elbow forwards, elbow outwards, wrist outwards];  legs: [hip forwards, hip outwards, knee back, knee outwards]
const PI = Math.PI, { sin, cos, abs, floor, max, min, sign } = Math, ramp = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const pose = ({ L = [0, .15, -.2, 0, 0], R = L, l = [0, .04, 0, 0], r = l, lean = 0, roll = 0, head = [0, 0, 0], spin = 0, lift = 0, side = 0 }) => [...L, ...R, ...l, ...r, lean, roll, ...head, spin, lift, side];

// ---- the badger dance: wings out and knees wide, a mushroom, and a snake
const badger = (t) => { const b = .5 - .5 * cos(t * PI * 5), a = sin(t * PI * 2.5), tilt = a * .3, leg = [0, .55 + b * .22, 0, -.8 - b * .32]; return pose({ L: [0, 1.5 + tilt, 0, .06, -.15], R: [0, 1.5 - tilt, 0, .06, -.15], l: leg, r: leg, lean: .06, roll: a * .1, head: [b * .14, 0, -a * .08] }); };
const mushroom = (t) => { const up = 1 - ramp(.2, .5, t), s = sin(t * PI * 2.5), arm = up > 0 ? [-.95 * (1 - up), .3 + up * 1.9, -2.15 * (1 - up), -.35 * (1 - up), 0] : [-.95, .3, -2.15, -.35, 0], leg = [-.18, .06, .36, 0]; return pose({ L: arm, l: leg, roll: s * .09, head: [-.1, 0, s * .2], lean: .05, lift: abs(s) * .02 }); };
const snake = (t) => { const a = t * PI * 1.6, low = .5 - .5 * cos(t * PI * .8); return pose({ L: [-1.45 + sin(a) * .28, .06, -.1 + sin(a - .9) * .4, 0, 0], R: [-1.15 + sin(a - .5) * .2, .02, -.95 + sin(a - 1.2) * .3, -.3, 0], l: [-.55 - low * .3, .05, .85 + low * .5, 0], r: [.05 - low * .35, .08, .55 + low * .5, 0], lean: .2 + sin(a - .4) * .1, head: [-.12 + sin(a - 1.4) * .2, -.35, 0], spin: 1.05, side: sin(a * .5) * .1 }); };

// ---- the street dance: hips and flat hands, arms like waves, kicking heels, and a moonwalk to finish
const hips = (t) => { const s = sin(t * PI * 2.4), e = sign(s) * abs(s) ** .7, out = max(0, e), other = max(0, -e); return pose({ L: [0, .4 + out * .62, -.1, .15 - other * .35, 1.15], R: [0, .4 + other * .62, -.1, .15 - out * .35, 1.15], l: [-.5, .04 + e * .2, .95, -e * .16], r: [-.5, .04 - e * .2, .95, e * .16], roll: e * .13, side: -e * .035, head: [.05, 0, -e * .1] }); };
const reach = (t) => { const s = sin(t * PI * 2.4), k = ramp(0, .5, t); return pose({ L: [0, .5 + k * 1.05 + s * .08, 0, s * .16, -.2], R: [0, .3, -.1, -.1, .9], l: [-.45, .04 + s * .1, .85, -s * .08], r: [-.45, .04 - s * .1, .85, s * .08], roll: -.12 + s * .05, head: [.04, 0, .06] }); };
const waves = (t) => { const a = t * PI * 2, look = sin(t * PI * .55) > 0 ? 1 : -1, turn = look * ramp(0, .25, abs(sin(t * PI * .55))), w = (d) => sin(a - d); return pose({ L: [0, 1.5 + w(1.4) * .1, 0, w(2.2) * .22, w(3) * .4], R: [0, 1.5 + w(.4) * .1, 0, w(-.4) * .22, w(-1.2) * .4], l: [-.35, .04 + w(.9) * .1, .7, -w(.9) * .08], r: [-.35, .04 - w(.9) * .1, .7, w(.9) * .08], roll: w(.9) * .07, side: w(.9) * -.025, head: [-.06, turn * .95, 0] }); };
const kicks = (t) => {
  const T = .46, n = floor(t / T), p = t / T - n, open = n % 2 ? 1 - ramp(0, .6, p) : ramp(0, .6, p), kick = sin(p * PI), left = n % 4 < 2, arm = [0, 1.2 - open * .62, -.1, -1.45 + open * 1.75, -.1 + open * 1.15];
  const go = n % 2 ? [.25 * kick, .3 + .4 * kick, .35 + 1.25 * kick, -.2] : [-.45 * kick, .35 + .28 * kick, .3 + .7 * kick, -.35], stay = [0, .3 + kick * .12, 0, -.5 - kick * .15]; return pose({ L: arm, l: left ? go : stay, r: left ? stay : go, roll: (left ? 1 : -1) * .08 * kick, lift: kick * .03, head: [open * .08, 0, (left ? -1 : 1) * .08 * kick], side: (left ? -1 : 1) * .03 * kick });
};
const moonwalk = (t) => { const a = t * PI * 2.2, s = sin(a), c = cos(a); return pose({ L: [s * .22, .08, -.15, 0, 0], R: [-s * .22, .08, -.15, 0, 0], l: [-s * .4, 0, .1 + .75 * max(0, c), 0], r: [s * .4, 0, .1 + .75 * max(0, -c), 0], lean: -.13 - abs(c) * .1, head: [.12, -.55, 0], spin: PI / 2, side: -.12 * t }); };

const ACTS = { badger: [[badger, 4.4], [mushroom, 1.5], [badger, 3.9], [snake, 4.6], [badger, 3.2]], shuffle: [[hips, 4.6], [reach, 1.8], [waves, 5.4], [kicks, 7.36], [moonwalk, 4.4]] }, BLEND = .3;
export const DANCES = Object.fromEntries(Object.entries(ACTS).map(([k, l]) => [k, l.reduce((n, [, d]) => n + d, 0)])); // how long each of them is
export function moves(kind, t) { // one figure flows into the next
  const list = ACTS[kind]; t = min(t, DANCES[kind] - .001); let i = 0; while (t >= list[i][1]) t -= list[i++][1];
  const now = list[i][0](t); if (i && t < BLEND) { const was = list[i - 1][0](list[i - 1][1] + t), k = ramp(0, BLEND, t); return now.map((v, j) => was[j] + (v - was[j]) * k); } return now;
}
