// Cards: every monster and every boss has one. They are a rare find, there is only one of each, and it helps him from then on.
// A monster's card helps a little, a boss's card a lot
export const CARDS = {
  rugrat: ['walk', 0.02], flashbat: ['dmg', 0.01], bear: ['hp', 5], coldwallet: ['coins', 0.05], golem: ['guard', 0.01], validator: ['eth', 0.03],
  gasghost: ['thrift', 0.02], paperhands: ['coins', 0.05], lostkey: ['eth', 0.03], fud: ['exp', 0.04], forkwitch: ['dmg', 0.01], oracle: ['exp', 0.04],
  noun: ['hp', 25], toad: ['rest', 0.15], skull: ['dmg', 0.06], blit: ['exp', 0.2], runner: ['walk', 0.12], owl: ['dig', 0.15],
  mfer: ['thrift', 0.1], goblin: ['eth', 0.25], anon: ['guard', 0.06], doll: ['hp', 35], dart: ['dmg', 0.08], wyrm: ['hp', 40],
};
const pc = (v) => `${Math.round(v * 100)}%`, SAY = {
  hp: (v) => `+${v} HP`, dmg: (v) => `+${pc(v)} damage`, guard: (v) => `${pc(v)} less damage taken`, exp: (v) => `+${pc(v)} EXP`, eth: (v) => `+${pc(v)} Etherite in chests`, coins: (v) => `+${pc(v)} coins in chests`,
  walk: (v) => `Walk ${pc(v)} faster`, rest: (v) => `Rest ${pc(v)} faster`, thrift: (v) => `${pc(v)} less stamina used`, dig: (v) => `Mine ${pc(v)} faster`,
};
export const cardText = (id) => SAY[CARDS[id][0]](CARDS[id][1]), sumText = (sum) => Object.keys(SAY).filter((k) => sum[k]).map((k) => SAY[k](sum[k])).join(', ');
export const deckOf = (book) => { const sum = {}; for (const id in CARDS) if (book[`card:${id}`]) { const [k, v] = CARDS[id]; sum[k] = (sum[k] || 0) + v; } return sum; };
export const cardOdds = (boss, wins = 1) => boss ? Math.min(1, 0.25 + 0.1 * (wins - 1)) : 0.01; // a boss gives in a bit more every time he is beaten