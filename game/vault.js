// Backups of a game: a readable file, or a short code. Whatever comes back in is taken apart and only what belongs into a save is kept,
// so a file from a stranger can change numbers in the game, but never run anything.
import { WEAPONS } from './weapons.js';
import { ITEMS, SLOTS } from './hero.js';
import { JEWELS } from './jewels.js';

const GAME = 'HyperLoot Homestead', HEAD = 'HL1.', LIMIT = 200000, JOBS = /^(all|off|(mow|fish|garden|eggs|dig|honey)(,(mow|fish|garden|eggs|dig|honey)){0,5})$/;
const KINDS = ['grass', 'fish', 'veg', 'eggs', 'eth', 'comb'], obj = (o) => o && typeof o === 'object' && !Array.isArray(o) ? o : {};
const count = (v, max = 1e7) => Number.isFinite(v) ? Math.min(max, Math.max(0, Math.floor(v))) : 0, part = (v, a, b) => Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : a;
const table = (o, max) => Object.fromEntries(Object.entries(obj(o)).filter(([k, v]) => /^[a-z0-9]{1,24}(:[a-z0-9]{1,24})?$/i.test(k) && k !== 'constructor' && Number.isFinite(v)).slice(0, 400).map(([k, v]) => [k, count(v, max)]));

export function clean(raw) { // a save with nothing in it that should not be there
  const s = obj(raw), gear = obj(s.gear), pal = obj(s.pal), crew = obj(s.crew), out = { v: 2, mode: JOBS.test(s.mode) ? s.mode : 'all', stamina: part(s.stamina, 0, 100), life: part(s.life ?? 1, 0.01, 1), even: s.even !== false, sells: s.sells !== false };
  for (const k of ['coins', 'potions', ...KINDS]) out[k] = count(s[k]);
  { const f = obj(s.meals); out.meals = { fish: count(f.fish, 99), eggs: count(f.eggs, 99), veg: count(f.veg, 99) }; }
  out.made = table(s.made, 1); out.tools = table(s.tools, 10); out.up = table(s.up, 10); out.book = table(s.book); out.own = table(s.own, 20); out.look = table(s.look, 9);
  const dressed = (g) => Object.fromEntries([...SLOTS, 'neck', 'ring', 'weapon'].map((k) => [k, (k === 'weapon' ? WEAPONS.some((w) => w.id === g[k]) : Object.hasOwn(JEWELS[k] || ITEMS, g[k] || '') && (JEWELS[k] || ITEMS[g[k]][SLOTS.indexOf(k)])) ? g[k] : ''])), pair = (l) => (Array.isArray(l) ? l : []).filter((a, i, all) => WEAPONS.some((w) => w.id === a) && all.indexOf(a) === i).slice(0, 2);
  out.gear = dressed(gear); out.tour = count(s.tour ?? 9, 9); out.pin = /^[a-z]{1,24}$/.test(s.pin) ? s.pin : ''; out.locks = Object.fromEntries(KINDS.filter((k) => obj(s.locks)[k]).map((k) => [k, 1])); out.fit = s.fit === 1 ? 1 : 0; out.fits = [0, 1].map((i) => { const f = obj(Array.isArray(s.fits) ? s.fits[i] : null); return f.gear ? { gear: dressed(obj(f.gear)), arms: pair(f.arms) } : null; });
  out.put = (Array.isArray(s.put) ? s.put : []).filter((p) => Array.isArray(p) && /^[a-z]{1,24}$/.test(p[0]) && p.slice(1, 4).length === 3 && p.slice(1, 4).every(Number.isFinite)).slice(0, 80).map(([id, x, z, a]) => [id, part(x, -6, 6), part(z, -6, 6), part(a, -20, 20)]);
  out.pal = { love: count(pal.love, 20), tame: pal.tame === true, stole: count(pal.stole) }; out.crew = { food: part(crew.food, 0, 7200), dug: part(crew.dug, 0, 1e7), made: count(crew.made), jobs: JOBS.test(crew.jobs) ? crew.jobs : 'all' };
  { const d = obj(s.deep), arms = pair(d.arms); out.deep = { best: count(d.best, 999), floor: Math.max(1, count(d.floor, 1000)), seed: count(d.seed, 1e6), met: table(d.met, 1), xp: count(d.xp), arms, again: d.again === true, pick: d.pick !== false }; }
  if (s.box) out.box = Object.fromEntries(KINDS.map((k) => [k, count(obj(s.box)[k])])); if (Array.isArray(s.hive)) out.hive = [count(s.hive[0], 3), count(s.hive[1], 300)];
  return out;
}
const sign = (s) => { let h = 2166136261; for (const c of JSON.stringify(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0).toString(36); }; // finds a damaged file; it is no lock

export function toFile(save, at = new Date()) {
  const s = clean(save); return JSON.stringify({ game: GAME, about: 'Backup of a game. Only progress in the game, nothing about you or your computer. Open it in the game with Save, then Open file.', made: at.toISOString(), save: s, check: sign(s) }, null, 1);
}
const pour = async (bytes, stream) => { // through a (de)compressor, but never more than LIMIT
  const r = new Blob([bytes]).stream().pipeThrough(stream).getReader(), all = []; let n = 0; for (;;) { const { done, value } = await r.read(); if (done) break; if ((n += value.length) > LIMIT) { r.cancel(); throw Error('too big'); } all.push(value); }
  return new Uint8Array(await new Blob(all).arrayBuffer());
};
export async function toCode(save) {
  const b = await pour(new TextEncoder().encode(JSON.stringify(JSON.parse(toFile(save)))), new CompressionStream('deflate-raw')); return HEAD + btoa(String.fromCharCode(...b)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}
export async function read(text) { // a file or a code: { save, made }. Throws a sentence that can be shown
  let o; if (text.length > LIMIT) throw Error('That is too big to be a backup of this game.');
  try { let t = text.trim(); if (t.startsWith(HEAD)) t = new TextDecoder().decode(await pour(Uint8Array.from(atob(t.slice(HEAD.length).replace(/\s+/g, '').replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0)), new DecompressionStream('deflate-raw'))); o = JSON.parse(t); } catch { throw Error('This is not a complete backup. Check that the whole code was copied.'); }
  if (obj(o).game !== GAME || !o.save) throw Error('This is not a backup of this game.');
  if (o.check !== sign(o.save)) throw Error('This backup is damaged or was changed. Please use another one.');
  const d = new Date(o.made); return { save: clean(o.save), made: Number.isNaN(+d) ? null : d };
}
export function summary(s) { // what is in it, in a few words
  const n = (v) => (v || 0).toLocaleString('en-US'), made = Object.keys(s.made || {}), some = (k, one, many = one + 's') => `${n(k)} ${k === 1 ? one : many}`, armour = made.filter((k) => !k.startsWith('w:') && !/:(neck|ring)$/.test(k)).length, ups = Object.values(s.tools || {}).reduce((n, l) => n + Math.max(0, l - 1), 0);
  return [`${n(s.coins)} coins`, `${n(s.grass)} grass`, `${n(s.fish)} fish`, `${n(s.veg)} veg`, `${n(s.eggs)} eggs`, `${n(s.eth)} Etherite`, some(armour, 'armour piece'), some(ups, 'gear upgrade'), ...(s.deep?.best ? [`dungeon floor ${n(s.deep.best)}`] : []), some((s.put || []).length, 'decoration') + ' in the garden'].join(', ');
}
