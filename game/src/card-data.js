// card-data.js — the Ember Court card pool, suits, rivals and relics.
// Four suits, each with a colour, an icon glyph and a mechanical identity:
//   Ember  — direct damage and Burn (damage over the turn boundary)
//   Tide   — drawing cards and Shield (absorbs damage before life)
//   Thorn  — Guard units and Mend (healing hero and units)
//   Star   — Rally chains: same-suit cards played in a row grow stronger
// 36 unique cards: 24 units, 9 spells, 3 relic-cards. Every card names a
// procedural art motif (`art`) that render-cards.js draws on canvas, so
// no two cards look alike and no image files are needed.

export const SUITS = {
  ember: {
    id: 'ember',
    name: 'Ember',
    icon: '◆',
    color: '#ff7a3c',
    dark: '#7a2d12',
    light: '#ffd9b0',
    motto: 'Burn the court down.',
  },
  tide: {
    id: 'tide',
    name: 'Tide',
    icon: '≈',
    color: '#3cb6ff',
    dark: '#144a73',
    light: '#c4ecff',
    motto: 'Drown them in answers.',
  },
  thorn: {
    id: 'thorn',
    name: 'Thorn',
    icon: '♣',
    color: '#57d977',
    dark: '#1d5c2e',
    light: '#d2ffd9',
    motto: 'Root, guard, outlast.',
  },
  star: {
    id: 'star',
    name: 'Star',
    icon: '★',
    color: '#c792ff',
    dark: '#4b2a7a',
    light: '#eedcff',
    motto: 'Chain the constellations.',
  },
};

export const SUIT_ORDER = ['ember', 'tide', 'thorn', 'star'];

export const RARITIES = {
  common: { name: 'Common', frame: '#9aa3ad', gem: '#cfd6dd' },
  rare: { name: 'Rare', frame: '#4da3ff', gem: '#bfe0ff' },
  epic: { name: 'Epic', frame: '#c792ff', gem: '#eedcff' },
  legend: { name: 'Legend', frame: '#ffb52e', gem: '#fff0c2' },
};

// Keyword glossary shown in How to Play and the inspect panel.
//   guard  — opposing units in this lane must attack this unit first
//   pierce — excess damage past a killed unit carries to the hero
//   burn   — at the start of its owner's turn the unit takes burn damage
//   mend   — heals when played (hero and/or friendly units)
//   draw   — draw extra cards when played
//   rally  — gains +1/+1 for each same-suit card played earlier this turn
//   shield — a bubble that absorbs damage before health/life
export const KEYWORDS = {
  guard: 'Guard — enemies in this lane must strike this unit first.',
  pierce: 'Pierce — excess damage carries through to the hero.',
  burn: 'Burn — takes damage at the start of its owner\u2019s turn.',
  mend: 'Mend — restores life when played.',
  draw: 'Draw — draw extra cards when played.',
  rally: 'Rally — +1/+1 per same-suit card played earlier this turn.',
  shield: 'Shield — absorbs damage before health or life.',
};

function unit(id, name, suit, cost, atk, hp, rarity, art, keywords, text, extra = {}) {
  return { id, name, suit, cost, atk, hp, rarity, art, keywords, text, type: 'unit', ...extra };
}
function spell(id, name, suit, cost, rarity, art, keywords, text, effect) {
  return { id, name, suit, cost, atk: 0, hp: 0, rarity, art, keywords, text, type: 'spell', effect };
}
function relicCard(id, name, suit, cost, rarity, art, text, effect) {
  return { id, name, suit, cost, atk: 0, hp: 0, rarity, art, keywords: [], text, type: 'relic', effect };
}

export const CARDS = [
  // ---- Ember: fire, burn, pierce -------------------------------------
  unit('cinder-imp', 'Cinder Imp', 'ember', 1, 2, 1, 'common', 'imp', [],
    'A spark with opinions.'),
  unit('ash-lancer', 'Ash Lancer', 'ember', 2, 3, 2, 'common', 'knight', ['pierce'],
    'Pierce. Its lance never cools.'),
  unit('coal-hound', 'Coal Hound', 'ember', 2, 2, 3, 'common', 'hound', ['burn'],
    'Burn 1 to the foe it bites.'),
  unit('furnace-knight', 'Furnace Knight', 'ember', 4, 5, 4, 'rare', 'knight', ['pierce'],
    'Pierce. Armour like a kiln door.'),
  unit('magma-golem', 'Magma Golem', 'ember', 5, 6, 7, 'epic', 'golem', ['guard'],
    'Guard. Slow, then suddenly everywhere.'),
  unit('pyre-dragon', 'Pyre Dragon', 'ember', 6, 8, 6, 'legend', 'dragon', ['pierce', 'burn'],
    'Pierce. Burn 2. The court\u2019s last candle.'),
  spell('kindle', 'Kindle', 'ember', 1, 'common', 'flame', [],
    'Deal 2 damage to a lane\u2019s foe.', { kind: 'damageLane', amount: 2 }),
  spell('wildfire', 'Wildfire', 'ember', 3, 'rare', 'flame', ['burn'],
    'Deal 2 damage to ALL rival units. Burn 1.', { kind: 'damageAllUnits', amount: 2, burn: 1 }),
  spell('meteor-edict', 'Meteor Edict', 'ember', 5, 'epic', 'meteor', [],
    'Deal 6 damage to the rival hero.', { kind: 'damageHero', amount: 6 }),

  // ---- Tide: draw, shield, tempo --------------------------------------
  unit('tide-sprite', 'Tide Sprite', 'tide', 1, 1, 2, 'common', 'sprite', ['draw'],
    'Draw 1 when played.'),
  unit('reef-warden', 'Reef Warden', 'tide', 3, 2, 5, 'common', 'crab', ['guard', 'shield'],
    'Guard. Shield 2.'),
  unit('mist-serpent', 'Mist Serpent', 'tide', 3, 4, 3, 'rare', 'serpent', [],
    'It is only weather, until it bites.'),
  unit('pearl-oracle', 'Pearl Oracle', 'tide', 4, 3, 5, 'rare', 'oracle', ['draw'],
    'Draw 2 when played.'),
  unit('abyss-whale', 'Abyss Whale', 'tide', 6, 7, 9, 'legend', 'whale', ['guard', 'shield'],
    'Guard. Shield 3. The deep, attending court.'),
  spell('undertow', 'Undertow', 'tide', 2, 'common', 'wave', [],
    'Deal 3 damage to a lane\u2019s foe.', { kind: 'damageLane', amount: 3 }),
  spell('glass-tide', 'Glass Tide', 'tide', 2, 'rare', 'wave', ['shield', 'draw'],
    'Shield 4 on your hero. Draw 1.', { kind: 'shieldHero', amount: 4, draw: 1 }),
  spell('floodgate', 'Floodgate', 'tide', 4, 'epic', 'gate', [],
    'Deal 4 damage to ALL rival units.', { kind: 'damageAllUnits', amount: 4 }),

  // ---- Thorn: guard, mend, growth --------------------------------------
  unit('briar-squire', 'Briar Squire', 'thorn', 1, 1, 3, 'common', 'squire', ['guard'],
    'Guard. Small shield, large heart.'),
  unit('moss-stag', 'Moss Stag', 'thorn', 3, 3, 5, 'common', 'stag', ['mend'],
    'Mend 2: heal your hero when played.'),
  unit('thorn-druid', 'Thorn Druid', 'thorn', 3, 2, 4, 'rare', 'druid', ['mend'],
    'Mend: heal all your units 2.', { mendUnits: 2 }),
  unit('ironbark', 'Ironbark Elder', 'thorn', 5, 5, 8, 'epic', 'treant', ['guard'],
    'Guard. It remembers every axe.'),
  unit('rose-fox', 'Rose Fox', 'thorn', 2, 3, 2, 'rare', 'fox', ['rally'],
    'Rally. Thorns where the petals were.'),
  unit('worldroot', 'Worldroot Titan', 'thorn', 6, 6, 11, 'legend', 'treant', ['guard', 'mend'],
    'Guard. Mend 4: heal your hero.'),
  spell('second-spring', 'Second Spring', 'thorn', 2, 'common', 'leaf', ['mend'],
    'Heal your hero 5.', { kind: 'healHero', amount: 5 }),
  spell('bramble-wall', 'Bramble Wall', 'thorn', 3, 'rare', 'wall', ['shield'],
    'Shield 3 on all your units.', { kind: 'shieldUnits', amount: 3 }),
  spell('overgrowth', 'Overgrowth', 'thorn', 4, 'epic', 'leaf', [],
    'Your units gain +2/+2.', { kind: 'buffUnits', atk: 2, hp: 2 }),

  // ---- Star: rally chains, combos ---------------------------------------
  unit('spark-moth', 'Spark Moth', 'star', 1, 2, 1, 'common', 'moth', ['rally'],
    'Rally. Drawn to brighter fires.'),
  unit('comet-rider', 'Comet Rider', 'star', 3, 4, 3, 'rare', 'rider', ['rally', 'pierce'],
    'Rally. Pierce.'),
  unit('void-owl', 'Void Owl', 'star', 2, 2, 3, 'common', 'owl', ['draw'],
    'Draw 1 when played. It has seen your hand.'),
  unit('nova-herald', 'Nova Herald', 'star', 4, 5, 4, 'epic', 'herald', ['rally'],
    'Rally. Announces the end, politely.'),
  unit('eclipse-queen', 'Eclipse Queen', 'star', 6, 7, 7, 'legend', 'queen', ['rally', 'shield'],
    'Rally. Shield 3. She dims the room to enter.'),
  unit('starfall-archer', 'Starfall Archer', 'star', 3, 3, 3, 'rare', 'archer', [],
    'Deals 2 damage to a lane\u2019s foe on arrival.', { arrivalDamage: 2 }),
  spell('omen', 'Omen', 'star', 1, 'common', 'omen', ['draw'],
    'Draw 2 cards.', { kind: 'draw', amount: 2 }),
  spell('supernova', 'Supernova', 'star', 5, 'epic', 'nova', [],
    'Deal 3 damage to ALL units. Draw 1.', { kind: 'damageAllBoth', amount: 3, draw: 1 }),

  // ---- Relic-cards: permanent court treasures ---------------------------
  relicCard('ember-crown', 'Ember Crown', 'ember', 3, 'epic', 'crown',
    'Your units have +1 Attack.', { kind: 'relic', relicId: 'ember-crown' }),
  relicCard('tide-chalice', 'Tide Chalice', 'tide', 3, 'epic', 'chalice',
    'Draw an extra card each turn.', { kind: 'relic', relicId: 'tide-chalice' }),
  relicCard('thorn-throne', 'Thorn Throne', 'thorn', 3, 'epic', 'throne',
    'Heal your hero 2 each turn.', { kind: 'relic', relicId: 'thorn-throne' }),
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

/** Cards offered in the between-court draft, by rarity weight. */
export const DRAFT_POOL = CARDS.filter((c) => c.rarity !== 'common' || c.cost >= 2);

/** Permanent relics a draft can also offer (distinct from relic-cards). */
export const RELICS = [
  { id: 'ember-crown', name: 'Ember Crown', suit: 'ember', icon: '♛',
    text: 'Your units have +1 Attack.' },
  { id: 'tide-chalice', name: 'Tide Chalice', suit: 'tide', icon: '♕',
    text: 'Draw an extra card each turn.' },
  { id: 'thorn-throne', name: 'Thorn Throne', suit: 'thorn', icon: '♜',
    text: 'Heal your hero 2 each turn.' },
  { id: 'star-lens', name: 'Star Lens', suit: 'star', icon: '✦',
    text: 'Rally chains grant +2/+2 instead of +1/+1.' },
  { id: 'candle-heart', name: 'Candle Heart', suit: 'ember', icon: '♥',
    text: '+6 maximum life, heal 6 now.' },
  { id: 'glass-anchor', name: 'Glass Anchor', suit: 'tide', icon: '⚓',
    text: 'Start each duel with Shield 6.' },
];
export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

/**
 * The five rival courts. Each rival has a hero portrait motif, a themed
 * deck recipe (card id -> copies), a life total, an AI skill level
 * (0 = careless, 1 = sharp) and taunts for the duel log.
 */
export const RIVALS = [
  {
    id: 'court-1', court: 'Court I — The Ash Parlour', name: 'Baron Cinders',
    title: 'Keeper of Small Fires', portrait: 'baron', suit: 'ember',
    life: 30, skill: 0.55,
    taunt: 'Mind the rug. It cost more than you.',
    deck: { 'cinder-imp': 3, 'ash-lancer': 3, 'coal-hound': 3, 'kindle': 2,
      'briar-squire': 2, 'tide-sprite': 2, 'spark-moth': 2, 'furnace-knight': 2,
      'omen': 1, 'wildfire': 1 },
  },
  {
    id: 'court-2', court: 'Court II — The Drowned Gallery', name: 'Lady Undertow',
    title: 'Duchess of the Deep End', portrait: 'lady', suit: 'tide',
    life: 25, skill: 0.5,
    taunt: 'Darling, you are already underwater.',
    deck: { 'tide-sprite': 2, 'reef-warden': 2, 'mist-serpent': 2, 'undertow': 2,
      'void-owl': 2, 'glass-tide': 1, 'pearl-oracle': 1, 'briar-squire': 2,
      'spark-moth': 2, 'cinder-imp': 2 },
  },
  {
    id: 'court-3', court: 'Court III — The Briar Conservatory', name: 'Warden Bramble',
    title: 'Gardener of Last Resorts', portrait: 'warden', suit: 'thorn',
    life: 34, skill: 0.7,
    taunt: 'Everything here bites. Even the chairs.',
    deck: { 'briar-squire': 3, 'moss-stag': 3, 'thorn-druid': 3, 'rose-fox': 2,
      'second-spring': 2, 'bramble-wall': 2, 'ironbark': 2, 'coal-hound': 2, 'overgrowth': 1 },
  },
  {
    id: 'court-4', court: 'Court IV — The Observatory', name: 'Astrologer Vex',
    title: 'Reader of Bad Omens', portrait: 'astrologer', suit: 'star',
    life: 38, skill: 0.9,
    taunt: 'I foresaw this. I brought snacks.',
    deck: { 'spark-moth': 3, 'void-owl': 3, 'comet-rider': 3, 'starfall-archer': 3,
      'omen': 2, 'nova-herald': 2, 'wildfire': 2, 'eclipse-queen': 1, 'supernova': 1,
      'ash-lancer': 2, 'rose-fox': 2 },
  },
  {
    id: 'court-5', court: 'Court V — The Ember Throne', name: 'The Candle King',
    title: 'Sovereign of the Four Suits', portrait: 'king', suit: 'ember',
    life: 50, skill: 0.95,
    taunt: 'Four suits. One throne. Kneel or burn.',
    deck: { 'cinder-imp': 2, 'ash-lancer': 3, 'coal-hound': 2, 'furnace-knight': 2,
      'magma-golem': 2, 'pyre-dragon': 1, 'eclipse-queen': 1, 'floodgate': 1,
      'mist-serpent': 2, 'ironbark': 2, 'nova-herald': 2, 'kindle': 2,
      'comet-rider': 2, 'briar-squire': 2, 'reef-warden': 2, 'wildfire': 1 },
  },
];

/** The player's starting deck recipe for a fresh campaign. */
export const STARTER_DECK = {
  'cinder-imp': 2, 'ash-lancer': 2, 'kindle': 2,
  'tide-sprite': 2, 'reef-warden': 2, 'undertow': 1,
  'briar-squire': 2, 'moss-stag': 2, 'second-spring': 1,
  'spark-moth': 2, 'void-owl': 2, 'omen': 1,
  'coal-hound': 1, 'rose-fox': 1, 'mist-serpent': 1,
  'furnace-knight': 1, 'comet-rider': 1, 'starfall-archer': 1, 'thorn-druid': 1,
};

/** Expand a {cardId: copies} recipe into a flat list of card ids. */
export function expandRecipe(recipe) {
  const out = [];
  for (const [id, copies] of Object.entries(recipe)) {
    for (let i = 0; i < copies; i += 1) out.push(id);
  }
  return out;
}
