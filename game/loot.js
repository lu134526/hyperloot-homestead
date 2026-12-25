// The 75 pieces of clothing of Loot, as drawn by HyperLoot (CC0), and where each one is in this game: [slot, set].
// makeHero({ [slot]: set }) puts it on; img/gear/<set>-<slot>.png is its picture. The names are those of the files in hyperloot-assets.
// 'hard', 'wayfarer' and 'linen' are no sets: they hold the loose pieces that match nothing else, shown as Other.
// The three neck pieces and five rings are in jewels.js (JEWELS); makeHero({ neck, ring }) puts them on.
export const LOOT = {
  // head
  'ancient-helm': ['head', 'holy'], 'ornate-helm': ['head', 'ornate'], 'great-helm': ['head', 'plate'], 'full-helm': ['head', 'chain'], 'helm': ['head', 'ring'],
  'demon-crown': ['head', 'demon'], 'dragons-crown': ['head', 'dragon'], 'war-cap': ['head', 'studded'], 'leather-cap': ['head', 'hard'], 'cap': ['head', 'wayfarer'],
  'crown': ['head', 'royal'], 'divine-hood': ['head', 'divine'], 'silk-hood': ['head', 'arcane'], 'linen-hood': ['head', 'obsidian'], 'hood': ['head', 'crimson'],
  // chest
  'holy-chestplate': ['chest', 'holy'], 'ornate-chestplate': ['chest', 'ornate'], 'plate-mail': ['chest', 'plate'], 'chain-mail': ['chest', 'chain'], 'ring-mail': ['chest', 'ring'],
  'demon-husk': ['chest', 'demon'], 'dragonskin-armor': ['chest', 'dragon'], 'studded-leather-armor': ['chest', 'studded'], 'hard-leather-armor': ['chest', 'hard'], 'leather-armor': ['chest', 'wayfarer'],
  'divine-robe': ['chest', 'divine'], 'silk-robe': ['chest', 'arcane'], 'linen-robe': ['chest', 'obsidian'], 'robe': ['chest', 'crimson'], 'shirt': ['chest', 'royal'],
  // waist
  'ornate-belt': ['waist', 'ornate'], 'war-belt': ['waist', 'holy'], 'plated-belt': ['waist', 'plate'], 'mesh-belt': ['waist', 'chain'], 'heavy-belt': ['waist', 'hard'],
  'demonhide-belt': ['waist', 'demon'], 'dragonskin-belt': ['waist', 'dragon'], 'studded-leather-belt': ['waist', 'ring'], 'hard-leather-belt': ['waist', 'studded'], 'leather-belt': ['waist', 'wayfarer'],
  'brightsilk-sash': ['waist', 'divine'], 'silk-sash': ['waist', 'royal'], 'wool-sash': ['waist', 'arcane'], 'linen-sash': ['waist', 'obsidian'], 'sash': ['waist', 'crimson'],
  // hand
  'holy-gauntlets': ['hand', 'holy'], 'ornate-gauntlets': ['hand', 'ornate'], 'gauntlets': ['hand', 'plate'], 'chain-gloves': ['hand', 'chain'], 'heavy-gloves': ['hand', 'ring'],
  'demons-hands': ['hand', 'demon'], 'dragonskin-gloves': ['hand', 'dragon'], 'studded-leather-gloves': ['hand', 'studded'], 'hard-leather-gloves': ['hand', 'hard'], 'leather-gloves': ['hand', 'wayfarer'],
  'divine-gloves': ['hand', 'divine'], 'silk-gloves': ['hand', 'arcane'], 'wool-gloves': ['hand', 'linen'], 'linen-gloves': ['hand', 'obsidian'], 'gloves': ['hand', 'royal'],
  // foot
  'holy-greaves': ['foot', 'holy'], 'ornate-greaves': ['foot', 'ornate'], 'greaves': ['foot', 'plate'], 'chain-boots': ['foot', 'chain'], 'heavy-boots': ['foot', 'ring'],
  'demonhide-boots': ['foot', 'demon'], 'dragonskin-boots': ['foot', 'dragon'], 'studded-leather-boots': ['foot', 'studded'], 'hard-leather-boots': ['foot', 'hard'], 'leather-boots': ['foot', 'wayfarer'],
  'divine-slippers': ['foot', 'divine'], 'silk-slippers': ['foot', 'arcane'], 'wool-shoes': ['foot', 'linen'], 'linen-shoes': ['foot', 'obsidian'], 'shoes': ['foot', 'royal'],
};