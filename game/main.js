// HyperLoot Homestead: picture, camera, controls and the hero's day.
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createPost } from './engine/post.js';
import { U, AIM, SPAN, steadyShadow, noOutline } from './engine/shared.js';
import { glowing } from './engine/builder.js';
import { H, clamp, lerp, smooth, rng } from './engine/util.js';
import { STUDIO } from './studio.js';
import * as cottage from './world/index.js';
import { createCelPost } from './engine/cel/stage.js';
import { HOUSE, hillY, S, WATER_Y, pondD, bedD, BEDS } from './world/layout.js';
import { BACK, FISHING, TENDING, BED, SWING, VEG, FISH, EGGS } from './world/chores.js';
import { HIVE } from './world/hive.js';
import { FEASTS, feastOn, yearOf } from './world/feast.js';
import { POSES, poseUse, develop, makeAlbum } from './photo.js';
import { DECOR, STYLES, BIRDS, FLIES, GUESTS, STARS, defOf } from './world/decor.js';
import { luck } from './world/chores.js';
import { BUNNY, TRUST } from './world/bunny.js';
import { CLOSE, GIFT as LIKES, THANKS, LINES as GUESTS_SAY, MOTTO, LEET, leet } from './world/guest.js';
import { WAYS } from './world/stairs.js';
import { SURGE, TURN } from './world/portal.js';
import { FEATS, PRIZE, done as featsDone } from './feats.js';
import { EACH } from './world/dwarf.js';
import { Builder as Prop } from './world/critters.js';
import { sound } from './sound.js';
import { makeHero, poseHero, poseAct, loadArt, fullSet, partsOf, OUTFITS, SLOTS, ITEMS } from './hero.js';
import { JEWELS } from './jewels.js';
import { TRIP, DIVE, LATER as STUCK } from './moves.js';
import { flutter } from './cloth.js';
import * as vault from './vault.js';
import { createDeep, SOLID, sign, THEMES } from './world/deep.js';
import { planFloor, bestPair, prize, guess, Fight, powerOf, needAt, bossOn, levelAt, expOf, mightAt, LEVEL_HP, BOSS_EVERY, rollSpecial } from './world/fight.js';
import { FAMILY, MONSTERS, BOSSES, SPECIAL, monster } from './world/monsters.js';
const LORDS = [...BOSSES, ...SPECIAL];
import { CARDS, cardText, sumText, deckOf, cardOdds } from './world/cards.js';
import { WEAPONS, weapon, WTOP, hitOf, FOES, MATCH, TRICKS, SKILLS, STRONG, WEAK, against, ROLE, MOODS, learned, raise as nextCost } from './weapons.js';

const $ = (id) => document.getElementById(id), PIXEL = 2, LINES = 300, SPEED = 1.05, STRIDE = 1.3;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, hot = self.claude?.hot;
const kept = await new Promise((ok) => { if (hot?.ready) { hot.ready((d) => ok(d || {})); setTimeout(() => ok({}), 1500); } else ok(hot?.data || {}); });

const renderer = new THREE.WebGPURenderer({ antialias: false, forceWebGL: !!self.FORCE_WEBGL, powerPreference: 'high-performance' });
await renderer.init();
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.NoToneMapping;
const canvas = renderer.domElement; canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', 'A HyperLoot cottage and garden on a floating island, in 3D pixel art'); $('stage').append(canvas);
const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 90);

// ---------------------------------------------------------------- light, set up as in Pixel Worlds
const START = Math.PI / 4, sunDir = new THREE.Vector3();
const sun = new THREE.DirectionalLight(); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -SPAN / 2, right: SPAN / 2, top: SPAN / 2, bottom: -SPAN / 2, near: 1, far: 50 });
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.filterNode = steadyShadow;
const rim = new THREE.DirectionalLight(), fill = new THREE.DirectionalLight(), sky = new THREE.HemisphereLight(); sun.target.position.copy(AIM);
function shine(turn) { // the sun wanders a little to both sides of its place in Pixel Worlds
  const a = START + turn; sunDir.set(-0.8 * Math.cos(a) + 0.16 * Math.sin(a), 0.9, 0.8 * Math.sin(a) + 0.16 * Math.cos(a)).normalize(); sun.position.copy(AIM).addScaledVector(sunDir, 25);
  U.sun.value.copy(sunDir); U.sunRight.value.set(0, 1, 0).cross(sunDir).normalize(); U.sunUp.value.copy(sunDir).cross(U.sunRight.value).normalize(); rim.position.set(-sunDir.x, 0.25, -sunDir.z);
}
shine(0);
scene.add(sun, sun.target, rim, fill, sky);

const art = await loadArt();
// The maps. view: world units that fit the picture; size: of the hero; middle: height the camera looks at; key: which of the hero's counters goes up
const MAPS = {
  cottage: { ...cottage, world: cottage.createWorld(art), view: 17.6, size: 0.7, middle: -0.75, yaw: 0.42, far: 90, key: 'grass', label: 'Coins', purse: 'coins', bits: ['#8cc250', '#6bad48', '#c8e06a'], begin: 0, settled: false },
  bay: { load: () => import('./worlds/bay/index.js'), view: 21, size: 0.66, middle: 0.6, yaw: Math.PI / 4, far: 170, key: 'pearls', label: 'Pearls', bits: ['#bff4ff', '#ffffff', '#f3c6d8'], indoors: () => false, begin: 0, settled: false },
};
let map = MAPS.cottage, world = map.world;
scene.add(world.root);
fill.color.set(world.light.fill); const heaven = world.sky; let turned = 9; // time of day and weather of the cottage
function daylight(dt) {
  heaven.update(dt, !!warm); const L = heaven.now; sun.color.copy(L.key); sun.intensity = L.power; rim.color.copy(L.rim); rim.intensity = L.rimPower; sky.color.copy(L.sky); sky.groundColor.copy(L.earth); sky.intensity = L.skyPower; glowing(L.glow);
  if (Math.abs(L.turn - turned) > .002) shine(turned = L.turn);
}
const lamps = world.lamps.map(([c, power, reach, at]) => { const l = new THREE.PointLight(c, 0, reach, 1.6); l.position.set(...at); l.userData.base = power; scene.add(l); return l; });

// ---------------------------------------------------------------- hero
const sheen = (() => { // a small painted sky, so that gold and steel have something to mirror
  const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 64);
  [[0, '#fff0cf'], [.35, '#e8b978'], [.5, '#8d7a86'], [.55, '#4f5a48'], [1, '#2c2a33']].forEach(([k, v]) => g.addColorStop(k, v)); x.fillStyle = g; x.fillRect(0, 0, 128, 64); x.fillStyle = '#ffffff'; x.fillRect(20, 8, 16, 14); x.fillRect(84, 12, 10, 10);
  const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const actors = new THREE.Group(), hero = new THREE.Group(); let look = null; actors.add(hero); scene.add(actors); // actors: everything that travels along to another map
// five pieces of one tribe make a set, and a set has a gift
const GIFT = { // give: the numbers at level 1;  text: v writes one of them, and what it will be next
  dragon: { name: 'Boss Slayer', give: { boss: .35 }, text: (v) => `${v('boss')} more damage to bosses`, dungeon: true, colors: ['#ff9a3c', '#ffd45e', '#e0483a'] },
  demon: { name: 'Monster Hunter', give: { monster: .35 }, text: (v) => `${v('monster')} more damage to normal monsters`, dungeon: true, colors: ['#ff5a4a', '#8a1626', '#17131b'] },
  divine: { name: 'Light Steps', give: { speed: .3 }, text: (v) => `walk ${v('speed')} faster`, colors: ['#fff2c0', '#ffd45e', '#8ff4ff'] },
  chain: { name: 'Deep Miner', give: { dig: .5, vein: .3 }, text: (v) => `mine ${v('dig')} faster, ${v('vein')} more chance of double Etherite`, colors: ['#d5e4f0', '#9fd8ff', '#8a94a0'] },
  obsidian: { name: 'Busy Hands', give: { work: .5 }, text: (v) => `vegetables, fish and eggs ${v('work')} faster`, colors: ['#1fae4b', '#7b7e86', '#2b2c30'] },
  crimson: { name: 'Second Wind', give: { thrift: .25 }, text: (v) => `everything takes ${v('thrift')} less stamina`, colors: ['#e2202c', '#f0b12e', '#8d1220'] },
  arcane: { name: 'Wild Magic', give: { haste: .4, reach: .25 }, text: (v) => `cast ${v('haste')} faster, cut grass ${v('reach')} wider`, colors: ['#2f6ff0', '#9fd0c8', '#d9932a'] },
  leather: { name: 'Fresh Start', give: { learn: .2 }, text: (v) => `${v('learn')} more EXP from monsters`, dungeon: true, colors: ['#c98a5e', '#9c5046', '#1fae4b'] },
  ornate: { name: 'Champion', give: { dmg: .15 }, text: (v) => `${v('dmg')} more damage to everything`, dungeon: true, colors: ['#ffc23a', '#d5d8da', '#2c4350'] },
  holy: { name: 'Blessed Rest', give: { rest: .5 }, text: (v) => `stamina comes back ${v('rest')} faster`, colors: ['#fff2c0', '#e2404c', '#d8921f'] },
  plate: { name: 'Iron Wall', give: { guard: .15 }, text: (v) => `${v('guard')} less damage taken`, dungeon: true, colors: ['#d3d6d8', '#5fd8ff', '#d8921f'] },
  ring: { name: 'Ore Hunter', give: { eth: .35 }, text: (v) => `${v('eth')} more Etherite in chests`, dungeon: true, colors: ['#c9ccd0', '#e2303a', '#2f7394'] },
  studded: { name: 'Thick Skin', give: { hp: .4 }, text: (v) => `${v('hp')} more base health`, colors: ['#a4583f', '#d5d8da', '#ffb52e'] },
  royal: { name: 'Royal Purse', give: { coins: .4 }, text: (v) => `${v('coins')} more coins in chests`, dungeon: true, colors: ['#ffd45e', '#2f9bf0', '#9c1519'] },
}; // no two sets give the same
const PLUS = { dmg: 1, rest: 1, guard: 1, eth: 1, coins: 1, hp: 100 }; // gifts that are added to what the monster cards give
const strong = (w) => FOES[MATCH[w.type][1]], weakTo = (w) => FOES[MATCH[w.type][2]], perkText = (w) => `strong against ${strong(w)}, best for ${MOODS[ROLE[w.id]][0]}. ${TRICKS[w.id][0]}: ${TRICKS[w.id][1]}`; // all of it for the dungeon
// armour gets better level by level like the weapons, every piece on its own; the gift of a set goes by its weakest piece
const ATOP = 10, al = (k, id) => clamp(Math.floor(me.tools[`${id}:${k}`] || 1), 1, ATOP), setLv = (id) => Math.min(...partsOf(id).map((k) => al(k, id))), MORE = .05;
const giftNum = (id, key, l) => GIFT[id].give[key] * (1 + MORE * (l - 1)), giftText = (id, l = setLv(id), next = false) => !GIFT[id] ? '' : GIFT[id].text((key) => { const f = (n) => Math.round(giftNum(id, key, n) * 100) + '%'; return next && l < ATOP ? `${f(l)} \u2192 <em class="up">${f(l + 1)}</em>` : f(l); });
const giftOf = (id) => { const g = { id, name: GIFT[id].name, dungeon: GIFT[id].dungeon, colors: GIFT[id].colors, text: giftText(id) }; for (const k in GIFT[id].give) { const n = giftNum(id, k, setLv(id)); g[k] = k === 'vein' ? n : k === 'thrift' ? 1 - n : 1 + n; } return g; };
const wl = (id) => clamp(Math.floor(me.tools[id] || 1), 1, WTOP);
const digPower = (l = mineLv()) => 1 + .06 * l; // the pickaxe gets better together with the mine
// the mine itself: every level lets the ore grow back faster and makes each crystal worth more
const MINE_TOP = 9, YIELD = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], mineLv = () => Math.min(MINE_TOP, level('ore')), perOre = (l = mineLv()) => YIELD[l], mineCost = (l = mineLv()) => ({ eth: Math.round(6 * 1.7 ** l), coins: Math.round(20 * 1.7 ** l / 5) * 5 });
// health, for the dungeon: every piece of armour adds some. me.life is the share that is left, 0 to 1
const TOUGH = { head: 10, chest: 18, waist: 7, hand: 7, foot: 8 }, HARD = { dragon: 1.5, chain: 1.4, obsidian: 1.3, demon: 1.2, crimson: 1, divine: .9, arcane: .8, leather: .4, ornate: 1.45, holy: 1.35, plate: 1.5, ring: 1.25, studded: .9, hard: .75, royal: .7, wayfarer: .6, linen: .7 }, hpOf = (k, id, l = al(k, id)) => Math.round(TOUGH[k] * HARD[id] * (1 + .15 * (l - 1))), armourHp = () => SLOTS.reduce((n, k) => n + (me.gear[k] ? hpOf(k, me.gear[k]) : 0), 0), rank = () => levelAt(me.deep.xp || 0), maxHp = () => 100 + armourHp() + LEVEL_HP * (rank().level - 1) + bonus('hp'), hp = () => Math.ceil(me.life * maxHp() - 1e-6), heal = (share) => { me.life = clamp(me.life + share); };
function hurt(n) { // what a monster does to him. True: that was too much, and he wakes up in his bed
  if (me.life <= 0) return true; me.life = Math.max(0, me.life - n / maxHp()); popup(`-${Math.round(n)} HP`); hear('tired', me); for (let i = 0; i < 8; i++) throwBit(me.x, me.y + .8, me.z, '#ef5350', 1.2); if (me.life > 0) return false;
  endJob(); me.path = []; me.cast = 0; me.spell = null; [me.x, me.z] = BED.at; me.y = map.floorAt(me.x, me.z); me.life = .25; me.hold = 0; rest('bed'); me.job.cure = true; popup('Back home, safe and sound', undefined, undefined, undefined, true); save(); return true;
}
let gift = null, giftSpark = 0;
function sets() { const n = {}; for (const k of SLOTS) if (GIFT[me.gear[k]]) n[me.gear[k]] = (n[me.gear[k]] || 0) + 1; return Object.entries(n).sort((a, b) => b[1] - a[1]); }
const nameOf = (id) => OUTFITS.find((o) => o.id === id).th, setOf = (id) => GIFT[id] ? `${nameOf(id)} set` : nameOf(id); // a piece without a set goes by its own name
// a hero is made of some 200 small meshes: those that share a joint and a material become one, which saves draw calls
function compact(root) {
  const by = new Map(); root.traverse((m) => { if (m.isMesh && !m.isSkinnedMesh) { const k = m.parent.uuid + m.material.uuid + m.castShadow; if (!by.has(k)) by.set(k, []); by.get(k).push(m); } });
  for (const list of by.values()) {
    if (list.length < 2) continue;
    const parts = list.map((m) => { m.updateMatrix(); const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); return g.applyMatrix4(m.matrix); }), first = list[0], one = new THREE.Mesh(mergeGeometries(parts), first.material);
    one.castShadow = first.castShadow; one.receiveShadow = true; first.parent.add(one); parts.forEach((g) => g.dispose()); list.forEach((m) => { m.removeFromParent(); m.geometry.dispose(); });
  }
  return root;
}
let trying = null; // what he has on in the fitting room. Nothing of it counts, me.gear stays as it is
function wear(gear) { // { slot: set, ... }: only what changes
  me.gear = { ...me.gear, ...gear }; dressUp();
  const was = gift?.id; bless(); if (gift && gift.id !== was && stage > 5) { popup(`Set complete: ${gift.name}!`, me.x, me.y + 2.1, me.z, true); talk = 0; say(`${gift.text[0].toUpperCase()}${gift.text.slice(1)}.`); } forge(); doll();
}
function dressUp() {
  const h = compact(makeHero(trying || me.gear, art)); h.traverse((m) => { if (m.material && !m.material.userData.glow) { m.material.envMap = sheen; m.material.envMapIntensity = .85; } }); h.scale.setScalar(map.size);
  if (look) { hero.remove(look); look.traverse((m) => { if (m.isMesh) { m.geometry.dispose(); if (!m.material.userData.shared) m.material.dispose(); } }); }
  look = h; hero.add(look);
}
function bless() { const [best, n] = sets()[0] || ['', 0]; gift = n === 5 ? giftOf(best) : null; }
const setLine = () => { const [best, n] = sets()[0] || ['', 0]; return gift ? `<b>${gift.name} Lv ${setLv(best)}</b> ${gift.text}${gift.dungeon ? ' (in the dungeon)' : ''}` : n > 1 ? `<b>${nameOf(best)} set ${n} of 5</b> Complete it: ${giftText(best)}` : 'Wear 5 pieces of one set for its bonus'; };
function pickSaved(s) { return Object.fromEntries(['stamina', 'coins', 'fish', 'veg', 'eggs', 'eth', 'comb', 'potions', 'life'].filter((k) => Number.isFinite(s[k])).map((k) => [k, s[k]])); }
const burst = (cloth = true) => { if (cloth) hear('dress'); for (let i = 0; i < 30; i++) throwBit(me.x + (rand() - .5) * .6, me.y + .2 + rand(), me.z + (rand() - .5) * .6, (gift?.colors || ['#ffd45e', '#9ff4ff'])[i % (gift ? 3 : 2)]); };
// ---- the forge: all weapons are there from the start, armour is made first. Both, and the mine, get better level by level for Etherite and coins
const SLOT = { head: 'Head', chest: 'Chest', waist: 'Waist', hand: 'Hands', foot: 'Feet', weapon: 'Weapon' }, STARTER = 'leather', ORDER = ['demon', 'dragon', 'divine', 'chain', 'obsidian', 'crimson', 'arcane', 'ornate', 'holy', 'plate', 'ring', 'studded', 'royal', STARTER, 'hard', 'wayfarer', 'linen'], WHOLE = ORDER.filter((id) => GIFT[id]), PIECE = { head: 8, chest: 14, waist: 6, hand: 6, foot: 6 }, FINE = { demon: 1.4, dragon: 1.6, divine: 1.2, chain: 1.2, obsidian: 1, crimson: 1, arcane: 1, leather: .6, ornate: 1.4, holy: 1.3, plate: 1.3, ring: 1.1, studded: .9, hard: .8, royal: 1.1, wayfarer: .8, linen: .8 }; // WHOLE: the sets. The rest of ORDER are loose pieces that go with no set, shown as Other. STARTER: the first set, made at once and for next to nothing
const GEMS = ['neck'], GEMNAME = { neck: 'Neck' }, GEMCOST = { amulet: [12, 40], necklace: [16, 55], pendant: [20, 70] }, gemOn = (k, g = me.gear) => g[k] || ''; // jewellery: made once, only for looks, goes with everything. The gold ring over his head is always there and is no equipment; without a neck piece he wears the amulet of his set
const keyFor = (k, id) => k === 'weapon' ? 'w:' + id : `${id}:${k}`, has = (k, id) => k === 'weapon' || !!me.made[keyFor(k, id)], face2 = (k, id) => `<img src="./img/gear/${k === 'weapon' ? 'arms-' + id : `${id}-${k}`}.png" alt="">`, titleOf = (k, id) => k === 'weapon' ? weapon(id).name : JEWELS[k] ? JEWELS[k][id] : ITEMS[id][SLOTS.indexOf(k)];
const costFor = (k, id) => { if (k === 'weapon') return nextCost(weapon(id), wl(id)); if (JEWELS[k]) { const [eth, coins] = GEMCOST[id] || [0, 0]; return { eth, coins }; } if (id === STARTER && !has(k, id)) return { eth: 1, coins: 2 }; const n = Math.round(PIECE[k] * FINE[id] * (has(k, id) ? .4 * 1.48 ** (al(k, id) - 1) : 1)); return { eth: n, coins: Math.round(n * (has(k, id) ? 2 + .5 * (al(k, id) - 1) : 2.5) / 5) * 5 }; }; // for armour: to make it, or its next level
const sum = (list) => list.reduce((a, [k, id]) => { const c = costFor(k, id); return { eth: a.eth + c.eth, coins: a.coins + c.coins }; }, { eth: 0, coins: 0 }), canPay = (c) => me.eth >= c.eth && me.coins >= c.coins, costText = (c) => bill([['eth', c.eth], ['coins', c.coins]]);
function bill(list) { // a price: a green tick for what there is enough of, how far along the rest is, and what is still missing
  const gone = list.filter(([k, n]) => me[k] < n); return `<div class="bill">${list.map(([k, n]) => `<em class="${me[k] < n ? 'short' : 'ok'}" style="--p:${Math.round(Math.min(1, me[k] / n) * 100)}%" title="${GOODS[k]?.name || 'Coins'}: you have ${num(me[k])} of ${num(n)}">${iconOf(k)}${me[k] < n ? `${num(me[k])} / ${num(n)}` : `${num(n)} \u2713`}</em>`).join('')}</div>${gone.length ? `<div class="miss">Missing ${gone.map(([k, n]) => `${num(n - me[k])} ${unit(k, n - me[k])}`).join(', ')}</div>` : ''}`;
}
// armour is only ever made here. For the Demon and the Dragon he first needs the pattern of the piece, and only the special boss of that set has it
const SECRET = ['demon', 'dragon'], locked = (k, id) => SECRET.includes(id) && k !== 'weapon' && !has(k, id) && !me.book[`plan:${id}${k}`], unfound = () => SECRET.flatMap((id) => SLOTS.filter((k) => locked(k, id)).map((k) => [k, id])), howto = (id) => { const b = SPECIAL.find((q) => q.set === id); return `Only from ${me.deep.met[b.id] ? b.name : 'a special boss'}, now and then on every 10th floor`; };
const lacking = (id) => partsOf(id).filter((k) => !has(k, id)).map((k) => [k, id]);
let chosen = ['next']; // [slot, id], or ['set', id], or ['next'], what to do now, or ['home'], everything else that can be upgraded
const payFor = (c) => { me.eth -= c.eth; me.coins -= c.coins; };
const behind = (k, id) => { const list = k === 'set' ? partsOf(id) : [k], l = Math.min(...list.map((q) => al(q, id))); return l >= ATOP ? [] : list.filter((q) => al(q, id) === l).map((q) => [q, id]); }; // what goes up next: of a set, all its weakest pieces together
function harden(k, id) { // one more level for a piece of armour, or for a whole set
  const list = behind(k, id), c = sum(list); if (!list.length || list.some((q) => !has(...q)) || !canPay(c)) return; payFor(c); for (const [q] of list) me.tools[`${id}:${q}`] = al(q, id) + 1; bless(); burst(false); hear('better'); popup(`${k === 'set' ? setOf(id) : titleOf(k, id)} Lv ${k === 'set' ? setLv(id) : al(k, id)}!`, me.x, me.y + 1.9, me.z, true); tally(); save();
}
function temper(id = chosen[1], hold = true) { // one more level for a weapon
  const c = costFor('weapon', id); if (wl(id) >= WTOP || !canPay(c)) return; payFor(c); me.tools[id] = wl(id) + 1; if (hold && me.gear.weapon !== id) wear({ weapon: id }); burst(false); hear('better'); popup(`${weapon(id).name} Lv ${wl(id)}!`, me.x, me.y + 1.9, me.z, true); tally(); save(); forge();
}
function deepen() { const c = mineCost(); if (mineLv() >= MINE_TOP || !canPay(c)) return; payFor(c); me.up.ore = mineLv() + 1; rates(); burst(false); hear('better'); popup(`Mine Lv ${mineLv() + 1}!`, me.x, me.y + 1.9, me.z, true); tally(); save(); forge(); }
function craft(list, calmly = false) { list = list.filter((q) => !locked(...q)); const c = sum(list); if (!list.length || !canPay(c)) return; me.eth -= c.eth; me.coins -= c.coins; for (const [k, id] of list) me.made[keyFor(k, id)] = 1; const on = SLOTS.map((k) => me.gear[k]), set = list[0][1], proud = on[0] && on[0] !== STARTER && on.every((q) => q === on[0]); wear(Object.fromEntries(!calmly ? list : !proud && GIFT[set] && !lacking(set).length ? SLOTS.map((k) => [k, set]) : list.filter(([k]) => !me.gear[k]))); burst(false); hear('better'); popup(list.length > 1 ? `${nameOf(list[0][1])} set made!` : `${titleOf(...list[0])} made!`, me.x, me.y + 1.9, me.z, true); tally(); save(); }
{
  const b = (k, id, name) => `<button class="fit" data-k="${k}" data-id="${id}" aria-label="${name}" title="${name}">${face2(k, id)}</button>`;
  $('sets').innerHTML = WHOLE.map((id) => `<button class="fit" data-k="set" data-id="${id}" aria-label="${setOf(id)}">${face2('set', id)}<b>${nameOf(id)}</b><small></small></button>`).join('');
  $('other').innerHTML = SLOTS.flatMap((k) => ORDER.filter((id) => !GIFT[id] && partsOf(id).includes(k)).map((id) => b(k, id, titleOf(k, id)).replace('</button>', `<b>${titleOf(k, id)}</b></button>`))).join('');
  $('pieces').innerHTML = SLOTS.map((k) => `<div role="group" aria-label="${SLOT[k]}"><span>${SLOT[k]}</span>${WHOLE.filter((id) => partsOf(id).includes(k)).map((id) => b(k, id, titleOf(k, id))).join('')}</div>`).join('');
  $('arms').innerHTML = WEAPONS.map((w) => b('weapon', w.id, w.name)).join('');
  $('gems').innerHTML = GEMS.map((k) => `<h3>${GEMNAME[k]}</h3><div role="group" aria-label="${GEMNAME[k]}">${Object.keys(JEWELS[k]).map((id) => b(k, id, titleOf(k, id))).join('')}</div>`).join('');
}
const nextSet = () => WHOLE.find((id) => { const l = lacking(id).filter((q) => !locked(...q)); return l.length && canPay(sum(l)); }) || sets().find(([id]) => GIFT[id])?.[0] || 'obsidian'; // the set that he can make now
function forge() { // brings the armory up to date
  if ($('armory').hidden) return; $('piece').textContent = `${num(me.eth)} Etherite`; const tab = ['next', 'home', 'weapon'].includes(chosen[0]) ? chosen[0] : JEWELS[chosen[0]] ? 'gem' : 'set';
  document.querySelectorAll('[data-tab]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.tab === tab)); $('arms').hidden = tab !== 'weapon'; $('gems').hidden = tab !== 'gem'; $('suits').hidden = tab !== 'set'; $('pieces').hidden = !GIFT[chosen[1]]; $('next').hidden = $('grow').hidden = tab !== 'next'; $('house').hidden = tab !== 'home'; $('craft').hidden = tab === 'next' || tab === 'home'; if ($('craft').hidden) { shelf(); return; }
  document.querySelectorAll('#armory .fit').forEach((b) => { const { k, id } = b.dataset; if (SLOTS.includes(k) && GIFT[id]) { b.hidden = id !== chosen[1]; if (b.hidden) return; } const set = k === 'set', own = set ? !lacking(id).length : has(k, id); if (own && !JEWELS[k]) b.dataset.lv = set ? setLv(id) : k === 'weapon' ? wl(id) : al(k, id); else delete b.dataset.lv; b.classList.toggle('no', !own); const open = set ? lacking(id).filter((q) => !locked(...q)) : locked(k, id) ? [] : [[k, id]]; b.classList.toggle('secret', !own && !open.length); b.classList.toggle('can', !own && open.length > 0 && canPay(sum(open))); b.classList.toggle('sel', chosen[0] === k && chosen[1] === id || set && SLOTS.includes(chosen[0]) && chosen[1] === id); if (set) { const all = partsOf(id), n = all.length - lacking(id).length, on = all.every((q) => me.gear[q] === id); b.classList.toggle('done', own); b.querySelector('small').textContent = on ? 'Wearing' : own ? 'Yours' : !open.length ? 'Locked' : n ? `${n} of ${all.length}` : canPay(sum(open)) ? 'Can make' : 'Not made'; } b.setAttribute('aria-pressed', set ? partsOf(id).every((q) => me.gear[q] === id) : JEWELS[k] ? gemOn(k) === id : me.gear[k] === id); });
  const [k, id] = chosen, set = k === 'set', miss = set ? lacking(id) : has(k, id) ? [] : [[k, id]], on = set ? partsOf(id).every((q) => me.gear[q] === id) : me.gear[k] === id, w = k === 'weapon' && weapon(id);
  if (w) { const own = has(k, id), l = wl(id), top = own && l >= WTOP, p = costFor(k, id), to = (f) => top || !own ? f(l) : `${f(l)} \u2192 <em class="up">${f(l + 1)}</em>`; $('craft').innerHTML = `${face2(k, id)}<b>${w.name}<i>${`Lv ${l}${on ? ', in use' : ''}`}</i></b><span>Attack ${to((n) => hitOf(w, n))}<br><em class="up">+${Math.round(STRONG * 100 - 100)}% against ${strong(w)}</em>, <em class="down">−${Math.round(100 - WEAK * 100)}% against ${weakTo(w)}</em><br>Best for ${MOODS[ROLE[id]][0]}<br><b class="trick">${TRICKS[id][0]}:</b> ${TRICKS[id][1]}<br><b class="trick">Skill, ${SKILLS[id][0]}:</b> ${SKILLS[id][1]}</span><span>${top ? 'Fully upgraded' : costText(p)}</span><button id="make"${!top && canPay(p) ? ' class="can"' : ' disabled'}>${top ? 'Max' : 'Upgrade'}</button>`; return; }
  if (JEWELS[k]) { const own = !miss.length, worn = gemOn(k) === id, p = costFor(k, id); $('craft').innerHTML = `${face2(k, id)}<b>${titleOf(k, id)}<i>${!own ? 'Not made yet' : worn ? 'Wearing' : 'Yours'}</i></b><span>Worn on the chest. Only for looks, goes with any set</span><span>${own ? '' : costText(p)}</span><div class="acts"><button id="make"${!own && !canPay(p) ? ' disabled' : own ? '' : ' class="can"'}>${!own ? 'Craft' : worn ? 'Take off' : 'Wear'}</button>${own ? '' : '<button id="trial">Try on</button>'}</div>`; return; }
  const l = set ? setLv(id) : al(k, id), shut = miss.filter((q) => locked(...q)), todo = miss.filter((q) => !locked(...q)), up = miss.length ? [] : behind(k, id), pay = sum(miss.length ? todo : up), rise = (q) => hpOf(q, id, al(q, id) + (up.some(([o]) => o === q) ? 1 : 0)), list = set ? partsOf(id) : [k], hp0 = list.reduce((n, q) => n + hpOf(q, id), 0), hp1 = list.reduce((n, q) => n + rise(q), 0);
  $('craft').innerHTML = `${face2(k, id)}<b>${set ? setOf(id) : titleOf(k, id)}<i>${miss.length ? set && GIFT[id] ? `${5 - miss.length} of 5` : 'Not made yet' : `Lv ${l}${on ? ', wearing' : ''}`}</i></b><span>HP +${hp0}${hp1 > hp0 ? ` \u2192 <em class="up">+${hp1}</em>` : ''}${GIFT[id] ? `<br><b class="trick">All 5, ${GIFT[id].name}:</b> ${giftText(id, setLv(id), set && up.length > 0)}${GIFT[id].dungeon ? ' (dungeon)' : ''}` : '<br>Goes with any set'}${!GIFT[id] || set || miss.length ? '' : '<br>The bonus grows with the lowest piece'}</span>${set && miss.length && SECRET.includes(id) ? `<div class="plans">${SLOTS.map((q) => `<span class="${has(q, id) ? 'own' : locked(q, id) ? 'gone' : 'open'}">${SLOT[q]}<b>${has(q, id) ? 'Made' : locked(q, id) ? 'No pattern' : 'Pattern \u2713'}</b></span>`).join('')}</div>` : ''}<span>${shut.length ? `<b class="trick">${set ? `Patterns missing: ${shut.length}` : 'Pattern needed'}.</b> ${howto(id)}` : ''}${pay.eth ? costText(pay) : shut.length ? '' : 'Fully upgraded'}</span><div class="acts">${miss.length ? '' : `<button id="harden"${up.length && canPay(pay) ? ' class="can"' : ' disabled'}>${up.length ? 'Upgrade' : 'Max'}</button>`}<button id="make"${miss.length ? todo.length && canPay(pay) ? ' class="can"' : ' disabled' : ''}>${miss.length ? !todo.length ? 'Locked' : set && GIFT[id] && todo.length < 5 ? `Craft ${todo.length}` : 'Craft' : on ? 'Take off' : 'Wear'}</button>${miss.length ? '<button id="trial">Try on</button>' : ''}</div>`;
}
$('armory').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'make' && chosen[0] === 'weapon') { temper(); return; }
  if (b.id === 'harden') { harden(...chosen); return; } if (b.id === 'trial') { const [k, id] = chosen; fitting(true, k === 'set' ? fullSet(id) : { [k]: id }); return; }
  if (b.id === 'make') { const [k, id] = chosen, miss = k === 'set' ? lacking(id) : has(k, id) ? [] : [[k, id]]; if (miss.length) { craft(miss); return; } const slots = k === 'set' ? partsOf(id) : [k], on = slots.every((q) => me.gear[q] === id); wear(Object.fromEntries(slots.map((q) => [q, on ? '' : id]))); on ? hear('dress') : burst(); save(); return; }
  if (b.dataset.tab) { $('armory').scrollTop = 0; chosen = ['next', 'home'].includes(b.dataset.tab) ? [b.dataset.tab] : b.dataset.tab === 'weapon' ? ['weapon', me.gear.weapon || 'shortsword'] : b.dataset.tab === 'gem' ? ['neck', me.gear.neck || 'amulet'] : ['set', nextSet()]; hear('click'); forge(); return; }
  if (!b.dataset.k) return; const { k, id } = b.dataset; chosen = [k, id]; const own = k === 'set' ? !lacking(id).length : has(k, id); // a tap on something of his own puts it on at once
  if (own) { wear(k === 'set' ? fullSet(id) : { [k]: id }); gift ? burst() : hear('dress'); save(); } else { hear('click'); forge(); }
});
try { // one game, one tab: two of them would write over each other's save. The one opened last goes on, the other one stops
  const mine = Math.random().toString(36).slice(2); localStorage.setItem('hl-tab', mine);
  addEventListener('storage', (e) => {
    if (e.key !== 'hl-tab' || !e.newValue || e.newValue === mine || halted) return; halted = true; renderer.setAnimationLoop(null); sound.hush(); document.body.classList.remove('on', 'below');
    const l = $('load'), b = document.createElement('button'); $('msg').textContent = 'The game is open in another tab or window.'; $('promise').textContent = 'It goes on there, so that nothing of your save gets lost.'; b.textContent = 'Play here instead'; b.onclick = () => location.reload(); b.style.cssText = 'margin-top:10px;pointer-events:auto'; l.append(b); l.style.zIndex = 50; l.hidden = false; b.focus();
  });
  addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });
} catch {}
let halted = false, savedAt = 0; // halted: another game was put in place and the page is about to load it
let saved = {}; try { saved = JSON.parse(localStorage.getItem('hl-save')) || {}; } catch {}
const me = { comb: 0, potions: 0, stamina: 100, life: 1, coins: 0, fish: 0, veg: 0, eggs: 0, spell: null, hold: 0, perch: 0, seat: '', job: null, ...pickSaved(saved), x: -1.9, z: 0.75, y: 0, a: 0.5, v: 0, ph: 0, eth: 0, ...(Number.isFinite(saved.eth) && { eth: saved.eth }), cast: 0, hit: false, path: [], face: null, wait: 2.5, auto: true, mode: 'all', ...(saved.mode && { mode: saved.mode, auto: saved.mode !== 'off' }), grass: Math.round((saved.grass || 0) / (saved.v ? 1 : 30)), pearls: 0, goal: '', ...kept.me, meals: { fish: 0, eggs: 0, veg: 0, ...saved.meals, ...kept.me?.meals }, up: { ...saved.up, ...kept.me?.up }, gear: { ...fullSet(''), weapon: 'shortsword', ...saved.gear, ...kept.me?.gear, ring: '' }, tools: { ...saved.tools, ...kept.me?.tools }, made: kept.me?.made || saved.made || Object.fromEntries(Object.entries(saved.gear || {}).filter(([k, id]) => SLOTS.includes(k) && id).map(([k, id]) => [`${id}:${k}`, 1])), path: [], cast: 0, v: 0, book: { ...saved.book, ...kept.me?.book }, own: { ...saved.own, ...kept.me?.own }, put: kept.me?.put || saved.put || [], look: { ...saved.look, ...kept.me?.look }, pal: { love: 0, tame: false, stole: 0, ...saved.pal, ...kept.me?.pal }, box: kept.me?.box || saved.box || null, crew: { food: 0, dug: 0, made: 0, jobs: 'all', ...saved.crew, ...kept.me?.crew }, deep: { best: 0, floor: 1, seed: Math.floor(Math.random() * 9999), met: {}, xp: 0, arms: [], again: false, ...saved.deep, ...kept.me?.deep } }; // own: how many of everything for the garden;  put: where it stands;  look: colours of the house
let deck = deckOf(me.book); const bonus = (k) => (deck[k] || 0) + (gift && PLUS[k] && GIFT[gift.id].give[k] ? giftNum(gift.id, k, setLv(gift.id)) * PLUS[k] : 0); // what the monster cards give
for (const k in me.gear) if (me.gear[k] && !has(k, me.gear[k])) me.gear[k] = '';

if (!map.free(me.x, me.z)) { me.x = -1.9; me.z = 0.75; }

// sound: things to the left are heard on the left, things far from the middle of the picture are softer
const ear = new THREE.Vector3(), heard = (x, z) => { ear.set(x, .5, z).project(camera); return { p: clamp(ear.x * .7, -.8, .8), v: clamp(1.25 - Math.hypot(ear.x, ear.y) * .55, .12, 1) }; };
function hear(name, at = null, x) { if (below && name !== 'click') return; if (sound.level.on) sound.fx(name, { ...(at ? heard(at.x, at.z) : {}), x }); }
const bobAt = (j) => ({ x: j.float[0], z: j.float[1] });
function listen() {
  if (below) { const theme = deep?.plan?.theme || 0; sound.around({ water: theme === 1 ? .7 : .1, inside: true, camp: .45, dungeon: { mood: deep?.mood || 'calm', theme }, ahead: document.hidden ? 4 : 1.6 }); return; }
  const camp = !world.stage && world.decor.items.find((o) => o.id === 'fire' && o.lit), indoors = map.indoors(me.x, me.z), w = heard(2.6, 2.6), h = world.coop?.hens[0], near = h && heard(h.x, h.z);
  sound.around({ water: (world.stage ? .8 : w.v) * (indoors ? .4 : 1) * clamp(view.zoom / 2, .35, 1), inside: indoors && !world.stage, hens: near ? { pan: near.p, near: near.v } : 0, rain: world.stage ? 0 : heaven.rain, snow: world.stage ? 0 : heaven.snow, night: world.stage ? 0 : heaven.now.night, camp: camp ? heard(camp.x, camp.z).v : 0, ahead: document.hidden ? 4 : 1.6 });
}
{ // volume: one slider each, and a switch for all
  const show = () => { $('hush').textContent = sound.level.on ? 'Mute' : 'Unmute'; $('hush').setAttribute('aria-pressed', !sound.level.on); $('sound').classList.toggle('mute', !sound.level.on); document.querySelectorAll('[data-vol]').forEach((r) => { r.value = Math.round(sound.level[r.dataset.vol] * 100); r.disabled = !sound.level.on; }); };
  $('sound').onclick = () => { const on = $('volume').hidden; $('volume').hidden = !on; $('sound').setAttribute('aria-expanded', on); $('sound').setAttribute('aria-pressed', on); };
  const behind = () => $('behind').setAttribute('aria-pressed', sound.level.behind); behind(); $('behind').onclick = () => { sound.set({ behind: !sound.level.behind }); behind(); };
  const sky = (on) => { $('heaven').hidden = !on; $('skies').setAttribute('aria-expanded', on); $('skies').setAttribute('aria-pressed', on); }, chosen = () => document.querySelectorAll('[data-sky]').forEach((b) => b.setAttribute('aria-pressed', heaven.choice[b.dataset.sky] === b.dataset.v)); chosen();
  $('skies').onclick = () => { sky($('heaven').hidden); $('volume').hidden = true; $('sound').setAttribute('aria-expanded', false); $('sound').setAttribute('aria-pressed', false); }; $('sound').addEventListener('click', () => sky(false)); document.querySelectorAll('[data-sky]').forEach((b) => { b.onclick = () => { heaven.set({ [b.dataset.sky]: b.dataset.v }); chosen(); }; });
  $('hush').onclick = () => { sound.set({ on: !sound.level.on }); show(); };
  document.querySelectorAll('[data-vol]').forEach((r) => { r.oninput = () => sound.set({ [r.dataset.vol]: r.value / 100 }); r.onchange = () => { if (r.dataset.vol === 'fx') hear('egg'); r.blur(); }; }); show();
  document.addEventListener('click', (e) => { const b = e.target.closest?.('button'); if (b && !b.closest('#armory,#sells,#ups,#next,#dollbody,#fitting')) hear('click'); });
}

// where a tap leads
const mark = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.028, 4, 8).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd45e' })); mark.visible = false; actors.add(mark);
// clippings and sparks
const BITS = 90, bits = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.05, 0.05), new THREE.MeshBasicMaterial(), BITS), bit = Array.from({ length: BITS }, () => ({ t: 9, p: new THREE.Vector3(), v: new THREE.Vector3() })); bits.frustumCulled = false;
const M = new THREE.Matrix4(), col = new THREE.Color(), rand = rng(Date.now() & 0xffff); let nextBit = 0;
for (let i = 0; i < BITS; i++) { bits.setMatrixAt(i, M.makeScale(0, 0, 0)); bits.setColorAt(i, col.set('#fff')); } actors.add(bits);
function throwBit(x, y, z, c, up = 1.6) { const i = nextBit++ % BITS, b = bit[i]; b.t = 0; b.low = y < -.5 ? me.y + .05 : .05; b.p.set(x, y, z); b.v.set((rand() - .5) * 1.6, up * (.6 + rand() * .8), (rand() - .5) * 1.6); bits.setColorAt(i, col.set(c)); bits.instanceColor.needsUpdate = true; }
const glow = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 4, 40).rotateX(Math.PI / 2), new THREE.MeshBasicNodeMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); glow.material.mrtNode = noOutline(); glow.visible = false; actors.add(glow);

// ---------------------------------------------------------------- view
const TARGET = new THREE.Vector3(0, -0.75, 0), focus = TARGET.clone(), centre = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(), dir = new THREE.Vector3();
const FRONT = 0.42, view = { yaw: FRONT, pitch: 0.56, zoom: 0.8, tYaw: FRONT, tPitch: 0.56, tZoom: 1, vYaw: 0, close: true, ...kept.view };
let time = 0, stage = 0, warm = 3, last = 0;
// HD draws every screen pixel; pixel art draws blocks of PIXEL x PIXEL. HD steps down by itself when the computer cannot keep up.
let hd = true, coarse = 1, slowSum = 0, slowN = 0; let lite = false, liteSet = null; try { hd = localStorage.getItem('hl-look') !== 'pixel'; liteSet = localStorage.getItem('hl-lite'); lite = liteSet === '1'; } catch {} // lite: the light picture. It comes on by itself when a computer is too slow even for the coarsest sharp one, unless somebody has chosen
const quality = () => (lite && hd ? 2 : hd);
function resize() {
  const dpr = devicePixelRatio || 1, W = Math.max(1, Math.round(innerWidth * dpr)), HH = Math.max(1, Math.round(innerHeight * dpr));
  const blocks = Math.max(1, Math.min(Math.round(PIXEL * dpr), Math.floor(Math.min(W * 1.15, HH) / LINES))), px = hd ? Math.min(Math.max(1, dpr / 1.5) * (lite ? 1.35 : 1) * coarse, Math.max(blocks, 1)) : blocks, w = Math.ceil(W / px), h = Math.ceil(HH / px);
  canvas.style.imageRendering = hd ? 'auto' : 'pixelated'; renderer.setPixelRatio(1); renderer.setSize(w, h, false); canvas.style.width = `${(w * px) / dpr}px`; canvas.style.height = `${(h * px) / dpr}px`;
  const aspect = w / h, hh = (map.view / 2) * Math.max(1, 1 / aspect); camera.left = -hh * aspect; camera.right = hh * aspect; camera.top = hh; camera.bottom = -hh; view.unit = (hh * 2) / h; if (below) deep.fit();
}
function aim() {
  const { yaw, pitch } = view, cp = Math.cos(pitch);
  dir.set(Math.sin(yaw) * cp, Math.sin(pitch), Math.cos(yaw) * cp); right.set(Math.cos(yaw), 0, -Math.sin(yaw)); up.crossVectors(dir, right);
  const art = view.unit / view.zoom, px = art / cp, sway = still ? 0 : Math.round((Math.sin((time / STUDIO.hover.period) * Math.PI * 2) * STUDIO.hover.sway) / px) * px;
  U.floor.value = -H - STUDIO.hover.gap - sway;
  // following somebody moves the camera, and it does so by whole art pixels: nothing on the block shimmers
  const a = Math.round(focus.dot(right) / art) * art, b = Math.round(focus.dot(up) / art) * art;
  centre.copy(right).multiplyScalar(a).addScaledVector(up, b); if (!world.stage) centre.y -= sway; // the cottage floats by moving the floor, the bay moves by itself
  camera.position.copy(centre).addScaledVector(dir, 40); camera.lookAt(centre); camera.zoom = view.zoom; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  U.px.value = art; if (world.stage) return; fill.position.copy(dir).addScaledVector(right, 0.5); fill.intensity = world.light.fillPower * (1 - .6 * heaven.now.night) * (0.95 - 0.45 * (dir.x * sunDir.x + dir.z * sunDir.z));
}

// ---------------------------------------------------------------- controls
const ray = new THREE.Ray(), spot = new THREE.Vector3(), fingers = new Map(), keys = new Set(); let press = null, pinch = 0, steer = null; // steer: where the finger rests that he walks after
function hillHit() { // does the ray meet the hill over the house?
  if (!ray.intersectBox(world.solid, spot)) return false; const p = spot, d = ray.direction; for (let i = 0; i < 90; i++) { if (p.y < 0) return false; if (p.z < HOUSE.z + HOUSE.d / 2 + .15 && p.y < hillY(p.x, p.z)) return true; p.addScaledVector(d, .08); } return false;
}
function pick(cx, cy, ground = false) {
  const r = canvas.getBoundingClientRect(), x = ((cx - r.left) / r.width) * 2 - 1, y = 1 - ((cy - r.top) / r.height) * 2;
  ray.origin.copy(camera.position).addScaledVector(right, (x * camera.right) / view.zoom).addScaledVector(up, (y * camera.top) / view.zoom); ray.direction.copy(dir).negate();
  if (map.hit) { ray.origin.y -= world.root.position.y; return map.hit(ray, spot); }
  if (!ground && !map.indoors(me.x, me.z) && hillHit()) return [HOUSE.x - 0.35, HOUSE.z + 0.4];
  const t = ((!ground && map.indoors(me.x, me.z) ? HOUSE.floor : 0.05) - ray.origin.y) / ray.direction.y; ray.at(t, spot);
  return Math.abs(spot.x) < S && Math.abs(spot.z) < S ? [spot.x, spot.z] : null;
}
function go(x, z, face = null) { me.path = map.route(me.x, me.z, x, z); me.face = face; return me.path.length; }
function setAuto(on) { setMode(on ? 'all' : 'off'); }
const has2 = (m, k) => m === 'all' || m.split(',').includes(k), flip = (m, k, of = NEED) => { const l = Object.keys(of).filter((j) => has2(m, j) !== (j === k)); return l.length === Object.keys(of).length ? 'all' : l.join(',') || 'off'; }; // a list of chores is kept as 'mow,fish', or as 'all' or 'off'
let lastMode = 'all'; function setMode(m) {
  if (m === 'off' && me.mode !== 'off') lastMode = me.mode; me.mode = m; me.auto = m !== 'off'; document.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === m || b.dataset.mode in NEED && has2(m, b.dataset.mode)));
  if (me.auto) { me.wait = .4; me.hold = 0; if (me.job && (me.job.idle || me.job.kind in NEED && !wants(me.job.kind))) endJob(); } else { endJob(); me.path = []; }
}
function setLite(on, own = true) { lite = on; coarse = 1; slowSum = slowN = 0; $('lite').setAttribute('aria-pressed', on); if (own) try { liteSet = on ? '1' : '0'; localStorage.setItem('hl-lite', liteSet); } catch {} resize(); }
function setLook(on) { hd = on; coarse = 1; slowSum = slowN = 0; $('look').setAttribute('aria-pressed', on); try { localStorage.setItem('hl-look', on ? 'hd' : 'pixel'); } catch {} resize(); }
function pace(ms) { // average over 60 frames; long gaps are a hidden tab, not a slow computer
  if (!hd || stage < 8 || ms > 250 || document.hidden) return; slowSum += ms;
  if (++slowN >= 60) { const slow = slowSum / slowN; if (slow > (lite ? 42 : 30)) { if (coarse < (lite ? 1.6 : 2)) { coarse *= 1.2; resize(); } else if (!lite && liteSet === null) { setLite(true, false); popup('Light picture is on', me.x, me.y + 1.9, me.z); } } slowSum = slowN = 0; }
}
function setClose(on) { view.close = on; view.tZoom = on ? 2.5 : 1; $('near').setAttribute('aria-pressed', on); }
function cast() { if (me.cast > 0 || below) return; if (!world.stage) { if (me.job?.kind !== 'mow') endJob(); if (me.perch > 0) return; if (me.stamina < 1) { popup('Too tired'); return; } spend(COST.mow); } hear('cast'); me.spell = null; me.cast = 0.001; me.hit = false; me.path = []; }
canvas.addEventListener('pointerdown', (e) => { if (e.button) return; if (below && me.deep.hand && e.pointerType !== 'mouse' && !thumb && e.clientX < innerWidth * .55) { thumb = { id: e.pointerId, x: e.clientX, y: e.clientY, a: 0, b: 0, far: 0 }; canvas.setPointerCapture(e.pointerId); return; } steer = null; press = fingers.size ? null : { x: e.clientX, y: e.clientY, at: performance.now() }; canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); view.vYaw = 0; pinch = 0; });
let mouse = null, hot2 = null, flash = 0; canvas.addEventListener('pointerleave', () => { mouse = null; });
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse') mouse = [e.clientX, e.clientY];
  if (thumb?.id === e.pointerId) { const s = thumb, dx = e.clientX - s.x, dy = e.clientY - s.y, l = Math.hypot(dx, dy), k = Math.min(1, 40 / (l || 1)), p = $('stick'); s.far = Math.max(s.far, l); s.a = l > 10 ? dx / l : 0; s.b = l > 10 ? -dy / l : 0; p.hidden = s.far < 8; p.style.left = `${s.x}px`; p.style.top = `${s.y}px`; p.firstElementChild.style.transform = `translate(${dx * k}px,${dy * k}px)`; return; }
  const f = fingers.get(e.pointerId); if (!f) return; const dx = e.clientX - f.x, dy = e.clientY - f.y; f.x = e.clientX; f.y = e.clientY; if (steer) { steer.x = f.x; steer.y = f.y; return; }
  if (fingers.size === 2) { const [a, b] = [...fingers.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) below ? deep.zoomBy(d / pinch) : view.tZoom = clamp(view.tZoom * d / pinch, .65, 4.5); pinch = d; return; }
  if (press && !press.moved && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 6) return; if (press) press.moved = true; if (below) { const k = 4.2 / Math.min(innerWidth, innerHeight); deep.turnBy(-dx * k, dy * k * .7); return; }
  const k = 4.2 / Math.min(innerWidth, innerHeight); wayBack = null; view.tYaw -= dx * k; view.tPitch = clamp(view.tPitch + dy * k * .7, .16, 1.25);
});
let thumb = null; const unstick = () => { thumb = null; $('stick').hidden = true; }, release = (e) => { if (thumb?.id === e.pointerId) unstick(); fingers.delete(e.pointerId); pinch = 0; steer = null; }; canvas.addEventListener('contextmenu', (e) => e.preventDefault());
const STEER = 20, LONG = 380; // STEER: seconds he waits after a walk before he goes back to his chores;  LONG: a press of that many ms means: walk this way
function lead() { // finger or mouse held down: he walks towards it, and it may move about. A drag that starts at once still turns the camera
  if (!steer) { if (!press || press.moved || fingers.size !== 1 || below || place || trying || performance.now() - press.at < LONG) return null; steer = { x: press.x, y: press.y }; press = null; endJob(); me.path = []; mark.visible = false; }
  me.hold = STEER; const r = canvas.getBoundingClientRect(), p = spot.set(me.x, me.y + .4, me.z).project(camera), dx = steer.x - r.left - (p.x + 1) / 2 * r.width, dy = (steer.y - r.top - (1 - p.y) / 2 * r.height) / Math.max(.3, Math.sin(view.pitch)); return Math.hypot(dx, dy) < 16 ? null : [right.x * dx + Math.sin(view.yaw) * dy, right.z * dx + Math.cos(view.yaw) * dy];
}
canvas.addEventListener('pointerup', (e) => {
  if (thumb?.id === e.pointerId) { const s = thumb; unstick(); if (s.far < 8 && below) deep.tap(e.clientX, e.clientY); return; }
  const p = steer ? null : press; press = null; release(e); if (below) { if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 6) deep.tap(e.clientX, e.clientY); return; }
  if (p && place && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 6) { pick(e.clientX, e.clientY, true); shift(...roomNear(spot.x, spot.z, .12, 40)); return; }
  if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 6 && performance.now() - p.at < LONG + 120) { const aim2 = !world.stage && !snap && target(e.clientX, e.clientY); if (aim2) { if (e.pointerType !== 'mouse') { hot2 = aim2; flash = .7; } if (aim2.act) { endJob(); me.hold = HOLD; if (aim2.act()) return; } } const t = pick(e.clientX, e.clientY); if (t) { if (world.stage) setAuto(false); else { endJob(); me.hold = STEER; } const tall = !world.stage && !snap && !map.indoors(me.x, me.z) && !map.indoors(...t) && me.stamina >= 1 && !full('grass') && world.tallAt(...t, 1.05) > 30; if (tall) startJob('mow', { at: t, left: 1 }); if (tall ? me.path.length : go(...t)) { const q = me.path[me.path.length - 1]; mark.position.set(q[0], map.floorAt(...q) + .06, q[1]); mark.visible = true; } }  }
});
canvas.addEventListener('pointercancel', release);
canvas.addEventListener('wheel', (e) => { e.preventDefault(); if (below) { deep.zoomBy(Math.exp(-e.deltaY * (e.deltaMode ? .036 : .0013))); return; } view.tZoom = clamp(view.tZoom * Math.exp(-e.deltaY * (e.deltaMode ? .036 : .0013)), .65, 4.5); }, { passive: false });
const WALK = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
addEventListener('keydown', (e) => { if (WALK[e.code]) { e.preventDefault(); keys.add(e.code); if (below) return; if (world.stage) { if (me.auto) setAuto(false); } else { endJob(); me.hold = HOLD; } me.path = []; } else if (e.code === 'Space' && e.target.tagName !== 'BUTTON') { e.preventDefault(); cast(); } });
addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); steer = press = null; });
document.querySelectorAll('[data-mode]').forEach((b) => { b.onclick = () => { const k = b.dataset.mode; setMode(k in NEED ? flip(me.mode, k) : k === 'off' && me.mode === 'off' ? lastMode : k); save(); }; }); $('near').onclick = () => setClose(!view.close); $('look').onclick = () => setLook(!hd); $('lite').onclick = () => { setLite(!lite); if (lite && !hd) setLook(true); }; $('lite').setAttribute('aria-pressed', lite);
$('home').onclick = () => { if (world.event) { world.event(); return; } endJob(); me.hold = HOLD; map.indoors(me.x, me.z) ? go(-1.6, 1.0, .5) : go(HOUSE.x - .35, HOUSE.z + .4, 0); };
const armory = (on) => { fitting(false); $('doll').hidden = true; $('outfit').setAttribute('aria-expanded', false); $('armory').hidden = !on; $('gear').setAttribute('aria-expanded', on); if (on) forge(); };
$('gear').onclick = () => { const on = $('armory').hidden; descent(false); if (on) chosen = ['next']; armory(on); if (on) hear('page'); }; $('toCraft').onclick = () => { armory(true); chosen = ['set', nextSet()]; forge(); }; $('shut').onclick = () => { armory(false); $('gear').focus(); }; $('toDoll').onclick = () => outfit(true); addEventListener('keydown', (e) => { if (e.code === 'Escape' && !($('armory').hidden && $('doll').hidden)) { armory(false); $('outfit').focus(); } });

// ---------------------------------------------------------------- the hero's day
const turn = (a, b, k) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * k; };
const step = (dx, dz) => { let ok = false; if (map.free(me.x + dx, me.z)) { me.x += dx; ok = true; } if (map.free(me.x, me.z + dz)) { me.z += dz; ok = true; } return ok; };
let lastPlace = -1; const wide = () => gift?.reach || 1;
// now and then he breaks into a run, and once in a while he trips over his own feet. Nothing happens to him, and never while somebody leads him
const jog = { run: 0, left: 0, next: 5, trip: 0, fall: 0, calm: 25 };
function sprint(dt) {
  const u = look.userData, led = keys.size || steer, on = !world.stage && !snap && !led && !me.cast && me.path.length > 0 && me.perch === 0 && me.stamina > 12 && !me.job?.held && !map.indoors(me.x, me.z) && !(map === MAPS.cottage && cottage.wayAt(me.x, me.z)); jog.calm -= dt;
  if (jog.fall > 0) { const f = jog.fall; jog.fall += dt * (led || me.hold > 0 ? 2.2 : 1); if (f < .75 && !jog.dive) step(Math.sin(me.a) * dt * 1.9 * (1 - f), Math.cos(me.a) * dt * 1.9 * (1 - f)); if (jog.fall > TRIP + (jog.dive ? STUCK : 0) || me.cast || snap || world.stage || me.perch) { jog.fall = 0; jog.next = 9 + rand() * 9; } }
  else if (jog.left > 0) { jog.left -= dt; if (!on) jog.left = 0; else if (jog.trip && jog.left < jog.trip) { jog.trip = 0; const s = Math.sin(me.a), c = Math.cos(me.a); if (me.hold <= 0 && [.5, 1, 1.5].every((d) => map.free(me.x + s * d, me.z + c * d) && !map.indoors(me.x + s * d, me.z + c * d))) { me.book['n:fall'] = (me.book['n:fall'] || 0) + 1; jog.fall = .001; jog.dive = null; jog.left = 0; jog.calm = 70; } } if (jog.left <= 0 && !jog.fall) jog.next = 9 + rand() * 12; }
  else if (on && (jog.next -= dt) < 0 && !u.act) { let l = 0, x = me.x, z = me.z; for (const [a, b] of me.path) { l += Math.hypot(a - x, b - z); x = a; z = b; } if (l > 2.6) { jog.left = 2.2 + rand() * 2.6; jog.trip = jog.calm < 0 && rand() < .4 ? jog.left - 1.3 : 0; } else jog.next = 1; }
  jog.run += ((jog.left > 0 ? 1 : 0) - jog.run) * (1 - Math.exp(-dt * 5)); if (jog.run < .01) jog.run = 0; u.run = jog.run; u.fall = jog.fall; u.dive = !!jog.dive;
}
function live(dt) {
  if (below) { jog.fall = jog.left = jog.run = look.userData.run = look.userData.fall = 0; brimming(dt); me.v = 0; breathe(dt, 0); return; } // he is down in the dungeon, and the island goes on without him
  brimming(dt);
  sprint(dt); let sx = 0, sz = 0;
  for (const k of keys) { const [a, b] = WALK[k]; sx += right.x * a + Math.sin(view.yaw) * -b; sz += right.z * a + Math.cos(view.yaw) * -b; }
  const led = lead(); if (led) [sx, sz] = led; const l = Math.hypot(sx, sz); let want = 0;
  if (me.cast > 0) {
    me.cast += dt / 1.15 * (gift?.haste || 1);
    if (me.spell) {
      const h = me.spell; me.a = turn(me.a, Math.atan2(h.x - me.x, h.z - me.z), 1 - Math.exp(-dt * 12)); if (me.cast < .4 && rand() < dt * 60) { const k = me.cast / .4; throwBit(lerp(me.x, h.x, k), lerp(me.y + .8, .35, k), lerp(me.z, h.z, k), look.userData.glow, .5); }
      if (!me.hit && me.cast > .35) { me.hit = true; world.coop.lift(h); hear('float', h); for (let i = 0; i < 22; i++) throwBit(h.x + Math.cos(i * .57) * .3, .15, h.z + Math.sin(i * .57) * .3, i % 3 ? look.userData.glow : '#ffffff', 1.9); }
    } else if (!me.hit && me.cast > .3) {
      me.hit = true; const c = map.indoors(me.x, me.z) ? [] : world.mow(me.x, me.z, 1.15 * wide(), time + 40), n = c.length; if (world.stage) { me[map.key] += n; tally(); } else if (n) gain('grass', Math.ceil(n / 30)); if (n) hear('cut', me, n);
      for (let i = 0; i < (world.stage ? Math.min(40, c.length * 12) : Math.min(46, c.length)); i++) { const k = c[(i * 7) % c.length] * 3; throwBit(world.pos[k], world.pos[k + 1] + .15, world.pos[k + 2], map.bits[i % 3]); }
      for (let i = 0; i < 16; i++) throwBit(me.x + Math.cos(i * .4) * .8, me.y + .35, me.z + Math.sin(i * .4) * .8, look.userData.glow, 1.1);
    }
    if (me.cast >= 1) { me.cast = 0; me.spell = null; me.wait = .5; }
  } else if (jog.fall) want = 0;
  else if (l > .1) { want = 1; const v = pacing() * dt / l; me.a = turn(me.a, Math.atan2(sx, sz), 1 - Math.exp(-dt * 11)); if (!step(sx * v, sz * v)) want = 0; mark.visible = false; }
  else if (me.path.length) {
    const [tx, tz] = me.path[0], dx = tx - me.x, dz = tz - me.z, d = Math.hypot(dx, dz), v = pacing() * dt;
    want = 1; me.a = turn(me.a, Math.atan2(dx, dz), 1 - Math.exp(-dt * 9));
    if (d <= v) { me.x = tx; me.z = tz; me.path.shift(); if (!me.path.length) { mark.visible = false; me.wait = 1.6 + rand() * 2.6; } } else { me.x += dx / d * v; me.z += dz / d * v; }
  } else if (!world.stage) { if (!work(dt) && me.face !== null) me.a = turn(me.a, me.face, 1 - Math.exp(-dt * 5)); }
  else if (me.auto) {
    if (me.face !== null) me.a = turn(me.a, me.face, 1 - Math.exp(-dt * 5));
    me.wait -= dt;
    if (me.wait <= 0) {
      if (!map.indoors(me.x, me.z) && world.tallAt(me.x, me.z, 1.05) > 45) cast();
      else { const pearl = rand() < .6 && world.goal?.(); let k; do k = rand() < .3 ? Math.floor(rand() * 4) : Math.floor(rand() * map.PLACES.length); while (k === lastPlace); lastPlace = k; const [x, z, f = null] = pearl || map.PLACES[k]; if (!go(x, z, f)) me.wait = .5; }
    }
  } else if (me.face !== null) me.a = turn(me.a, me.face, 1 - Math.exp(-dt * 5));
  me.v += (want - me.v) * (1 - Math.exp(-dt * 10)); if (me.v < .003) me.v = 0;
  if (!world.stage) breathe(dt, want);
  { const foot = Math.floor(me.ph / Math.PI); me.ph += dt * 6.4 * me.v * pacing() / STRIDE / (1 + jog.run * .3); if (me.v > .35 && Math.floor(me.ph / Math.PI) !== foot) hear('step', me, map.indoors(me.x, me.z) || map === MAPS.cottage && cottage.wayAt(me.x, me.z) === 'mine' ? 'wood' : 'grass'); }
  me.y += (map.floorAt(me.x, me.z) - me.y) * (1 - Math.exp(-dt * 14));
  U.hero.value.set(me.x, 0, me.z); hero.position.set(me.x, me.y, me.z); hero.rotation.set(0, me.a, 0); look.userData.cut = !me.spell; look.userData.away = !!me.job && me.job.kind !== 'stroll'; look.userData.tired = me.stamina < 8; look.userData.see = world.stage ? null : bystander(); if (snap) { look.userData.see = look.userData.near = null; look.userData.tired = look.userData.away = false; } if (warp && !warp.out) poseHero(look, time + 5, time * 15, 1.5, 0); else poseHero(look, time + 5, me.ph, me.v, me.cast); act(dt);
  glow.visible = me.cast > .08; if (glow.visible) { const k = smooth(.08, .75, me.cast); if (me.spell) glow.position.set(me.spell.x, .2 + k * .9, me.spell.z); else glow.position.set(me.x, me.y + .3, me.z); const w = me.spell ? .5 - k * .15 : 1.15 * wide() * k + .01; glow.scale.set(w, 1, w); glow.material.color.set(look.userData.glow).multiplyScalar(1.4 * (1 - me.cast)); }
  if (gift && (giftSpark -= dt) < 0) { giftSpark = .16; const a = rand() * 6.28; throwBit(me.x + Math.cos(a) * .42, me.y + .1 + rand() * .5, me.z + Math.sin(a) * .42, gift.colors[Math.floor(rand() * 3)], 1.0); }
  if (mark.visible) { mark.rotation.y += dt * 2; mark.scale.setScalar(1 + Math.sin(time * 6) * .12); }
  bit.forEach((b, i) => { if (b.t > 1.2) return; b.t += dt; b.v.y -= dt * 4.2; b.p.addScaledVector(b.v, dt); if (b.p.y < b.low) { b.p.y = b.low; b.v.set(0, 0, 0); } const s = b.t > 1.2 ? 0 : Math.min(1, (1.2 - b.t) * 2.5); M.makeRotationY(b.t * 7 + i).scale(spot.set(s, s, s)).setPosition(b.p); bits.setMatrixAt(i, M); }); bits.instanceMatrix.needsUpdate = true;
}
// ---- over the rim: the steps down to the crystal cave and to the mine
let wayBack = null, turnedFor = null; // the camera comes along to that side, and goes back afterwards unless somebody has turned it
const dig = (asked = true) => { const o = MAPS.cottage.world.ore; return startJob('dig', { at: o.at, face: o.face, left: asked ? o.all : 4, asked }); }, digSpeed = () => (gift?.dig || 1) * digPower() * (1 + bonus('dig')), SWING_T = 1.5;
function visitWay(id) { const w = WAYS[id]; me.hold = HOLD; if (id === 'mine' && world.ore.left() && !full('eth') && me.stamina >= 1) return dig(); if (id === 'cave') descent(true); return startJob(id, { at: w.at, face: w.face, stay: 20 }); }
function aside(what) { // a tap on the outside of the island
  if (!what) return; if (what !== 'burrow') { endJob(); visitWay(what); return; }
  const b = world.bunny; if (b.state === 'home') popup(b.pal.tame ? 'Nibbles is asleep' : 'Nibbles is at home\u2026 for now', -1.3, -1.6, S); else popup('Too quick!', b.x, b.g.position.y + .8, b.z);
}
function follow() {
  const id = cottage.wayAt(me.x, me.z) || (me.job && WAYS[me.job.kind] && Math.hypot(me.x - WAYS[me.job.kind].top[0], me.z - WAYS[me.job.kind].top[1]) < 1.5 ? me.job.kind : null); if (id === turnedFor || id && me.job?.kind === 'dig' && !me.job.asked && view.tZoom < 1.4) return;
  const near = (yaw) => { let d = (yaw - view.tYaw) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
  if (id) { const d = near(WAYS[id].yaw); if (Math.abs(d) > .7) { wayBack ??= view.tYaw; view.tYaw += d; } } else if (wayBack !== null) { view.tYaw += near(wayBack); wayBack = null; } turnedFor = id;
}
function catAt(cx, cy) { if (!world.tom.shown) return null; const c = world.coop.cat, r = canvas.getBoundingClientRect(), p = spot.copy(c.position).setY(c.position.y + .15).project(camera); return Math.hypot((p.x + 1) / 2 * r.width + r.left - cx, (1 - p.y) / 2 * r.height + r.top - cy) < 26 ? c : null; }
const inside = () => !world.stage && map.indoors(me.x, me.z) && me.z < HOUSE.z + HOUSE.d / 2 - .05;

// ---------------------------------------------------------------- stamina, chores and rest (cottage only)
// a full bar lasts five to ten minutes, and a rest about as long before any upgrade: slow enough to keep somebody company all day
const COST = { honey: 2, dig: 6, mow: 4, fish: 7, crop: 1.5, water: 2.5, zap: 5, egg: 1, walk: .04 }, REST = .33, HOLD = 7; // HOLD: seconds without a command before the hero carries on alone
// what one of each sells for. A stamina bar's worth of grass, fish or vegetables brings in about the same
const GOODS = { grass: { name: 'Grass', coins: 1 }, fish: { name: 'Fish', coins: 10 }, veg: { name: 'Vegetables', coins: 2 }, eggs: { name: 'Eggs', coins: 12 }, eth: { name: 'Etherite' }, comb: { name: 'Honeycomb', coins: 15 } }; // Etherite is not for sale
// every level costs GROW times as much as the one before
const span = (s) => s < 100 ? `${Math.round(s)} s` : `${(s / 60).toFixed(s < 600 ? 1 : 0).replace('.0', '')} min`;
const GROW = 1.7, TOP = 10, UPS = [
  { id: 'walk', name: 'Walking speed', cost: { coins: 10, grass: 8, veg: 1 }, step: .1, text: (k) => `${Math.round(k * 100)}%` },
  { id: 'rest', name: 'Stamina recovery', cost: { coins: 10, fish: 1, veg: 2 }, step: .2, text: (k) => span(100 / REST / k) },
  { id: 'grass', name: 'Grass regrowth', cost: { coins: 10, grass: 12 }, step: .2, text: (k) => span(BACK.grass / k) },
  { id: 'fish', name: 'Fish return', cost: { coins: 15, fish: 2 }, step: .2, text: (k) => span(BACK.fish / k) },
  { id: 'crops', name: 'Vegetable regrowth', cost: { coins: 15, veg: 4, grass: 4 }, step: .2, text: (k) => span(BACK.crops / k) },
  { id: 'eggs', name: 'Hen recovery', cost: { coins: 10, eggs: 1, veg: 2 }, step: .2, text: (k) => span(BACK.eggs / k) },
  { id: 'ore', name: 'Mine', cost: {}, step: .08, own: true, text: () => '' }, // bought in the armory
];
const level = (id) => clamp(Math.floor(me.up[id] || 0), 0, TOP), power = (id, l = level(id)) => 1 + UPS.find((u) => u.id === id).step * l;
const price = (u) => Object.entries(u.cost).map(([k, n]) => { const v = n * GROW ** level(u.id); return [k, k === 'coins' ? Math.round(v / 5) * 5 : Math.round(v)]; }), pays = (u) => price(u).every(([k, n]) => me[k] >= n), num = (n) => n.toLocaleString('en-US'), UNIT = { coins: 'coins', grass: 'grass', fish: 'fish', veg: 'veg', eggs: 'eggs', eth: 'Etherite', comb: 'honeycombs' };
const unit = (k, n) => n === 1 && { eggs: 'egg', comb: 'honeycomb' }[k] || UNIT[k];
const pacing = () => SPEED * (1 + jog.run * (me.hold > 0 ? .3 : .9)) * (me.hold > 0 && !world.stage ? 1.6 : 1) * // quicker when somebody tells him where to go
  (gift?.speed || 1) * (world.stage ? 1.2 : power('walk')) * (1 + bonus('walk'));
const packed = () => ({ v: 2, at: Date.now(), tour: me.tour, ask: me.ask, pin: me.pin, grow: me.grow, first: me.first, mode: me.mode, stamina: Math.round(me.stamina), coins: me.coins, grass: me.grass, fish: me.fish, veg: me.veg, eggs: me.eggs, eth: me.eth, comb: me.comb, potions: me.potions, meals: me.meals, even: me.even, sells: me.sells, locks: me.locks, fits: me.fits, fit: me.fit, made: me.made, tools: me.tools, life: +me.life.toFixed(3), crew: me.crew, up: me.up, gear: me.gear, book: me.book, own: me.own, put: me.put, look: me.look, pal: me.pal, box: me.box, deep: me.deep, hive: [MAPS.cottage.world.hive.n, Math.round(MAPS.cottage.world.hive.t)] });
function save() { if (halted) return; try { localStorage.setItem('hl-save', JSON.stringify(packed())); savedAt = Date.now(); } catch {} }
function popup(text, x = me.x, y = me.y + 1.55, z = me.z, big = false) {
  if (document.hidden || below) return; if (text === 'Too tired') hear('tired');
  const p = spot.set(x, y, z).project(camera), e = document.createElement('span'); e.textContent = text; if (big) e.className = 'big'; e.style.left = `${(p.x + 1) / 2 * innerWidth}px`; e.style.top = `${(1 - p.y) / 2 * innerHeight}px`; $('pops').append(e);
  if (still) { e.style.transform = 'translate(-50%,-50%)'; setTimeout(() => e.remove(), 1100); return; }
  e.animate([{ transform: 'translate(-50%,0) scale(.6)', opacity: 0 }, { transform: 'translate(-50%,-14px) scale(1)', opacity: 1, offset: .2 }, { transform: 'translate(-50%,-56px)', opacity: 0 }], { duration: big ? 2600 : 1300, easing: 'ease-out' }).onfinish = () => e.remove();
}
// ---- bag and storage. me.grass and so on count everything he owns, me.box says how much of it lies in the chest at home; the rest is in the bag
const KINDS = ['grass', 'fish', 'veg', 'eggs', 'eth', 'comb'], POCKET = { grass: 240, fish: 24, veg: 80, eggs: 24, eth: 40, comb: 20 }, SHELF = { grass: 2000, fish: 200, veg: 600, eggs: 200, eth: 300, comb: 60 }, SACK_TOP = 8;
const SACKS = { bag: { id: 'bag', name: 'Bigger bag', cost: { coins: 25, grass: 30, veg: 6 } }, box: { id: 'box', name: 'Bigger storage', cost: { coins: 60, grass: 60, fish: 4 } } };
const cap = (k, l = level('bag')) => Math.round(POCKET[k] * 1.45 ** l * (k === 'eth' ? perOre() : 1)), shelfCap = (k, l = level('box')) => Math.round(SHELF[k] * 1.45 ** l * (k === 'eth' ? perOre() : 1)), carried = (k) => Math.max(0, me[k] - me.box[k]), full = (k) => carried(k) >= cap(k), space = (k) => Math.max(0, shelfCap(k) - me.box[k]);
if (!me.box) { me.box = {}; for (const k of KINDS) me.box[k] = me[k]; } // from before there was a bag: everything is in storage
me.box.comb ||= 0; if (!kept.me && Array.isArray(saved.hive)) [MAPS.cottage.world.hive.n, MAPS.cottage.world.hive.t] = saved.hive;
const settleBox = () => { for (const k of KINDS) me.box[k] = clamp(me.box[k] || 0, 0, me[k]); }; // paying takes from the bag first, then from the chest
const page0 = () => ({ got: {}, sold: 0, coins: 0, floors: 0, news: [], ups: [], best: me.deep.best }); let diary = page0(); const jot = (kind, n) => { if (kind !== 'coins') diary.got[kind] = (diary.got[kind] || 0) + n; }; // diary: what has happened since somebody last touched the game
let grumbled = -99; function put(kind, n) { // into the bag, as much as fits
  const k = kind === 'coins' ? n : Math.min(n, Math.max(0, cap(kind) - carried(kind))); me[kind] += k; jot(kind, k); if (kind !== 'coins' && k < n) { popup('Bag full!', me.x, me.y + 1.95, me.z); if (time - grumbled > 90) { grumbled = time; hear('tired'); talk = 0; say(any(SAY.full)); } } return k;
}
function store() { let n = 0; for (const k of KINDS) { const v = Math.min(carried(k), space(k)); me.box[k] += v; n += v; } homeward = false; if (n) { hear('land', me); popup('Put away!'); } tally(); save(); return n; }
const NEED = { mow: 'grass', fish: 'fish', garden: 'veg', eggs: 'eggs', dig: 'eth', honey: 'comb' }, mustStore = () => homeward && !brim && KINDS.some((k) => carried(k) && space(k)) || Object.entries(NEED).some(([job, k]) => wants(job) && full(k) && !(me.sells && GOODS[k].coins && !calm.has(k) && loose(k)) && space(k) > cap(k) * .1);
// ---- a pocket that is almost full: first a warning, and if nothing happens for a minute, half of it is sold and the rest goes home. Etherite is never sold
me.sells = (kept.me?.sells ?? saved.sells) !== false; const NEAR = .85, PATIENCE = 60, calm = new Set(); let brim = null, homeward = false; // calm: he was told to leave these alone until there is room again
const brimful = (k) => GOODS[k].coins && carried(k) >= Math.ceil(cap(k) * NEAR), bagName = (k) => ({ veg: 'Vegetable', eggs: 'Egg', comb: 'Honeycomb' }[k] || GOODS[k].name);
function sellHalf() { const { k } = brim; brim = null; homeward = true; sell(k, Math.min(Math.ceil(carried(k) / 2), me.even ? Math.ceil(spare(k)) : Infinity)); }
function brimming(dt) {
  trade(dt); nurture(dt);
  for (const k of calm) if (!brimful(k)) calm.delete(k); if (brim && (!me.sells || !brimful(brim.k) || !loose(brim.k))) brim = null;
  if (!brim && me.sells && !world.stage && me.job?.kind !== 'store') { const k = KINDS.find((q) => brimful(q) && !calm.has(q) && loose(q)); if (k) { brim = { k, left: PATIENCE }; hear('page'); talk = 0; say(`My ${bagName(k).toLowerCase()} pocket is almost full.`); } }
  if (brim && (brim.left -= dt) <= 0) sellHalf();
  if ($('brim').hidden === !!brim) $('brim').hidden = !brim; if (!brim) return;
  const s = Math.ceil(brim.left), text = `${bagName(brim.k)} pocket ${num(carried(brim.k))} / ${num(cap(brim.k))}. ${me.even ? 'Extra' : 'Half'} sold in ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if ($('brimtext').textContent !== text) $('brimtext').textContent = text;
}
$('brim').onclick = (e) => { const a = e.target.closest('button')?.dataset.brim; if (!a || !brim) return; if (a === 'sell') { sellHalf(); return; } calm.add(brim.k); brim = null; hear('click'); if (a === 'home') { me.hold = HOLD; mark.visible = false; visitChest(); } };
me.even = (kept.me?.even ?? saved.even) !== false; // whether he works most on what there is least of, measured by the room in the storage
// how much of everything is enough: what the next upgrades and the next decoration cost, and a little to live on. Less than that is looked for first, more than that is sold
me.grow = kept.me?.grow ?? saved.grow ?? null; me.first = kept.me?.first ?? saved.first ?? ''; if (!['arms', 'wear', 'skill'].includes(me.first)) me.first = ''; me.pin = kept.me?.pin ?? saved.pin ?? ''; if (!defOf(me.pin)) me.pin = ''; me.tour = kept.me?.tour ?? saved.tour ?? (saved.v ? 9 : 0); if (me.tour > 3) me.tour = 9; me.ask = kept.me?.ask || saved.ask || { day: 0, n: 0, done: false }; // pin: the decoration to save for;  tour: how far a new player has come with the first steps
me.locks = { ...saved.locks, ...kept.me?.locks }; me.fits = kept.me?.fits || saved.fits || [null, null]; me.fit = (kept.me?.fit ?? saved.fit) === 1 ? 1 : 0; // locks: never sell these;  fits: the two sets of equipment
const LIVING = { grass: 30, fish: 8, veg: 40, eggs: 8, eth: 10, comb: 4 }; let stale = true, steps = [], wish = null, goals = {};
function reckon() { // works all of that out again, whenever something has changed
  if (!stale) return; stale = false; steps = advise(); wish = me.pin && owned(me.pin) < defOf(me.pin).max ? defOf(me.pin) : DECOR.filter((d) => !d.snow && !owned(d.id) && costOf(d).length).sort((a, b) => worth(costOf(a)) - worth(costOf(b)))[0] || null;
  goals = { ...LIVING }; for (const [k, n] of [...steps.flatMap((s) => s.cost), ...(wish ? costOf(wish) : [])]) if (k !== 'coins') goals[k] += n; for (const k of KINDS) goals[k] = Math.max(1, Math.min(goals[k], Math.floor(shelfCap(k) * .9)));
}
const goal = (k) => { reckon(); return goals[k]; }, plenty = (k) => me[k] / goal(k), share = (k) => Math.min(1, plenty(k)), spare = (k) => GOODS[k].coins && !me.locks[k] ? Math.max(0, me[k] - goal(k)) : 0, loose = (k) => !me.locks[k] && (!me.even || spare(k) > 0);
const scarce = (has = wants) => me.even ? Object.entries(NEED).filter(([job, k]) => job !== 'honey' && has(job) && space(k) >= 1 && share(k) < 1).map(([, k]) => k).sort((a, b) => share(a) - share(b))[0] : null;
const REST2 = 60, surplus = (k) => spare(k) >= Math.max(2, goal(k) * .25); let tradeIn = REST2, sold = null; function trade(dt) { // once a minute some of what lies in the storage and is too much, never more than a pocket full
  if (!me.sells || !me.even || world.stage || (tradeIn -= dt) > 0) return; tradeIn = REST2; const k = KINDS.filter((q) => surplus(q) && me.box[q] > 0).sort((a, b) => plenty(b) - plenty(a))[0]; if (!k) return;
  const n = Math.min(me.box[k], Math.ceil(spare(k)), cap(k)); me.box[k] -= n; sold = `${num(n)} ${unit(k, n)}`; sell(k, n, `Sold ${sold}: `);
}
function pickEven(list, kind, last) { // one of these jobs: the less there is of something, the likelier
  const least = Math.min(...list.map((c) => share(kind(c)))), w = list.map((c) => Math.exp(-9 * (share(kind(c)) - least)) * (last(c) ? .45 : 1)); let r = rand() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < list.length; i++) if ((r -= w[i]) <= 0) return list[i]; return list.at(-1);
}
const CHEST = [HOUSE.x - 1.75, HOUSE.z + 1.32]; function visitChest(show = false) { return startJob('store', { at: [CHEST[0] + .62, CHEST[1] - .1], face: -Math.PI / 2, show }); }
const spend = (n) => { me.stamina = Math.max(0, me.stamina - n * (gift?.thrift || 1) * (1 - bonus('thrift'))); };
function gain(kind, n, find) { // find: what exactly it was, for the book
  n = put(kind, n); if (n || find?.rare) popup(find?.rare ? `${find.name}! +${n} ${unit(kind, n)}` : `+${n} ${unit(kind, n)}`, undefined, undefined, undefined, !!find?.rare);
  if (find) { found(find); if (find.rare && find.rare !== 'Uncommon') { hear('rare'); burst(false); talk = 0; $('say').hidden = true; wow = 2.7; } } tally();
}
// ---- the book: everything that can be found, and how often it was. The first of each kind brings some coins
const CAT = { id: 'cat', name: 'Sleepy Cat', a: '#f0a050' }, PAGES = [['Fish', FISH], ['Eggs', EGGS], ['Birds', BIRDS], ['Butterflies', FLIES], ['Friends', [CAT, BUNNY, ...GUESTS]], ['Night Sky', STARS], ['Dungeon Monsters', MONSTERS.map((b) => ({ id: `foe:${b.id}`, name: b.name, boss: b }))], ['Dungeon Bosses', BOSSES.map((b, i) => ({ id: `boss:${b.id}`, name: b.name, boss: b, floor: (i + 1) * BOSS_EVERY })).concat(SPECIAL.map((b) => ({ id: `boss:${b.id}`, name: b.name, boss: b })))], ['Garden Visits', LORDS.map((b) => ({ id: `visit:${b.id}`, name: b.name, boss: b, visit: true }))], ['Monster Cards', [...MONSTERS, ...LORDS].map((m) => ({ id: `card:${m.id}`, name: m.name, card: m }))]], FIRST = { Uncommon: 25, Rare: 60, Legendary: 250 }, ALL = PAGES.flatMap(([, l]) => l);
function found(k) {
  me.book[k.id] = (me.book[k.id] || 0) + 1; if (me.book[k.id] === 1) { const c = FIRST[k.rare] || 10; me.coins += c; diary.news.push(k.name); popup(`New: ${k.name}, +${c} coins`, me.x, me.y + 2.05, me.z, true); $('pages').classList.add('can'); if (!k.rare) hear('coins', null, 8); } if (!$('book').hidden) leaf(); save();
}
const picture = (k, page) => ART[page] && k.id !== 'misty' ? ART[page](k) : page === 'Fish' ? `<svg viewBox="0 0 64 40"><path d="M46 20 62 8 58 20 62 32Z" fill="${k.b}"/><ellipse cx="28" cy="20" rx="24" ry="13" fill="${k.a}"/><path d="M22 8c9 2 13 7 12 12s-8 4-12 0-7-10 0-12Z" fill="${k.b}"/><path d="M24 31 34 38 36 29Z" fill="${k.b}"/><circle cx="12" cy="17" r="2.6" fill="#221822"/></svg>`
  : page === 'Eggs' ? `<svg viewBox="0 0 64 40"><path d="M32 3c9 0 14 12 14 20s-6 14-14 14-14-6-14-14S23 3 32 3Z" fill="${k.a}"/>${k.b ? [[27, 14], [36, 11], [24, 24], [33, 21], [41, 22], [29, 31], [38, 30]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="1.9" fill="${k.b}"/>`).join('') : ''}<path d="M25 12c2-4 5-5 7-5" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".7"/></svg>`
  : `<svg viewBox="0 0 64 40"><ellipse cx="36" cy="26" rx="20" ry="11" fill="${k.a}"/><path d="M8 20 10 5 18 11 26 5 28 20Z" fill="${k.a}"/><circle cx="18" cy="20" r="10.5" fill="${k.a}"/><path d="M34 16v9M41 16v9M48 18v8" stroke="${k.stripe || '#d07c38'}" stroke-width="3"/><path d="M12 19q2 2.6 4 0M20 19q2 2.6 4 0" stroke="#2a1d27" stroke-width="1.8" fill="none"/><path d="M16.500 23h3l-1.500 2Z" fill="#e8708a"/></svg>`;
const wrap = (s) => `<svg viewBox="0 0 64 40">${s}</svg>`, eye = (x, y) => `<circle cx="${x}" cy="${y}" r="2" fill="#221822"/>`;
const ART = {
  Birds: (k) => wrap(`<path d="M44 22 60 14 57 26Z" fill="${k.a}"/><ellipse cx="34" cy="23" rx="15" ry="11" fill="${k.a}"/><circle cx="20" cy="13" r="9" fill="${k.a}"/><ellipse cx="28" cy="26" rx="9" ry="7" fill="${k.b}"/><path d="M12 11 4 14 12 17Z" fill="#ffa42e"/><path d="M30 33v6M36 33v6" stroke="#ffa42e" stroke-width="2"/>${eye(18, 12)}${k.id === 'phoenix' ? '<path d="M17 5 19-1 22 4 26 0 26 7Z" fill="#ffd45e"/>' : ''}`),
  Butterflies: (k) => wrap(`<path d="M31 20C24 2 8 2 8 13s14 11 23 7ZM33 20C40 2 56 2 56 13s-14 11-23 7Z" fill="${k.a}"/><path d="M31 21C20 22 14 28 18 34s12 0 13-13ZM33 21C44 22 50 28 46 34s-12 0-13-13Z" fill="${k.b}"/><path d="M32 12v20M32 13 27 6M32 13 37 6" stroke="#3a2630" stroke-width="2.4" fill="none"/>`),
  Friends: (k) => k === CAT ? picture(k, '') : k === BUNNY ? wrap('<path d="M24 20C16 4 20 0 25 1s5 9 5 17ZM36 18C35 8 37 1 42 2s4 8-2 18Z" fill="#fff4e6"/><path d="M25 16C21 7 22 4 24 4s3 6 3 12ZM38 16c0-7 1-11 3-11s1 6-1 11Z" fill="#f7b0c0"/><ellipse cx="32" cy="26" rx="14" ry="12" fill="#fff4e6"/><path d="M30 27h5l-2.500 3Z" fill="#f59ab0"/><path d="M32.500 30v3" stroke="#c8a89a" stroke-width="1.500"/><path d="M20 34h26l-3 6H23Z" fill="#a86bf0"/>' + eye(26, 24) + eye(39, 24)) : k.id === 'frosty' ? wrap('<circle cx="32" cy="29" r="10" fill="#f4f8ff"/><circle cx="32" cy="14" r="7.500" fill="#f4f8ff"/><path d="M25 8h14M28 8V1h8v7Z" stroke="#4f7fc0" stroke-width="2" fill="#4f7fc0"/><path d="M32 14 41 16 32 17Z" fill="#f58a3c"/><path d="M26 20h12" stroke="#d8483f" stroke-width="3"/><circle cx="29" cy="12" r="1.300" fill="#221822"/><circle cx="35" cy="12" r="1.300" fill="#221822"/>') : k.id === 'fox' ? wrap(`<path d="M42 30Q60 30 58 12 48 18 42 26Z" fill="${k.a}"/><path d="M58 12 52 17 57 21Z" fill="#fff3dc"/><path d="M12 4 21 11 33 11 42 4 42 20 27 35 12 20Z" fill="${k.a}"/><path d="M13 21 27 35 41 21 32 23 27 29 22 23Z" fill="#fff3dc"/>${eye(21, 19)}${eye(33, 19)}<circle cx="27" cy="32" r="2.400" fill="#221822"/>`) : wrap(`<path d="M16 32 12 24 18 23 16 14 24 16 26 7 33 12 39 6 43 13 50 12 50 20 57 22 53 32Z" fill="${k.a}"/><path d="M22 32Q18 22 10 25L3 30Q8 34 22 32Z" fill="#e8c8a0"/>${eye(12, 27)}<circle cx="4" cy="30" r="2.200" fill="#221822"/>`),
  'Night Sky': (k) => k.id === 'planet' ? wrap(`<circle cx="32" cy="20" r="11" fill="${k.a}"/><ellipse cx="32" cy="20" rx="24" ry="6" fill="none" stroke="#fff2d0" stroke-width="3" transform="rotate(-18 32 20)"/>`) : k.id === 'bear' ? wrap('<path d="M6 10 18 14 28 12 38 18 40 30 56 32 56 20 38 18" fill="none" stroke="#8fa4d8" stroke-width="1.500"/>' + [[6, 10], [18, 14], [28, 12], [38, 18], [40, 30], [56, 32], [56, 20]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.800" fill="#fff"/>`).join('')) : wrap(`<path d="M20 28 60 4M24 32 58 14M16 24 50 4" stroke="${k.a}" stroke-width="${k.id === 'comet' ? 4 : 2}" opacity=".55"/><path d="M16 18 19 25 27 26 21 31 23 38 16 34 9 38 11 31 5 26 13 25Z" fill="${k.a}"/>`),
};
const bossCard = (k, n) => { const met = n || me.deep.met[k.boss.id]; return `<div class="find${met ? '' : ' none'}">${portrait(k.boss, met)}<b>${met ? k.name : 'Guess who?'}</b><span>${k.visit ? n ? `<i>${hearts(k.boss.id)}</i><br>Came by ${num(n)}\u00d7` : 'Has not come by yet' : n ? `Beaten ${num(n)}\u00d7` : met ? 'Not beaten yet' : k.floor ? `Floor ${k.floor}` : 'Now and then on any 10th floor'}</span>${k.visit && n ? `<small>Likes ${unit(LIKES[k.boss.id][0], 2)}</small>${bond(k.boss.id) >= 3 ? `<button data-invite="${k.boss.id}"${canInvite() ? '' : ' disabled'}>Invite</button>` : ''}` : ''}${met && !k.visit ? `<small>${k.boss.text}</small>` : ''}</div>`; };
const bossFace = (id, met) => `<img src="./img/boss/${id}.png" alt=""${met ? '' : ' class="none"'}>`;
const portrait = (m, met) => `<img src="./img/${LORDS.includes(m) ? 'boss' : 'monster'}/${m.id}.png" alt=""${met ? '' : ' class="none"'}>`;
const cardFace = (m, got = true) => { const met = got || me.deep.met[m.id], big = LORDS.includes(m); return `<div class="card${big ? ' big' : ''}${got ? '' : ' off'}">${portrait(m, met)}<b>${met ? m.name : 'Guess who?'}</b><em>${cardText(m.id)}</em><span>${got ? big ? 'Boss card' : 'Monster card' : 'Rare drop'}</span></div>`; };
const finds = () => ALL.filter((k) => me.book[k.id]).length, GIFTS = DECOR.filter((d) => d.part), dueAt = (d) => Math.ceil(ALL.length * d.part), nextGift = () => GIFTS.find((d) => !owned(d.id));
function reward() { const d = nextGift(); if (!d || finds() < dueAt(d)) return; me.own[d.id] = 1; popup(`Collection gift: ${d.name}! Look in the Shop`, me.x, me.y + 2.2, me.z, true); hear('rare'); $('garden').classList.add('can'); diary.news.push(d.name); save(); if (!$('decor').hidden) wares(); } // one at a time
let leafPage = 'finds'; const TROPHIES = DECOR.filter((d) => d.feats), medal = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="m12 3 6 14M28 3l-6 14" stroke="#7d5fc0" stroke-width="7"/><circle cx="20" cy="25" r="12" fill="#ffc84a" stroke="#a8701c" stroke-width="2"/><path d="m20 17 2.400 5 5.600.7-4.100 3.800 1 5.500-4.900-2.700-4.900 2.700 1-5.500-4.100-3.800 5.600-.7Z" fill="#fff3c0"/></svg>';
const standings = () => ({ book: me.book, me, cozy: cozy().level, friends: LORDS.filter((b) => bond(b.id) >= 3).length });
function judge() { // one achievement at a time, so that every one of them gets its moment
  const g = standings(), f = FEATS.find((q) => !me.book['feat:' + q.id] && q.value(g) >= q.of); if (!f) return; me.book['feat:' + f.id] = 1; me.coins += PRIZE; popup(`Achievement: ${f.name}! +${PRIZE} coins`, me.x, me.y + 2.2, me.z, true); hear('better'); $('pages').classList.add('can'); diary.news.push(f.name);
  const d = TROPHIES.find((q) => !owned(q.id) && featsDone(me.book) >= q.feats); if (d) { me.own[d.id] = 1; popup(`Gift: ${d.name}! Look in the Shop`, me.x, me.y + 2.8, me.z, true); $('garden').classList.add('can'); diary.news.push(d.name); if (!$('decor').hidden) wares(); }
  tally(); save(); if (!$('book').hidden) leaf();
}
const leafTabs = () => `<div class="tabs" role="group" aria-label="Pages">${[['finds', 'Finds'], ['feats', 'Achievements']].map(([k, n]) => `<button data-leaf="${k}" aria-pressed="${leafPage === k}">${n}</button>`).join('')}</div>`;
function leafFeats() {
  const g = standings(), n = featsDone(me.book); $('foundn').textContent = `${n} of ${FEATS.length} done`;
  $('leaves').innerHTML = leafTabs() + `<div id="prizes">${TROPHIES.map((d) => { const got = owned(d.id); return `<div class="${got ? 'got' : ''}"><img src="./img/deco/${d.id}.png" alt=""><b>${d.name}</b><div class="bar2"><div style="transform:scaleX(${got ? 1 : Math.min(1, n / d.feats)})"></div></div><span>${got ? 'Yours. See the Shop' : `Gift for ${d.feats} achievements`}</span></div>`; }).join('')}</div><div class="feats">${FEATS.map((f) => { const got = me.book['feat:' + f.id], v = Math.min(f.of, f.value(g)); return `<div class="feat${got ? ' got' : ''}">${medal}<b>${f.name}</b><i>${got ? 'Done' : f.of > 1 ? `${num(v)}/${num(f.of)}` : ''}</i><span>${f.text}${got ? '' : `. +${PRIZE} coins`}</span>${got || f.of < 2 ? '' : `<div class="bar2"><div style="transform:scaleX(${v / f.of})"></div></div>`}</div>`; }).join('')}</div>`;
}
$('leaves').addEventListener('click', (e) => { const k = e.target.closest('button')?.dataset.leaf; if (k) { leafPage = k; hear('page'); leaf(); } });
function leaf() { if (leafPage === 'feats') return leafFeats();
  $('foundn').textContent = `${finds()} of ${ALL.length} found`;
  $('leaves').innerHTML = leafTabs() + `<div id="prizes">${GIFTS.map((d) => { const n = dueAt(d), got = owned(d.id); return `<div class="${got ? 'got' : ''}"><img src="./img/deco/${d.id}.png" alt=""><b>${d.name}</b><div class="bar2"><div style="transform:scaleX(${got ? 1 : Math.min(1, finds() / n)})"></div></div><span>${got ? 'Yours. See the Shop' : `Gift for ${n} finds`}</span></div>`; }).join('')}</div>` + PAGES.map(([page, list]) => `<h3>${page}</h3>${page === 'Monster Cards' ? `<p class="deck">${sumText(deck) || 'Monsters drop them now and then, bosses more often. Every card helps for good.'}</p>` : ''}<div class="finds">${list.map((k) => { const n = me.book[k.id] || 0; if (k.card) return cardFace(k.card, !!n); if (k.boss) return bossCard(k, n); return `<div class="find${n ? '' : ' none'}${k.rare ? ' ' + k.rare.toLowerCase() : ''}">${picture(k, page)}<b>${n ? k.name : '???'}</b><span>${!n && k.hint ? k.hint : n ? k === BUNNY ? `Caught ${num(n)}\u00d7` : k === CAT || k.id === 'misty' ? `Petted ${num(n)}\u00d7` : `${k.rare ? k.rare + ' \u00b7 ' : ''}${num(n)}\u00d7` : k.rare || 'Not found yet'}</span></div>`; }).join('')}</div>`).join('');
}
const book = (on) => { $('book').hidden = !on; $('pages').setAttribute('aria-expanded', on); if (on) { armory(false); decorate(false); leaf(); $('pages').classList.remove('can'); hear('page'); } };
$('pages').onclick = () => book($('book').hidden); $('endbook').onclick = () => { book(false); $('pages').focus(); }; $('gear').addEventListener('click', () => book(false)); addEventListener('keydown', (e) => { if (e.code === 'Escape' && !$('book').hidden) { book(false); $('pages').focus(); } });
// ---- backups: a file or a code to keep, and the way back
{
  const box = $('vault'), state = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch { return null; } };
  const log = state('hl-backup') || { at: 0, since: Date.now() }; state('hl-backup', log); let ready = null; const WEEK = 7 * 864e5;
  const ago = (t) => { const s = (Date.now() - t) / 1000; return s < 60 ? 'just now' : s < 5400 ? `${Math.round(s / 60)} min ago` : s < 129600 ? `${Math.round(s / 3600)} hours ago` : `${Math.round(s / 86400)} days ago`; }, line = (text, warn = false) => { $('vaultsay').textContent = text; $('vaultsay').className = warn ? 'warn' : ''; };
  const news = () => { $('kept').textContent = `Saved in this browser ${savedAt ? ago(savedAt) : 'in a moment'}. Last backup: ${log.at ? ago(log.at) : 'none yet'}.`; const due = Date.now() - Math.max(log.at, log.since) > WEEK; $('keeper').classList.toggle('can', due); $('keeper').title = due ? 'It has been a while. Make a backup of your game' : 'Back up your game, or bring it back'; };
  const done = () => { log.at = Date.now(); state('hl-backup', log); news(); try { navigator.storage?.persist?.(); } catch {} };
  const offer = (o) => { ready = o; $('found').hidden = !o; if (!o) return; $('foundwhat').textContent = o.title; $('foundlist').textContent = o.text; $('take').textContent = o.button; $('found').scrollIntoView({ block: 'nearest' }); };
  const check = async (text) => { offer(null); line(''); if (!text.trim()) return; try { const r = await vault.read(text); offer({ save: r.save, title: `Backup${r.made ? ` from ${r.made.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}` : ''}`, text: vault.summary(r.save), button: 'Load this game' }); } catch (e) { line(e.message, true); } };
  const swap = (next) => { // the game that was here is put aside, never thrown away
    halted = true; try { localStorage.setItem('hl-save-last', JSON.stringify(packed())); if (next) localStorage.setItem('hl-save', JSON.stringify(next)); else localStorage.removeItem('hl-save'); } catch { halted = false; line('The browser did not let the game save. Nothing was changed.', true); return; } location.reload();
  };
  const open = (on) => { box.hidden = !on; $('keeper').setAttribute('aria-expanded', on); if (!on) return; armory(false); book(false); sack(false); decorate(false); $('pan').hidden = true; if (!$('volume').hidden) $('sound').click(); if (!$('heaven').hidden) $('skies').click(); offer(null); line(''); $('code').value = ''; save(); news(); const last = state('hl-save-last'); $('back').hidden = !last; hear('page'); };
  $('keeper').onclick = () => open(box.hidden); $('endvault').onclick = () => { open(false); $('keeper').focus(); }; addEventListener('keydown', (e) => { if (e.code === 'Escape' && !box.hidden) open(false); });
  for (const k of ['skies', 'gear', 'outfit', 'pages', 'garden', 'bag', 'cook']) $(k).addEventListener('click', () => { if (!box.hidden) open(false); });
  $('tofile').onclick = () => { const a = document.createElement('a'), d = new Date(), two = (n) => String(n).padStart(2, '0'); a.href = URL.createObjectURL(new Blob([vault.toFile(packed(), d)], { type: 'application/json' })); a.download = `hyperloot-homestead-${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); done(); line(`Look for ${a.download} in your downloads.`); };
  $('tocode').onclick = async () => { const c = await vault.toCode(packed()); try { await navigator.clipboard.writeText(c); line('Copied. Paste it somewhere safe, like your notes.'); } catch { offer(null); $('code').value = c; $('code').select(); line('Copy the code from the box below.'); } done(); };
  $('fromfile').onclick = () => $('file').click(); $('file').onchange = async () => { const f = $('file').files[0]; $('file').value = ''; if (!f) return; if (f.size > 200000) { offer(null); line('That is too big to be a backup of this game.', true); return; } check(await f.text()); }; $('code').oninput = () => check($('code').value);
  $('take').onclick = () => { if (ready) swap(ready.save); }; $('leaveit').onclick = () => { offer(null); $('code').value = ''; };
  $('back').onclick = () => { const l = state('hl-save-last'); if (l) { line(''); const s = vault.clean(l); offer({ save: s, title: 'The game you had before', text: vault.summary(s), button: 'Bring it back' }); } };
  $('fresh').onclick = () => { line(''); offer({ save: null, title: 'Start again from zero?', text: 'No coins, no items, no armour, and every weapon back at level 1. The game you have now is put aside, and Previous game brings it back.', button: 'Start new game' }); };
  setInterval(() => { if (!document.hidden) news(); }, 15000); news();
}
// ---- small talk
const SAY = {
  morning: ['gm', 'gm! Coffee first.', 'Morning. The grass grew again.', 'New day, same pond.'], day: ['Nice weather in here.', 'How is your day going?', 'Take a little break with me.', 'No charts. Just grass.', 'Sip some water, okay?'],
  evening: ['Good evening.', 'Long day? Sit with me.', 'You did enough today.', 'The pond is pretty at this hour.'], night: ['still up?', 'Charts can wait. Sleep?', 'gn soon?', 'I will keep the lights on.', 'Just us and the cat now.'],
  mow: ['Touching grass. Literally.', 'It never stops growing.'], fish: ['Shh\u2026 they can hear you.', 'Come on, big one.', 'Patience.'], garden: ['Grow, little ones.', 'Fresh veggies!'], eggs: ['Sorry, chicken.', 'Up you go!', 'Breakfast!'],
  rain: ['I love this sound.', 'Rain outside, tea inside.', 'The garden says thanks.', 'Good weather to stay in.'], snow: ['Snow!', 'Everything is so quiet.', 'Warm hands, warm heart.', 'Hot chocolate, maybe?'], stroll: ['No rush.', 'I like it here.', 'Just looking around.'],
  fire: ['So warm.', 'Got any marshmallows?', 'Watch the sparks.'], tea: ['Tea time.', 'One more cup.', 'Want some?'], hammock: ['Five more minutes.', 'This is the life.'], stars: ['So many stars.', 'Make a wish.'], build: ['One big snowball\u2026', 'He needs a nose.'],
  honey: ['Easy now, ladies.', 'Sweet!', 'Only one piece. Promise.', 'Ouch. Worth it.'],
  dig: ['Shiny.', 'This will make a fine blade.', 'Tap, tap, tap.'],
  full: ['My bag is full!', 'No room left in here.', 'Time to put things away.'], store: ['Everything in its place.', 'Safe and sound.', 'So tidy.'],
  yum: ['Yum!', 'That hit the spot.', 'Better than takeout.'], cook: ['Smells good\u2026', 'Almost done.', 'A pinch of magic.'],
  reply: ['!gm', 'Yes! !gm to you.', '!gm, my friend.', 'Every single day. !gm'],
  guest: ['Look who came up!', 'Friend, not foe. Today.', 'Mind the hens, please.', 'Welcome! Shoes off.'],
  bunny: ['Gotcha!', 'So that is where my carrots went.', 'Look at those ears.'], robbed: ['Hey! That was my fish!', 'Come back with that!', 'Bad kitty!'], thief: ['Hey! My vegetables!', 'Come back here!', 'Who is munching?'], cave: ['It hums. Something is behind it.', 'Two weapons should do.', 'So many crystals\u2026'], mine: ['I smell gold.', 'Quite a drop from here.', 'Mind your head.'],
  dance: ['My feet hurt. Again!', 'Nice moves, Kilativ.', 'We should go on tour.'], swing: ['Wheee.', 'I could stay here all day.'], tired: ['So sleepy\u2026', 'I need a nap.'], awake: ['Good as new!', 'Back to it.'], cat: ['Good cat.', 'So fluffy.', 'Boss of the island.'], rare: ['Look at this one!', 'No way!', 'Did you see that?!'],
};
const any = (l) => { const rest = l.filter((s) => s !== lastSaid); return rest[Math.floor(rand() * rest.length)] || l[0]; }, hourly = () => { const h = new Date().getHours(), f = feast2(); if (f && rand() < .35) return f.say; return SAY[h < 5 || h >= 23 ? 'night' : h < 11 ? 'morning' : h < 17 ? 'day' : 'evening']; };
let lastSaid = '', talk = 0, quiet = 3, wow = 0, tiredSaid = false; // wow: seconds until a word about something rare, after its message has gone
function say(text) { if (document.hidden || below || talk > 0) return; lastSaid = text; talk = 2.6 + text.length * .06; quiet = 70 + rand() * 110; if (rand() < .65) look.userData.cue ||= 'talk'; $('say').textContent = text; $('say').hidden = false; hear('talk', me, text.length); }
function chat(dt) { // the bubble follows the hero; now and then there is something to say
  if (talk > 0) {
    talk -= dt; const p = spot.set(me.x, hero.position.y + 1.62, me.z).project(camera), out = Math.abs(p.x) > 1.05 || Math.abs(p.y) > 1.1, e = $('say'); if (talk <= 0 || out || world.stage) { talk = 0; e.hidden = true; return; }
    const w = e.offsetWidth / 2 + 8, x = (p.x + 1) / 2 * innerWidth; e.style.transform = `translate(${Math.round(clamp(x, w, innerWidth - w) - w + 8)}px,${Math.round(Math.max(e.offsetHeight + 8, (1 - p.y) / 2 * innerHeight) - e.offsetHeight - 10)}px)`; return;
  }
  if (world.stage) return; if (wow > 0) { if ((wow -= dt) <= 0) { say(any(SAY.rare)); look.userData.cue = 'joy'; } return; } const low = me.stamina < 8; if (low && !tiredSaid) { tiredSaid = true; say(any(SAY.tired)); return; } if (me.stamina > 40) tiredSaid = false;
  if ((quiet -= dt) > 0 || me.job?.kind === 'bed') return; const j = me.job, own = j?.there && SAY[j.kind]; const air = heaven.rain > .3 ? SAY.rain : heaven.snow > .3 ? SAY.snow : null; say(any(own && rand() < .4 ? own : air && rand() < .5 ? air : hourly()));
}
const SOLD = UPS.filter((u) => !u.own);
const rig = () => me.gear.weapon || 'shortsword'; // the weapon he holds
function rigs() { // the mine, the bag and the storage
  const m = mineLv(), row = (key, pic, name, lv, note, top, cost, can) => `<div>${pic}<div><b>${name}</b><i>${top ? 'Max' : `Lv ${lv}`}</i><span>${note}</span>${top ? '' : cost}</div><button data-rig="${key}"${!top && can ? ' class="can"' : ' disabled'} aria-label="Upgrade: ${name}">${top ? 'Max' : 'Upgrade'}</button></div>`, to = (top, a, b) => top ? a : `${a} \u2192 <em class="up">${b}</em>`, mt = m >= MINE_TOP;
  const now = row('mine', ICON.eth, 'Mine', m + 1, `Each crystal: ${to(mt, perOre(m), perOre(m + 1))} Etherite<br>Digging: ${to(mt, Math.round(digPower(m) * 100) + '%', Math.round(digPower(m + 1) * 100) + '%')}<br>Grows back in: ${to(mt, span(BACK.ore / power('ore', m)), span(BACK.ore / power('ore', m + 1)))}`, mt, costText(mineCost()), canPay(mineCost()))
    + ['bag', 'box'].map((k) => { const s = SACKS[k], l = level(s.id), top = l >= SACK_TOP, lim = k === 'box' ? shelfCap : cap; return row(k, k === 'box' ? SIGN.box : $('bag').firstElementChild.outerHTML, k === 'box' ? 'Storage' : 'Bag', l + 1, `Room for grass: ${to(top, num(lim('grass', l)), num(lim('grass', l + 1)))}`, top, bill(price(s)), pays(s)); }).join('');
  const box = $('rigs'); if (box.dataset.now === now) return; const on = document.activeElement, key = box.contains(on) && on.dataset.rig; box.dataset.now = now; box.innerHTML = now; if (key) box.querySelector(`[data-rig="${key}"]`)?.focus({ preventScroll: true });
}
$('rigs').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; b.dataset.rig === 'mine' ? deepen() : enlarge(SACKS[b.dataset.rig]); };
function shelf() { // brings the lists of upgrades and the shop up to date with what the hero owns
  let any = !world.stage && (wl(rig()) < WTOP && canPay(costFor('weapon', rig())) || mineLv() < MINE_TOP && canPay(mineCost()) || SLOTS.some((k) => me.gear[k] && al(k, me.gear[k]) < ATOP && canPay(costFor(k, me.gear[k])))); const seen = !$('armory').hidden && chosen[0] === 'home'; if (seen) rigs(); if (!$('armory').hidden && chosen[0] === 'next') nextUp();
  for (const u of SOLD) {
    const l = level(u.id), top = l >= TOP, can = !top && pays(u); any ||= can; if (!u.button || !seen) continue;
    u.lv.textContent = top ? 'Max' : `Lv ${l}`; u.note.textContent = top ? u.text(power(u.id)) : `${u.text(power(u.id))} \u2192 ${u.text(power(u.id, l + 1))}`; u.price.innerHTML = top ? '' : bill(price(u));
    u.button.textContent = top ? 'Max' : 'Upgrade'; u.button.disabled = !can; u.button.classList.toggle('can', can);
  }
  if (!$('decor').hidden) for (const [k, g] of Object.entries(GOODS)) if (g.all) { g.have.textContent = num(me[k]); g.ten.disabled = me[k] < 10; g.all.disabled = !me[k]; g.all.textContent = me[k] ? `All +${num(me[k] * g.coins)}` : 'All'; }
  $('gear').classList.toggle('can', any || !world.stage && ORDER.some((id) => { const l = lacking(id).filter((q) => !locked(...q)); return l.length && canPay(sum(l)); })); $('cash').textContent = num(me.coins) + ' coins';
}
function sell(k, n, word = '') { n = Math.min(n, me[k]); if (!n) return; me[k] -= n; me.coins += n * GOODS[k].coins; diary.sold += n * GOODS[k].coins; hear('coins', null, n * GOODS[k].coins); popup(`${word}+${num(n * GOODS[k].coins)} coins`); tally(); save(); }
function improve(u) { if (level(u.id) >= TOP || !pays(u)) return; for (const [k, n] of price(u)) me[k] -= n; me.up[u.id] = level(u.id) + 1; rates(); tally(); burst(); hear('better'); popup(`${u.name} Lv ${level(u.id)}!`, me.x, me.y + 1.9, me.z, true); save(); }
function stock() { // fills the upgrade panel and passes bought levels on to the world
  $('ups').innerHTML = SOLD.map((u) => `<div><div><b>${u.name}</b><i></i> <span></span></div><span></span><button aria-label="Upgrade: ${u.name}"></button></div>`).join('');
  SOLD.forEach((u, i) => { const row = $('ups').children[i]; u.lv = row.querySelector('i'); [u.note, u.price] = row.querySelectorAll('span'); u.button = row.querySelector('button'); u.button.onclick = () => improve(u); });
  const sale = Object.entries(GOODS).filter(([, g]) => g.coins); $('sells').innerHTML = sale.map(([, g]) => g).map((g) => `<div><div><i>${g.name}</i><b></b><span>${g.coins} ${g.coins > 1 ? 'coins' : 'coin'} each</span></div><button aria-label="Sell 10 ${g.name}">Sell 10</button><button></button></div>`).join('');
  sale.forEach(([k, g], i) => { const row = $('sells').children[i]; g.have = row.querySelector('b'); [g.ten, g.all] = row.querySelectorAll('button'); g.ten.onclick = () => sell(k, 10); g.all.onclick = () => sell(k, me[k]); });
  rates();
}
function rates() { const r = MAPS.cottage.world.chores.rate; for (const k in r) r[k] = power(k); MAPS.cottage.world.ore.rate = power('ore', mineLv()); MAPS.cottage.world.ore.level(mineLv()); }
const aisle = (k) => { document.querySelectorAll('[data-aisle]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.aisle === k)); $('deco').hidden = k !== 'deco'; $('sells').hidden = k !== 'sell'; $('decor').scrollTop = 0; }; $('aisles').onclick = (e) => { const k = e.target.closest('button')?.dataset.aisle; if (k) { aisle(k); hear('click'); } };
// one panel at a time: the small ones at the top and the large ones at the bottom would cover each other
$('skies').addEventListener('click', () => { if ($('heaven').hidden) return; armory(false); book(false); decorate(false); });
for (const k of ['gear', 'pages', 'garden']) $(k).addEventListener('click', () => { if (!$('volume').hidden) $('sound').click(); if (!$('heaven').hidden) $('skies').click(); });
// ---- the bag, and the storage chest in the house
const FLASK = '<svg viewBox="14 0 36 40"><path d="M27 3h10v3.500l-1.500 1.500v6c6 2 9.500 6.500 9.500 12 0 7-5.500 11-13 11s-13-4-13-11c0-5.500 3.500-10 9.500-12V8L27 6.500Z" fill="#ffe9ea" stroke="#5a1a26" stroke-width="2"/><path d="M21.500 24h21c1.500 7-3.500 11-10.500 11s-12-4-10.500-11Z" fill="#ef4a55"/><path d="M32 32.500 27.500 28c-1.800-2.400 1.800-5 4.500-2.200C34.700 23 38.300 25.600 36.500 28Z" fill="#fff"/><path d="M27.500 1.500h9V5h-9Z" fill="#b87f54"/></svg>', ICON = { coins: '<svg viewBox="0 0 64 40"><circle cx="32" cy="20" r="17" fill="#ffd45e" stroke="#a8701c" stroke-width="3"/><circle cx="32" cy="20" r="10.500" fill="none" stroke="#d99a2e" stroke-width="3"/><path d="M24 10q3-3 7-3.500" stroke="#fff6c8" stroke-width="3" stroke-linecap="round" fill="none"/></svg>', comb: '<svg viewBox="0 0 64 40"><g fill="#ffc03a" stroke="#c9761a" stroke-width="2" stroke-linejoin="round"><path d="M11 7l7-4 7 4v8l-7 4-7-4Z"/><path d="M25 7l7-4 7 4v8l-7 4-7-4Z"/><path d="M39 7l7-4 7 4v8l-7 4-7-4Z"/><path d="M18 19l7-4 7 4v8l-7 4-7-4Z"/><path d="M32 19l7-4 7 4v8l-7 4-7-4Z"/></g><path d="M39 31q0 6 2.500 6t2.500-6Z" fill="#ffc03a"/><path d="M15 9.500l3-1.700M29 9.500l3-1.700M22 21.500l3-1.700" stroke="#fff3b0" stroke-width="2" stroke-linecap="round"/></svg>', eth: '<svg viewBox="0 0 64 40"><g stroke="#2f2a66" stroke-width="2.600" stroke-linejoin="round"><path d="M32 2.500Q30.500 2.500 29.500 4L17.500 20Q16.500 21.500 18 22.500L30 28.500Q32 29.500 34 28.500L46 22.500Q47.500 21.500 46.500 20L34.500 4Q33.500 2.500 32 2.500Z" fill="#93a0ff"/><path d="M18.500 27 30.500 37Q32 38.200 33.500 37L45.500 27 34 32.500Q32 33.500 30 32.500Z" fill="#6f7cf0"/></g><path d="M31 5 21 19.500 26 18Z" fill="#dfe5ff"/><path d="M35 7 44 20 39 24.500Z" fill="#6f7cf0" opacity=".6"/><ellipse cx="28.200" cy="18" rx="1.800" ry="2.500" fill="#221c4a"/><ellipse cx="35.800" cy="18" rx="1.800" ry="2.500" fill="#221c4a"/><circle cx="28.800" cy="17" r=".8" fill="#fff"/><circle cx="36.400" cy="17" r=".8" fill="#fff"/><path d="M30 21.500Q32 24.200 34 21.500" stroke="#221c4a" stroke-width="1.500" fill="none" stroke-linecap="round"/><circle cx="25" cy="21.300" r="1.500" fill="#ff9ac8"/><circle cx="39" cy="21.300" r="1.500" fill="#ff9ac8"/><path d="M53 4 54.300 7.700 58 9 54.300 10.300 53 14 51.700 10.300 48 9 51.700 7.700ZM11 25 12 27.500 14.500 28.500 12 29.500 11 32 10 29.500 7.500 28.500 10 27.500Z" fill="#fff3b0"/></svg>', grass: '<svg viewBox="0 0 64 40"><path d="M12 38C10 24 8 16 4 10c8 4 13 12 15 24C19 20 21 10 27 3c0 10 0 20-1 30C30 20 36 12 45 7c-6 9-9 18-10 27 4-9 11-15 21-17-8 5-13 12-15 21Z" fill="#6bad48"/><path d="M19 38C20 26 23 14 27 3c0 12 0 24-2 35Z" fill="#a9d860"/><path d="M12 32h32v7H12Z" fill="#b87f54"/></svg>', veg: '<svg viewBox="0 0 64 40"><path d="M10 34C16 20 24 12 34 11c5 0 8 5 6 9-4 9-15 14-28 16Z" fill="#ff9a3c"/><path d="M20 24l5 3M27 17l5 4" stroke="#d8702a" stroke-width="2.2"/><path d="M37 12C36 5 39 2 43 1c0 4 0 6-2 9 4-4 8-5 12-3-3 4-6 6-11 7 5 0 8 2 9 5-5 1-10 0-13-4Z" fill="#6bad48"/></svg>' };
const iconOf = (k) => ICON[k] || picture(k === 'fish' ? FISH[0] : EGGS[0], k === 'fish' ? 'Fish' : 'Eggs');
let sackView = 'bag', bagTab = 'items', bagOpts = false; const picked = {}; // the page of the bag, and the slot that was tapped on each page
const PLATE = { fish: '<svg viewBox="0 0 64 40"><path d="M12 32 52 8" stroke="#a8714a" stroke-width="3" stroke-linecap="round"/><path d="M19 28Q20 15 32 12t14 3q-1 10-12 14T19 28Z" fill="#e0904a" stroke="#5a2c14" stroke-width="2"/><path d="M20 27l-9-2 4 9Z" fill="#c87838" stroke="#5a2c14" stroke-width="2" stroke-linejoin="round"/><path d="M27 17l4 9M33 14l4 9" stroke="#8a4a28" stroke-width="2.500" stroke-linecap="round"/><circle cx="41" cy="16" r="1.600" fill="#3a2018"/></svg>', eggs: '<svg viewBox="0 0 64 40"><path d="M22 22q0-19 10-19t10 19Z" fill="#fff3dc" stroke="#5a4636" stroke-width="2"/><path d="M27 12q1-4 4-5" stroke="#fff" stroke-width="2.500" stroke-linecap="round" fill="none"/><path d="M19 20h26q0 10-9 11v3h5v3H23v-3h5v-3q-9-1-9-11Z" fill="#4f9f8c" stroke="#1f4a40" stroke-width="2" stroke-linejoin="round"/></svg>', veg: '<svg viewBox="0 0 64 40"><path d="M25 12q-3-3 0-6M32 11q-3-4 0-7M39 12q-3-3 0-6" fill="none" stroke="#fff6e0" stroke-width="2" stroke-linecap="round"/><path d="M16 18h32q0 15-11 17H27Q16 33 16 18Z" fill="#c4804e" stroke="#3a2018" stroke-width="2"/><path d="M16 18q16-7 32 0Z" fill="#e8944a" stroke="#3a2018" stroke-width="2"/><circle cx="27" cy="17" r="2" fill="#9ade6a"/><circle cx="36" cy="16.500" r="2" fill="#f0503c"/></svg>' };
function scales() { // what is short, what is too much, and the two switches
  const low = me.even && scarce(), over = me.even && me.sells ? KINDS.filter(surplus) : []; return `<h3 class="even">Carrying<button data-even="1" aria-pressed="${me.even}" title="Gather most of what is short of its goal. A goal is what your next upgrades and the next decoration cost">Balance: ${me.even ? 'On' : 'Off'}</button><button data-sells="1" aria-pressed="${me.sells}" title="${me.even ? 'Sell what is above its goal, little by little' : 'When a pocket is almost full: a warning, and after a minute half of it is sold'}">Auto-sell: ${me.sells ? 'On' : 'Off'}</button></h3>${me.even ? `<p class="evenly">${low ? `Gathering first: <b>${GOODS[low].name}</b>. ` : 'Enough of everything. '}${over.length ? `Selling extra: <b>${over.map((k) => GOODS[k].name).join(', ')}</b>. ` : ''}${sold ? `Last sold: ${sold}.` : ''}</p>` : ''}`;
}
const state2 = (k) => { const g = `${num(me[k])} / ${num(goal(k))}`; return `<span class="state ${share(k) < 1 ? 'low' : surplus(k) ? 'extra' : 'good'}" title="All you own, and the goal: enough for your next upgrades${wish ? ` and the ${wish.name}` : ''}">${share(k) < 1 ? 'Need' : surplus(k) ? 'Extra' : 'Enough'} ${g}</span>`; };
const lockButton = (k) => GOODS[k].coins ? `<button data-lock="${k}" aria-pressed="${!!me.locks[k]}" title="${me.locks[k] ? 'Never sold on its own. Tap to sell what is too much' : 'What is too much is sold. Tap to keep all of it'}" aria-label="${GOODS[k].name}: ${me.locks[k] ? 'keep all' : 'sell extra'}">${me.locks[k] ? 'Auto-sell: off' : 'Auto-sell: on'}</button>` : '<button disabled title="Etherite is never sold">Never sold</button>';
function enlarge(s) { if (level(s.id) >= SACK_TOP || !pays(s)) return; for (const [k, n] of price(s)) me[k] -= n; me.up[s.id] = level(s.id) + 1; burst(false); hear('better'); popup(`${s.name}!`, me.x, me.y + 1.9, me.z, true); tally(); save(); }
const atChest = () => me.job?.kind === 'store' && me.job.there;
function slots() { // everything on this page, one slot each: [key, picture, corner, marks, name]
  const box = sackView === 'box'; if (box || bagTab === 'items') { const lim = box ? shelfCap : cap, list = KINDS.map((k) => { const n = box ? me.box[k] : carried(k), m = lim(k), all = box ? n : me[k]; return { key: 'kind:' + k, pic: iconOf(k), n: num(Math.floor(all)), zero: all < 1, full: n >= m, fill: Math.min(1, n / m), name: GOODS[k].name }; });
    return box ? list : [...list, ...['fish', 'eggs', 'veg'].map((k) => ({ key: 'meal:' + k, pic: PLATE[k], n: num(me.meals[k]), zero: !me.meals[k], name: DISHES[k].name })), { key: 'potion:1', pic: FLASK, n: num(me.potions), zero: !me.potions, name: 'Health Potion' }]; }
  if (bagTab === 'gear') { const l = [...WEAPONS.map((w) => ['weapon', w.id]), ...ORDER.flatMap((id) => SLOTS.map((k) => [k, id]))].filter(([k, id]) => has(k, id)).map(([k, id]) => ({ key: `gear:${k}:${id}`, pic: face2(k, id), n: 'Lv ' + lvOf(k, id), on: me.gear[k] === id, name: titleOf(k, id) })); return [...l.filter((q) => q.on), ...l.filter((q) => !q.on)]; }
  return DECOR.filter((d) => !d.inside && d.id !== 'sakura' && !d.snow && owned(d.id) > standing(d.id).length).map((d) => ({ key: 'deco:' + d.id, pic: `<img src="./img/deco/${d.id}.png" alt="">`, n: owned(d.id) - standing(d.id).length, name: d.name }));
}
function detail(s) { // what the tapped slot holds, and what can be done with it
  const [what, a, b] = s.key.split(':'), card = (extra, text, acts) => `<div id="item">${s.pic}<div><b>${s.name}<i>${extra}</i></b><p>${text}</p></div><div class="acts">${acts}</div></div>`, off = (x) => x ? '' : ' disabled', cook = (k, word) => `<button data-cook="${k}"${off(me[k] >= DISHES[k].need)} title="Up to ${LOT} at a time">${word}</button>`;
  if (what === 'kind') { const box = sackView === 'box'; if (box) return card(`${num(Math.floor(me.box[a]))} / ${num(shelfCap(a))}`, `In the bag: ${num(Math.floor(carried(a)))} / ${num(cap(a))}`, `<button data-in="${a}"${off(carried(a) && space(a))}>Store</button><button data-out="${a}"${off(me.box[a] && !full(a))}>Take</button>`);
    return card(num(Math.floor(me[a])), `In the bag: ${num(Math.floor(carried(a)))} / ${num(cap(a))}. At home: ${num(Math.floor(me.box[a]))}${me.even ? '<br>' + state2(a) : ''}`, (a === 'comb' ? cook(a, 'Brew potion') : DISHES[a] ? cook(a, 'Cook') : '') + (GOODS[a].coins ? `<button data-shop="1"${off(me[a] >= 1)}>Sell</button>` : '') + (me.sells ? lockButton(a) : '')); }
  if (what === 'meal') return card(`${num(me.meals[a])}`, `+${DISHES[a].energy} stamina. Made of ${DISHES[a].of}`, `<button data-eat="${a}"${off(me.meals[a])}>Eat</button>${cook(a, 'Cook more')}`);
  if (what === 'potion') return card(`${num(me.potions)}`, `Heals half your HP. Made of ${DISHES.comb.of}`, `<button data-sip="1"${off(me.potions && me.life < 1)}>Drink</button>${cook('comb', 'Brew more')}`);
  if (what === 'gear') { const l = lvOf(a, b), top = l >= topOf(a), can = !top && canPay(costFor(a, b)), w = a === 'weapon' && weapon(b); return card('Lv ' + l, (w ? `Attack ${hitOf(w, l)}, ${perkText(w)}` : `HP +${hpOf(a, b, l)}${GIFT[b] ? `, ${nameOf(b)} set` : ''}`) + (top ? '' : costText(costFor(a, b))), `<button data-wear="${a}:${b}"${off(!s.on)}>${s.on ? 'In use' : w ? 'Use' : 'Wear'}</button><button data-better="${a}:${b}"${top || !can ? ' disabled' : ' class="can"'}>${top ? 'Max' : 'Upgrade'}</button>`); }
  const d = defOf(a); return card(s.n > 1 ? '\u00d7' + s.n : '', d.note || `+${d.pts} cozy`, `<button class="can" data-place="${a}">Place</button>`);
}
function unpack() {
  const box = sackView === 'box', opts = !box && bagOpts, s = SACKS[sackView], l = level(s.id), top = l >= SACK_TOP, can = !top && pays(s), tab = box ? 'box' : bagTab;
  $('sackname').textContent = box ? 'Storage' : 'Bag'; $('sack').setAttribute('aria-label', box ? 'Storage' : 'Bag'); $('sacknote').textContent = `Lv ${l + 1}`; $('sackmore').hidden = box; $('sackmore').setAttribute('aria-pressed', opts); let html;
  if (opts) html = `${scales()}<p>${me.sells ? me.even ? 'What is above its goal is sold little by little. The rest is kept and goes home. Etherite is never sold.' : 'When a pocket is almost full you get a warning. After a minute half of it is sold, and the rest goes home. Etherite is never sold.' : 'When a pocket is full, your hero carries it home.'} Crafting and cooking use the bag first, then the storage.</p><h3>Helper</h3>${crewCard()}`;
  else { const list = slots(), at = list.find((q) => q.key === picked[tab]) || list[0], fill = Math.max(box ? 12 : 24, Math.ceil(list.length / 6) * 6) - list.length;
    html = `${box ? '' : `<div id="bagtabs" role="group" aria-label="Pages of the bag">${[['items', 'Items'], ['gear', 'Gear'], ['decor', 'Decor']].map(([k, n]) => `<button data-page="${k}" aria-pressed="${bagTab === k}">${n}</button>`).join('')}</div>`}<div id="slots">${list.map((q) => `<button class="pkt${q.zero ? ' zero' : ''}${q.full ? ' full' : ''}" data-slot="${q.key}" aria-pressed="${q === at}" aria-label="${q.name}, ${q.n}${q.on ? ', in use' : ''}" title="${q.name}">${q.pic}${q.on ? '<u>\u2713</u>' : ''}<em>${q.n}</em>${q.fill === undefined ? '' : `<s style="width:${Math.round(q.fill * 100)}%"></s>`}</button>`).join('')}${'<i class="pkt"></i>'.repeat(fill)}</div>`
      + (at ? detail(at) : '<p>Every decoration you own stands in the garden. Get more in the Shop.</p>')
      + (tab === 'items' || box ? `<button class="wide can" id="stow"${KINDS.some((k) => carried(k) && space(k)) ? '' : ' disabled'}>${box ? 'Store everything' : 'Put everything in storage'}</button><div class="row"><div><b>${s.name}</b><i>${top ? 'Max' : `Lv ${l + 1} \u2192 ${l + 2}`}</i></div><span>${top ? 'As big as it gets' : 'Room for 45% more of everything'}</span><span>${top ? '' : bill(price(s))}</span><button id="bigger"${can ? ' class="can"' : ' disabled'}>${top ? 'Max' : 'Upgrade'}</button></div>` : '')
      + `<div id="money"><span>Coins</span><b>${num(me.coins)}</b></div>`; }
  const body = $('sackbody'); if (unpack.now === html) return; const on = document.activeElement, key = body.contains(on) && ['slot', 'page'].find((q) => on.dataset[q]), val = key && on.dataset[key]; unpack.now = html; body.innerHTML = html; if (key) body.querySelector(`[data-${key}="${val}"]`)?.focus({ preventScroll: true });
}
function sack(on, view = 'bag') { if (on) { armory(false); book(false); decorate(false); $('pan').hidden = true; sackView = view; bagOpts = false; $('sack').hidden = false; $('sack').scrollTop = 0; unpack(); hear('page'); } else $('sack').hidden = true; $('bag').setAttribute('aria-expanded', on && view === 'bag'); }
$('bag').onclick = () => sack($('sack').hidden || sackView !== 'bag'); $('sackmore').onclick = () => { bagOpts = !bagOpts; hear('click'); unpack(); $('sack').scrollTop = 0; }; $('endsack').onclick = () => { sack(false); $('bag').focus(); }; addEventListener('keydown', (e) => { if (e.code === 'Escape' && !$('sack').hidden) sack(false); });
$('sackbody').onclick = (e) => {
  const b = e.target.closest('button'); if (!b) return; const { in: into, out, place: id, pay, lock } = b.dataset;
  const { slot, page, wear: put, better, shop } = b.dataset; if (slot) { picked[sackView === 'box' ? 'box' : bagTab] = slot; hear('click'); unpack(); return; } if (page) { bagTab = page; hear('click'); unpack(); return; } if (shop) { decorate(true, 'sell'); hear('click'); return; }
  if (better) { const [k, q] = better.split(':'); k === 'weapon' ? temper(q, false) : harden(k, q); return; } if (put) { const [k, q] = put.split(':'); don(k, q); unpack(); return; }
  if (b.dataset.even) { me.even = !me.even; hear('click'); save(); unpack(); return; } if (b.dataset.sells) { me.sells = !me.sells; hear('click'); save(); unpack(); return; } if (b.dataset.sip) { sip(); return; } if (b.dataset.eat) { eat(b.dataset.eat); return; } if (b.dataset.brew || b.dataset.cook) { sack(false); order(b.dataset.cook || 'comb'); return; }
  if (pay) { wage(pay); return; } if (b.dataset.help) { crewJob(b.dataset.help); return; }
  if (lock) { if (me.locks[lock]) delete me.locks[lock]; else me.locks[lock] = 1; save(); unpack(); return; }
  if (into) { const v = Math.min(carried(into), space(into)); me.box[into] += v; hear('land', me); } else if (out) { const v = Math.min(me.box[out], cap(out) - carried(out)); me.box[out] -= v; hear('pick', me); }
  else if (id) { sack(false); arrange(id); return; }
  else if (b.id === 'stow') { if (atChest()) store(); else { sack(false); me.hold = HOLD; mark.visible = false; visitChest(); } return; }
  else if (b.id === 'bigger') { enlarge(SACKS[sackView]); return; }
  tally(); save();
};
for (const k of ['gear', 'pages', 'garden', 'skies', 'cook']) $(k).addEventListener('click', () => sack(false)); $('bag').addEventListener('click', () => { if (!$('volume').hidden) $('sound').click(); if (!$('heaven').hidden) $('skies').click(); });
$('mine').onclick = () => { endJob(); mark.visible = false; visitWay('mine'); };
// ---------------------------------------------------------------- the dungeon: the sign at the door, the way in and out, and what he brings home. The rooms are in world/deep.js, the rules in world/fight.js
const DEEP_COST = 6, armsOf = () => { const l = me.deep.arms.filter((id) => weapon(id)); for (const id of [rig(), 'shortsword', 'club']) if (l.length < 2 && !l.includes(id)) l.push(id); return l; }, planAt = (f = me.deep.floor, special = null) => planFloor(f, me.deep.seed, special), stepIn = () => planAt(me.deep.floor, rollSpecial(me.deep.floor));
// down there the weapons learn from the best one, and the favourite of the floor hits as hard as the strongest he has
const armFor = (id, plan) => { const lv = learned(wl(id), Math.max(...WEAPONS.map((w) => wl(w.id)))), hit = hitOf(weapon(id), lv), star = plan.star === id; return { id, lv, star, hit: star ? Math.max(hit, ...WEAPONS.map((w) => hitOf(w, wl(w.id)))) : hit }; }, pairFor = (plan) => bestPair(plan, (id) => armFor(id, plan)), picks = () => me.deep.pick !== false, autoPick = () => { if (picks()) me.deep.arms = pairFor(planAt()); };
const fighter = (plan = planAt()) => ({ hp: Math.max(1, me.life * maxHp()), max: maxHp(), arms: armsOf().map((id) => armFor(id, plan)), gift, sips: me.potions, might: might(), guard: bonus('guard'), pace: 1 + bonus('walk') }), might = () => mightAt(rank().level) * (1 + bonus('dmg')), power4 = () => powerOf(WEAPONS.map((w) => ({ id: w.id, lv: wl(w.id) })), armourHp()), short = (f = me.deep.floor) => needAt(f) > power4(), odds = (f = me.deep.floor) => guess(planAt(f), fighter(planAt(f)), SOLID, heaven.now.night, 6);
let deep = null, below = false, slotOpen = -1, run = null, falling = 0;
function descent(on) { if (on) { tripOff(); armory(false); book(false); sack(false); decorate(false); $('pan').hidden = true; slotOpen = -1; autoPick(); hear('page'); } $('descent').hidden = !on; $('dungeon').setAttribute('aria-expanded', on); if (on) placard(); }
// what it takes to go in: all three have to be ticked
const HP_IN = .3, terms = (f) => { const p = power4(), n = needAt(f), h = Math.ceil(maxHp() * HP_IN); return [
  { name: 'Power', have: p, need: n, ok: p >= n, tip: 'Attack of your two strongest weapons, plus half the HP of the armour you wear', fix: `${n - p} more power needed. Upgrade weapons or armour.` },
  { name: 'Stamina', have: Math.floor(me.stamina), need: DEEP_COST, ok: me.stamina >= DEEP_COST, tip: `Every floor costs ${DEEP_COST} stamina. Meals bring it back, up to ${MEALS} in one climb`, fix: 'Too tired. Let him rest or eat first.' },
  { name: 'HP', have: hp(), need: h, ok: hp() >= h, tip: 'At least 30% of his HP. It comes back with time and rest, or with a potion', fix: 'Too hurt. Let him rest or drink a potion first.' }]; };
const ready = (f = me.deep.floor) => terms(f).every((q) => q.ok);
function bossRoll() { // which boss waits on which floor
  if ($('bosses').hidden) return; const p = power4(); $('bosses').innerHTML = BOSSES.map((b, i) => { const f = (i + 1) * BOSS_EVERY, n = me.book[`boss:${b.id}`], met = n || me.deep.met[b.id]; const open = f <= me.deep.best + 1; return `<${open ? `button data-floor="${f}" title="Go to this floor"` : 'div'}><span>Floor ${f}</span>${bossFace(b.id, met)}<b>${met ? b.name : 'Guess who?'}</b><span class="${n ? 'done' : p >= needAt(f) ? 'good' : 'poor'}">${n ? `Beaten ${num(n)}\u00d7` : `Power ${needAt(f)}`}</span></${open ? 'button' : 'div'}>`; }).join('') + SPECIAL.map((b) => { const n = me.book[`boss:${b.id}`], met = n || me.deep.met[b.id], left = SLOTS.filter((k) => locked(k, b.set)).length; return `<div title="Now and then it stands on a boss floor instead of the usual boss. Go in again to look for it"><span>Any 10th</span>${bossFace(b.id, met)}<b>${met ? b.name : 'Guess who?'}</b><span class="${left ? 'poor' : 'done'}">${left ? `Has ${left} pattern${left > 1 ? 's' : ''}` : n ? `Beaten ${num(n)}\u00d7` : 'Special'}</span></div>`; }).join('');
}
function climbSign() { // what the automatic climb is up to
  const d = me.deep, on = d.again, top = d.best + 1; for (const k of ['climb', 'deepauto']) { $(k).setAttribute('aria-pressed', on); $(k).textContent = `Auto climb: ${on ? 'On' : 'Off'}`; } $('dungeon').classList.toggle('soon', on); $('dungeon').querySelector('small').hidden = !on;
  $('climbnote').textContent = !on ? 'Auto climb: he goes down floor by floor on his own, rests at home and goes again.' : `${short(top) ? `Floor ${top} needs ${needAt(top) - power4()} more power. Until then he trains on floor ${resume()}.` : `Next goal: floor ${top}.`}${me.stamina < 60 ? ` Goes in at 60 stamina, now ${Math.floor(me.stamina)}.` : me.life < .9 ? ' Goes in when his HP is back.' : ''}`;
}
function climb(on) { me.deep.again = on; if (below) run.alone = on; else if (on) { if (me.job?.kind !== 'cave' && eagerOk()) { endJob(); mark.visible = false; me.hold = 0; me.path = []; eager(); descent(false); } else if (!me.auto && !me.job) { me.hold = 0; me.wait = .2; } } climbSign(); placard(); hear('click'); save(); }
const resume = () => { let f = me.deep.best + 1; while (f > 1 && short(f)) f--; return f; }; // where he left off, as deep as his power goes
function placard() { // the sign: who is waiting, and how that will go
  if ($('descent').hidden) return; const d = me.deep, top = d.best + 1; d.floor = clamp(d.floor, 1, top); autoPick(); const p = planAt(), arms = armsOf(), fams = Object.keys(p.mix).sort((a, b) => p.mix[b] - p.mix[a]), pc = (n) => Math.round(n * 100) + '%';
  const lv = rank(); $('bestfloor').textContent = `Level ${lv.level}${d.best ? `, cleared to floor ${d.best}` : ''}`; $('deeprank').title = lv.next ? `${num(lv.xp)} of ${num(lv.next)} EXP. Every level: +${LEVEL_HP} HP and +1% damage` : 'The highest level'; $('deeprank').firstElementChild.style.transform = `scaleX(${lv.next ? lv.xp / lv.next : 1})`; bossRoll();
  $('floorname').innerHTML = `Floor ${d.floor}<small>${THEMES[p.theme]}${p.boss ? ', boss floor. Sometimes a special one' : `, boss on floor ${Math.ceil(d.floor / BOSS_EVERY) * BOSS_EVERY}`}</small>`; { const f = resume(); $('goon').hidden = f === d.floor; $('goon').textContent = `Continue at floor ${f}`; } $('floorup').disabled = d.floor <= 1; $('floordown').disabled = d.floor >= top;
  const need = needAt(d.floor), wants3 = terms(d.floor), less = !wants3[0].ok; $('strong').innerHTML = wants3.map((q) => `<div class="${q.ok ? '' : 'no'}" title="${q.tip}"><b>${q.name}</b><em class="${q.ok ? 'good' : 'poor'}">${q.ok ? '\u2713' : '\u2717'}</em><br><span class="${q.ok ? 'good' : 'poor'}">${q.have}</span> / ${q.need}<div class="bar ${q.ok ? 'full' : 'less'}"><div style="transform:scaleX(${q.need ? Math.min(1, q.have / q.need) : 1})"></div></div></div>`).join('');
  $('mixbar').innerHTML = fams.map((f) => `<i style="width:${p.mix[f] * 100}%;background:${FAMILY[f].color}"></i>`).join(''); $('mixtext').innerHTML = fams.map((f) => `<span>${sign(f, 16)}${FAMILY[f].name} ${pc(p.mix[f])}</span>`).join('') + (p.mood && p.mood !== 'boss' ? `<span class="mood">${MOODS[p.mood][1]}: ${MOODS[p.mood][2]}</span>` : ''); $('star').innerHTML = `${face2('weapon', p.star)}<span><b>\u2605 Favourite of this floor: ${weapon(p.star).name}</b>Hits as hard as your strongest weapon. Changes with every floor</span>`; $('pickbest').setAttribute('aria-pressed', picks()); $('pickbest').textContent = `Auto pick: ${picks() ? 'On' : 'Off'}`;
  const n = new Map(); for (const m of p.foes) n.set(m.id, { ...m, n: (n.get(m.id)?.n || 0) + 1 }); $('guests').innerHTML = [...n.values()].slice(0, 8).map((m) => `<div${m.boss ? ' class="big"' : ''}>${m.boss ? bossFace(m.id, d.met[m.id]) : ''}<b>${d.met[m.id] ? monster(m.id).name : m.boss ? 'Guess who?' : '???'}</b><span class="famline">${sign(m.foe, 14)}${m.boss ? 'Boss' : d.met[m.id] ? `${m.n} waiting` : 'not met yet'}</span></div>`).join('');
  $('pair').innerHTML = arms.map((id, i) => { const w = weapon(id), good = fams.filter((f) => against(w, f) > 1), poor = fams.filter((f) => against(w, f) < 1), t = good.length ? `<span class="famline good">+50% ${sign(good[0], 14)}${FAMILY[good[0]].name}</span>` : poor.length ? `<span class="famline poor">\u221230% ${sign(poor[0], 14)}${FAMILY[poor[0]].name}</span>` : '<span>Normal damage here</span>'; return `<button data-arm="${i}" aria-expanded="${slotOpen === i}" title="Change this weapon. ${TRICKS[id][0]}: ${TRICKS[id][1]}. Skill, ${SKILLS[id][0]}: ${SKILLS[id][1]}">${face2('weapon', id)}<b>${w.name}<i>${id === p.star ? '\u2605' : `Lv ${armFor(id, p).lv}`}</i></b>${t}</button>`; }).join('');
  $('swaps').hidden = slotOpen < 0; if (slotOpen >= 0) $('swaps').innerHTML = WEAPONS.map((w) => `<button data-take="${w.id}" aria-pressed="${arms.includes(w.id)}" aria-label="${w.name}" title="${w.name} Lv ${wl(w.id)}, ${TRICKS[w.id][0]}: ${TRICKS[w.id][1]}. Skill, ${SKILLS[w.id][0]}: ${SKILLS[w.id][1]}">${face2('weapon', w.id)}${sign(MATCH[w.type][1], 16)}</button>`).join('');
  const o = less ? { won: 0, left: 0 } : odds(), bad = wants3.find((q) => !q.ok); $('odds').innerHTML = bad ? `<b style="color:#ff9a82">${bad.fix}</b>` : `${o.won > .95 && o.left > .5 ? '<b style="color:#a9d860">Looks easy.</b>' : o.won > .7 ? '<b style="color:#ffc84a">A fair fight.</b>' : o.won > .3 ? '<b style="color:#ff9a5c">Risky.</b>' : '<b style="color:#ff7a6a">Very hard.</b>'} If he is beaten he wakes up at home and keeps what he found.`;
  $('deepgo').disabled = !!bad && !less; $('deepgo').textContent = less ? 'Upgrade gear' : `Enter floor ${d.floor}`; climbSign();
}
$('dungeon').onclick = () => descent($('descent').hidden); $('enddescent').onclick = () => { descent(false); $('dungeon').focus(); }; addEventListener('keydown', (e) => { if (e.code === 'Escape' && !$('descent').hidden) descent(false); }); for (const k of ['bag', 'outfit', 'garden', 'pages', 'keeper', 'cook', 'mine', 'home']) $(k).addEventListener('click', () => descent(false));
$('floorup').onclick = () => { me.deep.floor--; placard(); save(); }; $('floordown').onclick = () => { me.deep.floor++; placard(); save(); }; $('climb').onclick = $('deepauto').onclick = () => climb(!me.deep.again); $('bosslist').onclick = () => { const on = $('bosses').hidden; $('bosses').hidden = !on; $('signs').hidden = on; $('bosslist').setAttribute('aria-expanded', on); $('bosslist').textContent = on ? 'Back' : 'Bosses'; bossRoll(); };
$('goon').onclick = () => { me.deep.floor = resume(); placard(); save(); }; $('bosses').onclick = (e) => { const f = +e.target.closest('button')?.dataset.floor; if (f) { me.deep.floor = f; $('bosslist').onclick(); placard(); save(); } };
$('pickbest').onclick = () => { me.deep.pick = !picks(); slotOpen = -1; placard(); save(); };
$('descent').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.floor) return; if (b.dataset.arm) { slotOpen = slotOpen === +b.dataset.arm ? -1 : +b.dataset.arm; placard(); } else if (b.dataset.take) { const l = armsOf(), id = b.dataset.take, o = l.indexOf(id); if (o >= 0 && o !== slotOpen) l[o] = l[slotOpen]; l[slotOpen] = id; me.deep.arms = l; me.deep.pick = false; slotOpen = -1; placard(); save(); } });
const toCave = (alone = false) => startJob('cave', { at: WAYS.cave.at, face: WAYS.cave.face, stay: 20, enter: true, alone });
$('deepgo').onclick = () => { descent(false); if (short()) { armory(true); return; } endJob(); mark.visible = false; me.hold = HOLD; toCave(); };
function dress(id) { const h = compact(makeHero({ ...me.gear, weapon: id }, art)); h.traverse((m) => { if (m.material && !m.material.userData.glow) { m.material.envMap = sheen; m.material.envMapIntensity = .85; } if (m.isMesh) m.frustumCulled = false; }); h.scale.setScalar(MAPS.cottage.size); return h; }
const fade = (word, then, more = '', ms = 420) => { if (falling) return; $('dark').classList.toggle('warp', !!warp && !warp.out); $('dark').textContent = word; if (more) { const s = document.createElement('small'); s.textContent = more; $('dark').prepend(s); } $('dark').classList.add('on'); if (document.hidden || self.TEST) then(); else { falling = 1; setTimeout(() => { falling = 0; then(); }, ms); } };
const TRAIN = 2, nextRoom = () => { if (below) { const p = stepIn(); deep.begin(p, { ...fighter(p), sips: me.potions }); } }; // TRAIN: so often he does the deepest floor again before he goes home
function climbed(p) { // the ten floors up to the next boss, and where he is
  const last = Math.ceil(p.floor / BOSS_EVERY) * BOSS_EVERY; let t = ''; for (let f = last - BOSS_EVERY + 1; f <= last; f++) t += `<i class="${f === p.floor ? 'now' : f <= me.deep.best ? 'done' : ''}${f === last ? ' lord' : ''}"></i>`;
  $('way').innerHTML = `<div>${t}</div><span>${run.train ? `Training ${run.train} of ${TRAIN}` : p.boss ? 'Boss floor' : `Boss on floor ${last}`}</span>`;
}
let tripGone = 0; const tripOff = () => { clearTimeout(tripGone); $('trip').hidden = true; };
function trip(r, why) { // back home: what he did, what he found, and what comes next
  const a = r.first, b = r.last, f = me.deep.best + 1, lack = needAt(f) - power4(), next = lack > 0 ? `Floor ${f} opens with <b>${lack} more power</b>. Upgrade weapons or armour.${me.deep.again ? ` Until then he trains on floor ${resume()}.` : ''}` : `Next: <b>floor ${f}</b>`;
  $('trip').innerHTML = `<h2>${r.floors ? `Floor${a === b ? '' : 's'} ${a === b ? a : `${a} to ${b}`} cleared` : 'Back home'}</h2>${why && !(lack > 0 && why.startsWith(`Floor ${f} `)) ? `<p>${why}</p>` : ''}${r.floors ? `<p>+${r.eth} Etherite, +${r.coins} coins, +${num(r.xp)} EXP${r.cards.length ? `, card: ${r.cards.join(', ')}` : ''}</p>` : ''}<p>${next}</p><div>${lack > 0 ? '<button data-trip="up">Upgrade</button>' : ''}<button data-trip="">OK</button></div>`; $('trip').hidden = false; clearTimeout(tripGone); tripGone = setTimeout(tripOff, 14000);
}
$('trip').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; tripOff(); if (b.dataset.trip) armory(true); }; for (const k of ['dungeon', 'bag', 'gear', 'pages', 'garden', 'keeper', 'mine', 'home']) $(k).addEventListener('click', tripOff);
const timing = () => Math.min(5, deep?.fight?.fine || 0) * 10; // blocks and dodges at the right moment, by hand: so many percent more in the chest
const NEWS = { // what the rooms have to tell
  note(t) { $('deepnote').textContent = t; }, fine() { NEWS.note(`Good timing: +${timing()}% loot on this floor`); }, left(n) { if (n) NEWS.note(`${n} ${n === 1 ? 'monster' : 'monsters'} left`); }, life(k) { me.life = clamp(k, .01, 1); lunchbox(); }, drink() { me.potions = Math.max(0, me.potions - 1); save(); },
  slain(m) { // EXP, and perhaps a level
    const was = rank().level, n = Math.round(expOf(m, deep.floor) * (1 + bonus('exp')) * (gift?.learn || 1) + (bonus('exp') || gift?.learn ? Math.random() - .5 : 0)); me.deep.xp = (me.deep.xp || 0) + n; run.xp += n; const now = rank(); ranks(); if (m.boss && !m.copy) { me.book[`boss:${m.id}`] = (me.book[`boss:${m.id}`] || 0) + 1; $('pages').classList.add('can'); save(); } else if (!m.boss && !m.copy) me.book[`foe:${m.id}`] = (me.book[`foe:${m.id}`] || 0) + 1;
    if (now.level > was) { const h = deep.fight.h, up = maxHp() - h.max; h.max += up; h.hp += up; h.might = might(); NEWS.note(`Level ${now.level}! +${LEVEL_HP} HP, +1% damage`); sound.fx('better', {}); }
    if (!m.copy && !m.split && !me.book[`card:${m.id}`] && Math.random() < cardOdds(m.boss, me.book[`boss:${m.id}`])) drawCard(m.id);
    if (run.fresh === null && deep.fight.phase !== 'beaten' && !deep.fight.alive().length) { const f = deep.floor; run.fresh = f > me.deep.best; me.deep.best = Math.max(me.deep.best, f); me.deep.floor = f + 1; save(); } // written down at once: from here he can always go on
  },
  floor(p) { byHand(); armPick(-1); run.fresh = null; ranks(); climbed(p); spend(DEEP_COST); const nu = p.foes.find((m) => !me.deep.met[m.id]); for (const m of p.foes) me.deep.met[m.id] = 1; NEWS.note(p.special ? `${monster(p.special).name} is here!` : nu ? `New here: ${monster(nu.id).name}` : `${p.foes.length} monsters`); $('deeploot').textContent = run.eth || run.coins ? `Found: ${run.eth} Etherite, ${run.coins} coins` : ''; },
  loot(p) { // the chest
    const fresh = !!run.fresh; run.fresh = undefined; const full = prize(p.floor, !!p.boss), neat = timing(), lots = 1 + neat / 100; full.eth *= lots; full.coins *= lots; const some = (n) => Math.max(1, Math.floor(n * (fresh ? 1 : .4) + Math.random())), eth = some(full.eth * (1 + bonus('eth'))) * (p.special && !unfound().some(([, id]) => id === monster(p.special).set) || fresh && p.boss && !p.special ? 2 : 1), coins = some(full.coins * (1 + bonus('coins'))); let n = put('eth', eth); // a floor he has cleared before holds less
    if (n < eth) { const more = Math.min(eth - n, space('eth')); me.eth += more; me.box.eth += more; n += more; jot('eth', more); } me.coins += coins; diary.coins += coins; diary.floors++; run.eth += n; run.coins += coins; let extra = '';
    if (p.special) { const open = unfound().filter(([, id]) => id === monster(p.special).set); if (open.length) { const [k, id] = open[Math.floor(Math.random() * open.length)]; me.book[`plan:${id}${k}`] = 1; extra = `${titleOf(k, id)} pattern`; run.pieces.push(extra); } } // a special boss always has one, as long as any is missing
    NEWS.note(`+${n} Etherite, +${coins} coins${neat ? ` (good timing: +${neat}%)` : ''}${extra ? `, and a pattern: ${extra.replace(/ pattern$/, '')}!` : ''}`); $('deeploot').textContent = `Found: ${run.eth} Etherite, ${run.coins} coins${run.pieces.length ? `, ${run.pieces.join(', ')}` : ''}`; if (extra) sound.fx('rare', {}); run.floors++; run.first = Math.min(run.first || p.floor, p.floor); run.last = Math.max(run.last || 0, p.floor); me.deep.seed = (me.deep.seed + 1) % 1e6; tally(); save();
  },
  next() {
    autoPick(); const f = me.deep.floor; while (me.stamina < DEEP_COST && lunch()); const lack = needAt(f) - power4(), wall = lack > 0 ? `Floor ${f} needs ${lack} more power` : run.alone && odds().won < .5 ? `Floor ${f} is still too strong` : '', why = me.stamina < DEEP_COST ? 'Too tired for another floor' : wall, done = `Floor ${deep.floor} cleared`;
    if (wall && why === wall && run.alone && run.train < TRAIN) { run.train++; me.deep.floor = deep.floor; autoPick(); fade(`Floor ${me.deep.floor} again, for training`, nextRoom, `${done}. ${wall}`, 1500); return; }
    if (why) { fade('Going home', () => ascend(why), `${done}. ${why}`, 1500); return; }
    fade(`Down to floor ${f}`, nextRoom, done, 1100); },
  beaten(p) { if (falling) return; me.deep.floor = p.floor; fade('', () => { ascend(`Beaten on floor ${p.floor}`); me.life = .01; hurt(maxHp()); }); },
};
const MEALS = 3, canEat = () => below && run.meals < MEALS && me.stamina <= 90 && (stocked().length || edible().length) > 0; // so many meals fit into the lunch box of one climb
function lunch() { // a bite between two fights. By himself only when he is too tired for the next floor
  if (!canEat()) return false; const [c] = stocked(), k = c || edible()[0], d = DISHES[k]; if (c) me.meals[c]--; else me[k] -= d.need; run.meals++; // cooked meals first, else he takes what he carries
  me.stamina = Math.min(100, me.stamina + d.energy); NEWS.note(`${d.name}: +${d.energy} stamina`); deep.cheer(`+${d.energy} stamina`); sound.fx('munch', {}); tally(); save(); lunchbox(); return true;
}
function lunchbox() { const s = Math.floor(me.stamina), t = `Stamina ${s}`; if ($('deepstam').textContent !== t) { $('deepstam').textContent = t; $('deepstambar').style.transform = `scaleX(${s / 100})`; } const n = String(MEALS - run.meals); if ($('meals').textContent !== n) $('meals').textContent = n; const no = !canEat(); if ($('deepeat').disabled !== no) $('deepeat').disabled = no; }
$('deepeat').onclick = lunch;
let cardGone = 0; function drawCard(id) { // a card! It counts from this moment on
  const was = maxHp(); me.book[`card:${id}`] = 1; deck = deckOf(me.book); const h = deep?.fight?.h, up = maxHp() - was; if (h) { h.max += up; h.hp += up; h.might = might(); h.guard = bonus('guard'); h.pace = 1 + bonus('walk'); } run?.cards.push(monster(id).name);
  $('cardpop').innerHTML = `<span>New card!</span>${cardFace(monster(id))}`; $('cardpop').hidden = false; clearTimeout(cardGone); cardGone = setTimeout(() => { $('cardpop').hidden = true; }, 7000); NEWS.note(`Card: ${monster(id).name}. ${cardText(id)}`); sound.fx('rare', {}); $('pages').classList.add('can'); save();
}
$('cardpop').onclick = () => { $('cardpop').hidden = true; };
const ranks = () => { const l = rank(); $('deeplevel').firstElementChild.textContent = `Level ${l.level}`; $('deeplevel').querySelector('.bar div').style.transform = `scaleX(${l.next ? l.xp / l.next : 1})`; };
// the way through the portal: it pulls him off his feet, he whirls round and round and gets smaller. On the way back it spits him out
let warp = null; const portalAt = new THREE.Vector3(...((p) => [p[0], WAYS.cave.y + .5, p[1]])(WAYS.cave.place(WAYS.cave.stand, -.3)));
function warping(dt) {
  SURGE.value = warp ? warp.out ? 1 - clamp(warp.t / .9) : smooth(0, .9, warp.t) : SURGE.value * Math.exp(-dt * 2); TURN.value = (TURN.value + SURGE.value * dt * 3.5) % (Math.PI * 200); if (!warp) return;
  const t = warp.t += dt, from = spot.copy(hero.position);
  if (warp.out) { const k = clamp(t / .85), e = 1 - (1 - k) ** 3; hero.position.lerpVectors(portalAt, from, e); hero.position.y += Math.sin(k * Math.PI) * .45; hero.rotation.y = me.a + (1 - e) * 11; look.scale.multiplyScalar(Math.max(.02, Math.min(1, k * 1.5))); if (k >= 1) { warp = null; hear('land'); me.v = 0; } return; }
  const a = smooth(0, .55, t), b = clamp((t - .4) / 1.05), e = b * b, turn = e * 15, ring = Math.sin(b * Math.PI) * .34;
  hero.position.lerpVectors(from, portalAt, e); hero.position.y += a * .22 * (1 - e) + Math.sin(turn) * ring; hero.position.z += Math.cos(turn) * ring * b; hero.rotation.set(0, me.a + turn * 1.3, Math.sin(t * 22) * .1 * a * (1 - b)); look.scale.multiplyScalar(1 - b ** 2.4 * .96);
}
function descend(alone = false) { // through the door
  if (below || falling) return; me.hold = 0; if (!ready()) { popup(terms(me.deep.floor).find((q) => !q.ok).fix); endJob(); return; } if (me.stamina < DEEP_COST) { popup('Too tired'); endJob(); return; }
  const down = () => fade(`Floor ${me.deep.floor}`, () => {
    if (warp) { view.tZoom = warp.zoom; warp = null; } me.book['n:warp'] = (me.book['n:warp'] || 0) + 1;
    descent(false); for (const c of [armory, book, sack, decorate]) c(false); if (!$('volume').hidden) $('sound').click(); $('heaven').hidden = true; deep ||= createDeep(renderer, { dress, undress: (l) => l.traverse((m) => { if (m.isMesh) { m.geometry.dispose(); if (!m.material.userData.shared) m.material.dispose(); } }), hear: (name, p, v, x) => sound.level.on && sound.fx(name, { p, v, x }), on: (k, v) => NEWS[k]?.(v), night: () => heaven.now.night, lamp: () => heaven.now.glow, fine: quality, still });
    run = { eth: 0, coins: 0, xp: 0, floors: 0, pieces: [], cards: [], meals: 0, fresh: null, train: 0, alone }; tripOff(); below = true; keys.clear(); document.body.classList.add('below'); deep.fit(); { const p = stepIn(); deep.enter(p, fighter(p)); }
  });
  if (still || document.hidden || self.TEST && !self.WARP) return down();
  falling = 1; warp = { t: 0, zoom: view.tZoom }; view.tZoom = Math.max(view.tZoom, 3.1); { let d = (-1.3 - view.tYaw) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; view.tYaw += d; } hear('float'); setTimeout(() => hear('jump'), 700); setTimeout(() => { falling = 0; down(); }, 1350);
}
function ascend(why = '') { // and back into the daylight
  if (!below) return; if (run.fresh !== null && run.fresh !== undefined) NEWS.loot(deep.plan); below = false; pinned = ''; armPick(-1); unstick(); document.body.classList.remove('byhand'); deep.leave(); document.body.classList.remove('below'); endJob(); me.wait = 1; $('dark').classList.remove('on'); if (!still && !document.hidden && Math.hypot(me.x - WAYS.cave.at[0], me.z - WAYS.cave.at[1]) < .8) { me.a = -Math.PI / 2; me.wait = 2; warp = { t: -.3, out: true }; hear('poof'); } const r = run; run = null; if (r.floors || why) trip(r, why); tally(); save();
}
// ---- fighting with his own hands: buttons, keys and the choice of weapon. The rules are in world/fight.js
let pinned = '', slotNow = -1; const PADS = { KeyJ: 'hit', KeyK: 'skill', Space: 'dodge', KeyL: 'block' };
function byHand() { const F = deep?.fight, on = !!me.deep.hand; document.body.classList.toggle('byhand', on); $('byhand').setAttribute('aria-pressed', on); if (!on) $('pad').hidden = true; if (!F) return; F.manual = on; F.still = 0; F.fist = F.wall = false; const i = F.h.arms.findIndex((a) => a.id === pinned); F.pin = i; if (i >= 0) F.h.hand = i; }
const slim = (on, keep = true) => { document.body.classList.toggle('slim', on); const b = $('slim'); b.setAttribute('aria-expanded', !on); b.setAttribute('aria-label', on ? 'Open this panel' : 'Fold this panel'); if (keep) try { localStorage.setItem('hl-slim', on ? '1' : '0'); } catch {} }; { let was = null; try { was = localStorage.getItem('hl-slim'); } catch {} slim(was ? was === '1' : matchMedia('(max-width:640px),(max-height:500px)').matches, false); } $('slim').onclick = (e) => { e.stopPropagation(); slim(!document.body.classList.contains('slim')); }; for (const id of ['life', 'first']) $(id).addEventListener('click', (e) => { if (document.body.classList.contains('slim') && !e.target.closest('button')) slim(false); }); $('fold').onclick = () => { const on = !document.body.classList.toggle('folded'); $('fold').setAttribute('aria-expanded', on); try { localStorage.setItem('hl-fold', on ? '0' : '1'); } catch {} }; try { if (localStorage.getItem('hl-fold') === '0') { document.body.classList.remove('folded'); $('fold').setAttribute('aria-expanded', true); } } catch {}
$('byhand').onclick = () => { me.deep.hand = !me.deep.hand; byHand(); $('byhand').blur(); hear('click'); save(); NEWS.note(!me.deep.hand ? 'Auto: he fights by himself' : matchMedia('(hover:none)').matches ? 'Manual: drag on the left side to walk' : 'Manual: WASD walk, J attack, K skill, Space dodge, L block, Q swap'); };
const padDown = (k) => { const F = deep?.fight; if (!below || !F?.manual) return; if (k === 'block') { F.wall = true; F.still = 0; } else { if (k === 'hit') F.fist = true; F.press(k); } }, padUp = (k) => { const F = deep?.fight; if (!F) return; if (k === 'block') F.wall = false; if (k === 'hit') F.fist = false; };
for (const b of $('pad').children) { const k = b.dataset.pad; b.onpointerdown = (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); padDown(k); }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => padUp(k); b.oncontextmenu = (e) => e.preventDefault(); b.onclick = (e) => { if (!e.detail) { padDown(k); setTimeout(() => padUp(k), 120); } }; }
function wield(i) { const F = deep?.fight, h = F?.h; if (!h) return; if (i === h.hand) { armPick(slotNow === i ? -1 : i); return; } armPick(-1); if (F.choose(i)) pinned = h.arms[i].id; }
function armPick(i) { // all weapons, for this hand. The fight all but stands still meanwhile
  slotNow = i; $('armpick').hidden = i < 0; if (deep) deep.hold = i >= 0; if (i < 0) return; const F = deep.fight, have = F.h.arms.map((a) => a.id);
  $('armpick').innerHTML = `<div class="bar"><h2>Pick a weapon</h2><button data-arm="">Close</button></div><div class="all">${WEAPONS.map((w) => `<button data-arm="${w.id}" aria-pressed="${have.includes(w.id)}" aria-label="${w.name}" title="${w.name}. Skill, ${SKILLS[w.id][0]}: ${SKILLS[w.id][1]}">${face2('weapon', w.id)}${sign(MATCH[w.type][1], 16)}<em>${armFor(w.id, deep.plan).lv}</em></button>`).join('')}</div><p>${F.manual ? 'The sign shows which family it beats.' : F.pin >= 0 ? '<button data-arm="auto">Let him choose again</button>' : 'The sign shows which family it beats. Your choice stays in his hand.'}</p>`;
}
$('armpick').onclick = (e) => { const b = e.target.closest('button'), id = b?.dataset.arm, i = slotNow, F = deep?.fight; if (!b || !F) return; if (id === 'auto') { F.pin = -1; pinned = ''; } else if (id) { const at2 = F.h.arms.findIndex((a) => a.id === id); if (at2 >= 0) { if (F.choose(at2)) pinned = id; } else if (deep.rearm(i, armFor(id, deep.plan))) { pinned = id; me.deep.pick = false; me.deep.arms = F.h.arms.map((a) => a.id); NEWS.note(`${weapon(id).name} in hand`); save(); } } hear('click'); armPick(-1); };
$('slots').onclick = (e) => { const b = e.target.closest('.slot'); if (b) { wield([...$('slots').children].indexOf(b)); b.blur(); } };
addEventListener('keydown', (e) => { if (!below || e.ctrlKey || e.metaKey || e.altKey) return; if (e.code === 'Escape' && slotNow >= 0) { armPick(-1); return; } const k = me.deep.hand && PADS[e.code], F = deep?.fight; if (!k && !['KeyQ', 'Digit1', 'Digit2'].includes(e.code) || !F) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; if (k) padDown(k); else { const i = e.code === 'KeyQ' ? 1 - F.h.hand : +e.code.slice(-1) - 1; if (i !== F.h.hand) wield(i); } }, true);
addEventListener('keyup', (e) => { if (PADS[e.code]) padUp(PADS[e.code]); }, true); addEventListener('blur', () => { padUp('hit'); padUp('block'); unstick(); });
$('deephome').onclick = () => { const was = me.deep.again; if (was) climb(false); fade('Back up the stairs\u2026', () => ascend(was ? 'Auto climb is off' : '')); }; $('deepsip').onclick = () => deep?.fight?.drink(); $('flask').innerHTML = FLASK;
const eagerOk = () => me.life >= .9 && me.stamina >= 60;
const eager = () => { // he goes back in by himself: rested, and only as deep as he can manage
  const d = me.deep; if (!d.again || !eagerOk()) return false; d.floor = d.best + 1; while (d.floor > 1 && short(d.floor)) d.floor--; autoPick(); for (let i = 0; i < 6 && d.floor > 1 && odds().won < .8; i++) { d.floor--; autoPick(); } return toCave(true);
};
climbSign();

new ResizeObserver(() => document.documentElement.style.setProperty('--foot', `${document.querySelector('footer').offsetHeight}px`)).observe(document.querySelector('footer'));
// ---------------------------------------------------------------- the garden: buying, putting up, painting
const STEPS = [0, 12, 30, 55, 85, 120, 160], decor = () => MAPS.cottage.world.decor, owned = (id) => me.own[id] || 0, standing = (id) => decor().items.filter((o) => o.id === id);
function cozy() { let pts = decor().items.reduce((n, o) => n + (o.k >= 1 ? o.def.pts : 0), 0); for (const p in STYLES) if (STYLES[p].list.some((_, i) => i && owned(`${p}:${i}`))) pts += 3; let level = 1; while (level < STEPS.length && pts >= STEPS[level]) level++; return { pts, level, next: STEPS[level] }; }
for (const k of Object.keys(me.own)) if (k.startsWith('open:')) { me.own[k.slice(5)] ||= 1; delete me.own[k]; } // unlocked back when that was only the first half of the price
let cosyWas = 1; const COZY = .05, treat = (l) => (l - 1) * 50; // faster rest with every level, and the coins that a new level brings once
function keep() { // writes down what stands where, and looks whether the garden has become cozier
  me.put = decor().items.filter((o) => o.k >= 1).map((o) => [o.id, +o.x.toFixed(2), +o.z.toFixed(2), +o.a.toFixed(3)]); const { level } = cozy(); decor().level = level; let gift3 = 0; for (let l = 2; l <= level; l++) if (!me.own['cozy:' + l]) { me.own['cozy:' + l] = 1; gift3 += treat(l); } if (gift3) { me.coins += gift3; tally(); } if (level > cosyWas || gift3) { popup(`Cozy level ${level}!${gift3 ? ` +${gift3} coins` : ''}`, me.x, me.y + 1.9, me.z, true); hear('better'); burst(false); } cosyWas = level; save(); if (!$('decor').hidden) wares();
}
const inSeason = (d) => !!d.months?.includes(new Date().getMonth()), costOf = (d) => Object.entries(d.cost).map(([k, n]) => [k, inSeason(d) ? Math.ceil(n / 2) : n]), afford = (list) => list.every(([k, n]) => me[k] >= n);
function wares() {
  const c = cozy(), from = STEPS[c.level - 1]; $('cozy').textContent = `Cozy Lv ${c.level}`; $('cozybar').firstElementChild.style.transform = `scaleX(${c.next ? (c.pts - from) / (c.next - from) : 1})`; $('cozynote').textContent = `${c.next ? `${c.next - c.pts} more points to Lv ${c.level + 1}${owned('cozy:' + (c.level + 1)) ? '' : ` (+${treat(c.level + 1)} coins)`}. ` : 'Top level. '}Stamina comes back ${Math.round((c.level - 1) * COZY * 100)}% faster.`;
  $('wares').innerHTML = ['Relax', 'Garden', 'Lights', 'Festive', 'House', 'Collection', 'Friends'].map((tab) => [tab, DECOR.filter((d) => d.tab === tab && (!d.friend || owned(d.id) || bond(d.friend) > 0))]).filter(([, l]) => l.length).map(([tab, l]) => `<h3>${tab}</h3><div class="wares">${l.map((d) => {
    const n = owned(d.id), up = standing(d.id).length, list = costOf(d), prize2 = d.part || d.feast || d.friend || d.feats, locked = !n && !d.snow && (!!list.length || !!prize2), snowy = !d.snow || U.snow.value > .5, buy = d.snow ? !up : !prize2 && n < d.max;
    const price = d.snow ? up ? 'Standing in the garden' : snowy ? 'Free' : 'Needs snow on the ground' : buy ? bill(list) + (afford(list) || !list.length ? '' : `<button class="pin" data-pin="${d.id}" aria-pressed="${me.pin === d.id}" title="Gathers this first and does not sell what it takes">${me.pin === d.id ? 'Saving for this \u2713' : 'Save for this'}</button>`) : n || !prize2 ? 'All yours' : d.part ? `Gift for ${dueAt(d)} finds in your Collection. Now ${finds()}` : d.feats ? `Gift for ${d.feats} achievements. Now ${featsDone(me.book)}` : d.friend ? `${hearts(d.friend)} A gift from your best friend` : `Yearly gift at ${FEASTS.find((f) => f.id === d.feast).name}: ${FEASTS.find((f) => f.id === d.feast).when}`;
    const act = d.snow ? up ? ['Move', 'move'] : ['Build', snowy ? 'buy' : ''] : n > up ? ['Place', 'place'] : buy ? [n ? 'Get 1 more' : 'Unlock', afford(list) ? 'buy' : ''] : d.inside ? ['Owned', ''] : prize2 && !n ? ['Locked', ''] : ['Move', 'move'];
    return `<div class="ware${locked ? ' lock' : ''}"><img src="./img/deco/${d.id}.png" alt=""><b>${d.name}${d.max > 1 && n ? ` <em>${n}/${d.max}</em>` : ''}</b><span>${d.note || `+${d.pts} cozy`}${inSeason(d) ? ' <em class="season">In season: half price</em>' : ''}</span><span>${price}</span><button data-act="${act[1]}" data-id="${d.id}"${act[1] ? '' : ' disabled'} class="${['buy', 'place'].includes(act[1]) ? 'can' : ''}" aria-label="${act[0]} ${d.name}">${act[0]}</button></div>`;
  }).join('')}</div>`).join('') + `<h3>Colours</h3><div class="dyes">${Object.entries(STYLES).map(([p, s]) => `<span>${s.name}</span><div>${s.list.map(([name, c], i) => { const has = !i || owned(`${p}:${i}`); return `<button data-part="${p}" data-n="${i}" style="background:${c}" aria-pressed="${(me.look[p] || 0) === i}" class="${has ? '' : 'locked'}" title="${name}${has ? '' : `, ${s.cost} coins`}" aria-label="${s.name}: ${name}${has ? '' : `, ${s.cost} coins`}">${p === 'art' ? name : ''}</button>`; }).join('')}<small>${s.cost} coins each</small></div>`).join('')}</div>`;
}
$('wares').onclick = (e) => {
  const b = e.target.closest('button'); if (!b) return; const { id, act, part, pin } = b.dataset;
  if (pin) { me.pin = me.pin === pin ? '' : pin; tally(); save(); wares(); return; }
  if (part) { const n = +b.dataset.n, key = `${part}:${n}`; if (n && !owned(key)) { if (me.coins < STYLES[part].cost) { popup('Not enough coins'); hear('tired'); return; } me.coins -= STYLES[part].cost; me.own[key] = 1; hear('coins', null, 20); tally(); } me.look[part] = n; decor().style(part, n); hear('dress'); keep(); wares(); return; }
  const d = defOf(id); if (!act) return; if (act === 'move') { arrange(id, standing(id).at(-1)); return; }
  if (act === 'buy') { if (d.snow) { arrange(id); return; } const list = costOf(d); if (!afford(list)) return; for (const [k, n] of list) me[k] -= n; me.own[id] = owned(id) + 1; if (me.pin === id) me.pin = ''; hear('better'); popup(`${d.name} unlocked!`); tally(); save(); }
  if (d.inside) { furnish(); hear('better'); keep(); popup(`${d.name} is in the house`); wares(); return; } arrange(id);
};
function furnish() { if (owned('tank') && !standing('tank').length) decor().add('tank', HOUSE.x - HOUSE.w / 2 + .36, HOUSE.z + .32, 0); }
const decorate = (on, k = 'deco') => { $('decor').hidden = !on; $('garden').setAttribute('aria-expanded', on); if (on) { armory(false); book(false); sack(false); aisle(k); wares(); shelf(); $('garden').classList.remove('can'); } }; aisle('deco');
$('garden').onclick = () => decorate($('decor').hidden); $('enddecor').onclick = () => { decorate(false); $('garden').focus(); }; $('gear').addEventListener('click', () => decorate(false));
// ---- the equipment: a window of its own. The weapon on the left, the five pieces of armour beside it
let part = 'weapon'; const inPlace = (p) => [p, JEWELS[p] ? gemOn(p) : me.gear[p]], PLACE = { ...SLOT, ...GEMNAME }, SHINE = { amulet: '#e2303a', necklace: '#3f8ff0', pendant: '#2fc060' }, TINT = { demon: '#d8485a', dragon: '#ff9a3c', divine: '#ffe08a', chain: '#a8c4dc', obsidian: '#4fc074', crimson: '#f0606a', arcane: '#6f9cff', leather: '#c98a5e', ornate: '#e2b04a', holy: '#ece2ca', plate: '#c3c6c8', ring: '#e2555a', studded: '#b8704a', hard: '#4a9dc4', royal: '#ffd45e', wayfarer: '#cdb78f', linen: '#a3a7a9' }, TIERS = ['#a99aa0', '#8fc7b0', '#8f9cff', '#ffc84a'];
const lvOf = (k, id) => k === 'weapon' ? wl(id) : al(k, id), topOf = (k) => k === 'weapon' ? WTOP : ATOP, tint = (k, id) => k === 'weapon' ? TIERS[Math.min(3, Math.max(0, weapon(id).tier - 1))] : SHINE[id] || TINT[id];
function doll() {
  if ($('doll').hidden) return; const can = (k, id) => id && !JEWELS[k] && lvOf(k, id) < topOf(k) && canPay(costFor(k, id));
  const cell = (p) => { const [k, id] = inPlace(p); return `<button class="wear${id ? '' : ' none'}${can(k, id) ? ' can' : ''}" data-part="${p}" data-key="${p}" style="grid-area:${p}${id ? `;--c:${tint(k, id)}` : ''}" aria-expanded="${part === p}" aria-label="${PLACE[p]}: ${id ? `${titleOf(k, id)}${JEWELS[k] ? '' : `, level ${lvOf(k, id)}`}` : 'empty'}" title="${id ? titleOf(k, id) : 'Empty'}">${id ? face2(k, id) : ''}<small>${PLACE[p]}</small>${id && !JEWELS[k] ? `<em>${lvOf(k, id)}</em>` : ''}</button>`; };
  const [k, id] = inPlace(part), w = k === 'weapon' && weapon(id), l = id && lvOf(k, id), top = id && l >= topOf(k), to = (f) => top ? f(l) : `${f(l)} \u2192 <em class="up">${f(l + 1)}</em>`, list = (k === 'weapon' ? WEAPONS.map((q) => q.id) : JEWELS[k] ? Object.keys(JEWELS[k]) : ORDER).filter((q) => has(k, q));
  const about = !id ? `<div><b>${PLACE[part]}</b><p>${list.length ? 'Nothing here. Choose something:' : 'Nothing here yet. Tap Craft to make some.'}</p></div><span></span>` : JEWELS[k] ? `<div><b>${titleOf(k, id)}</b><p>Worn on the chest. Only for looks, goes with any set</p></div><span></span>` : `<div><b>${titleOf(k, id)}</b><i>Lv ${l}</i><p>${w ? `Attack ${to((n) => hitOf(w, n))}, ${perkText(w)}` : `HP ${to((n) => '+' + hpOf(k, id, n))}${GIFT[id] ? `, ${nameOf(id)} set: ${giftText(id)}` : ''}`}</p>${top ? '' : costText(costFor(k, id))}</div><button data-better="1" data-key="better"${can(k, id) ? ' class="can"' : ' disabled'}>${top ? 'Max' : 'Upgrade'}</button>`;
  const html = `<div id="fits" role="group" aria-label="Your two sets">${[0, 1].map((i) => `<button data-fit="${i}" data-key="fit${i}" aria-pressed="${me.fit === i}" title="Each set remembers its own armour and weapons">Set ${i + 1}</button>`).join('')}</div><div id="vital"><span><svg viewBox="0 0 20 18"><path d="M10 16.500 2.500 9C-.5 5 4 0 10 5.500 16 0 20.500 5 17.500 9Z" fill="#ef5350" stroke="#5a1a26" stroke-width="1.500"/></svg>HP ${hp()} / ${maxHp()}</span><div class="bar2"><div style="transform:scaleX(${me.life})"></div></div><span title="Attack of your two strongest weapons, plus half the HP of your armour. Opens deeper floors">Power ${power4()}</span></div>`
    + `<div id="paper">${['weapon', 'head', 'chest', 'waist', 'hand', 'neck', 'foot'].map(cell).join('')}<button class="more" data-smith="1" data-key="smith" title="Make armour">${$('gear').querySelector('svg').outerHTML}Craft</button></div><div id="about">${about}${k === 'weapon' ? `<div id="bring" role="group" aria-label="Weapons in the dungeon"><span>In the dungeon</span><button data-bring="auto" data-key="auto" aria-pressed="${picks()}" title="He takes the two weapons that suit each floor">Best for the floor</button><button data-bring="own" data-key="own" aria-pressed="${!picks() && armsOf()[0] === rig()}" title="He fights with the weapon that you choose here">My weapon</button></div>` : ''}<div id="choice">${list.map((q) => `<button class="fit" data-take="${q}" data-key="take${q}" aria-pressed="${q === id}" aria-label="${titleOf(k, q)}" title="${titleOf(k, q)}${JEWELS[k] ? '' : `, Lv ${lvOf(k, q)}`}">${face2(k, q)}</button>`).join('')}${id ? '<button data-take="" data-key="off">Take off</button>' : ''}${k === 'weapon' ? '' : '<button data-craft="1" data-key="craft">Craft</button>'}</div></div>`
    + `<div id="belt"><button data-sip="1" data-key="sip"${me.potions && me.life < 1 ? '' : ' disabled'} title="Drink: heals half your HP">${FLASK}Potion<em>${me.potions}</em></button>${['fish', 'eggs', 'veg'].map((q) => `<button data-eat="${q}" data-key="eat${q}"${me.meals[q] ? '' : ' disabled'} title="Eat: +${DISHES[q].energy} stamina">${PLATE[q]}${DISHES[q].name}<em>${me.meals[q]}</em></button>`).join('')}</div><div id="gifts">${setLine()}</div>`;
  const box = $('dollbody'); if (doll.now === html) return; const key = box.contains(document.activeElement) && document.activeElement.dataset.key; doll.now = html; box.innerHTML = html; if (key) box.querySelector(`[data-key="${key}"]`)?.focus({ preventScroll: true });
}
function outfit(on) { if (on) { descent(false); sack(false); book(false); decorate(false); $('pan').hidden = true; if (!$('volume').hidden) $('sound').click(); if (!$('heaven').hidden) $('skies').click(); } armory(false); $('doll').hidden = !on; $('outfit').setAttribute('aria-expanded', on); if (on) { doll(); hear('page'); } }
$('outfit').onclick = () => outfit($('doll').hidden); $('enddoll').onclick = () => { outfit(false); $('outfit').focus(); };
function refit(i) { // over to the other set. The first time it starts as a copy of this one
  if (i === me.fit) return; me.fits[me.fit] = { gear: { ...me.gear }, arms: armsOf() }; me.fit = i; const f = me.fits[i]; if (f) { me.deep.arms = [...f.arms]; wear(Object.fromEntries([...SLOTS, ...GEMS, 'weapon'].map((k) => [k, f.gear[k] && has(k, f.gear[k]) ? f.gear[k] : '']))); gift ? burst() : hear('dress'); } else hear('click'); tally(); save();
}
const carryOwn = () => { const id = rig(); me.deep.arms = [id, [...pairFor(planAt()), 'shortsword', 'club'].find((q) => q !== id)]; }; // his own weapon goes first, and the best other one comes along
function don(k, id) { const mine = !picks() && armsOf()[0] === rig(); wear({ [k]: id }); if (k === 'weapon' && mine) carryOwn(); gift && id && k !== 'weapon' ? burst() : hear('dress'); tally(); save(); } // puts on one thing, or takes it off
$('dollbody').onclick = (e) => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset, [k, id] = inPlace(part);
  if (d.fit) refit(+d.fit); else if (d.smith) $('toCraft').click(); else if (d.bring) { me.deep.pick = d.bring === 'auto'; if (picks()) autoPick(); else carryOwn(); hear('click'); doll(); save(); } else if (d.part) { part = d.part; hear('click'); doll(); } else if (d.sip) sip(); else if (d.eat) eat(d.eat); else if (d.better) k === 'weapon' ? temper(id, false) : harden(k, id); else if (d.craft) { chosen = [k, JEWELS[k] ? Object.keys(JEWELS[k]).find((q) => !has(k, q)) || id : id || ORDER.find((q) => partsOf(q).includes(k) && !has(k, q) && !locked(k, q)) || 'obsidian']; armory(true); hear('click'); }
  else if (d.take !== undefined) don(part, d.take);
};
// ---- the fitting room: he puts on whatever is tapped, also what he does not have yet. It is only for looking
let rack = 'set', before = null; const STAND = [-1.55, 1.05], YAW0 = FRONT; // in front of the door, where nothing hides him
const clearing = () => { for (let i = 0; i < 60; i++) { const q = Math.sqrt(i) * .15, x = STAND[0] + Math.cos(i * 2.4) * q, z = STAND[1] + Math.sin(i * 2.4) * q; if (map.free(x, z)) return [x, z]; } return [me.x, me.z]; };
const fullOf = (g) => GIFT[g.head] && SLOTS.every((k) => g[k] === g.head) ? g.head : '';
function fitting(on, start = null) {
  if (!on) { if ($('fitting').hidden) return; $('fitting').hidden = true; document.body.classList.remove('trying'); trying = null; view.tZoom = before.zoom; me.hold = 0; if (before.at) { if (!me.job && !me.path.length && Math.hypot(me.x - before.to[0], me.z - before.to[1]) < .1) [me.x, me.z] = before.at; view.tYaw = before.yaw; view.tPitch = before.pitch; } dressUp(); return; }
  outfit(false); sack(false); book(false); decorate(false); descent(false); const small = innerWidth <= 640; before = { zoom: view.tZoom, a: YAW0, yaw: view.tYaw, pitch: view.tPitch, at: null }; view.tZoom = small ? 3 : 3.4; endJob(); me.path = []; me.perch = 0; me.face = null; document.body.classList.add('trying');
  if (!world.stage) { before.at = [me.x, me.z]; [me.x, me.z] = clearing(); me.a = YAW0; before.to = [me.x, me.z]; view.tYaw = YAW0; view.tPitch = .42; } else before.a = view.tYaw; mark.visible = false; trying = { ...me.gear, ...start }; rack = start && Object.keys(start).length < 5 ? 'mix' : 'set'; $('fitting').hidden = false; dressUp(); hang(); hear('page');
}
function pose4() { // he stands still and shows himself. Nobody there for three minutes: he goes back to work
  me.hold = 1; if (!me.job && !me.path.length) me.a = turn(me.a, before.a, .12); if (Date.now() - touched > 18e4) fitting(false);
}
function hang() {
  const g = trying, all = fullOf(g), b = (k, id, name, on, own) => `<button class="fit${own ? ' own' : ''}" data-k="${k}" data-id="${id}" aria-pressed="${on}" aria-label="${name}" title="${name}">${face2(k, id)}</button>`;
  document.querySelectorAll('[data-rack]').forEach((q) => q.setAttribute('aria-pressed', q.dataset.rack === rack));
  $('rail').innerHTML = rack === 'set' ? `<div class="hang">${WHOLE.map((id) => `<button class="${lacking(id).length ? '' : 'own'}" data-k="set" data-id="${id}" aria-pressed="${all === id}">${face2('set', id)}${nameOf(id)}</button>`).join('')}</div>`
    : rack === 'mix' ? SLOTS.map((k) => `<div class="row" role="group" aria-label="${SLOT[k]}"><span>${SLOT[k]}</span>${ORDER.filter((id) => partsOf(id).includes(k)).map((id) => b(k, id, titleOf(k, id), g[k] === id, has(k, id))).join('')}</div>`).join('') + GEMS.map((k) => `<div class="row" role="group" aria-label="${GEMNAME[k]}"><span>${GEMNAME[k]}</span>${Object.keys(JEWELS[k]).map((id) => b(k, id, titleOf(k, id), gemOn(k, g) === id, has(k, id))).join('')}</div>`).join('') : `<div class="arms">${WEAPONS.map((w) => b('weapon', w.id, w.name, g.weapon === w.id, false)).join('')}</div>`;
  const miss = [...SLOTS, ...GEMS].filter((k) => g[k] && !has(k, g[k])), shut = miss.filter((k) => locked(k, g[k])), worn = [...SLOTS, ...GEMS].filter((k) => g[k]), same = [...SLOTS, 'weapon'].every((k) => (g[k] || '') === (me.gear[k] || '')) && GEMS.every((k) => gemOn(k, g) === gemOn(k));
  $('tag').innerHTML = `<div><b>${same ? 'What you wear now' : all ? `${nameOf(all)} set` : 'Your own mix'}</b>${all ? `<em>${GIFT[all].name}:</em> ${giftText(all)}<br>` : ''}${miss.length ? `${miss.length < worn.length ? `You have ${worn.length - miss.length} of these ${worn.length} pieces.` : 'You do not have this yet.'} ${shut.length ? all ? `${howto(all)}.` : 'Demon and Dragon pieces need a pattern from a special boss.' : 'You can make it under Craft.'}` : same ? 'Tap anything to try it on. Drag beside him to see him from all sides.' : 'All of it is yours.'}</div><button data-act="back"${same ? ' disabled' : ''}>Undo</button><button data-act="${miss.length ? 'get' : 'wear'}"${same ? ' disabled' : ' class="can"'}>${miss.length ? 'Go and get it' : 'Wear it'}</button>`;
}
$('tryon').onclick = () => fitting(true); $('endfitting').onclick = () => { fitting(false); $('outfit').focus(); }; addEventListener('keydown', (e) => { if (e.code === 'Escape' && !$('fitting').hidden) fitting(false); }); document.addEventListener('visibilitychange', () => { if (document.hidden) fitting(false); });
$('fitting').onclick = (e) => {
  const q = e.target.closest('button'), d = q?.dataset; if (!q || !trying) return; const any2 = (l) => l[Math.floor(rand() * l.length)];
  if (q.id === 'lucky') { trying = { ...Object.fromEntries(SLOTS.map((k) => [k, any2(ORDER.filter((id) => partsOf(id).includes(k)))])), ...Object.fromEntries(GEMS.map((k) => [k, any2(Object.keys(JEWELS[k]))])), weapon: any2(WEAPONS).id }; hear('dress'); }
  else if (d.rack) { rack = d.rack; hear('click'); hang(); return; }
  else if (d.act === 'back') { trying = { ...me.gear }; hear('dress'); }
  else if (d.act === 'wear') { const g = { ...trying }; fitting(false); wear(g); burst(); tally(); save(); outfit(true); return; }
  else if (d.act === 'get') { const all = fullOf(trying), k = [...SLOTS, ...GEMS].find((s) => trying[s] && !has(s, trying[s])); chosen = all && lacking(all).length ? ['set', all] : [k, trying[k]]; armory(true); hear('click'); return; }
  else if (d.k) { trying = { ...trying, ...(d.k === 'set' ? fullSet(d.id) : { [d.k]: trying[d.k] === d.id && d.k !== 'weapon' ? '' : d.id }) }; hear('dress'); } else return;
  dressUp(); hang(); // the same button keeps the keyboard focus
  if (d.k) $('rail').querySelector(`[data-k="${d.k}"][data-id="${d.id}"]`)?.focus({ preventScroll: true });
};
// ---- what to upgrade next: every possible step is weighed, how much it helps against what it costs. The best one is taken in thought, then the next one is looked for
const worth = (list) => list.reduce((n, [k, v]) => n + v * (k === 'coins' ? 1 : k === 'eth' ? 12 / perOre() : GOODS[k].coins), 0), asList = (c) => [['eth', c.eth], ['coins', c.coins]];
const HELPS = { walk: [.35, 'Every chore gets done sooner'], rest: [.6, 'Less time resting, more time for chores'], grass: [.1, 'Grass grows back sooner'], fish: [.12, 'Fish come back sooner'], crops: [.12, 'Vegetables grow back sooner'], eggs: [.12, 'Hens lay again sooner'] };
function options() {
  const out = [], add = (key, gain, cost, why) => { if (gain > 0) out.push({ key, cost, why, rate: gain / (worth(cost) + 15) }); }, p = power4(), floor = me.deep.best + 1, less = needAt(floor) - p, heavy = less > 0 ? 1.2 : p < 198 ? .5 : .15, strength = less > 0 ? `Floor ${floor} needs ${less} more power` : 'More power for deeper floors';
  const tried = (o, key, v, f) => { const was = o[key]; o[key] = v; const r = f(); if (was === undefined) delete o[key]; else o[key] = was; return r; }, gainOf = (d) => d / (p + 20) * heavy;
  for (const u of SOLD) if (level(u.id) < TOP) add('up:' + u.id, u.step / power(u.id) * HELPS[u.id][0], price(u), HELPS[u.id][1]);
  if (mineLv() < MINE_TOP) add('mine', (perOre(mineLv() + 1) / perOre() - 1) * .35, asList(mineCost()), 'More Etherite from every crystal');
  if (level('bag') < SACK_TOP) add('sack:bag', .05, price(SACKS.bag), 'Fewer trips home'); if (level('box') < SACK_TOP) add('sack:box', .02, price(SACKS.box), 'More room at home');
  for (const w of WEAPONS) if (wl(w.id) < WTOP) add('arm:' + w.id, gainOf(tried(me.tools, w.id, wl(w.id) + 1, power4) - p) * (!picks() && w.id === rig() ? 3 : 1) + (!picks() && w.id === rig() ? .05 : 0), asList(costFor('weapon', w.id)), strength);
  for (const k of SLOTS) { const id = me.gear[k]; if (id && al(k, id) < ATOP) add(`wear:${k}:${id}`, gainOf((hpOf(k, id, al(k, id) + 1) - hpOf(k, id)) / 2) + (gift && al(k, id) === setLv(id) ? .004 : 0), asList(costFor(k, id)), strength); }
  const whole = WHOLE.some((id) => id !== STARTER && !lacking(id).length), count = (id) => 5 - lacking(id).length, aims = whole ? [] : WHOLE.every((id) => lacking(id).length === 5) ? [STARTER] : WHOLE.filter((id) => lacking(id).length && !lacking(id).some((q) => locked(...q))).sort((a, b) => count(b) - count(a) || (b === 'obsidian') - (a === 'obsidian')).slice(0, 1); // the first full set comes first
  for (const id of [...aims, ...SECRET.filter((q) => !aims.includes(q))]) for (const [k] of lacking(id)) if (!locked(k, id)) add(`make:${k}:${id}`, gainOf(Math.max(0, hpOf(k, id) - (me.gear[k] ? hpOf(k, me.gear[k]) : 0)) / 2) + .06, asList(costFor(k, id)), `Piece ${count(id) + 1} of 5 for the ${nameOf(id)} set`);
  return out.sort((a, b) => b.rate - a.rate);
}
const kindOf = (key) => { const w = key.split(':')[0]; return w === 'arm' ? 'arms' : w === 'wear' || w === 'make' ? 'wear' : 'skill'; };
function advise(n = 5) { // three steps of what the player wants first, then the best of the rest
  const real = { up: me.up, tools: me.tools, made: me.made, gear: me.gear }, list = []; for (const k in real) me[k] = { ...real[k] };
  try { while (list.length < n) { const all = options().filter((q) => !list.some((s) => s.key === q.key)), lead = me.first && list.filter((s) => kindOf(s.key) === me.first).length < 3, o = me.first && all.find((q) => (kindOf(q.key) === me.first) === lead) || all[0]; if (!o) break; list.push(o); const [what, a, b] = o.key.split(':'); if (what === 'up' || what === 'sack') me.up[a] = level(a) + 1; else if (what === 'mine') me.up.ore = mineLv() + 1; else if (what === 'arm') me.tools[a] = wl(a) + 1; else if (what === 'wear') me.tools[`${b}:${a}`] = al(a, b) + 1; else { me.made[keyFor(a, b)] = 1; me.gear[a] = b; } } } finally { Object.assign(me, real); }
  if (level('box') < SACK_TOP && !list.some((s) => s.key === 'sack:box') && list.some((s) => s.cost.some(([k, v]) => k !== 'coins' && v > shelfCap(k) + cap(k) * .8))) list.unshift({ key: 'sack:box', cost: price(SACKS.box), why: 'The next prices need more room at home' }); return list;
}
const SIGN = { walk: '<svg viewBox="0 0 48 44"><path d="M15 5h14v17q9 3 14 9v6H15Z" fill="#b87f54" stroke="#2a1a1c" stroke-width="2.500" stroke-linejoin="round"/><path d="M14 37h30v3H14Z" fill="#5a3a28"/><path d="M15 11h14M3 14h7M1 22h9M4 30h6" stroke="#fff3dc" stroke-width="2.500" stroke-linecap="round"/></svg>', rest: '<svg viewBox="0 0 48 44"><path d="M4 12v27M44 26v13M4 34h40" stroke="#8a5738" stroke-width="4" stroke-linecap="round"/><path d="M5 23h38v10H5Z" fill="#6f9cff" stroke="#2a1a1c" stroke-width="2"/><rect x="6" y="17" width="13" height="8" rx="3" fill="#fff3dc" stroke="#2a1a1c" stroke-width="2"/><path d="M25 5h7l-7 8h7M36 3h5l-5 6h5" fill="none" stroke="#ffd45e" stroke-width="2.500" stroke-linejoin="round" stroke-linecap="round"/></svg>', box: '<svg viewBox="0 0 48 44"><path d="M5 19Q5 7 15 7h18q10 0 10 12Z" fill="#c98a54" stroke="#2a1a1c" stroke-width="2.500"/><path d="M5 19h38v19H5Z" fill="#a8683c" stroke="#2a1a1c" stroke-width="2.500"/><path d="M12 8v30M36 8v30" stroke="#ffc84a" stroke-width="3.500"/><path d="M20 16h8v9h-8Z" fill="#ffc84a" stroke="#2a1a1c" stroke-width="2"/></svg>' };
function about2(key) { // name, level and picture of a step, and how it is bought
  const [what, a, b] = key.split(':'), lv = (n) => `Lv ${n} \u2192 ${n + 1}`; if (what === 'up') { const u = UPS.find((q) => q.id === a); return { name: u.name, lv: lv(level(a)), pic: SIGN[a] || iconOf(a === 'crops' ? 'veg' : a), buy: () => improve(u) }; }
  if (what === 'sack') return { name: SACKS[a].name, lv: lv(level(a) + 1), pic: a === 'box' ? SIGN.box : $('bag').firstElementChild.outerHTML, buy: () => enlarge(SACKS[a]) }; if (what === 'mine') return { name: 'Mine', lv: lv(mineLv() + 1), pic: ICON.eth, buy: deepen };
  if (what === 'arm') return { name: weapon(a).name, lv: lv(wl(a)), pic: face2('weapon', a), buy: () => temper(a, false) }; if (what === 'wear') return { name: titleOf(a, b), lv: lv(al(a, b)), pic: face2(a, b), buy: () => harden(a, b) };
  return { name: titleOf(a, b), lv: 'New', pic: face2(a, b), word: 'Craft', buy: () => craft([[a, b]]) };
}
let growIn = 5; const kept2 = () => me.pin && wish?.id === me.pin ? costOf(wish) : [], left = (k) => me[k] - (kept2().find(([q]) => q === k)?.[1] || 0); // left: what may be spent, without what is being saved for a decoration
function nurture(dt) { // auto-upgrade: one step at a time, at home, in the order of the list. Something further down is only bought when it hardly delays what comes before it
  if (!me.grow || me.tour < 9 || world.stage || below || place || rack2() || (growIn -= dt) > 0) return; growIn = 8; reckon(); const waiting = {};
  for (const s of steps) {
    const cost = s.cost.filter(([, v]) => v > 0); if (cost.every(([k, v]) => left(k) >= v && (!waiting[k] || left(k) - v >= waiting[k] || v <= waiting[k] * .2))) {
      const o = about2(s.key), [what, a, b] = s.key.split(':'), was = me.coins + me.eth * 1e6; what === 'make' ? craft([[a, b]], true) : o.buy(); stale = true; if (me.coins + me.eth * 1e6 === was) continue;
      growIn = 25; diary.ups = [...diary.ups.filter((q) => q.name !== o.name), { name: o.name, lv: what === 'make' ? 'new' : 'Lv ' + o.lv.split(' ').pop() }]; shelf(); return; }
    for (const [k, v] of cost) waiting[k] = Math.max(waiting[k] || 0, v);
  }
}
const rack2 = () => document.body.classList.contains('trying') || document.body.classList.contains('snapping'); // he is posing or trying things on
function growing() { // the switch above the list
  $('growon').setAttribute('aria-pressed', !!me.grow); document.querySelectorAll('[data-first2]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.first2 === me.first)); const s = steps[0], o = s && about2(s.key), gone = s ? s.cost.filter(([k, v]) => left(k) < v).map(([k, v]) => `${num(Math.ceil(v - left(k)))} ${unit(k, 2)}`) : [];
  const t = !s ? 'Everything is upgraded' : !me.grow ? 'He upgrades by himself whenever there is enough' : gone.length ? `Next: ${o.name}. Still needs ${gone.join(', ')}` : `Next: ${o.name}, in a moment`, note = t + (me.grow && kept2().length ? `. Saving for the ${wish.name}` : ''); if ($('grownote').textContent !== note) $('grownote').textContent = note;
}
$('growon').onclick = () => { me.grow = !me.grow; growIn = 3; hear('click'); guide(); growing(); save(); };
$('grow').addEventListener('click', (e) => { const f = e.target.closest('button')?.dataset.first2; if (f === undefined) return; me.first = f; stale = true; growIn = Math.max(growIn, 3); hear('click'); tally(); nextUp(); save(); });
function nextUp() { // the first page under Craft
  reckon(); growing(); const html = steps.map((s, i) => { const o = about2(s.key), can = afford(s.cost); return `<div><em>${i + 1}</em>${o.pic}<div><b>${o.name}</b><i>${o.lv}</i><span>${s.why}</span>${bill(s.cost)}</div><button data-step="${s.key}"${can ? ' class="can"' : ' disabled'} aria-label="${o.word || 'Upgrade'}: ${o.name}">${o.word || 'Upgrade'}</button></div>`; }).join('') || '<p>Everything is upgraded. Enjoy the view!</p>';
  const far = [], bar = (key, name, now, to, text, pic) => far.push(`<div class="far">${pic}<div><b>${name}</b><span>${text}</span><div class="bar2"><div style="transform:scaleX(${Math.min(1, to ? now / to : 1)})"></div></div></div><button data-go="${key}" aria-label="Open: ${name}">Open</button></div>`), face = (d) => `<img src="./img/deco/${d.id}.png" alt="">`;
  if (wish) far.push(`<div class="far">${face(wish)}<div><b>${wish.name}</b><span>${me.pin === wish.id ? 'You are saving for this' : 'The next decoration within reach'}</span>${bill(costOf(wish))}</div><button data-go="garden" aria-label="Open: Shop">Open</button></div>`);
  { const d = nextGift(); if (d) bar('pages', 'Collection', finds(), dueAt(d), `${finds()} of ${dueAt(d)} finds for the ${d.name}`, face(d)); } { const f = Math.ceil((me.deep.best + 1) / BOSS_EVERY) * BOSS_EVERY; bar('dungeon', 'Next boss', me.deep.best % BOSS_EVERY, BOSS_EVERY, `Floor ${f}. Cleared to floor ${me.deep.best}`, $('dungeon').firstElementChild.outerHTML); }
  { const c = cozy(); if (c.next) bar('garden', `Cozy Lv ${c.level + 1}`, c.pts - STEPS[c.level - 1], c.next - STEPS[c.level - 1], `${c.next - c.pts} more points from decorations`, $('garden').firstElementChild.outerHTML); }
  const all = `${html}<h3>Goals</h3>${far.join('')}`; if (nextUp.now !== all) { nextUp.now = all; $('next').innerHTML = all; }
}
$('next').onclick = (e) => { const to = e.target.closest('button')?.dataset.go; if (to) { armory(false); $(to).click(); return; } const key = e.target.closest('button')?.dataset.step; if (key) about2(key).buy(); };
// ---- the menu, and how to play
const more = (on) => { $('more').hidden = !on; $('menu').setAttribute('aria-expanded', on); };
$('menu').onclick = () => { const on = $('more').hidden; if (on) { if (!$('volume').hidden) $('sound').click(); if (!$('heaven').hidden) $('skies').click(); } more(on); };
for (const k of ['how', 'keeper', 'skies', 'sound']) $(k).addEventListener('click', () => more(false)); document.addEventListener('pointerdown', (e) => { if (!e.target.closest?.('#more,#menu')) more(false); }); document.querySelector('footer').addEventListener('click', () => more(false)); addEventListener('keydown', (e) => { if (e.code === 'Escape') { more(false); howto2(false); } });
document.querySelectorAll('#modes [data-mode]').forEach((b) => { if (b.dataset.mode in NEED) b.innerHTML = iconOf(NEED[b.dataset.mode]) + b.textContent; });
function howto2(on) {
  if (!on) { $('howto').hidden = true; return; } const sign2 = (d) => `<svg viewBox="0 0 44 32" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const brief = me.tour === 0; $('howto').innerHTML = `<h2>${brief ? 'Welcome home!' : 'How to play'}</h2><p>${brief ? 'He works, eats and sleeps on his own. Lend a hand whenever you like.' : 'He lives here on his own: he works, eats and sleeps by himself. Leave the game open and enjoy, or lend a hand.'}</p><dl>${[
    [iconOf('grass'), 'Choose his chores', 'The buttons at the top left. Gold means he does it.'],
    [sign2('<circle cx="22" cy="13" r="8"/><circle cx="22" cy="13" r="2" fill="currentColor"/><path d="M22 25v4M11 23l-3 3M33 23l3 3"/>'), 'Tap to send him', 'Tall grass, the pond, vegetables, hens, or any place.'],
    [sign2('<path d="M22 3v26M9 16h26M18 7l4-4 4 4M18 25l4 4 4-4M13 12l-4 4 4 4M31 12l4 4-4 4"/>'), 'Hold to walk', 'Press and hold: he follows. Or use W A S D. Left alone, he goes back to work.'],
    [sign2('<path d="M6 16h32M12 9l-7 7 7 7M32 9l7 7-7 7"/>'), 'Drag to turn the view', 'Scroll or pinch to come closer.'],
    [iconOf('coins'), 'Spend what he gathers', 'Craft always shows what to make or upgrade next.'],
  ].filter((q, i) => !brief || i === 1 || i === 3).map(([i, a, b]) => `<div>${i}<dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl><button>${me.tour === 0 ? 'Let\'s go' : 'Got it'}</button>`; $('howto').hidden = false;
}
$('how').onclick = () => howto2(true); $('howto').onclick = (e) => { if (e.target.closest('button')) howto2(false); };
const LATER = { dungeon: 1, quick: 2, mine: 2, outfit: 3, gear: 2, garden: 2, pages: 3 }; // from which of the first steps on a button is there
function reveal() { for (const k in LATER) { const e = $(k), off = !!world.stage && k !== 'pages' || me.tour < LATER[k]; if (e.hidden && !off && stage > 5 && !world.stage) e.classList.add('fresh'); if (e.hidden !== off) e.hidden = off; } }
// ---- the first steps of a new player, one at a time. Whoever has played before does not see them
const missing = (c, then) => me.eth < c.eth ? 'Mine' : me.coins < c.coins ? 'Sell' : then, getIt = (c, then) => { const m = missing(c, ''); if (m === 'Mine') $('mine').click(); else if (m) { decorate(true, 'sell'); } else { then(); guide(); } }; // what a step still needs, and the way to it
function cutNow() { // sends him to the grass at once
  if (me.stamina < 1) return popup('Too tired'); if (full('grass')) return popup('No room for more grass'); let at = null; for (let i = 0; i < 6 && !at; i++) at = lawn(); if (!at) return popup('The grass is still short'); me.hold = HOLD; mark.visible = false; startJob('mow', { at, left: 6 });
}
const TOUR = [
  { text: 'Gather 20 grass', tip: 'Press Cut grass, or tap tall grass', label: () => 'Cut grass', now: () => [me.grass, 20], go: () => cutNow() },
  { text: 'Win your first fight', tip: 'Monsters wait below. He fights by himself, or take over', label: () => 'Enter', now: () => [me.deep.best, 1], go: () => { me.deep.floor = 1; autoPick(); $('deepgo').click(); } },
  { text: 'Craft your first armour', tip: 'The whole Leather set for 5 Etherite and 10 coins', label: () => missing(sum(lacking(STARTER)), 'Craft'), now: () => [lacking(STARTER).length ? 0 : 1, 1], go: () => { const l = lacking(STARTER); getIt(sum(l), () => craft(l)); } },
  { text: 'Upgrade the mine', tip: 'More Etherite from every crystal, for 6 Etherite and 20 coins', label: () => missing(mineCost(0), 'Upgrade'), now: () => [mineLv(), 1], go: () => getIt(mineCost(0), deepen) } ];
function guide() {
  while (TOUR[me.tour] && TOUR[me.tour].now()[0] >= TOUR[me.tour].now()[1]) { me.tour++; const end = me.tour >= TOUR.length, c = end ? 50 : 10; me.coins += c; popup(end ? `You know your way around! +${c} coins` : `Well done! +${c} coins`, me.x, me.y + 2.2, me.z, true); hear('better'); $('count').textContent = num(me.coins); if (end) me.tour = 9; } reveal();
  const t = TOUR[me.tour], box = $('first'); box.classList.toggle('tour', !!t); if (!t) { asking(box); return; } box.hidden = !!world.stage; const [n, of] = t.now(), html = `<div><b>First steps ${me.tour + 1} of ${TOUR.length}</b><span>${t.text}${of > 1 ? ` (${num(Math.floor(n))}/${of})` : ''}</span><small>${t.tip}</small></div>${t.go ? `<button data-first="go">${t.label ? t.label() : 'Show'}</button>` : '<span></span>'}<button class="skip" data-first="skip" aria-label="Skip the first steps" title="Skip the first steps">\u2715</button>`; if (guide.now !== html) { guide.now = html; box.innerHTML = html; }
}
// ---- once a day Kilativ asks for something small. Who misses a day loses nothing
const ASKS = [['grass', 30, 'His mattress is flat.'], ['fish', 5, 'He promised the cat a treat.'], ['veg', 25, 'It is soup day.'], ['eggs', 6, 'He wants to bake a cake.'], ['grass', 25, 'The hens need a new nest.'], ['veg', 20, 'He says the bunny looks thin.'], ['fish', 4, 'He lost a bet with the ducks.']];
const today = () => { const d = new Date(); return Math.floor((d - d.getTimezoneOffset() * 6e4) / 864e5); }, askNow = () => ASKS[me.ask.day % ASKS.length], askPay = () => ({ coins: 40 + 10 * rank().level, eth: (me.ask.n + 1) % 5 ? 0 : 8 * perOre() });
function asking(box) {
  if (me.grow === null && !world.stage) { box.hidden = false; box.classList.add('tour'); const html = '<div><b>New: Auto-upgrade</b><span>He can upgrade by himself</span><small>Choose what comes first under Craft</small></div><button data-first="grow">Turn on</button><button class="skip" data-first="nogrow" aria-label="No, thank you" title="No, thank you">\u2715</button>'; if (guide.now !== html) { guide.now = html; box.innerHTML = html; } return; }
  if (me.ask.day !== today()) me.ask = { day: today(), n: me.ask.n || 0, done: false }; box.hidden = !!world.stage || me.ask.done; if (box.hidden) return;
  const [k, n, why] = askNow(), p = askPay(), got = Math.min(n, Math.floor(me[k])), html = `<div><b>Kilativ's wish today</b><span>${n} ${unit(k, n)} (${got}/${n})</span><small>${why} Thanks: ${p.coins} coins${p.eth ? ` and ${p.eth} Etherite` : ''}</small></div><button data-first="give"${got < n ? ' disabled' : ''}>Give</button><button class="skip" data-first="no" aria-label="Not today" title="Not today">\u2715</button>`; if (guide.now !== html) { guide.now = html; box.innerHTML = html; }
}
function give() { const [k, n] = askNow(), p = askPay(); if (me.ask.done || me[k] < n) return; me[k] -= n; me.coins += p.coins; if (p.eth) me.eth += p.eth; me.ask.done = true; me.ask.n++; hear('better'); popup(`Thank you! +${p.coins} coins${p.eth ? `, +${p.eth} Etherite` : ''}`, me.x, me.y + 2.2, me.z, true); tally(); guide(); save(); }
$('first').onclick = (e) => { const a = e.target.closest('button')?.dataset.first; if (a === 'grow' || a === 'nogrow') { me.grow = a === 'grow'; growIn = 3; guide(); save(); if (me.grow) { armory(true); chosen = ['next']; forge(); hear('page'); } } else if (a === 'give') give(); else if (a === 'no') { me.ask.done = true; guide(); save(); } else if (a === 'go') TOUR[me.tour]?.go(); else if (a === 'skip') { me.tour = 9; guide(); save(); } };
// ---- welcome back: after ten minutes without a touch it says what has happened, and after a closed game Kilativ has put something aside
const AWAY = 6e5, MOST = 8, HOURLY = { grass: 60, fish: 3, veg: 20, eggs: 3, eth: 5, comb: 1 }, lasting = (ms) => ms < 36e5 ? `${Math.round(ms / 6e4)} min` : `${Math.floor(ms / 36e5)} h ${Math.round(ms % 36e5 / 6e4)} min`; let touched = Date.now();
function greet(title, ms, got, lines) { const list = KINDS.filter((k) => got[k] >= 1); if (!list.length && !lines.length) return; $('welcome').innerHTML = `<h2>Welcome back!</h2><p>${title} (${lasting(ms)})</p>${list.length ? `<ul>${list.map((k) => `<li title="${GOODS[k].name}">${iconOf(k)}+${num(Math.floor(got[k]))}</li>`).join('')}</ul>` : ''}${lines.map((l) => `<p>${l}</p>`).join('')}<button>Thanks!</button>`; $('welcome').hidden = false; }
function touch(now = Date.now()) {
  const ms = now - touched; touched = now; if (ms >= AWAY) { const d = diary, l = []; if (d.sold) l.push(`Sold what was too much: +${num(d.sold)} coins`); if (d.floors) l.push(`Dungeon: ${d.floors} ${d.floors > 1 ? 'floors' : 'floor'}, +${num(d.coins)} coins${me.deep.best > d.best ? `. New record: floor ${me.deep.best}` : ''}`); if (d.ups.length) l.push(`Upgraded: ${d.ups.slice(-4).map((q) => `${q.name} (${q.lv})`).join(', ')}${d.ups.length > 4 ? ` and ${d.ups.length - 4} more` : ''}`); if (d.news.length) l.push(`New: ${d.news.slice(0, 4).join(', ')}${d.news.length > 4 ? ` and ${d.news.length - 4} more` : ''}`); greet('While you were busy', ms, d.got, l); }
  if ($('welcome').hidden) diary = page0(); // as long as the note is open, it goes on being written
}
for (const k of ['pointerdown', 'pointermove', 'keydown', 'wheel']) addEventListener(k, () => touch(), { capture: true, passive: true }); document.addEventListener('visibilitychange', () => { if (!document.hidden) touch(); });
$('welcome').onclick = (e) => { if (e.target.closest('button')) { $('welcome').hidden = true; diary = page0(); } };
function homecoming() { // the game was closed: about a fifth of what an hour of play brings, for eight hours at most
  const ms = kept.me || !Number.isFinite(saved.at) ? 0 : Date.now() - saved.at; if (ms < AWAY) return; const h = Math.min(MOST, ms / 36e5), more = { grass: power('grass'), fish: power('fish'), veg: power('crops'), eggs: power('eggs'), eth: perOre(), comb: 1 }, got = {};
  for (const k of KINDS) { const n = Math.floor(Math.min(space(k), HOURLY[k] * more[k] * h)); if (n < 1) continue; me[k] += n; me.box[k] += n; got[k] = n; } me.stamina = Math.min(100, me.stamina + h * 100); me.life = Math.min(1, me.life + h); greet(`While the game was closed`, ms, got, [`Kilativ kept an eye on things and put this into your storage.${ms > MOST * 36e5 ? ` He does that for ${MOST} hours at most.` : ''}`]);
}
// putting something up: it follows the taps, the ring says whether it can stand there
let place = null; const ring = new THREE.Mesh(new THREE.TorusGeometry(1, .03, 4, 40).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#8fd44e' })); ring.visible = false; actors.add(ring);
function arrange(id, item = null) {
  finish(); decorate(false); const d = decor(), def = defOf(id), at = item || { x: focus.x, z: focus.z, a: 0 }; place = { id, item, a: item ? item.a : def.use && !def.lie && !def.snow ? Math.PI : 0, g: d.make(id), zoom: view.tZoom }; if (item) { if (me.job?.item === item || me.job?.kind === 'cat') endJob(); if (me.bench === item) me.perch = 0; item.g.visible = false; if (item.cat) item.cat.visible = false; }
  d.group.add(place.g); ring.scale.setScalar(d.ringSize(def)); const [x, z] = item ? [at.x, at.z] : roomNear(at.x, at.z, .3, 500, true);
  view.tZoom = 1.3; document.body.classList.add('arranging'); $('placer').hidden = false; $('away').textContent = item ? 'Put away' : 'Cancel'; shift(x, z);
}
function roomNear(x, z, step, tries, seen = false) { // the closest spot that will do, or the spot itself; seen: not behind the house
  const p = place; for (let i = 0; i < tries; i++) { const q = Math.sqrt(i) * step, t = i * 2.4, a = clamp(x + Math.cos(t) * q, -S + .3, S - .3), b = clamp(z + Math.sin(t) * q, -S + .3, S - .3); if (seen && a < HOUSE.x + HOUSE.w / 2 && b < HOUSE.z + HOUSE.d / 2 + .3) continue; if (seen && decor().items.some((o) => Math.hypot(o.x - a, o.z - b) < decor().ringSize(o.def) + decor().ringSize(defOf(p.id)) + .1) && i < tries * .8) continue; if (decor().fits(p.id, a, b, p.a, p.item)) return [a, b]; } return [x, z];
}
function shift(x, z) { const p = place; p.x = clamp(x, -S, S); p.z = clamp(z, -S, S); p.ok = decor().fits(p.id, p.x, p.z, p.a, p.item); const y = map.floorAt(p.x, p.z); p.g.position.set(p.x, y, p.z); p.g.rotation.y = p.a; decor().show(p.id, p.x, p.z, p.a); ring.position.set(p.x, y + .07, p.z); ring.visible = true; ring.material.color.set(p.ok ? '#a8f060' : '#ff5a4a'); $('drop').disabled = !p.ok; $('placing').textContent = p.ok ? `${defOf(p.id).name}: tap to move` : 'No room here'; }
function finish() { const p = place; if (!p) return; place = null; decor().show(null); decor().group.remove(p.g); p.g.traverse((m) => m.geometry?.dispose()); if (p.item) { p.item.g.visible = true; if (p.item.cat) p.item.cat.visible = true; } ring.visible = false; view.tZoom = p.zoom; $('placer').hidden = true; document.body.classList.remove('arranging'); }
$('spin').onclick = () => { place.a = (place.a + Math.PI / 4) % (Math.PI * 2); shift(...roomNear(place.x, place.z, .1, 30)); };
$('drop').onclick = () => { const p = place, d = decor(); if (!p?.ok) return; finish(); let o = p.item; if (o) d.move(o, p.x, p.z, p.a); else o = d.add(p.id, p.x, p.z, p.a, p.id === 'snowman' ? 0 : 1); if (!map.free(me.x, me.z) && !map.indoors(me.x, me.z)) { endJob(); me.path = []; [me.x, me.z] = beside(o.x, o.z, d.ringSize(o.def) + .4); } else if (me.path.length && me.job) head(me.job.at, me.job.face ?? null); hear('land', o); for (let i = 0; i < 14; i++) throwBit(o.x + (rand() - .5) * .7, .15, o.z + (rand() - .5) * .7, i % 2 ? '#ffd45e' : '#c8e06a', 1.2); if (o.id === 'snowman' && o.k < 1) { me.hold = 0; raise(o); } keep(); };
$('away').onclick = () => { const p = place; finish(); if (p.item) { decor().remove(p.item); keep(); } };
addEventListener('keydown', (e) => { if (e.code === 'Escape') { if (place) finish(); else if (!$('decor').hidden) { decorate(false); $('garden').focus(); } } else if (e.code === 'KeyR' && place) $('spin').click(); });
me.own.sakura ||= 1; if (!me.own['moved:sakura']) { me.own['moved:sakura'] = 1; me.put = me.put.filter(([id, x, z]) => id !== 'sakura' || Math.hypot(x + 3.75, z - 1.35) > .3); } // the cherry by the house has moved up onto the hill. Whoever had put it somewhere else keeps it there
if (!me.own['moved:hearth']) { const clear = me.put.every(([id, x, z]) => id === 'fire' || Math.hypot(x + 3.1, z - 1.95) > 1.5), f = me.put.find(([id, x, z]) => id === 'fire' && (Math.hypot(x - 3.75, z + .4) < .3 || Math.hypot(x + 3.75, z - 1.65) < .3)); me.own['moved:hearth'] = 1; if (clear && f) [f[1], f[2], f[3]] = [-3.1, 1.95, Math.PI]; else if (clear && !me.own.fire) me.put.push(['fire', -3.1, 1.95, Math.PI]); me.own.fire ||= 1; } // everyone starts with a campfire in front of the house. It used to be between the pond and the swing; whoever had put it somewhere else keeps it there
for (const [id, x, z, a] of me.put) if (defOf(id) && !defOf(id).inside) decor().add(id, x, z, a); furnish(); for (const p in me.look) if (STYLES[p]?.list[me.look[p]] && me.look[p]) decor().style(p, me.look[p]); decor().level = cosyWas = cozy().level;
const shine2 = [0, 1, 2].map(() => { const l = new THREE.PointLight('#ffb45a', 0, 4.2, 1.6); scene.add(l); return l; }); let streak = 0;
function catNews(e) { // the cat has been up to something
  const c = world.tom, up = (t, gold) => popup(t, c.x, c.y + .9, c.z, gold); hear({ jump: 'step', meow: 'meow', cluck: 'squeak', hiss: 'squeak', munch: 'munch', stole: 'meow', boo: 'spark', cuddle: 'purr', taxi: 'chirp' }[e] || 'land', c);
  if (e === 'cluck') { if (rand() < .4) up('Bawk!'); } else if (e === 'stole') { up('Fish thief!'); talk = 0; say(any(SAY.robbed)); tally(); save(); } else if (e === 'ate') up('Burp.'); else if (e === 'boo') { up('Meow?!'); SURGE.value = 1.2; } else if (e === 'cuddle') { up('Zzz'); me.book['n:pals'] = (me.book['n:pals'] || 0) + 1; save(); } else if (e === 'taxi') { up('Peep!'); me.book['n:taxi'] = (me.book['n:taxi'] || 0) + 1; save(); }
}
function gardenLife(dt) { crewLife(); bunnyLife(dt); guestLife(dt); feastLife(); follow(); while (world.tom?.events.length) { const e = world.tom.events.shift(); catNews(e); } // light from what stands there, guests, the tank
  if (frames % 180 === 7 && stage > 9 && me.tour >= 9 && !below && !falling && !warp && !snap && !document.hidden) judge();
  if (frames % 15 === 0) { world.hive && (world.hive.rate = standing('beebox').length ? 1.5 : 1); const g = decor().glows(); shine2.forEach((l, i) => { const o = g[i]; l.userData.want = o ? o[4] : 0; if (o) { l.position.set(o[0], o[1], o[2]); l.color.set(o[3]); } }); decor().tank(FISH.filter((k) => me.book[k.id]).sort((a, b) => b.worth - a.worth)); }
  for (const l of shine2) l.intensity += ((l.userData.want || 0) * heaven.now.lamp * (1 + Math.sin(time * 8 + l.position.x) * .06) - l.intensity) * (1 - Math.exp(-dt * 5));
  while (decor().seen.length) { const k = decor().seen.shift(); hear(BIRDS.includes(k) ? 'chirp' : 'egg'); found(k); }
  if (streak > 0) { streak -= dt * .7; for (let i = 0; i < 2; i++) throwBit(me.x - 3 + (1 - streak) * 6, me.y + 3.4 - (1 - streak) * 1.2, me.z - 2, i ? '#ffffff' : '#8fe9ff', .3); }
}
setInterval(save, 5000); addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

// rod, line and float. The line and the rod are sticks of length 1, stretched between two points
const stick = (r, c) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r * .6, r, 1, 5).translate(0, .5, 0), new THREE.MeshBasicMaterial({ color: c })); m.visible = false; m.frustumCulled = false; actors.add(m); return m; };
const rod = stick(.02, '#a8703c'), line = stick(.009, '#fff8e8'), bob = new THREE.Mesh(new THREE.SphereGeometry(.055, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff4a3c' })); bob.visible = false; actors.add(bob);
const UP = new THREE.Vector3(0, 1, 0), hand = new THREE.Vector3(), tip = new THREE.Vector3(), end = new THREE.Vector3(), tmp = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), sw = new THREE.Vector3();
const stretch = (m, a, b) => { tmp.copy(b).sub(a); const l = tmp.length() || .001; m.position.copy(a); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(UP, tmp.divideScalar(l)); };

const DOING = { mow: ['Off to cut grass', 'Cutting grass'], fish: ['Off to fish', 'Fishing'], garden: ['Off to the garden', 'Gardening'], bed: ['Off to bed', 'Sleeping'], swing: ['Off to the swing', 'On the swing'], eggs: ['Off to the hens', 'Collecting eggs'], cat: ['Off to see the cat', 'Petting the cat'], fire: ['Off to the campfire', 'By the fire'], tea: ['Off to the tea table', 'Having tea'], hammock: ['Off to the hammock', 'In the hammock'], stars: ['Off to the telescope', 'Watching the stars'], build: ['Off to the snowman', 'Building a snowman'], stroll: ['Taking a stroll', 'Enjoying the view'], cook: ['Off to cook', 'Cooking'], bunny: ['After the bunny', 'Holding Nibbles'], cave: ['Off to the dungeon', 'At the dungeon door'], mine: ['Off to the mine', 'At the mine'], store: ['Off to the storage', 'Putting things away'], dig: ['Off to the mine', 'Mining Etherite'], honey: ['Off to the beehive', 'Collecting honeycombs'], dance: ['Off to dance', 'Dancing with Kilativ'], guest: ['Off to see the guest', 'Playing with the guest'] };
let lastJob = '', lastRest = rand() < .5 ? 'bed' : 'swing', zzz = 0, snore = false, swung = 0;
function endJob() { const j = me.job; if (!j) return; if (j.kind === 'store') { world.home.lid = 0; if (!$('sack').hidden && sackView === 'box') sack(false); } if (j.kind === 'cook') { serve(null); if (j.paid && !j.eaten) { me[j.dish] += DISHES[j.dish].need * j.paid; tally(); } } if (j.fish) world.chores.letGo(j.fish); if (j.held) { const b = world.bunny, [x, z] = [me.x + Math.sin(me.a) * .5, me.z + Math.cos(me.a) * .5]; $('catch').hidden = true; if (map.free(x, z, .1)) b.drop(x, z); else b.drop(me.x, me.z); } if (j.hen && j.hen.air < 0 && me.spell !== j.hen) j.hen.held = false; me.job = null; me.wait = 1.2 + rand() * 2; }
const RESTS = { bed: 1, swing: 1, fire: 1.2, tea: 1.25, hammock: 1.5 }, resting = () => me.job && me.job.kind in RESTS; // how fast stamina comes back there
const wants = (kind) => has2(me.mode, kind), only = () => me.mode in NEED ? me.mode : ''; // only: the one chore that is chosen, if it is just one
function startJob(kind, o) { endJob(); me.job = { kind, t: 0, n: 0, there: false, ...o }; if (o.hen) o.hen.held = true; me.seat = me.perch > 0 ? me.seat : ''; head(o.at, o.face ?? null); if (kind in RESTS) lastRest = kind; else if (!['stroll', 'stars', 'build', 'cat', 'bunny', 'cave', 'mine', 'cook', 'store', 'dance', 'guest'].includes(kind)) lastJob = kind; return true; }
function head(at, face) { go(at[0], at[1], face); me.job.there = false; me.job.t = 0; }
const rest = (kind, idle = false, tap = false) => kind !== 'bed' && kind !== 'swing' && !world.decor.find(kind) ? rest('bed', idle) : world.decor.find(kind) ? startJob(kind, { ...world.decor.spotOf(world.decor.find(kind)), item: world.decor.find(kind), idle, tap }) : startJob(kind, kind === 'bed' ? { at: BED.at, face: -Math.PI / 2, idle } : { at: SWING.at, face: SWING.face, idle }); // idle: only until something has grown back
function lawn(who = me) { // a good patch of tall grass that is not too far away
  let best = null, top = 8; for (let i = 0; i < 26; i++) { const x = (rand() - .5) * 2 * (S - .7), z = (rand() - .5) * 2 * (S - .7); if (map.indoors(x, z) || !map.free(x, z)) continue; const n = world.tallAt(x, z, 1.05), q = n - Math.hypot(x - who.x, z - who.z) * 5; if (n > 30 && q > top) { top = q; best = [x, z]; } }
  return best;
}
const near = (list) => list.slice().sort((a, b) => Math.hypot(a.at[0] - me.x, a.at[1] - me.z) - Math.hypot(b.at[0] - me.x, b.at[1] - me.z));
const beds = () => near(TENDING.map((q, bed) => ({ ...q, bed })).filter((q) => world.chores.ripe(q.bed).length > 1 || world.chores.dry(q.bed).length > 2));
function beside(x, z, d, who = me) { // a place to stand at that distance, on the hero's side
  const a = Math.atan2(who.x - x, who.z - z); for (const o of [0, .5, -.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.1]) { const p = x + Math.sin(a + o) * d, q = z + Math.cos(a + o) * d; if (map.free(p, q)) return [p, q]; } return [x, z];
}
const closest = (list) => list.slice().sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0];
const toEgg = (egg) => ({ egg, hen: null, at: beside(egg.x, egg.z, .42) }), toHen = (hen) => ({ egg: null, hen, zapped: false, at: beside(hen.x, hen.z, 1.05) });
function eggWork() { const e = closest(world.coop.eggs), h = !e && closest(world.coop.ready()); return e ? toEgg(e) : h ? toHen(h) : null; }
function zap(h) { // a tap on a hen
  if (!h || me.job?.zapped || me.spell) return false; if (me.stamina < 1) { popup('Too tired'); return true; } if (me.cast > 0) return true;
  me.hold = HOLD; mark.visible = false; startJob('eggs', { ...toHen(h), once: true }); h.held = true; return true;
}
const PET = { gift: 8, every: 300 }; let petted = -PET.every, visit = 200; // stroking the cat gives a little stamina, but not over and over
const cats = () => [world.coop.cat, ...world.decor.items.filter((o) => o.cat).map((o) => o.cat)], cuddle = (own = false, pet = cats()[Math.floor(rand() * cats().length)]) => { if (pet === world.coop.cat && !world.tom.call()) { if (own) return stroll(); popup('Come down, kitty!'); return true; } const c = pet.position; return startJob('cat', { at: beside(c.x, c.z + .1, .56), once: true, own, pet }); };
// ---- festivals. On the computer where the game is made, ?feast=halloween shows how one looks; that gives nothing and saves nothing
const tryFeast = ['localhost', '127.0.0.1'].includes(location.hostname) && FEASTS.find((f) => f.id === new URLSearchParams(location.search).get('feast')) || null; let feastNow = null; function feast2() { return feastNow; }
function feastLife() {
  const F = MAPS.cottage.world.feast; if (frames % 600 === 1 || !feastLife.on) { if (feastLife.on && me.tour === 9) guide(); feastLife.on = true; feastNow = tryFeast || feastOn(); F.set(feastNow); }
  while (F.bangs.length) { const [x, y, z] = F.bangs.shift(), c = any(['#ffd45e', '#ff6a9a', '#6ab8ff', '#8af05a', '#c08aff']); if (document.hidden || below) continue; for (let i = 0; i < 46; i++) { throwBit(x, y, z, i % 5 ? c : '#ffffff', 0); const a = i * 2.4, u = 1 - i / 23, r = Math.sqrt(Math.max(0, 1 - u * u)), v = 2.2 + rand() * .5; bit[(nextBit - 1) % BITS].v.set(Math.cos(a) * r * v, u * v + 1.2, Math.sin(a) * r * v); } hear('egg'); }
  const f = feastNow; if (!f || frames % 30 || stage < 9 || me.tour < 9 || !$('trip').hidden || below || falling || trying || place || snap || document.hidden || !$('gala').hidden || !$('welcome').hidden || !$('howto').hidden || feastLife.shown === f.id || !tryFeast && me.own[feastKey(f)]) return;
  feastLife.shown = f.id; const d = defOf(f.gift), extra = owned(d.id) >= d.max; $('gala').innerHTML = `<h2>${f.hello}</h2><p>${f.text}</p><div class="prize"><img src="./img/deco/${d.id}.png" alt=""><span>A present for your garden:<b>${extra ? '100 coins' : d.name}</b></span></div><button>${tryFeast ? 'Close (only a preview)' : 'Thank you!'}</button>`; $('gala').hidden = false; hear('rare');
}
const feastKey = (f) => `feast:${f.id}${yearOf(f)}`;
$('gala').onclick = (e) => {
  if (!e.target.closest('button')) return; $('gala').hidden = true; const f = feastNow; if (tryFeast || !f || me.own[feastKey(f)]) return; const d = defOf(f.gift); me.own[feastKey(f)] = 1;
  if (owned(d.id) >= d.max) { me.coins += 100; popup('+100 coins', me.x, me.y + 1.9, me.z, true); } else { me.own[d.id] = 1; popup(`${d.name}! Look in the Shop`, me.x, me.y + 1.9, me.z, true); $('garden').classList.add('can'); if (!$('decor').hidden) wares(); } burst(false); look.userData.cue = 'joy'; tally(); save();
};
// ---- taking pictures: everything on the screen goes away, he stands where he is sent and strikes a pose
let snap = null; const album = makeAlbum($('shot'), { hear, back() { $('snapbar').hidden = !snap; } });
const strike = (by) => { const armed = me.gear.weapon && !['book'].includes(look.userData.hold), l = POSES.filter(([k]) => poseUse[k] !== 'arm' || armed); let i = l.findIndex(([k]) => k === snap.pose); i = (Math.max(0, i) + by + l.length) % l.length; snap.pose = l[i][0]; $('posename').textContent = l[i][1]; };
function photo(on) {
  if (!!snap === !!on) return; if (!on) { view.tZoom = snap.zoom; view.tPitch = snap.pitch; view.tYaw = snap.yaw; snap = null; me.hold = 0; look.userData.snap = null; look.userData.stow = false; $('snapbar').hidden = true; album.close(); document.body.classList.remove('snapping'); return; }
  if (below || place) return; if (world.stage) { more(false); popup('Pictures are taken in the garden', me.x, me.y + 1.9, me.z); return; } more(false); fitting(false); for (const f of [armory, sack, book, decorate, descent]) f(false); endJob(); me.path = []; me.face = null; mark.visible = false; snap = { pose: 'wave', zoom: view.tZoom, pitch: view.tPitch, yaw: view.tYaw, take: false }; if (me.perch) me.perch = 0; view.tZoom = innerWidth <= 640 ? 3 : 3.3; if (!map.indoors(me.x, me.z)) { [me.x, me.z] = clearing(); me.a = view.tYaw = YAW0; view.tPitch = .42; } strike(0); document.body.classList.add('snapping'); $('snapbar').hidden = false; $('shoot').focus();
}
function pose5(dt) { // every frame while the camera is out
  const u = look.userData, use = poseUse[snap.pose]; me.hold = 3; u.snap = snap.pose || 'none'; if (use === 'both') u.stow = true; else if (use === 'arm') u.stow = false; if (me.v < .05 && me.perch === 0 && !me.path.length) me.a = turn(me.a, view.yaw, 1 - Math.exp(-dt * 6));
}
function shutter() { snap.take = false; const p = develop(canvas, hd); hear('click'); if (!still) { const f = document.createElement('i'); f.id = 'flash'; document.body.append(f); f.animate([{ opacity: .85 }, { opacity: 0 }], 350).onfinish = () => f.remove(); } p.then((b) => { if (snap) { $('snapbar').hidden = true; album.show(b); } }); }
$('photo').onclick = () => photo(true); $('endsnap').onclick = () => { photo(false); $('menu').focus(); }; $('shoot').onclick = () => { if (snap) snap.take = true; }; $('poseback').onclick = () => { strike(-1); hear('click'); }; $('posenext').onclick = () => { strike(1); hear('click'); };
addEventListener('keydown', (e) => { if (snap && e.code === 'Escape') { if (!$('shot').hidden) { album.close(); $('snapbar').hidden = false; } else photo(false); } });
// ---- Nibbles
const bun = () => MAPS.cottage.world.bunny; bun().pal = me.pal; bun().hero = me; let hugged = -999;
const chase = () => { const b = bun(); return startJob('bunny', { at: beside(b.x, b.z, .5), tries: 0, since: 0 }); };
function arms() { // what to do with somebody in one's arms
  const p = me.pal, full = p.love >= TRUST, hearts = '\u2665'.repeat(p.love) + '\u2661'.repeat(TRUST - p.love), b = (id, text, on = true, gold = false) => `<button data-do="${id}"${on ? '' : ' disabled'}${gold ? ' class="can"' : ''}>${text}</button>`;
  $('catch').innerHTML = p.tame ? `<span>Nibbles <i>${hearts}</i></span>${b('hug', 'Cuddle')}${b('feed', 'Feed 5 veg', me.veg >= 5)}${b('down', 'Put down')}${b('free', 'Set free')}`
    : `<span>${full ? 'Nibbles trusts you' : 'Caught the thief!'} <i aria-label="${p.love} of ${TRUST} hearts">${hearts}</i></span>${full ? b('adopt', 'Adopt', true, true) : b('hug', 'Cuddle +\u2665') + b('feed', 'Feed 5 veg +\u2665\u2665', me.veg >= 5)}${b('back', `Take veg back +${1 + (p.stole || 0)}`)}${b('down', 'Let go')}`;
  $('catch').hidden = false;
}
$('catch').onclick = (e) => { const d = e.target.closest('button')?.dataset.do; if (d) settleBunny(d); };
function settleBunny(d) {
  const j = me.job, p = me.pal, b = bun(); if (!j?.held || j.done) return; const heart = (n) => { const was = p.love; p.love = Math.min(TRUST, p.love + n); if (p.love > was && p.love === TRUST) popup('Nibbles trusts you now!', me.x, me.y + 1.9, me.z, true); };
  if (d === 'hug' || d === 'feed') {
    if (d === 'feed') { if (me.veg < 5) return; me.veg -= 5; hear('munch', me); if (p.tame) { b.soon(); say('Go dig something up!'); } else heart(2); } else { if (!p.tame) heart(1); hear('squeak', me); if (time - hugged > PET.every) { hugged = time; me.stamina = Math.min(100, me.stamina + PET.gift); popup(`+${PET.gift} stamina`); } }
    if (!p.tame) p.stole = 0; j.done = 2.6; j.love = true;
  } else if (d === 'back') { const n = 1 + (p.stole || 0); p.stole = 0; gain('veg', n); hear('pick', me); j.done = .7; }
  else if (d === 'adopt') { p.tame = true; p.stole = 0; hear('rare'); burst(false); popup('Nibbles moves in!', me.x, me.y + 1.9, me.z, true); j.done = 2.6; j.love = true; }
  else { if (d === 'free') { p.tame = false; p.love = 2; popup('Back to the wild'); } j.done = .2; }
  $('catch').hidden = true; tally(); save();
}
function bunnyWork(j, dt) {
  const b = bun(); if (j.held) {
    if (j.done) { if (j.love && Math.floor(j.done / .6) !== Math.floor((j.done - dt) / .6)) popup('\u2665', me.x + (rand() - .5) * .5, me.y + 1.1, me.z); if ((j.done -= dt) <= 0) { const glad = j.love; endJob(); if (glad) b.cheer(b.pal.tame ? 2 : 0); } return; }
    if (j.t > 25) settleBunny('hug'); return;
  }
  if (!b.out()) { popup('He got away!'); endJob(); return; }
  const d = Math.hypot(b.x - me.x, b.z - me.z); me.a = turn(me.a, Math.atan2(b.x - me.x, b.z - me.z), 1 - Math.exp(-dt * 12));
  if (d > .85) { if (j.t > .25) { if (++j.tries > 14) { popup('He got away!'); endJob(); return; } j.at = beside(b.x, b.z, .5); head(j.at, null); if (!me.path.length) me.path = [j.at]; } return; }
  if (j.t < .25) return; if (b.dodge()) { hear('squeak', b); popup('Missed!', b.x, .9, b.z); talk = 0; say(any(SAY.thief)); j.t = -.5; return; }
  b.hold(); j.held = true; j.t = 0; hear('squeak', me); found(BUNNY); if (!b.pal.tame) { talk = 0; say(any(SAY.bunny)); } arms();
}
// ---- visitors from the dungeon. They all drop by now and then; the skull comes more often than anybody else, and wants to play
const caller = () => MAPS.cottage.world.guest; caller().hero = me; caller().lawn = (who) => lawn(who); const BEST = 5, bond = (id = 'skull') => Math.min(BEST, me.book['play:' + id] || 0), hearts = (id) => '\u2665'.repeat(bond(id)) + '\u2661'.repeat(BEST - bond(id));
let nextCall = 200 + rand() * 120, lastCall = '', firstCall = true; const quip = (g) => g.id === 'skull' && rand() < .6 ? MOTTO : any(bond(g.id) >= 2 && rand() < .5 ? CLOSE[g.id] : GUESTS_SAY[g.id]), cheer2 = (text) => { const g = caller(); popup(text, g.x, g.y + g.tall + .25, g.z); }, call2 = (mood = 'wake') => { const g = caller(), h = heard(g.x, g.z); if (!below && sound.level.on) sound.fx('voice:' + g.id, { p: h.p, v: h.v * .4, x: mood }); };
function invite(id) { // the first one after a start is always the skull
  const others = LORDS.filter((b) => b.id !== 'skull' && b.id !== lastCall && (b.id !== 'owl' || heaven.now.night > .4)); id ||= firstCall || lastCall !== 'skull' && rand() < .6 ? 'skull' : others[Math.floor(rand() * others.length)].id; firstCall = false; lastCall = id; caller().come(id, bond(id));
}
const canGive = (g) => { const [k, n] = LIKES[g.id]; return me[k] >= n; };
function warmer(id) { // one heart more, and what comes with it
  const was = bond(id); me.book['play:' + id] = (me.book['play:' + id] || 0) + 1; const n = bond(id), name = monster(id).name, up = (t) => popup(t, me.x, me.y + 2.5, me.z, true), g = caller(); if (g.id === id) g.love = n; if (n === was) return;
  if (n === 3) { up(id === 'skull' ? 'New friend: he helps in the garden now!' : `New friend: ${name}! Invite from the Collection`); $('pages').classList.add('can'); } else if (n === BEST) { up(`Best friends! ${name} left you a statue`); me.own['fig' + id] = 1; $('garden').classList.add('can'); hear('rare'); }
}
function present() { // the tag above a guest who has been greeted: something he likes
  const g = caller(); if (!g.outside() || !g.met || g.gift) return; if (!canGive(g)) { popup('Not enough yet'); return; } me.hold = HOLD; mark.visible = false; g.wait(); startJob('guest', { at: beside(g.x, g.z, .95), give: true, since: 0, tries: 0 });
}
function handOver(g, j) { const [k, n] = LIKES[g.id]; if (g.gift || me[k] < n) { endJob(); return; } me[k] -= n; g.gift = true; j.gave = 0; j.t = 0; g.stay(3, 'hop'); g.left = Math.max(g.left, 20); look.userData.cue = 'wave'; chirp(THANKS[g.id]); call2(); hear('rare'); popup('\u2665', g.x, g.y + g.tall + .3, g.z, true); warmer(g.id); if (bond(g.id) >= BEST && !full('eth')) cheer2(`+${put('eth', 2)} Etherite`); tally(); save(); }
let inviteAt = 0; const canInvite = () => !caller().on && !below && !world.stage && performance.now() > inviteAt;
$('leaves').addEventListener('click', (e) => { const id = e.target.closest('button')?.dataset.invite; if (!id || !canInvite() || bond(id) < 3) return; inviteAt = performance.now() + 3e5; nextCall = 400 + rand() * 300; invite(id); book(false); popup(`${monster(id).name} is on the way!`, me.x, me.y + 1.9, me.z, true); });
for (const b of LORDS) if (bond(b.id) >= BEST) me.own['fig' + b.id] ||= 1; // friends from before there were statues
const friendly = () => { const g = caller(); if (!g.outside()) return false; if (g.met) { chirp(quip(g)); call2(); return true; } me.hold = HOLD; mark.visible = false; if (g.id !== 'skull') g.wait(); return startJob('guest', { at: beside(g.x, g.z, .95), play: true, since: 0, tries: 0 }); };
function guestLife(dt) {
  const g = caller(), j = me.job; g.look = view.yaw; if (!g.on) { if ((nextCall -= dt) <= 0 && !below && !falling && !document.hidden && !trying && !snap && !place && stage > 5) { nextCall = (bond() >= BEST ? 360 : 480) + rand() * 360; invite(); } }
  while (g.events.length) {
    const e = g.events.shift(), m = monster(g.id), skull = g.id === 'skull';
    if (e === 'up') { call2(); found(ALL.find((k) => k.id === `visit:${g.id}`)); me.deep.met[g.id] = 1; popup(skull ? `${m.name} wants to play!` : `${m.name} drops by!`, me.x, me.y + 2.3, me.z, true); }
    else if (e === 'greet') { chirp(skull ? MOTTO : quip(g)); if (skull) reply = 3.2; const idle = me.auto && me.hold <= 0 && me.perch === 0 && !me.cast && !me.spell && !place && !trying && (!j || !(j.kind in RESTS) && !j.phase && !j.zapped && !j.held && !['cook', 'store', 'cave', 'guest'].includes(j.kind)); if (skull && idle) { startJob('guest', { at: beside(g.x, g.z, .95), play: false, since: 0, tries: 0 }); } else if (!skull && rand() < .6) { talk = 0; say(any(SAY.guest)); } }
    else if (e === 'say') chirp(quip(g)); else if (e === 'cluck') { if (rand() < .5) popup('Bawk!', g.x, .9, g.z); hear('squeak', g); }
    else if (e === 'mow') { const c = world.mow(g.x, g.z, 1, time + 40); if (c.length) { hear('cut', g, c.length); const n = full('grass') ? 0 : put('grass', Math.ceil(c.length / 30)); if (n) cheer2(`+${n} grass`); chirp(skull ? n ? LEET.help : LEET.neat : n ? 'There. A little help.' : 'So tidy!'); tally(); } }
    else if (e === 'bye') chirp(skull ? LEET.bye : 'Back to work. Bye!'); else if (e === 'gone') { if (j?.kind === 'guest') endJob(); }
  }
  if (j?.kind === 'guest' && !j.step && me.path.length && (j.since += dt) > .5) { j.since = 0; if (!g.outside()) { endJob(); me.path = []; } else if (Math.hypot(g.x - j.at[0], g.z - j.at[1]) > 1.3) { j.at = beside(g.x, g.z, .95); head(j.at, null); } }
  if (reply > 0 && (reply -= dt) <= 0 && g.on) { talk = 0; say(any(SAY.reply)); } bubble2(g, dt); guestTag(g);
}
let reply = 0, chirping = 0; function chirp(text) { if (document.hidden || below) return; chirping = 2.4 + text.length * .06; $('chirp').textContent = caller().id === 'skull' ? leet(text) : text; } // what a guest says stays long enough to be read
function bubble2(g, dt) {
  const e = $('chirp'); chirping -= dt; const p = chirping > 0 && g.on && !below && !trying && !place && !world.stage ? spot.set(g.x, g.y + g.tall + .3, g.z).project(camera) : null, show = p && Math.abs(p.x) < 1 && Math.abs(p.y) < 1; if (e.hidden === !!show) e.hidden = !show; if (!show) return;
  const w = e.offsetWidth / 2 + 6, tag = $('guest').hidden ? 0 : $('guest').offsetHeight + 6; e.style.transform = `translate(${Math.round(clamp((p.x + 1) / 2 * innerWidth, w, innerWidth - w) - w + 6)}px,${Math.round(Math.max(6, (1 - p.y) / 2 * innerHeight - tag - e.offsetHeight))}px)`;
}
function guestTag(g) { // the name above his head; a tap on it is a tap on him
  const e = $('guest'), p = g.on && g.outside() && !below && !trying && !place && !world.stage && !(g.met && g.gift && g.id !== 'skull') ? spot.set(g.x, g.y + g.tall + .3, g.z).project(camera) : null, show = p && Math.abs(p.x) < .97 && Math.abs(p.y) < .95; if (e.hidden === !!show) e.hidden = !show; if (!show) return;
  const skull = g.id === 'skull', [gk, gn] = LIKES[g.id], html = `<b>${monster(g.id).name}</b><i aria-label="${bond(g.id)} of ${BEST} hearts">${hearts(g.id)}</i>${g.met ? g.gift ? '' : canGive(g) ? `<em>Give ${gn} ${unit(gk, gn)}</em>` : `<small>Likes ${gn} ${unit(gk, gn)}</small>` : `<em>${skull ? g.tags ? `Catch! ${g.tags} of 3` : 'Play tag' : 'Say hi'}</em>`}`; if (guestTag.now !== html) { guestTag.now = html; e.innerHTML = html; }
  const w = e.offsetWidth / 2 + 6, x = clamp((p.x + 1) / 2 * innerWidth, w, innerWidth - w) - w + 6, y = (1 - p.y) / 2 * innerHeight - e.offsetHeight, box = $('info').getBoundingClientRect(), side = $('side').getBoundingClientRect(); e.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
  e.style.visibility = y < box.bottom && x < box.right || y < side.bottom && x + 2 * w > side.left || y < 0 ? 'hidden' : ''; // never on top of the panels
}
$('guest').onclick = () => { if (caller().met && !caller().gift) present(); else friendly(); };
function guestWork(j, dt) {
  const g = caller(); if (j.gave !== undefined) { j.gave += dt; me.a = turn(me.a, Math.atan2(g.x - me.x, g.z - me.z), 1 - Math.exp(-dt * 8)); if (j.gave > 3) endJob(); return; } if (j.step) { // the two of them dance
    j.beat += dt; me.a = turn(me.a, view.yaw, 1 - Math.exp(-dt * 6)); if (Math.floor(j.beat / .7) !== Math.floor((j.beat - dt) / .7)) popup('\u266a', (me.x + g.x) / 2 + (rand() - .5), me.y + 1.5, (me.z + g.z) / 2); if (j.beat > j.long) { if (j.play) thanks(g); endJob(); } return;
  }
  if (!g.outside()) { endJob(); return; } const d = Math.hypot(g.x - me.x, g.z - me.z); me.a = turn(me.a, Math.atan2(g.x - me.x, g.z - me.z), 1 - Math.exp(-dt * 12));
  if (d > 1.35) { if (j.t > .25) { if (++j.tries > 16) { endJob(); return; } j.at = beside(g.x, g.z, .95); head(j.at, null); if (!me.path.length) me.path = [j.at]; } return; }
  if (j.t < .2 || g.running()) return; if (j.give) { handOver(g, j); return; } if (j.play && g.id === 'skull' && g.tags < 2) { g.dodge(); call2('attack'); hear('squeak', g); chirp(g.tags === 1 ? LEET.slow : LEET.more); j.t = -.3; j.tries = 0; return; }
  if (j.play && g.id === 'skull') { g.tags = 3; chirp(LEET.got); call2('hurt'); burst(false); }
  j.long = j.play ? 5 : 8; g.stay(j.long + .4, g.id !== 'skull' && bond(g.id) >= 2 && rand() < .6 ? any(['spin', 'hop']) : 'dance'); g.left = Math.max(g.left, 20); j.step = 'shuffle'; j.beat = 0; j.t = 0;
}
function thanks(g) { // once in a visit
  if (g.met) return; g.met = true; const skull = g.id === 'skull'; let coins = 10 + Math.floor(rand() * 8), eth = 0;
  warmer(g.id); const n = bond(g.id); if (skull) { coins = 10 + 5 * n; eth = full('eth') ? 0 : put('eth', 1 + n); } else coins += 2 * n;
  put('coins', coins); hear(skull ? 'rare' : 'coins', null, 8); if (skull) chirp(LEET.gift); cheer2(`\u2665 +${coins} coins${eth ? `, +${eth} Etherite` : ''}`); tally(); save();
}
function bunnyLife(dt) { // what he has been up to, and running after him while he moves
  const b = bun(), j = me.job; if (j?.kind === 'bunny' && !j.held && me.path.length && (j.since += dt) > .6) { j.since = 0; if (b.out() && Math.hypot(b.x - j.at[0], b.z - j.at[1]) > .8) { j.at = beside(b.x, b.z, .5); head(j.at, null); } else if (!b.out()) { popup('He got away!'); endJob(); me.path = []; } }
  while (b.events.length) {
    const e = b.events.shift(); if (e.munch) { hear('munch', e.munch); for (let i = 0; i < 2; i++) throwBit(e.munch.x, e.munch.y + .2, e.munch.z, '#6bad48', .8); }
    else if (e.ate) { popup('Munch!', e.ate.x, .9, e.ate.z); for (let i = 0; i < 6; i++) throwBit(e.ate.x, e.ate.y + .15, e.ate.z, i % 2 ? VEG[e.ate.bed].color : '#6bad48', 1.2); }
    else if (e.dug) { const k = rand(), [kind, n] = k < .6 && !full('veg') ? ['veg', 2 + Math.floor(rand() * 3)] : ['coins', k < .92 ? 6 + Math.floor(rand() * 9) : 30]; put(kind, n); popup(`Nibbles found ${n} ${unit(kind, n)}!`, e.dug[0], .9, e.dug[1], n === 30); hear('egg', b); tally(); save(); }
    else if (e === 'in' && !b.pal.tame) { hear('squeak', b); popup('Nibbles is out!', b.x, .9, b.z); if (me.auto && me.hold <= 0 && wants('garden') && me.perch === 0 && !me.cast && !j?.phase && !j?.zapped && me.stamina > 5 && rand() < .55) { talk = 0; say(any(SAY.thief)); chase(); } }
  }
  if (j?.held) { const k = clamp(j.t / .35), y = me.y + .5 + Math.sin(time * 2) * .012; b.x = lerp(b.x, me.x + Math.sin(me.a) * .3, k); b.z = lerp(b.z, me.z + Math.cos(me.a) * .3, k); b.g.position.set(b.x, lerp(b.g.position.y, y, k), b.z); b.a = me.a + Math.PI * .5; b.g.rotation.set(0, b.a, Math.sin(time * 3) * .04); }
}
// ---- Kilativ the dwarf works for whoever feeds him
const boss = MAPS.cottage.world.dwarf; boss.pal = me.crew; const SHIFT = 7200, MEAL = 600, WAGE = 5; // seconds he can eat ahead, and that one meal lasts; vegetables for one meal
const YES = ['Proof of Snack accepted!', 'Gas fee paid. In carrots.', 'Merge complete: me and lunch.', 'I shall work. Decentrally.', 'Greens for the green one.', 'Finally, a stable meal.'], WHEN = ['I dig, therefore I eat.', 'No fish. No eggs. Only veg.', 'Wen lunch?', 'Shipping soon. Two weeks.', 'This rock is very scalable.', 'Layer 2 is under Layer 1.'], seesMine = () => (boss.up || dir.z < -.2) && !world.stage; // whether he can be seen
let asked2 = false; const QUIPS = { push: ['Hold on tight!', 'Need a pump?', 'Allow me!', 'Next stop: the moon!'], shove: ['TO THE MOON!', 'Maximum leverage!', 'Full send!'], oops: ['Oops.', 'That was the top.', 'Uh-oh...'], sorry: ['Still alive?', 'Slippage. Sorry!', 'You dropped a bit.', 'Nice landing. 2 out of 10.'], warm: ['Room for one more?', 'Proof of campfire.', 'Warm toes, cold wallet.', 'Anyone got marshmallows?'], nap: ['Going into cold storage.', 'AFK. Five minutes. Or fifty.', 'Do not disturb the Count.', 'Sleep mode: on.'], rise: ['gm!', 'Did I miss lunch?', 'Back on chain.', 'Best nap in this block.'], boo: ['Boo!', 'gm!', 'Meow.', 'Found you!'], bat: ['I am the night!', 'Count Kilativ!', 'Wheeee!'], dance: ['Consensus reached: dance!', 'Wings out, knees wide!', 'I learned this on stage.', 'Straight from the street.', 'Nobody is watching. Right?'] }, bossSays = (l) => { if (seesMine()) popup(any(l), boss.pos.x, boss.pos.y + 1.4, boss.pos.z); };
const joinDance = () => { if (map !== MAPS.cottage || !boss.dancing) return false; const near = Math.hypot(boss.x - me.x, boss.z - me.z), at = !boss.up ? near < 2.4 ? [me.x, me.z] : WAYS.mine.at : near < 1.15 && near > .6 && boss.seen(me.x, me.z) ? [me.x, me.z] : boss.stand(boss.x, boss.z, .9) || beside(boss.x, boss.z, .9); return startJob('dance', { at }); };
let asked = false, partner = false; function party() { $('pan').hidden = true; if (map.indoors(me.x, me.z)) { popup('Step outside to dance'); return; } endJob(); me.path = []; mark.visible = false; me.hold = 25; partner = true; asked = false; boss.invite(!boss.up && cottage.wayAt(me.x, me.z) === 'mine' ? 'here' : ''); }
const HELP = { mow: ['Grass', 'Cutting grass'], fish: ['Fish', 'Fishing'], garden: ['Veg', 'Gardening'], eggs: ['Eggs', 'Collecting eggs'], dig: ['Mine', 'Mining'] }, helps = (k) => has2(me.crew.jobs, k);
const meals = () => Math.min(Math.floor((SHIFT - me.crew.food) / MEAL + .5), Math.floor(me.veg / WAGE)); // how many he can be given
const near2 = {}, bystander = () => { let d = 2.8, a = null; const g = world.guest, u = look.userData; u.near = null; for (const [k, o] of [['dwarf', boss.up && boss], ['cat', world.tom?.shown && !world.tom.high && world.tom], ['guest', g?.on && g], ...(world.coop?.hens || []).map((o) => ['hen', o])]) { if (!o) continue; const x = o.x - me.x, z = o.z - me.z, l = Math.hypot(x, z); if (l < d && l > .3) { let q = Math.atan2(x, z) - me.a; q -= Math.round(q / Math.PI / 2) * Math.PI * 2; if (Math.abs(q) < 1.9) { d = l; a = q; near2.k = k; near2.d = l; near2.a = q; u.near = near2; } } } u.inside = map.indoors(me.x, me.z); u.sky = u.inside ? '' : heaven.rain > .3 ? 'rain' : heaven.snow > .3 ? 'cold' : ''; u.tell = told; return a; }; // the angle to whoever is nearest, so that he can look at them
function told(n) { if (map.indoors(me.x, me.z) && n !== 'achoo') return; const up = (s) => popup(s, me.x, me.y + 1.9, me.z); if (n === 'call') { up('Psst psst!'); hear('squeak', me); world.tom?.hail(); } else if (n === 'greet' && look.userData.near?.k === 'dwarf') { up('gm!'); if (!boss.task && !boss.dancing) boss.hail(); } else if (n === 'cluck') up('Bok bok!'); else if (n === 'shine') { up('Shiny!'); hear('spark', me); for (let i = 0; i < 7; i++) throwBit(me.x + Math.sin(me.a) * .4, me.y + 1.25, me.z + Math.cos(me.a) * .4, i % 2 ? '#ffe9a0' : '#ffffff', .9); } else if (n === 'caught') hear('clink', me); else if (n === 'oof') { up('Oof!'); hear('thud', me); for (let i = 0; i < 16; i++) throwBit(me.x + Math.sin(me.a) * .5 + Math.cos(i * .8) * .4, me.y + .1, me.z + Math.cos(me.a) * .5 + Math.sin(i * .8) * .4, i % 3 ? '#c9b58c' : map.bits[0], 1); } else if (n === 'fine') up(['I meant to do that', 'Nobody saw that', 'gm, ground', 'I am fine!'][Math.floor(rand() * 4)]); else if (n === 'achoo') up('Achoo!'); else if (n === 'nod') up('Zzz...'); else if (n === 'awake') { up('I am awake!'); hear('squeak', me); } else if (n === 'haha') up('Hahaha!'); else if (n === 'flame') { up('Hot! Hot! Hot!'); hear('spark', me); } else if (n === 'burnt') up(['Well done. Very.', 'Extra crispy', 'It is fine'][Math.floor(rand() * 3)]); else if (n === 'yum') up('Yum!'); }
const crewNote = () => me.crew.food <= 0 ? 'Hungry. He works for vegetables' : `${me.crew.jobs === 'off' ? 'Day off' : boss.full && me.crew.jobs === 'dig' ? 'Storage is full' : boss.task ? HELP[boss.task.kind][1] : boss.inn ? 'Napping at home' : boss.atWork() && boss.busy() ? 'Mining' : 'On a break'}, food for ${span(Math.ceil(me.crew.food / 60) * 60)}`;
const payButtons = () => { const n = meals(); return `<button data-pay="1"${n ? '' : ' disabled'}>Feed ${WAGE} veg</button>` + (n > 1 ? `<button data-pay="${n}">Feed ${n * WAGE} veg</button>` : ''); };
const helpButtons = () => `<div class="helps" role="group" aria-label="What Kilativ helps with">${Object.entries(HELP).map(([k, [name]]) => `<button data-help="${k}" aria-pressed="${helps(k)}">${name}</button>`).join('')}</div>`;
const crewCard = () => `<div id="crew"><img src="./img/gear/kilativ-face.png" alt="Kilativ, a green dwarf with sleepy eyes and orange lips, in a cape with a high red collar"><div><b>Kilativ</b><p id="crewnote">${crewNote()}</p><div id="crewbar"><div style="transform:scaleX(${me.crew.food / SHIFT})"></div></div><p>${WAGE} veg: ${MEAL / 60} min of work. He eats nothing else</p></div><p class="wide2">He helps with</p>${helpButtons()}<div class="pays">${payButtons()}</div></div>`;
function crewJob(k) { me.crew.jobs = flip(me.crew.jobs, k, HELP); boss.digs = helps('dig'); if (boss.task && !helps(boss.task.kind)) boss.stop(); hear('click'); save(); if (!$('pan').hidden) hire(false); if (!$('sack').hidden) unpack(); }
function crewLook() { if ($('sack').hidden || sackView !== 'bag' || !$('crewnote')) return; const t = crewNote(); if ($('crewnote').textContent !== t) $('crewnote').textContent = t; $('crewbar').firstElementChild.style.transform = `scaleX(${me.crew.food / SHIFT})`; }
function hire(talk = true) { $('pan').innerHTML = `<span>Kilativ: ${crewNote()}</span>${helpButtons()}${payButtons()}<button data-dance="1">Dance</button><button data-dish="">Close</button>`; $('pan').hidden = false; me.hold = Math.max(me.hold, HOLD); boss.hail(); if (talk) bossSays(WHEN); return true; }
function wage(n) { n = Math.min(+n, meals()); if (n < 1) return; me.veg -= n * WAGE; me.crew.food = Math.min(SHIFT, me.crew.food + n * MEAL); boss.feed(); hear('munch', seesMine() ? boss : null); popup(any(YES), ...(seesMine() ? [boss.pos.x, boss.pos.y + 1.35, boss.pos.z] : [])); tally(); save(); if (!$('pan').hidden) hire(false); }
// ---- what he can do in the garden. A job says where to stand and what he looks like; tick() is one step of it and says when it is done. All of it goes straight into the storage
const rod2 = stick(.018, '#8a5a34'), line2 = stick(.008, '#fff8e8'), bob2 = bob.clone(), hand2 = new THREE.Vector3(), tip2 = new THREE.Vector3(); bob2.visible = false; actors.add(bob2);
const CHAT = { mow: ['Touching grass. For real.', 'Pruning old state.'], fish: ['Fishing, not phishing.', 'Any whales in here?'], garden: ['Yield farming!', 'Organic growth.'], eggs: ['Not your hens, not your eggs.', 'Hatching a plan.'] };
function bring(kind, n, find) { n = Math.min(n, space(kind)); if (n < 1) return; me[kind] += n; me.box[kind] += n; jot(kind, n); popup(`+${n} ${unit(kind, n)}`, boss.pos.x, boss.pos.y + 1.35, boss.pos.z); if (find) found(find); tally(); }
const JOB = {
  mow() { let at = null; for (let i = 0; i < 5; i++) { at = lawn(boss) || at; if (at && !(at[0] < HOUSE.x + HOUSE.w / 2 + .6 && at[1] < HOUSE.z)) break; } if (!at || Math.hypot(at[0] - me.x, at[1] - me.z) < 1.3) return null; let got = 0; return { at, face: undefined, look: 'mow', tick(t) { this.p = Math.sin(this.t * 3.6); if (Math.floor(this.t * 3.6 / Math.PI / 2 + .25) > this.n) { this.n++; const c = world.mow(boss.x, boss.z, [.6, .85, 1.05][this.n - 1] || .5); got += c.length; if (c.length) hear('cut', boss, c.length); for (let i = 0; i < Math.min(18, c.length); i++) { const k = c[(i * 7) % c.length] * 3; throwBit(world.pos[k], world.pos[k + 1] + .15, world.pos[k + 2], map.bits[i % 3]); } } if (this.t < 5.2) return false; bring('grass', Math.ceil(got / 30)); return true; } }; },
  garden() {
    const C = world.chores, list = TENDING.map((q, bed) => ({ ...q, bed })).filter((q) => !(me.job?.kind === 'garden' && me.job.bed === q.bed) && (C.ripe(q.bed).length > 1 || C.dry(q.bed).length > 2)), q = list[Math.floor(rand() * list.length)]; if (!q) return null; let next = 2.4, picked = 0;
    return { at: q.at, face: q.face + Math.PI * (q.at[1] < BEDS[q.bed].z ? 0 : 1), look: 'pick', tick() {
      this.p = Math.abs(Math.sin(this.t * 1.3)); if (this.t < next) return false; next = this.t + 2.4; const p = picked < 8 && space('veg') > 0 && C.harvest(q.bed, boss.x, boss.z);
      if (p) { picked++; this.look = 'pick'; bring('veg', 1); hear('pick', p); for (let i = 0; i < 6; i++) throwBit(p.x, p.y + .15, p.z, i % 3 ? VEG[q.bed].color : '#6bad48', 1.2); return false; }
      if (C.dry(q.bed).length && !this.wet) { this.wet = true; this.look = 'water'; for (const d of C.dry(q.bed)) for (let i = 0; i < 2; i++) throwBit(d.x + (rand() - .5) * .2, .75, d.z + (rand() - .5) * .2, i ? '#8fe0ff' : '#d6f6ff', .5); C.water(q.bed); hear('water', BEDS[q.bed]); return false; } return true;
    } };
  },
  eggs() {
    const K = world.coop, e = K.eggs.find((q) => q !== me.job?.egg), h = !e && K.ready().find((q) => !q.held); if (!e && !h) return null; const o = e || h; let egg = e || null, up = false, since = 0;
    return { at: beside(o.x, o.z, e ? .42 : .95, boss), face: 0, look: e ? 'pick' : 'float', stop() { if (h && h.air < 0) h.held = false; }, tick(dt) {
      this.p = Math.abs(Math.sin(this.t * 2.2)); const q = egg || h; this.face = Math.atan2(q.x - boss.x, q.z - boss.z); since += dt;
      if (egg) { const d = Math.hypot(egg.x - boss.x, egg.z - boss.z); if (d > .5) { const v = Math.min(d - .45, dt * .8) / d, x = boss.x + (egg.x - boss.x) * v, z = boss.z + (egg.z - boss.z) * v; if (map.free(x, z, .1)) { boss.x = x; boss.z = z; since = 0; } } if (since < 1.1) return false; if (K.take(egg)) { bring('eggs', egg.kind.worth, egg.kind); hear('egg', egg); for (let i = 0; i < 6; i++) throwBit(egg.x, .15, egg.z, i % 2 ? '#fff3dc' : '#ffd45e', 1.1); } return true; }
      if (!up) { if (h.held || h.air >= 0 || Math.hypot(h.x - boss.x, h.z - boss.z) > 2.4) return true; if (this.t < .5) return false; up = true; K.lift(h); hear('float', h); for (let i = 0; i < 16; i++) throwBit(h.x + Math.cos(i * .57) * .3, .15, h.z + Math.sin(i * .57) * .3, i % 3 ? '#8f9cff' : '#ffffff', 1.7); return false; }
      if (h.air < 0) { if (h.laid && K.eggs.includes(h.laid)) { egg = h.laid; since = 0; this.look = 'pick'; return false; } return true; } return this.t > 9;
    } };
  },
  fish() {
    const C = world.chores, q = FISHING.filter((f) => f.float !== me.job?.float)[Math.floor(rand() * (me.job?.float ? 2 : 3))]; if (!q || C.swimming().length < 2) return null; let f = null, phase = '', t = 0, left = 2, bite = 0, from = [0, 0]; const [bx, bz] = q.float, w = WATER_Y + .04;
    return { at: q.at, face: q.face, look: 'fish', stop() { if (f) C.letGo(f); f = null; }, tick(dt) {
      t += dt; const go2 = (n) => { phase = n; t = 0; }; this.p = phase === 'throw' ? Math.sin(Math.min(1, t / .5) * Math.PI) : phase === 'pull' ? smooth(0, .4, t) : phase === 'show' ? 1 - smooth(.5, .9, t) : 0;
      if (!phase) { if (left < 1 || space('fish') < 1 || !(f = C.lure(bx, bz))) return true; left--; go2('throw'); hear('throw', boss); bite = 16 + rand() * 22; }
      else if (phase === 'throw' && t > .8) { go2('wait'); hear('plop', { x: bx, z: bz }); for (let i = 0; i < 5; i++) throwBit(bx, .02, bz, '#d8fbf3', .7); }
      else if (phase === 'wait' && t > bite && Math.hypot(f.x - bx, f.z - bz) < .3) { go2('bite'); hear('bite', { x: bx, z: bz }); }
      else if (phase === 'wait' && t > 70) { this.stop(); return true; }
      else if (phase === 'bite' && t > .55) { go2('pull'); hear('splash', { x: bx, z: bz }); f.state = 'hooked'; from = [f.x, f.z]; for (let i = 0; i < 12; i++) throwBit(f.x, .02, f.z, i % 2 ? '#d8fbf3' : '#7fd6dc', 1.5); }
      else if (phase === 'pull' && t > .8) { go2('show'); bring('fish', f.kind.worth, f.kind); hear('fish', boss); }
      else if (phase === 'show' && t > .9) { C.take(f); f = null; go2(''); }
      return false;
    }, draw() {
      const fx = Math.sin(boss.a), fz = Math.cos(boss.a), p = this.p || 0; boss.hand(hand2); tip2.set(hand2.x + fx * (.8 - p * .7), hand2.y + .5 + p * .65, hand2.z + fz * (.8 - p * .7)); stretch(rod2, hand2, tip2); line2.visible = bob2.visible = !!phase; if (!phase) return;
      if (phase === 'throw') { const k = smooth(.35, .8, t); bob2.position.set(lerp(tip2.x, bx, k), lerp(tip2.y - .25, w, k * k) + Math.sin(k * Math.PI) * .35, lerp(tip2.z, bz, k)); }
      else if (phase === 'wait' || phase === 'bite') bob2.position.set(bx, phase === 'wait' ? w + Math.sin(time * 2.4) * .012 : w - .05 + Math.sin(t * 30) * .03, bz);
      else { const k = phase === 'show' ? 1 : smooth(0, .8, t); bob2.position.set(lerp(from[0], boss.x + fx * .34, k), lerp(w, boss.y + .56, k) + Math.sin(k * Math.PI) * .5, lerp(from[1], boss.z + fz * .34, k)); f.g.position.copy(bob2.position); f.g.position.y -= .2 * k; f.g.rotation.set(-1.4 * k, boss.a + 1.3, Math.sin(time * 16) * .3); f.g.scale.setScalar(1.2 * (f.kind.size || 1)); f.x = bx; f.z = bz; }
      stretch(line2, tip2, bob2.position);
    } };
  },
};
const byShare = (list) => { const l = [...list], o = []; while (l.length) { const k = pickEven(l, (q) => NEED[q], (q) => q === lastHelp); o.push(k); l.splice(l.indexOf(k), 1); } return o; };
let lastHelp = ''; boss.help = () => {
  if (world.stage) return null; { const s = scarce(helps); boss.lean = !s ? 0 : s === 'eth' ? -2 : share('eth') > share(s) + .15 ? 4 : 0; }
  const all = Object.keys(JOB).filter((k) => helps(k) && space(NEED[k]) >= 1), list = me.even ? byShare(all) : all.sort((a, b) => (a === lastHelp) - (b === lastHelp) || rand() - .5);
  for (const k of list) { const job = JOB[k](); if (!job) continue; lastHelp = k; const step = job.tick; return Object.assign(job, { kind: k, t: 0, n: 0, p: 0, tick(dt) { if (!this.t) { if (k !== 'mow') tread(boss, .55); if (rand() < .35) bossSays(CHAT[k]); } this.t += dt; if (world.stage) return false; return step.call(this, dt); } }); }
  return null;
};
function dwarfAt(cx, cy) { if (!seesMine()) return false; const r = canvas.getBoundingClientRect(), p = spot.set(boss.pos.x, boss.pos.y + .55, boss.pos.z).project(camera); return Math.hypot((p.x + 1) / 2 * r.width + r.left - cx, (1 - p.y) / 2 * r.height + r.top - cy) < Math.max(24, .55 * view.zoom * r.height / (camera.top * 2)); }
const tread = (o, r) => world.flatten(o.x + Math.sin(view.yaw) * r * .4, o.z + Math.cos(view.yaw) * r * .4, r); let step2 = -1, stood = [0, 0, 0]; function crewLife() {
  if (Math.hypot(boss.x - stood[0], boss.z - stood[1]) > .1) stood = [boss.x, boss.z, time]; else if (boss.up && !boss.inn && time - stood[2] > .3) { stood[2] = time + 12; tread(boss, .5); } // he is small: where he stops, the grass makes room for him
  { const f = !world.stage && boss.task?.draw; rod2.visible = !!f; if (f) boss.task.draw(); else line2.visible = bob2.visible = false; }
  world.hive && (world.hive.calm = heaven.rain < .2 && heaven.snow < .2 && heaven.now.night < .6); boss.hero = me; boss.digs = helps('dig'); boss.yaw = view.yaw; boss.taken = me.job?.kind === 'swing' || me.seat === 'swing' && me.perch > 0; boss.seated = me.job?.kind === 'swing' && me.seat === 'swing' && me.perch >= 1; if (!boss.seated) asked2 = false; else if (!asked2 && boss.ready && Math.hypot(boss.x - me.x, boss.z - me.z) < 6) { asked2 = true; if (rand() < .65) boss.play('push'); } // he is near: perhaps he helps
  if (boss.dancing && seesMine()) { const n = Math.floor(boss.dancing.t * 2); if (n !== step2) { step2 = n; hear('beat', boss, n); if (n % 4 === 1) popup(n % 8 === 1 ? '\u266a' : '\u266b', boss.pos.x + (rand() - .5) * .9, boss.pos.y + 1.2, boss.pos.z); } }
  boss.full = space('eth') < 1; while (boss.events.length) {
    const e = boss.events.shift(), here = seesMine(); if (e === 'hit') { if (here && cottage.wayAt(me.x, me.z) === 'mine') hear('clink', boss); if (here) for (let i = 0; i < 2; i++) throwBit(...boss.hit, i ? '#aab6ff' : '#8d86a2', .9); }
    else if (e === 'sat') tread(boss, .5); else if (e === 'dance') { if (boss.up) tread(boss, .95); if (rand() < .7) bossSays(QUIPS.dance); if (partner) { partner = false; joinDance(); } else if (asked && me.auto && me.hold <= 0 && !map.indoors(me.x, me.z) && !cottage.wayAt(me.x, me.z) && (!me.job || me.job.kind === 'stroll')) joinDance(); asked = false; }
    else if (e === 'ask') asked = true; else if (e === 'zzz') { if (here) popup('Zzz', ...boss.cabin.chimney); } else if (e === 'cluck') hear('land', boss); else if (QUIPS[e]) { bossSays(QUIPS[e]); if (e === 'boo') hear('talk', boss, 6); }
    else if (e === 'ore' && space('eth') > 0) { const n = Math.min(perOre(), space('eth')); me.eth += n; me.box.eth += n; jot('eth', n); me.crew.made += n; boss.cheer(); if (here) popup(`+${n} Etherite`, boss.x, boss.y + 1.05, boss.z); tally(); }
    else if (e === 'done') { if (here) popup(any(WHEN), boss.x, boss.y + 1.05, boss.z); else popup('Kilativ is hungry again'); tally(); save(); }
  }
}
// ---- meals: cooked at the campfire, or at the fireplace when it rains or no fire burns outside
const DISHES = { // a meal brings stamina back, at home and in the dungeon
  fish: { name: 'Grilled fish', need: 1, of: '1 fish', energy: 30 }, eggs: { name: 'Boiled egg', need: 1, of: '1 egg', energy: 20 }, veg: { name: 'Veggie stew', need: 5, of: '5 veg', energy: 25 },
  comb: { name: 'Health Potion', need: 2, of: '2 honeycombs', potion: true } };
function sip() { if (!me.potions) return; if (me.life >= 1) { popup('Already healthy'); return; } me.potions--; heal(.5); hear('munch', me); popup('+50% HP', undefined, undefined, undefined, true); for (let i = 0; i < 16; i++) throwBit(me.x + (rand() - .5) * .5, me.y + .3 + rand() * .8, me.z + (rand() - .5) * .5, i % 3 ? '#ff6a78' : '#ffd0d4', .9); tally(); save(); }
const LOT = 3, SHELFLIFE = 30, stocked = () => ['fish', 'veg', 'eggs'].filter((k) => me.meals[k] > 0).sort((a, b) => me.meals[b] - me.meals[a]); // cooked meals in the bag
function eat(k = stocked()[0]) { // out of the bag, wherever he is
  if (!me.meals[k]) return; if (me.stamina > 95) { popup('Not tired at all'); return; } const d = DISHES[k]; me.meals[k]--; me.stamina = Math.min(100, me.stamina + d.energy); hear('munch', me); popup(`+${d.energy} stamina`, undefined, undefined, undefined, true); for (let i = 0; i < 10; i++) throwBit(me.x + (rand() - .5) * .4, me.y + .5 + rand() * .5, me.z + (rand() - .5) * .4, i % 2 ? '#ffd9a0' : '#a8e060', .7); tally(); save();
}
function order(k) { if (!DISHES[k].potion && me.meals[k] >= SHELFLIFE && me.stamina > 95) { popup('Plenty of that in the bag'); return; } me.hold = HOLD; mark.visible = false; cook(k, LOT); }
$('qfood').onclick = () => { if (stocked().length) eat(); else $('cook').click(); }; $('qsip').onclick = () => { if (me.potions) sip(); else $('cook').click(); }; $('qsip').insertAdjacentHTML('afterbegin', FLASK); // nothing left: the cooking list
addEventListener('keydown', (e) => { if (e.repeat || e.ctrlKey || e.altKey || e.metaKey || /^(INPUT|TEXTAREA)$/.test(e.target.tagName) || world.stage) return; if (e.code === 'Digit1') $(below ? 'deepeat' : 'qfood').click(); else if (e.code === 'Digit2') $(below ? 'deepsip' : 'qsip').click(); });
const edible = () => Object.keys(DISHES).filter((k) => !DISHES[k].potion && me[k] >= DISHES[k].need).sort((a, b) => plenty(b) - plenty(a)); let mealAt = 240; // what there is most of comes first. mealAt: he does not cook for himself all the time
MAPS.cottage.world.tom.hero = me; MAPS.cottage.world.tom.larder = { ready: () => carried('fish') >= 3 && me.perch === 0 && map === MAPS.cottage && !map.indoors(me.x, me.z) && Math.abs(me.x) < S - .6 && Math.abs(me.z) < S - .6, take() { if (carried('fish') < 1) return false; me.fish--; return true; } }; // one fish at a time, and seldom
function stove(inn = false) { // inn: at the fireplace, whatever the weather
  const o = world.decor.find('fire'), HX = HOUSE.x + HOUSE.w / 2; if (o && !inn && heaven.rain < .3) { const at = beside(o.x, o.z, .76); return { item: o, x: o.x, y: map.floorAt(o.x, o.z), z: o.z, at, face: Math.atan2(o.x - at[0], o.z - at[1]) }; }
  return { item: null, x: HX - .62, y: HOUSE.floor + .1, z: HOUSE.z - .85, at: [HX - 1.08, HOUSE.z - .85], face: Math.PI / 2 };
}
let atHome = false; const cook = (dish, lot = 1) => { const inn = atHome; atHome = false; return startJob('cook', { ...stove(inn), dish, lot }); };
let tray = null; function serve(what, x = 0, y = 0, z = 0, a = 0) { if (tray) { actors.remove(tray); tray.traverse((m) => m.geometry?.dispose()); tray = null; } if (what) { tray = what; tray.position.set(x, y, z); tray.rotation.y = a; actors.add(tray); } }
function pot(dish, outside) { // what hangs over the fire
  const b = new Prop(), wood = '#8a5a40'; if (dish === 'fish') {
    if (outside) for (const e of [-1, 1]) b.limb('flat', wood, [e * .44, 0, 0], [e * .44, .7, 0], .022, .022, { seg: 4 }); b.limb('flat', '#a8714a', [outside ? -.52 : -.34, .66, 0], [outside ? .52 : .34, .66, 0], .016, .016, { seg: 4 });
    b.ball('flat', '#e0904a', .125, [0, .66, 0], { s: [1.6, .8, .55] }); b.box('flat', '#c87838', [.1, .16, .03], [.23, .66, 0]); for (const x of [-.08, 0, .08]) b.box('flat', '#8a4a28', [.02, .13, .145], [x, .66, 0], { r: [0, 0, .3] });
  } else {
    if (outside) for (let i = 0; i < 3; i++) b.limb('flat', wood, [Math.cos(i * 2.094 + .5) * .44, 0, Math.sin(i * 2.094 + .5) * .44], [0, 1.12, 0], .024, .02, { seg: 4 }); b.limb('flat', '#4a4450', [0, outside ? 1.1 : .95, 0], [0, .72, 0], .01, .01, { seg: 4 });
    b.cyl('flat', '#4a4658', .15, .2, .2, [0, .55, 0], { seg: 10 }); b.cyl('flat', '#6a6678', .215, .215, .035, [0, .655, 0], { seg: 10 }); b.cyl('flat', dish === 'eggs' ? '#a8dcec' : dish === 'comb' ? '#f0525c' : '#e8944a', .18, .18, .02, [0, .668, 0], { seg: 10 }); for (const e of [-1, 1]) b.limb('flat', '#4a4450', [e * .2, .66, 0], [0, .8, 0], .01, .01, { seg: 4 });
    if (dish === 'eggs') for (const [x, z] of [[-.06, .03], [.07, -.03]]) b.ball('flat', '#fff3dc', .055, [x, .69, z], { s: [1, .8, 1] }); else for (let i = 0; i < 7; i++) b.box('flat', (dish === 'comb' ? ['#ffc03a', '#ffd86a', '#ff8a92'] : ['#f0503c', '#ff9a3c', '#9ade6a'])[i % 3], [.045, .035, .045], [Math.cos(i * 2.4) * .035 * (i % 4 + 1), .685, Math.sin(i * 2.4) * .035 * (i % 4 + 1)], { r: [0, i, 0] });
  } return b.build('pot');
}
function meal(dish) { // and what is eaten
  const b = new Prop(); if (dish === 'comb') { b.ball('flat', '#ef4a55', .1, [0, 0, 0], { detail: 2 }); b.ball('flat', '#ffd0d4', .035, [.045, .045, .07]); b.cyl('flat', '#ffe9ea', .04, .035, .09, [0, .115, 0], { seg: 8 }); b.cyl('flat', '#b87f54', .036, .042, .05, [0, .175, 0], { seg: 8 }); } else if (dish === 'fish') { b.limb('flat', '#a8714a', [0, -.16, 0], [0, .28, 0], .014, .014, { seg: 4 }); b.ball('flat', '#e0904a', .1, [0, .16, 0], { s: [.75, 1.5, .5] }); b.box('flat', '#c87838', [.13, .07, .03], [0, .0, 0]); }
  else if (dish === 'eggs') { b.cyl('flat', '#4f9f8c', .05, .075, .08, [0, 0, 0], { seg: 8 }); b.ball('flat', '#fff3dc', .075, [0, .085, 0], { s: [1, 1.25, 1] }); } else { b.cyl('flat', '#c4804e', .08, .15, .1, [0, 0, 0], { seg: 10 }); b.cyl('flat', '#e8944a', .13, .13, .02, [0, .045, 0], { seg: 10 }); for (let i = 0; i < 5; i++) b.box('flat', ['#f0503c', '#9ade6a'][i % 2], [.04, .03, .04], [Math.cos(i * 2.4) * .07, .06, Math.sin(i * 2.4) * .07]); }
  return b.build('meal');
}
function kitchen(sit = false, camp = true) {
  if (!$('pan').hidden && !sit) { $('pan').hidden = true; return; } if (!$('catch').hidden) return;
  atHome = sit && !camp; $('pan').innerHTML = `<span>What shall we cook? Up to ${LOT} meals at a time</span>${Object.entries(DISHES).map(([k, d]) => `<button data-dish="${k}"${me[k] < d.need ? ' disabled' : ''}>${d.name} (${d.of})${d.potion ? '' : ` +${d.energy} stamina`}</button>`).join('')}${sit && camp ? '<button data-dish="sit">Just sit</button>' : ''}<button data-dish="">Close</button>`; $('pan').hidden = false; me.hold = Math.max(me.hold, HOLD);
}
$('cook').onclick = () => { armory(false); book(false); decorate(false); kitchen(); };
$('pan').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.pay) { wage(b.dataset.pay); return; } if (b.dataset.help) { crewJob(b.dataset.help); return; } if (b.dataset.dance) { party(); return; } const d = b.dataset.dish; $('pan').hidden = true; if (d === 'sit') { rest('fire', false, true); return; } if (!d) return; order(d); };
addEventListener('keydown', (e) => { if (e.code === 'Escape') $('pan').hidden = true; }); for (const k of ['gear', 'pages', 'garden']) $(k).addEventListener('click', () => { $('pan').hidden = true; });
function cookWork(j, dt) {
  const d = DISHES[j.dish];
  if (!j.paid) { if (j.item && (heaven.rain > .5 || !world.decor.items.includes(j.item))) { Object.assign(j, stove()); head(j.at, j.face); return; } if (me[j.dish] < d.need) { endJob(); return; } j.paid = d.potion ? 1 : Math.min(j.lot || 1, Math.floor(me[j.dish] / d.need)); me[j.dish] -= d.need * j.paid; j.t = 0; j.n = 0; tally(); serve(pot(j.dish, !!j.item), j.x, j.y - (j.item ? 0 : .1), j.z, j.face); }
  if (!j.eat) {
    if (j.dish === 'fish' && tray) tray.children.forEach((m) => { m.position.y = 0; }); if (rand() < dt * 7) throwBit(j.x + (rand() - .5) * .2, j.y + .75, j.z + (rand() - .5) * .2, rand() < .5 ? '#ffffff' : '#ffe9c8', .55);
    if (Math.floor(j.t / 1.4) >= j.n) { j.n++; hear(j.dish === 'fish' ? 'sizzle' : 'boil', j); if (j.n === 3 && rand() < .5) say(any(SAY.cook)); }
    if (j.t > 9) { j.eat = true; j.t = 0; j.n = 0; j.face = undefined; serve(meal(j.dish)); hear('egg', me); if (!d.potion) { j.bite = me.stamina + d.energy <= 100 || j.lot === 1; const rest = j.paid - (j.bite ? 1 : 0); if (rest) { me.meals[j.dish] += rest; popup(`+${rest} ${d.name}`, undefined, undefined, undefined, true); tally(); save(); } j.paid = 1; j.eaten = !j.bite; } } return; // he eats one if he is tired, the others go into the bag
  }
  if (d.potion || !j.bite) { tray.position.set(me.x + Math.sin(me.a) * .36, me.y + .8 + smooth(0, .5, j.t) * .2, me.z + Math.cos(me.a) * .36); if (!j.n) { j.n = 1; hear('better'); } if (rand() < dt * 12) throwBit(tray.position.x, tray.position.y, tray.position.z, rand() < .5 ? '#ff8a92' : '#ffd45e', .8); if (j.t > 1.9 && !d.potion) { endJob(); return; } if (j.t > 1.9) { j.eaten = true; me.potions++; popup('+1 Health Potion', undefined, undefined, undefined, true); endJob(); tally(); save(); } return; }
  const near = Math.abs(Math.sin(j.t * 3.5)) * .1; tray.position.set(me.x + Math.sin(me.a) * .34, me.y + .56 + near, me.z + Math.cos(me.a) * .34); tray.rotation.y = me.a;
  if (Math.floor(j.t / .9) > j.n) { j.n++; hear('munch', me); tray.scale.setScalar(1 - j.n * .13); for (let i = 0; i < 2; i++) throwBit(tray.position.x, tray.position.y + .1, tray.position.z, '#ffd9a0', .6); }
  if (j.t > 4.4) { j.eaten = true; me.stamina = Math.min(100, me.stamina + d.energy); mealAt = time + 600; popup(`${d.name}: +${d.energy} stamina`); hear('fish', me); endJob(); save(); if (rand() < .7) { talk = 0; say(any(SAY.yum)); } }
}
let strolled = false, gaze = 60;
const starry = () => heaven.now.night > .6 && heaven.rain < .2 && heaven.snow < .2, stargaze = () => startJob('stars', { ...world.decor.spotOf(world.decor.find('scope')), stay: 14 + rand() * 6 }), raise = (o) => startJob('build', { ...world.decor.spotOf(o), item: o });
const hiveSpot = () => ({ at: HIVE.at, face: Math.atan2(HIVE.x - HIVE.at[0], HIVE.z - HIVE.at[1]) });
function hiveAt(cx, cy) { const r = canvas.getBoundingClientRect(), p = spot.set(HIVE.x, HIVE.y - .05, HIVE.z).project(camera); return Math.hypot((p.x + 1) / 2 * r.width + r.left - cx, (1 - p.y) / 2 * r.height + r.top - cy) < Math.max(20, .32 * view.zoom * r.height / (camera.top * 2)); }
function raid() { // a tap on the beehive
  const h = world.hive; me.hold = HOLD; mark.visible = false; if (!h.n) popup(`No honeycomb yet. Next one in ${span(h.wait())}`, HIVE.x, HIVE.y + .3, HIVE.z); else if (full('comb')) popup('No room for more honeycombs'); else if (me.stamina < 1) popup('Too tired'); else startJob('honey', hiveSpot()); return true;
}
function chores() { // what can be done right now, out of what is wanted
  const top = scarce(), can = [], g = wants('mow') && !full('grass') && lawn(), b = wants('garden') && !full('veg') ? beds() : [], f = wants('fish') && !full('fish') ? world.chores.swimming().length : 0;
  if (g) can.push(['mow', { at: g, left: 3 }]); if (f) can.push(['fish', { ...(only() === 'fish' ? near(FISHING)[0] : FISHING[Math.floor(rand() * FISHING.length)]), left: Math.min(only() === 'fish' ? 5 : top === 'fish' ? 4 : 2, f) }]); if (b.length) can.push(['garden', { ...b[0] }]); const e = wants('eggs') && !full('eggs') && eggWork(); if (e) can.push(['eggs', { ...e, left: 4 }]);
  { const o = world.ore, n = o.left(); if (wants('dig') && !full('eth') && n >= (only() === 'dig' ? 1 : top === 'eth' ? 2 : 4)) can.push(['dig', { at: o.at, face: o.face, left: 4 }]); }
  if (wants('honey') && world.hive.n > (only() || me.even && share('comb') < .2 ? 0 : 1) && !full('comb') && !(heaven.rain > .3)) can.push(['honey', hiveSpot()]);
  return can;
}
function stroll() { // a look around; in the rain only indoors
  const nice = world.decor.items.filter((o) => !o.def.inside); if (nice.length && heaven.rain < .3 && rand() < .45) { const o = nice[Math.floor(rand() * nice.length)], at = beside(o.x, o.z, world.decor.ringSize(o.def) + .45); return startJob('stroll', { at, face: Math.atan2(o.x - at[0], o.z - at[1]), stay: 8 + rand() * 14 }); } // admires what stands in the garden
  const list = heaven.rain > .3 ? map.PLACES.slice(0, 4) : map.PLACES, [x, z, face = null] = list[Math.floor(rand() * list.length)]; return startJob('stroll', { at: [x, z], face: face ?? undefined, stay: 8 + rand() * 14 });
}
function choose() {
  if (me.stamina < 35 && time > mealAt && me.auto) { const [k] = edible(); if (k) return cook(k); }
  if (mustStore() && me.auto) return visitChest(); if (eager()) return true; if (!me.auto) { rest('bed'); me.job.cure = 2; return true; } // told to do nothing else but climb
  const wetOut = heaven.rain > .3 || heaven.snow > .3, spots = Object.keys(RESTS).filter((k) => k === 'bed' || k !== lastRest && (k === 'tea' || !wetOut || k === 'fire' && heaven.rain < .3) && (k === 'swing' || world.decor.find(k))), next = heaven.now.night > .7 && rand() < .55 ? 'bed' : spots.filter((k) => k !== lastRest)[Math.floor(rand() * spots.filter((k) => k !== lastRest).length)] || 'bed'; if (me.stamina < 1) return rest(next);
  if (!only() && time > visit) { visit = time + 420 + rand() * 480; return cuddle(true); }
  { const man = world.decor.items.find((o) => o.id === 'snowman' && o.k < 1); if (man) return raise(man); if (!only() && time > gaze && world.decor.find('scope') && starry()) { gaze = time + 300 + rand() * 400; return stargaze(); } }
  if (!only() && !strolled && rand() < .4) { strolled = true; return stroll(); } strolled = false;
  const can = chores(); if (!can.length) return me.stamina > 60 && rand() < .5 ? stroll() : rest(next, true); // everything is still growing back
  if (me.even) { const kind = (c) => NEED[c[0]] || 'comb', c = pickEven(can, kind, (q) => q[0] === lastJob), s = scarce(); if (!only() && s && me.stamina < 30 && share(kind(c)) > share(s) + .3 && rand() < .5) return rest(next); return startJob(...c); } // plenty of that already: he saves his strength for what is missing
  const fresh = can.filter((c) => c[0] !== lastJob), c = (fresh.length ? fresh : can)[Math.floor(rand() * (fresh.length || can.length))]; return startJob(...c);
}
// ---- what lies under the mouse: { key, name, obj: what lights up, act: what a tap does, false: just walk there }
const ghost = (geo, x, y, z, rx = 0, ry = 0) => { const m = new THREE.Mesh(geo); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); m.updateMatrixWorld(); return m; }; // stand-ins for things that are part of something bigger
const GHOST = (() => {
  const s = new THREE.Shape(); for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2; let d = .3; while (d < 2.4 && pondD(2.45 + Math.cos(a) * d, 2.45 + Math.sin(a) * d) < -.1 && 2.45 + Math.cos(a) * d < 4.3) d += .03; s[i ? 'lineTo' : 'moveTo'](2.45 + Math.cos(a) * d, -2.45 - Math.sin(a) * d); }
  const disc = (r) => new THREE.CircleGeometry(r, 24), sign = (w) => new THREE.BoxGeometry(...(w === 'cave' ? [.16, .55, .75] : [.75, .55, .16]));
  const f = new THREE.Shape(); f.moveTo(HOUSE.x - 2.3, .1); for (let i = 0; i <= 24; i++) { const x = HOUSE.x - 2.3 + i / 24 * 4; f.lineTo(x, hillY(x, HOUSE.z + HOUSE.d / 2 + .1) + .06); } f.lineTo(HOUSE.x + 1.7, .1);
  return { front: ghost(new THREE.ShapeGeometry(f), 0, 0, HOUSE.z + HOUSE.d / 2 + .15), pond: ghost(new THREE.ShapeGeometry(s), 0, WATER_Y + .03, 0, -Math.PI / 2), beds: BEDS.map((b) => ghost(new THREE.BoxGeometry(b.w + .14, .24, b.d + .1), b.x, .1, b.z)), bed: ghost(new THREE.BoxGeometry(1, .5, 1.7), BED.lie[0], HOUSE.floor + .27, HOUSE.z - .84), hearth: ghost(new THREE.BoxGeometry(.66, 1.15, 1.12), HOUSE.x + HOUSE.w / 2 - .46, HOUSE.floor + .59, HOUSE.z - .85),
    cave: [ghost(disc(1.05), -S - .06, -2.45, .5, 0, -Math.PI / 2), ghost(sign('cave'), WAYS.cave.sign[0], 1.05, WAYS.cave.sign[1])], mine: [ghost(disc(1.0), -1, -2.75, -S - .06, 0, Math.PI), ghost(sign('mine'), WAYS.mine.sign[0], 1.05, WAYS.mine.sign[1])], burrow: ghost(disc(.85), -1.2, -2.15, S + .05) };
})();
function target(cx, cy) {
  if (world.stage || place) return null; const c = catAt(cx, cy); if (c) return { key: 'cat' + c.id, name: 'Cat', obj: c === world.coop.cat ? world.tom.bodies : [c], act: () => { cuddle(false, c); return true; } };
  if (dwarfAt(cx, cy)) return { key: 'dwarf', name: me.crew.food > 0 ? 'Kilativ' : 'Hire Kilativ', obj: [boss.g], act: () => hire() };
  if (!map.indoors(me.x, me.z) && hiveAt(cx, cy)) return { key: 'hive', name: world.hive.n ? `Collect honeycomb (${world.hive.n})` : 'Beehive', obj: [world.hive.g], act: raid };
  const t = pick(cx, cy); if (t) return pointAt(...t); const w = cottage.sideHit(ray); return w ? { key: w, name: { cave: 'Dungeon', mine: 'Mine Etherite', burrow: 'Bunny burrow' }[w], obj: [GHOST[w], ...(w === 'mine' ? [world.ore.group] : [])].flat(), act: () => { aside(w); return true; } } : null;
}
function pointAt(x, z) { // on the ground
  const lift = (h) => { const k = h / Math.tan(view.pitch); return [x + Math.sin(view.yaw) * k, z + Math.cos(view.yaw) * k]; }, [mx, mz] = lift(.45), [vx, vz] = lift(.25), at = (key, name, obj, act) => ({ key, name, obj, act }); // lift: the spot that was meant, for things that stand above the ground
  if (map.indoors(me.x, me.z)) {
    if (Math.abs(mx - BED.lie[0]) < .6 && Math.abs(mz - BED.lie[2] + .7) < 1) return at('bed', 'Sleep', [GHOST.bed], () => rest('bed'));
    if (Math.abs(vx - CHEST[0]) < .46 && Math.abs(vz - CHEST[1]) < .36) return at('chest', 'Storage', [world.home.chest], () => visitChest(true));
    { const [fx, fz] = lift(.5), f = GHOST.hearth.position; if (Math.abs(fx - f.x) < .5 && Math.abs(fz - f.z) < .6) return at('hearth', 'Cook', [GHOST.hearth], () => { kitchen(true, false); return true; }); }
  }
  if (map.indoors(x, z)) return map.indoors(me.x, me.z) ? null : at('house', 'Go inside', [GHOST.front], () => false);
  { const g = caller(), [gx, gz] = lift(.65); if (g.outside() && Math.min(Math.hypot(gx - g.x, gz - g.z), Math.hypot(x - g.x, z - g.z)) < .6) return at('guest', g.met ? monster(g.id).name : g.id === 'skull' ? 'Play tag' : `Say hi to ${monster(g.id).name}`, [g.g], friendly); }
  { const b = bun(); if (b.out() && b.state !== 'held' && Math.min(Math.hypot(mx - b.x, mz - b.z), Math.hypot(x - b.x, z - b.z)) < .48) return at('bunny', b.pal.tame ? 'Nibbles' : 'Catch the bunny!', [b.g], chase); }
  for (const id in WAYS) { const [a, b] = WAYS[id].sign, [px, pz] = lift(1.1); if (Math.min(Math.hypot(px - a, pz - b), Math.hypot(mx - a, mz - b), Math.hypot(x - a, z - b)) < .55) return at(id, id === 'cave' ? 'Dungeon' : 'Mine Etherite', GHOST[id], () => visitWay(id)); }
  if (Math.hypot(mx - SWING.seat[0], mz - SWING.seat[1]) < .6) return at('swing', 'Swing', [world.swing], () => rest('swing'));
  for (const pet of cats()) { const c = pet.position; if (Math.hypot(mx - c.x, mz - c.z) < .38) return at('cat' + pet.id, 'Cat', pet === world.coop.cat ? world.tom.bodies : [pet], () => cuddle(false, pet)); }
  { const o = world.decor.items.find((i) => i.def.use && Math.min(Math.hypot(mx - i.x, mz - i.z), Math.hypot(x - i.x, z - i.z)) < .5); if (o) return at('deco' + o.g.id, o.id === 'fire' ? 'Campfire' : o.def.name, [o.g], () => { if (o.id === 'snowman') return o.k < 1 ? raise(o) : false; if (o.id === 'fire') { kitchen(true); return true; } if (o.id !== 'scope') return rest(o.id, false, true); if (starry()) return stargaze(); popup(heaven.now.night > .6 ? 'Too cloudy tonight' : 'Come back at night', o.x, 1.4, o.z); return true; }); }
  const [hx, hz] = lift(.2), by = (o) => Math.hypot(o.x - hx, o.z - hz), hen = world.coop.ready().find((h) => by(h) < .32), egg = world.coop.eggs.find((e) => by(e) < .28), able = (act) => () => me.stamina < 1 ? false : act();
  if (egg && !(hen && by(hen) < by(egg))) return at('egg' + egg.g.id, 'Pick up the egg', [egg.g], able(() => startJob('eggs', { ...toEgg(egg), once: true }))); if (hen) return at('hen' + hen.g.id, 'Zap hen', [hen.g], able(() => zap(hen)));
  if (pondD(x, z) < -.05 && x < 4.2) return at('pond', 'Fish', [GHOST.pond], able(() => world.chores.swimming().length ? startJob('fish', { ...near(FISHING)[0], left: 2 }) : false));
  if (bedD(vx, vz) < .12) { const bed = BEDS.findIndex((b) => Math.abs(b.x - vx) < b.w / 2 + .18); if (bed >= 0) return at('bed' + bed, ['Tomatoes', 'Carrots', 'Cabbages'][bed], [GHOST.beds[bed]], able(() => startJob('garden', { ...TENDING[bed], bed }))); }
  return null;
}
let marked = ''; function highlight(dt) { // lights up what the mouse points at
  if (flash > 0) { if ((flash -= dt) <= 0) hot2 = null; } else if (frames % 3 === 0) hot2 = mouse && !fingers.size && !snap ? target(...mouse) : null;
  const key = hot2?.key || '', tip = $('tip'); if (hot2 && key !== marked) { marked = key; post.mark(hot2.obj); post.rim = Math.min(post.rim, .4); }
  const want = hot2 ? .85 + Math.sin(time * 5) * .15 : 0; post.rim += (want - post.rim) * (1 - Math.exp(-dt * 14)); if (!hot2 && post.rim < .02 && marked) { post.rim = 0; post.mark(null); marked = ''; }
  canvas.classList.toggle('hot', !!hot2); const show = !!(hot2 && mouse && !flash); if (tip.hidden === show) tip.hidden = !show; if (show) { if (tip.textContent !== hot2.name) tip.textContent = hot2.name; tip.style.transform = `translate(${Math.round(Math.min(mouse[0] + 16, innerWidth - tip.offsetWidth - 6))}px,${Math.round(Math.max(4, mouse[1] - 34))}px)`; }
}
// one step of the job at hand; called when there is nowhere left to walk. False: nothing to do
function work(dt) {
  const j = me.job, C = world.chores;
  if (!j) { if (me.perch > 0) return true; if (!me.auto && !me.deep.again || me.hold > 0) return false; if ((me.wait -= dt) <= 0) choose(); return false; }
  if (!j.there) { j.there = true; j.t = 0; }
  if (j.kind === 'eggs') { const o = j.egg || j.hen; if (o) me.a = turn(me.a, Math.atan2(o.x - me.x, o.z - me.z), 1 - Math.exp(-dt * 10)); }
  if (j.kind === 'cat') { const c = (j.pet ||= world.coop.cat).position; me.a = turn(me.a, Math.atan2(c.x - me.x, c.z - me.z), 1 - Math.exp(-dt * 10)); }
  j.t += dt * (j.kind === 'garden' || j.kind === 'fish' || j.kind === 'eggs' ? gift?.work || 1 : 1); if (j.face !== undefined) me.a = turn(me.a, j.face, 1 - Math.exp(-dt * 9));
  if (j.kind === 'dance') { if (boss.dancing) { if (!j.trod) { j.trod = true; if (!map.indoors(me.x, me.z)) tread(me, .95); } me.a = turn(me.a, boss.up ? view.yaw : WAYS.mine.yaw, 1 - Math.exp(-dt * 8)); j.beat = boss.dancing.t; j.step = boss.dancing.kind; } else { endJob(); if (rand() < .6) say(any(SAY.dance)); } }
  else if (j.kind === 'stroll') { if (j.t > j.stay) endJob(); }
  else if (j.kind === 'bunny') bunnyWork(j, dt); else if (j.kind === 'guest') guestWork(j, dt);
  else if (j.kind === 'cook') cookWork(j, dt);
  else if (j.kind === 'store') { if (!j.n) { j.n = 1; world.home.lid = 1; hear('creak', me, true); if (j.show) sack(true, 'box'); } if (j.show) { if ($('sack').hidden || j.t > 90) endJob(); } else if (j.n === 1 && j.t > 1.1) { j.n = 2; if (store() && rand() < .4) say(any(SAY.store)); } else if (j.t > 2.4) endJob(); }
  else if (j.kind === 'dig') {
    const o = C && world.ore, g = o.next(); if (Math.floor(j.t * digSpeed() / SWING_T + .15) <= j.n) return true; j.n++; if (!g || full('eth') || me.stamina < 1) { endJob(); return true; }
    const p = g.position; hear('clink', me); for (let i = 0; i < 5; i++) throwBit(p.x, p.y, p.z, i % 2 ? '#aab6ff' : '#8d86a2', 1);
    if (j.n % 3 === 0) { o.take(); spend(COST.dig); gain('eth', perOre() * (rand() < .1 + (gift?.vein || 0) ? 2 : 1)); for (let i = 0; i < 10; i++) throwBit(p.x, p.y, p.z, i % 3 ? '#8f9cff' : '#ffffff', 1.5); if (--j.left < 1 || full('eth') || me.stamina < 1 || !o.left()) endJob(); }
  }
  else if (j.kind === 'honey') { if (j.t < 2) return true; j.t = 0; const h = world.hive; if (me.stamina < 1 || full('comb') || !h.take()) { endJob(); return true; } j.n++; spend(COST.honey); gain('comb', 1); hear('pick', me); if (j.n === 1) { h.sting(me); hear('buzz', me); } for (let i = 0; i < 9; i++) throwBit(HIVE.x + (rand() - .5) * .3, HIVE.y - .2, HIVE.z + .15, i % 2 ? '#ffc03a' : '#fff0a8', .8); if (!h.n) { endJob(); if (rand() < .6) say(any(SAY.honey)); } }
  else if (j.kind === 'cave') { if (below || falling) return true; if (j.enter) { j.enter = false; j.t = 0; descend(j.alone); return true; } if (!j.n && j.t > 2.5) { j.n = 2; talk = 0; say(any(SAY.cave)); } if (j.t > j.stay && $('descent').hidden) endJob(); }
  else if (WAYS[j.kind]) { if (!j.n) { j.n = 1; popup(me.stamina < 1 ? 'Too tired to mine' : full('eth') ? 'No room for more Etherite' : 'The Etherite is growing back', undefined, undefined, undefined, true); } if (j.n === 1 && j.t > 2.5) { j.n = 2; talk = 0; say(any(SAY[j.kind])); } if (j.t > j.stay) endJob(); }
  else if (j.kind === 'stars') { if (j.t > j.stay) { const k = luck(STARS, STARS[0]); popup(k.rare ? `${k.name}!` : k.name, me.x, me.y + 1.55, me.z, !!k.rare); if (k.rare) { hear('rare'); burst(false); } else hear('egg'); if (k.id === 'shooting' || k.id === 'comet') streak = 1; found(k); endJob(); } }
  else if (j.kind === 'build') { const o = j.item; o.k = Math.min(1, o.k + dt / 14); if (rand() < dt * 5) throwBit(o.x + (rand() - .5) * .5, .2 + o.k * .7, o.z + (rand() - .5) * .5, '#ffffff', .9); if (Math.floor(j.t / 1.3) > j.n) { j.n++; hear('step', me); } if (o.k >= 1) { found(GUESTS[1]); popup('Hello, Frosty!', o.x, 1.5, o.z); hear('better'); keep(); endJob(); } }
  else if (j.kind === 'mow') {
    if (!j.swung) { j.swung = true; cast(); return true; }
    if (j.t < (j.pause ??= 3 + rand() * 4)) return true; j.pause = undefined; j.swung = false; const g = --j.left > 0 && me.stamina >= 1 && !full('grass') && lawn(); if (g) head(g, null); else endJob();
  } else if (j.kind === 'garden') {
    if (j.t < 2.2) return true; j.t = 0;
    if (me.stamina < 1 || full('veg') && C.ripe(j.bed).length) { if (me.stamina >= 1) put('veg', 1); endJob(); return true; }
    const p = C.harvest(j.bed, me.x, me.z);
    if (p) { const v = VEG[j.bed]; spend(COST.crop); gain('veg', 1); hear('pick', p); for (let i = 0; i < 7; i++) throwBit(p.x, p.y + .15, p.z, i % 3 ? v.color : '#6bad48', 1.3); }
    else if (C.dry(j.bed).length && !j.wet) { j.wet = true; spend(COST.water); const b = BEDS[j.bed]; for (const q of C.dry(j.bed)) for (let i = 0; i < 2; i++) throwBit(q.x + (rand() - .5) * .2, .75, q.z + (rand() - .5) * .2, i ? '#8fe0ff' : '#d6f6ff', .5); C.water(j.bed); hear('water', b); popup('Watered', b.x, .9, b.z); }
    else endJob();
  } else if (j.kind === 'cat') {
    const c = j.pet; if (c === world.coop.cat && !j.n && !world.tom.call()) { endJob(); return true; } c.userData.joy = .6; if (c === world.coop.cat && world.tom.loot) { world.tom.loot = false; if (!full('fish')) me.fish++; popup('Got the fish back!'); tally(); save(); } if (!j.n) { j.n = 1; hear('meow', c.position); }
    if (j.t > j.n * .75) { popup('\u2665', c.position.x + (rand() - .5) * .5, .85, c.position.z); if (j.n % 2) hear('purr', c.position); j.n++; }
    if (j.t > 3.2) { found(c === world.coop.cat ? CAT : GUESTS[0]); if (time - petted > PET.every) { petted = time; me.stamina = Math.min(100, me.stamina + PET.gift); popup(`+${PET.gift} stamina`); } endJob(); me.wait = .8; if (rand() < .6) say(any(SAY.cat)); }
  } else if (j.kind === 'eggs') {
    if (j.egg) {
      if (j.t < .6) return true; if (C && world.coop.take(j.egg)) { spend(COST.egg); gain('eggs', j.egg.kind.worth, j.egg.kind); hear('egg', j.egg); for (let i = 0; i < 6; i++) throwBit(j.egg.x, .15, j.egg.z, i % 2 ? '#fff3dc' : '#ffd45e', 1.1); }
      const next = !j.once && --j.left > 0 && me.stamina >= 1 && !full('eggs') && eggWork(); if (next) { Object.assign(j, next); if (j.hen) j.hen.held = true; head(j.at, null); } else endJob();
    } else if (!j.zapped) {
      const h = j.hen; h.held = true; if (Math.hypot(h.x - me.x, h.z - me.z) > 1.7 && !j.again) { j.again = true; j.at = beside(h.x, h.z, 1.05); head(j.at, null); return true; }
      if (j.t < .3) return true; j.zapped = true; spend(COST.zap); me.spell = h; me.hit = false; me.cast = .001; hear('zap', h);
    } else if (j.hen.air < 0 && j.hen.laid) { const e = j.hen.laid; j.again = false; if (world.coop.eggs.includes(e)) { Object.assign(j, toEgg(e)); j.zapped = false; head(j.at, null); } else endJob(); }
    else if (j.t > 6) endJob();
  } else if (j.kind === 'fish') {
    if (!j.phase) { if (me.stamina < 1 || j.left < 1 || full('fish')) { if (full('fish')) put('fish', 1); endJob(); return true; } j.fish = C.lure(...j.float); if (!j.fish) { endJob(); return true; } j.phase = 'throw'; j.t = 0; hear('throw', me); j.bite = 12 + rand() * 22; }
    else if (j.phase === 'throw' && j.t > .8) { j.phase = 'wait'; j.t = 0; hear('plop', bobAt(j)); for (let i = 0; i < 5; i++) throwBit(j.float[0], .02, j.float[1], '#d8fbf3', .7); }
    else if (j.phase === 'wait' && j.t > j.bite && Math.hypot(j.fish.x - j.float[0], j.fish.z - j.float[1]) < .3) { j.phase = 'bite'; j.t = 0; hear('bite', bobAt(j)); popup('!', j.float[0], .35, j.float[1]); }
    else if (j.phase === 'bite' && j.t > .55) { j.phase = 'pull'; j.t = 0; hear('splash', bobAt(j)); j.fish.state = 'hooked'; j.from = [j.fish.x, j.fish.z]; for (let i = 0; i < 12; i++) throwBit(j.fish.x, .02, j.fish.z, i % 2 ? '#d8fbf3' : '#7fd6dc', 1.5); }
    else if (j.phase === 'pull' && j.t > .8) { j.phase = 'show'; j.t = 0; spend(COST.fish); gain('fish', j.fish.kind.worth, j.fish.kind); hear('fish', me); }
    else if (j.phase === 'show' && j.t > .9) { C.take(j.fish); j.fish = null; j.phase = ''; j.left--; }
  } else if (me.perch >= 1) { // bed or swing
    me.stamina = Math.min(100, me.stamina + dt * REST * RESTS[j.kind] * (1 + COZY * (cozy().level - 1)) * power('rest') * (1 + bonus('rest')));
    if (j.kind === 'fire') { const o = j.item; if (!o.lit) { endJob(); return true; } }
    if (j.kind === 'bed' && (zzz -= dt) < 0) { zzz = 1.7; if ((snore = !snore)) hear('sleep', me); popup('z', BED.lie[0] + .15, 1.25, BED.lie[2] - 1.0); }
    if (j.idle ? me.stamina >= 40 && j.t > 25 && frames % 30 === 0 && chores().length : me.stamina >= 100 && (!j.cure || me.life > (j.cure === 2 ? .95 : .8))) { if (!j.idle && me.auto && !chores().length) j.idle = true; else { { if (!j.idle && rand() < .5) say(any(SAY.awake)); endJob(); me.wait = .2; } } }
  }
  return true;
}
function breathe(dt, moving) { // stamina outside of the chores, and the panel that shows it
  if (frames % 14 === 0) { // rare things glitter
    for (const f of world.chores.fish) if (f.kind.rare && f.g.visible) throwBit(f.g.position.x + (rand() - .5) * .3, f.g.position.y + .08, f.g.position.z + (rand() - .5) * .3, rand() < .5 ? f.kind.b : '#ffffff', .7);
    for (const e of world.coop.eggs) if (e.kind.id === 'golden') throwBit(e.x + (rand() - .5) * .25, .3, e.z + (rand() - .5) * .25, rand() < .5 ? '#ffd45e' : '#ffffff', .8);
  }
  if (me.life < 1 && !below) heal(dt / (resting() && me.perch >= 1 ? 150 : 600)); if (moving) spend(COST.walk * dt); else if (!me.job && !me.cast) me.stamina = Math.min(100, me.stamina + dt * .1 * power('rest') * (1 + bonus('rest')));
  if (me.hold > 0 && !keys.size && !steer && !me.path.length && !me.job && !me.cast) me.hold -= dt; else if (keys.size) me.hold = STEER;
  for (const h of world.coop.hens) if (h.bump) { h.bump = false; hear('land', h); popup('Pop!', h.x, .6, h.z); for (let i = 0; i < 12; i++) throwBit(h.x, .2, h.z, i % 3 ? '#fffaf0' : '#e8dccc', 1.2); }
  if (frames % 8) return; if (frames % 64 === 0 && !$('descent').hidden) placard(); const j = me.job, left = Math.round(me.stamina), text = jog.fall ? 'Seeing stars' : j ? j.kind === 'eggs' && j.hen && j.there ? 'Zapping a hen' : j.kind === 'cook' && j.dish === 'comb' && j.there ? 'Brewing a potion' : j.eat ? 'Having a meal' : j.idle && j.there ? { mow: 'Waiting for grass', fish: 'Waiting for fish', garden: 'Waiting for vegetables', eggs: 'Waiting for the hens', dig: 'Waiting for Etherite', honey: heaven.rain > .3 ? 'Waiting for the rain to stop' : 'Waiting for honeycombs' }[only()] || 'Taking a break' : DOING[j.kind][j.there ? 1 : 0] : me.cast ? 'Casting' : moving ? jog.run > .5 ? 'Running' : 'Walking' : me.auto && me.hold <= 0 ? 'Looking around' : me.auto && !trying ? `Back to work in ${Math.ceil(me.hold)} s` : 'Waiting for you';
  if ($('doing').textContent !== text) $('doing').textContent = text; $('left').textContent = left; $('hp').textContent = `${hp()} / ${maxHp()}`; { const n = me.meals.fish + me.meals.eggs + me.meals.veg; for (const [id, v] of [['qfoods', n], ['qsips', me.potions]]) if ($(id).textContent !== String(v)) { $(id).textContent = v; $(id).parentNode.classList.toggle('none', !v); } } $('hpbar').style.transform = `scaleX(${me.life})`; crewLook(); { const l = rank(), t = `Level ${l.level}`; if ($('lv').textContent !== t) $('lv').textContent = t; $('lvbar').style.transform = `scaleX(${l.next ? l.xp / l.next : 1})`; $('rank').title = l.next ? `${num(l.xp)} of ${num(l.next)} EXP. It comes from the dungeon. Every level: +${LEVEL_HP} HP and +1% damage` : 'The highest level'; } $('fill').style.transform = `scaleX(${me.stamina / 100})`; $('life').classList.toggle('low', left < 25); $('life').classList.toggle('rest', !!resting() && me.perch > .5);
}
// body, seat and tools for the job at hand
let bent = 0, bentKind = '';
function thrown(sway) { // Kilativ pushed too hard: off the swing, in a high bow into the grass
  sway.wild = false; sway.push = 0; endJob(); jog.dive = end.clone(); jog.fall = .001; jog.left = 0; jog.calm = 70; me.book['n:fall'] = (me.book['n:fall'] || 0) + 1; me.perch = 0; me.seat = ''; me.path = []; me.face = null; [me.x, me.z] = [SWING.seat[0], SWING.seat[1] + 1.62]; me.a = SWING.face; me.wait = 1.5; popup('Waaaah!', end.x, end.y + 1.6, end.z); hear('cast');
}
function act(dt) {
  if (world.stage) { rod.visible = line.visible = bob.visible = false; poseAct(look, '', 0, 0); return; }
  if (jog.dive && jog.fall > 0 && jog.fall < DIVE) { const f = jog.fall / DIVE; hero.position.lerpVectors(jog.dive, tmp.copy(hero.position), f); hero.position.y += 2.6 * f * (1 - f); } // through the air
  const j = me.job, sit = resting() && j.there; look.userData.rope = 0; look.userData.fire = false; look.userData.leave = !sit; if (sit && me.perch === 0) { me.seat = j.kind; me.bench = j.item; }
  me.perch = clamp(me.perch + (sit && me.seat === j.kind ? 1 : -1) * dt / .7);
  world.ride(me.seat === 'swing' ? smooth(0, 1, me.perch) : 0); world.cover.visible = me.seat === 'bed' && me.perch > .85;
  if (me.perch > 0) {
    const k = smooth(0, 1, me.perch), arc = Math.sin(k * Math.PI) * .25;
    if (me.seat === 'bed') { qb.setFromAxisAngle(tmp.set(1, 0, 0), -Math.PI / 2); end.set(...BED.lie); poseAct(look, 'sleep', k, time); }
    else if (me.seat in RESTS && me.seat !== 'swing') { const o = me.bench, [sx, sy, sz, st] = o.def.seat, [wx, wz] = world.decor.world(o, sx, sz), lie = !!o.def.lie; end.set(wx, o.g.position.y + sy + (lie ? .1 : -.62 * map.size + .055), wz); qb.setFromAxisAngle(UP, o.a + st + (lie ? Math.sin(time) * .03 : 0)); if (lie) qb.multiply(qa.setFromAxisAngle(tmp.set(1, 0, 0), -Math.PI / 2 + .1)); look.userData.fire = !lie && me.seat === 'fire'; poseAct(look, lie ? 'sleep' : 'sit', k, time, lie ? 0 : Math.sin(time * .9) * .15); }
    else { const s = world.swing, way = Math.sign(Math.cos(s.userData.sway.at)); if (way !== swung) { swung = way; hear('creak', me, way > 0); } s.updateWorldMatrix(true, false); s.localToWorld(end.set(0, -1.84 - .62 * map.size, .1)); qb.copy(s.quaternion).multiply(qa.setFromAxisAngle(UP, SWING.face)); look.userData.rope = smooth(.35, 1, me.perch); poseAct(look, 'sit', k, time, -Math.sin(s.userData.sway.at)); if (me.perch >= 1 && s.userData.sway.wild && s.rotation.x < -.6) { hero.quaternion.copy(qb); hero.position.copy(end); thrown(s.userData.sway); return; } }
    qa.copy(hero.quaternion); hero.quaternion.copy(qa).slerp(qb, k); hero.position.lerp(end, k); hero.position.y += arc; rod.visible = line.visible = bob.visible = false; return;
  }
  me.seat = ''; const on = j && j.there && (j.kind === 'fish' || j.kind === 'garden' || j.kind === 'eggs' && j.egg || j.kind === 'cat' || j.kind === 'build' || j.kind === 'stars' || j.kind === 'cook' || j.kind === 'store' || j.kind === 'honey' || j.kind === 'dig' || j.step || j.held); if (on) bentKind = j.held || j.eat ? 'hold' : j.kind === 'dig' ? 'dig' : j.kind === 'honey' ? 'reach' : j.step ? j.step : j.kind === 'fish' ? 'fish' : 'garden'; bent += ((on ? j.kind === 'stars' ? .55 : 1 : 0) - bent) * (1 - Math.exp(-dt * 9)); if (bent < .01) bent = 0;
  const fishing = j?.kind === 'fish' && j.there && j.phase, q = j?.kind === 'dig' ? j.t * digSpeed() / SWING_T % 1 : 0, p = !on ? 0 : j.step ? j.beat : j.kind === 'dig' ? q < .62 ? 1 - smooth(0, .6, q) : smooth(.65, .85, q) : j.kind === 'stars' ? 0 : j.kind === 'honey' ? Math.abs(Math.sin(j.t * 1.57)) : j.kind === 'store' ? (j.show ? .15 : Math.abs(Math.sin(j.t * 2.6))) : j.kind === 'cook' ? Math.sin(j.t * (j.eat ? 7 : 2)) * (j.eat ? .8 : .25) : j.kind === 'garden' || j.kind === 'build' ? Math.abs(Math.sin(j.t / 1.1 * Math.PI)) : j.kind !== 'fish' ? Math.sin(j.t / .55 * Math.PI) : j.phase === 'throw' ? Math.sin(Math.min(1, j.t / .5) * Math.PI) : j.phase === 'pull' ? smooth(0, .4, j.t) : j.phase === 'show' ? 1 - smooth(.5, .9, j.t) : 0;
  poseAct(look, bent ? bentKind : '', bent, time, p); rod.visible = !!(on && j.kind === 'fish'); line.visible = bob.visible = !!fishing; if (!rod.visible) return;
  hero.updateMatrixWorld(true); look.userData.N.handL.getWorldPosition(hand); const fx = Math.sin(me.a), fz = Math.cos(me.a), lift = .5 + p * .75;
  tip.set(hand.x + fx * (.85 - p * .75), hand.y + lift, hand.z + fz * (.85 - p * .75)); stretch(rod, hand, tip); if (!fishing) return;
  const [bx, bz] = j.float, w = WATER_Y + .04;
  if (j.phase === 'throw') { const k = smooth(.35, .8, j.t); bob.position.set(lerp(tip.x, bx, k), lerp(tip.y - .25, w, k * k) + Math.sin(k * Math.PI) * .35, lerp(tip.z, bz, k)); }
  else if (j.phase === 'wait') bob.position.set(bx, w + Math.sin(time * 2.4) * .012, bz);
  else if (j.phase === 'bite') bob.position.set(bx, w - .05 + Math.sin(j.t * 30) * .03, bz);
  else { const k = j.phase === 'show' ? 1 : smooth(0, .8, j.t), f = j.fish; sw.set(me.x + fx * .5, me.y + .95, me.z + fz * .5); bob.position.set(lerp(j.from[0], sw.x, k), lerp(w, sw.y, k) + Math.sin(k * Math.PI) * .5, lerp(j.from[1], sw.z, k)); f.g.position.copy(bob.position); f.g.position.y -= .2 * k; f.g.rotation.set(-1.4 * k, me.a + 1.3, Math.sin(time * 16) * .3); f.g.scale.setScalar(1.35 * (f.kind.size || 1)); f.g.userData.tail.rotation.y = Math.sin(time * 22) * .6; f.x = j.float[0]; f.z = j.float[1]; }
  stretch(line, tip, bob.position);
}

// ---------------------------------------------------------------- frame
const spring = (t) => (t <= 0 ? 0.0001 : t >= 1.6 ? 1 : 1 - Math.exp(-5.2 * t) * Math.cos(9.5 * t));
const grow = (t) => world.grow({ block(o) { const c = spring(t / 1.1); o.scale.set(lerp(.4, 1, c), Math.max(c, .001), lerp(.4, 1, c)); o.position.y = -H * (1 - c); }, sprout(o, d) { const s = spring(t - d); o.visible = t > d; o.scale.set(lerp(.6, 1, s), Math.max(s, .001), lerp(.6, 1, s)); }, after(o, d) { o.visible = t > d; } });
let shadowAge = 0, post = null, drawn = null, frames = 0, busy = false; MAPS.cottage.begin = kept.me || still ? 20 : 0;
const tally = () => { $('what').textContent = map.label; $('count').textContent = me[map.purse || map.key].toLocaleString('en-US'); for (const k of ['life', 'bag']) $(k).hidden = !!world.stage; settleBox(); stale = true; reward(); guide(); const any = KINDS.some(full), word = any ? 'Bag full' : 'Bag', name = $('bag').lastElementChild; $('bag').classList.toggle('can', any); if (name.textContent !== word) name.textContent = word; forge(); doll(); if (!$('sack').hidden) unpack(); shelf(); };
async function travel(id) {
  if (busy || map === MAPS[id]) return; busy = true;
  const to = MAPS[id]; $('msg').textContent = id === 'bay' ? 'Sailing to Whale Bay\u2026' : 'Walking home\u2026'; $('load').hidden = false; document.body.classList.remove('on');
  try {
    await new Promise((ok) => setTimeout(ok, 60)); // lets the message appear before the work begins
    if (!to.world) { const m = await to.load(); to.world = m.createWorld(still); Object.assign(to, { free: m.free, route: m.route, floorAt: m.floorAt, PLACES: m.PLACES, hit: m.hit, at: m.START }); if (still) to.begin = 20; }
    endJob(); me.perch = 0; map.at = [me.x, me.z]; map = to; world = to.world; [me.x, me.z] = to.at; me.y = map.floorAt(me.x, me.z); me.path = []; me.cast = 0; me.v = 0; me.face = null; me.wait = 1.5; mark.visible = glow.visible = false; lastPlace = -1;
    (world.stage ? world.root : scene).add(actors); TARGET.y = map.middle; focus.copy(TARGET); camera.far = map.far; armory(false); resize();
    Object.assign(view, { yaw: map.yaw - (map.begin ? .3 : 1.2), tYaw: map.yaw, pitch: .8, tPitch: .56, zoom: .8, tZoom: view.close ? 2.5 : 1 });
    warm = 3; stage = 20; tally(); keys.clear(); document.querySelectorAll('[data-map]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.map === id));
  } catch (e) { console.error(e); $('load').hidden = true; document.body.classList.add('on'); }
  busy = false;
}
document.querySelectorAll('[data-map]').forEach((b) => { b.onclick = () => travel(b.dataset.map); });
function settle() { map.settled = true; if (world.stage) return; sun.shadow.autoUpdate = false; sun.shadow.needsUpdate = true; const walk = (o) => { if (world.moving.includes(o)) return; o.updateMatrix(); o.matrixAutoUpdate = false; o.children.forEach(walk); }; world.root.children.forEach(walk); }
const desk = self.desktop, lively = () => document.hasFocus() || document.body.classList.contains('over'); // desktop: true while somebody is looking at the window
function frame(now) {
  if (lite && now - last < 29) return; // 30 pictures a second
  if (desk && now - last < (lively() ? 12 : 29)) return; // the desktop window stays open all day: about 60 pictures a second, 30 while something else is in use
  if (!desk || lively()) pace(now - (last || now)); const dt = Math.min((now - (last || now)) / 1000, .05); last = now; tick(dt);
}
{ // behind another window or tab nothing is drawn, but the hero keeps working. Browsers then wake a page only once a second, later once a minute
  let was = 0; const catchUp = () => {
    if (halted) return; const now = performance.now(), gap = Math.min(75, (now - was) / 1000);
    if (was && stage > 8 && !warm && !world.stage) { for (let t = gap; t > 0; t -= .1) { const dt = Math.min(t, .1); time += dt; frames++; live(dt); world.update(time + 40, dt, stage, view.yaw, inside() ? 1 : 0, false); if (below) deep.step(dt, false); } daylight(gap); gardenLife(.1); listen(); }
    was = document.hidden ? now : 0;
  };
  setInterval(catchUp, 1000); document.addEventListener('visibilitychange', () => { if (document.hidden) was = performance.now(); else catchUp(); });
}
const beside2 = () => !$('armory').hidden ? $('armory') : !$('doll').hidden ? $('doll') : !$('fitting').hidden ? $('fitting') : null; // the window next to which the hero is shown
function tick(dt) {
  time += dt; if (!warm) stage += dt; frames++;
  U.time.value = time + 40; U.grow.value = stage; if (trying) pose4(); if (snap) pose5(dt);
  if (!world.stage) { daylight(dt); gardenLife(dt); }
  if (below) { let a = 0, b = 0; for (const k of keys) { a += WALK[k][0]; b += WALK[k][1]; } if (thumb) { a += thumb.a; b += thumb.b; } deep.steer(a, b); live(dt); world.update(time + 40, dt, stage, view.yaw, 0, false); listen(); deep.step(dt); return; }
  U.show.value = warm ? 0 : U.show.value + (1 - U.show.value) * (1 - Math.exp(-dt * 2.2)); U.veil.value = warm ? 1 : 0;
  if (!map.settled && !warm) { if (stage < 6) grow(stage); else { grow(20); settle(); } }
  const ready = stage > 2.2; hero.visible = ready || !!warm;
  listen(); if (ready) live(dt); else { hero.position.set(me.x, me.y = map.floorAt(me.x, me.z), me.z); hero.rotation.y = me.a; poseHero(look, time, 0, 0, 0); }
  look.scale.setScalar(map.size * (warm ? 1 : spring((stage - 2.2) / 1.1))); warping(dt); if (ready) flutter(look, dt, { wind: world.stage ? .8 : map.indoors(me.x, me.z) ? .1 : 1 + .5 * heaven.rain });
  // camera
  const ease = 1 - Math.exp(-dt * 12), slow = 1 - Math.exp(-dt * (stage < 5 ? 1.6 : 4.5));
  view.yaw += (view.tYaw - view.yaw) * ease; view.pitch += (view.tPitch - view.pitch) * ease;
  if (stage > 2.6 || warm === 0 && kept.view && !world.stage) view.zoom += (view.tZoom - view.zoom) * slow; else view.zoom += (1 - view.zoom) * slow;
  const eye = place || me, f = smooth(1.05, 1.7, view.zoom); focus.lerp(spot.set(lerp(TARGET.x, eye.x, f), lerp(TARGET.y, me.y + .55, f), lerp(TARGET.z, eye.z, f)).addScaledVector(up, beside2() && innerWidth <= 640 ? (trying ? -.66 : -.42) * camera.top / view.zoom : snap ? -.2 * camera.top / view.zoom : 0).addScaledVector(right, beside2() && innerWidth > 640 ? f * (beside2().offsetWidth + 16) / innerWidth * camera.right / view.zoom : 0), 1 - Math.exp(-dt * 4)); // the hero stays in the part of the picture that the armory leaves free
  aim(); if (ready && stage > 5) chat(dt);
  shadowAge += dt; if (map.settled && shadowAge > (lite ? .16 : .05)) { sun.shadow.needsUpdate = true; shadowAge = 0; }
  if (world.stage) { world.update(time + 40, dt, stage, view.yaw, view.zoom); (drawn ||= createCelPost(renderer, camera)).show.value = U.show.value; drawn.render(world.stage); }
  else {
  const nearDoor = Math.hypot(me.x - HOUSE.x - HOUSE.door, me.z - HOUSE.z - HOUSE.d / 2) < 1.05;
  world.update(time + 40, dt, stage, view.yaw, inside() ? 1 : 0, nearDoor);
  lamps.forEach((l, i) => { l.intensity = l.userData.base * heaven.now.lamp * clamp((stage - 2.2) / .8) * (1 + Math.sin(time * 7 + i * 2) * .035 + Math.sin(time * 2.3 + i) * .06); });
  if (!post) { // the shadow map exists after one plain render; the world's own materials are made for the pass in post.js, so only a speck is drawn here
    const shown = scene.children.filter((o) => !o.isLight && o.visible), speck = new THREE.Mesh(new THREE.PlaneGeometry(.001, .001), new THREE.MeshLambertMaterial()); speck.receiveShadow = speck.castShadow = true; speck.frustumCulled = false;
    shown.forEach((o) => { o.visible = false; }); scene.add(speck); renderer.render(scene, camera); scene.remove(speck); shown.forEach((o) => { o.visible = true; });
    post = createPost(renderer, scene, camera, sun); }
  highlight(dt); post.render(quality()); if (snap?.take) shutter();
  }
  if (warm && !--warm) { stage = map.begin; map.begin = 20; if (stage < 6) grow(0); $('load').hidden = true; document.body.classList.add('on'); }
  if (frames % 20 === 0 && !$('heaven').hidden) { const h = heaven.hour, part = h < 5 || h >= 19.6 ? 'Night' : h < 8.5 ? 'Morning' : h < 16.8 ? 'Day' : 'Evening', text = `${part}, ${{ clear: 'clear sky', rain: 'raining', snow: 'snowing' }[heaven.kind]}`; if ($('now').textContent !== text) $('now').textContent = text; }
  if (frames % 20 === 0) $('home').lastElementChild.textContent = world.event ? 'Call whale' : map.indoors(me.x, me.z) ? 'Go outside' : 'Go inside';
}
hot?.snapshot?.(() => ({ me: { tour: me.tour, ask: me.ask, pin: me.pin, grow: me.grow, first: me.first, x: me.x, z: me.z, a: me.a, auto: me.auto, mode: me.mode, stamina: me.stamina, coins: me.coins, fish: me.fish, veg: me.veg, eggs: me.eggs, up: me.up, book: me.book, own: me.own, put: me.put, look: me.look, pal: me.pal, box: me.box, eth: me.eth, comb: me.comb, potions: me.potions, meals: me.meals, even: me.even, sells: me.sells, locks: me.locks, fits: me.fits, fit: me.fit, made: me.made, tools: me.tools, life: me.life, crew: me.crew, deep: me.deep, grass: me.grass, pearls: me.pearls, gear: me.gear }, view: { yaw: view.tYaw, tYaw: view.tYaw, pitch: view.tPitch, tPitch: view.tPitch, zoom: view.zoom, tZoom: view.tZoom, close: view.close } }));
stock(); wear(me.gear); homecoming(); tally(); save(); setMode(me.mode); $('near').setAttribute('aria-pressed', view.close); $('look').setAttribute('aria-pressed', hd); if (!kept.view) view.tZoom = 2.5; if (me.tour === 0 && me.grass < 1 && me.coins < 1) howto2(true);
addEventListener('resize', resize); resize();
if (self.TEST) self.G = { photo, jog, descend, ascend, judge, setLite, quality, get warp() { return warp; }, get falling() { return falling; }, get below() { return below; }, get snap() { return snap; }, present, warmer, handOver, setFeast: (id) => { feastNow = FEASTS.find((f) => f.id === id) || null; feastLife.on = true; MAPS.cottage.world.feast.set(feastNow); }, invite, friendly, bond, get guest() { return caller(); }, fitting, get trying() { return trying; }, howto2, touch, reward, finds, jot, lunch2: () => lunch(), advise, nurture, get diary() { return diary; }, goal, spare, surplus, trade, outfit, refit, get steps() { reckon(); return steps; }, rollSpecial, SPECIAL, stepIn, locked, unfound, lunch, eat, order, stocked, drawCard, edible, resume, bonus, get deck() { return deck; }, climb, terms, eagerOk, choose2: () => choose(), rank, power4, short, needAt, BOSSES, book, get deep() { return deep; }, get below() { return below; }, get run() { return run; }, descend, ascend, descent, placard, planAt, fighter, odds, eager, planFloor, bestPair, pairFor, prize, guess, Fight, SOLID, NEWS, al, setLv, harden, hpOf, costFor, giftText, sum, mineCost, nextCost, WEAPONS, get brim() { return brim; }, sellHalf, bless, packed, vault, shelf, rigs, wares, share, scarce, rates, sip, raid, chores, JOB, flip, crewJob, bring, space, wl, mineLv, digPower, perOre, temper, deepen, choice: (c) => { chosen = c; forge(); }, party, joinDance, hurt, hp, maxHp, heal, boss, hire, wage, dig, craft, forge, armory, look: () => look, gift: () => gift, target, pick, hot: () => hot2, point(x, y) { mouse = x === null ? null : [x, y]; }, cap, full, carried, store, sack, visitChest, gain, tally, arrange, shift, cozy, rest, stargaze, keep, chase, cook, kitchen, settleBunny, visitWay, aside, bun, heaven, choose, daylight, get post() { return post; }, tick(d) { renderer._nodes.nodeFrame.update(); tick(d); }, live, me, view, world, startJob, setMode, work, map: () => map, wear, go, cast, setAuto, scene, renderer, skip() { stage = 20; U.show.value = 1; }, get focus() { return focus; } };
else renderer.setAnimationLoop(frame);
