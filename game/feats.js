// Achievements: small goals along the way. Everything they count is in me.book, so it is part of every save and backup:
// 'n:..' are counters of their own, 'feat:..' says that one is done.
import { FISH, EGGS } from './world/chores.js';
import { STARS } from './world/decor.js';
import { MONSTERS, BOSSES } from './world/monsters.js';

export const PRIZE = 100; // coins for each
// value(g): how far he is. g: { book, me, cozy, friends }
export const FEATS = [
  { id: 'angler', name: 'Gone Fishing', text: 'Catch 50 fish', of: 50, value: (g) => sum(g, FISH) },
  { id: 'nest', name: 'Egg Hunter', text: 'Pick up 60 eggs', of: 60, value: (g) => sum(g, EGGS) },
  { id: 'tame', name: 'Carrot Diplomacy', text: 'Make friends with Nibbles', of: 1, value: (g) => +!!g.me.pal.tame },
  { id: 'cat', name: 'Cat Person', text: 'Pet a cat 25 times', of: 25, value: (g) => (g.book.cat || 0) + (g.book.misty || 0) },
  { id: 'pals', name: 'Nap Buddies', text: 'The cat and Nibbles nap together', of: 1, value: (g) => g.book['n:pals'] || 0 },
  { id: 'taxi', name: 'Cat Taxi', text: 'A chick rides on the cat', of: 1, value: (g) => g.book['n:taxi'] || 0 },
  { id: 'oops', name: 'Oops!', text: 'Trip over his own feet 10 times', of: 10, value: (g) => g.book['n:fall'] || 0 },
  { id: 'stars', name: 'Star Gazer', text: 'See everything in the Night Sky', of: STARS.length, value: (g) => STARS.filter((k) => g.book[k.id]).length },
  { id: 'cozy', name: 'Home Sweet Home', text: 'Reach Cozy Lv 5', of: 5, value: (g) => g.cozy },
  { id: 'host', name: 'Good Host', text: 'Make friends with 3 garden visitors', of: 3, value: (g) => g.friends },
  { id: 'warp', name: 'Frequent Flyer', text: 'Jump into the warp 25 times', of: 25, value: (g) => g.book['n:warp'] || 0 },
  { id: 'hunter', name: 'Monster Hunter', text: 'Beat 100 monsters', of: 100, value: (g) => sum(g, MONSTERS.map((m) => ({ id: `foe:${m.id}` }))) },
  { id: 'lords', name: 'Lord of Lords', text: 'Beat every floor boss once', of: BOSSES.length, value: (g) => BOSSES.filter((b) => g.book[`boss:${b.id}`]).length },
  { id: 'deep', name: 'Deep Diver', text: 'Clear dungeon floor 50', of: 50, value: (g) => g.me.deep.best },
];
const sum = (g, list) => list.reduce((n, k) => n + (g.book[k.id] || 0), 0);
export const done = (book) => FEATS.filter((f) => book[`feat:${f.id}`]).length;
