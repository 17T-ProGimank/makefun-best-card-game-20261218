// card-data.js — the Ember Court II card pool, suits, courts and relics.
//
// 45 unique cards across four suits. Each suit reads by colour AND by
// shape (diamond / wave / club / star) so it survives a thumbnail and
// colour-blind vision alike:
//   Ember (orange diamond) — Burn and Pierce, aggression
//   Tide  (blue wave)      — Draw and Shield, tempo
//   Thorn (green club)     — Guard and Mend, endurance
//   Star  (violet star)    — Rally chains, sequencing
//
// Card fields: id, name, suit, kind ('unit'|'spell'), cost, atk, hp,
// keywords, effect numbers (burn / pierce / mend / draw / shield /
// damage / heal), rarity, motif (procedural-art key), flavour text.

export const SUITS = {
  ember: { name: 'Ember', glyph: '◆', colour: '#ff8a3c', deep: '#7a2d08', role: 'Burn & Pierce' },
  tide:  { name: 'Tide',  glyph: '≈', colour: '#4db8ff', deep: '#0b3d63', role: 'Draw & Shield' },
  thorn: { name: 'Thorn', glyph: '♣', colour: '#5fd97a', deep: '#14532a', role: 'Guard & Mend' },
  star:  { name: 'Star',  glyph: '★', colour: '#c792ff', deep: '#3d1a66', role: 'Rally chains' },
};

export const KEYWORD_HELP = {
  Guard: 'Foes in this lane must strike this unit first.',
  Pierce: 'Excess damage spills onto the rival hero.',
  Burn: 'Sets the struck foe burning at end of turn.',
  Mend: 'Heals your hero when played.',
  Draw: 'Draw cards when played.',
  Rally: '+1/+1 per same-suit card played earlier this turn.',
  Shield: 'Absorbs damage before life or health.',
};

function unit(id, name, suit, cost, atk, hp, keywords, rarity, motif, text, extra = {}) {
  return { id, name, suit, kind: 'unit', cost, atk, hp, keywords, rarity, motif, text, ...extra };
}
function spell(id, name, suit, cost, rarity, motif, text, extra = {}) {
  return { id, name, suit, kind: 'spell', cost, atk: 0, hp: 0, keywords: [], rarity, motif, text, ...extra };
}

export const CARDS = [
  // ---- Ember: burn the board, pierce the hero -----------------------
  unit('coal-hound', 'Coal Hound', 'ember', 1, 2, 1, ['Burn'], 'Common', 'hound', 'Burn 1. Loyal. Warm.', { burn: 1 }),
  unit('spark-imp', 'Spark Imp', 'ember', 1, 1, 2, ['Pierce'], 'Common', 'imp', 'Pierce. Small, rude, everywhere.'),
  unit('ash-squire', 'Ash Squire', 'ember', 2, 2, 3, [], 'Common', 'squire', 'Holds the banner. And the matches.'),
  unit('cinder-archer', 'Cinder Archer', 'ember', 2, 3, 2, ['Pierce'], 'Common', 'archer', 'Pierce. Arrows arrive pre-lit.'),
  unit('furnace-knight', 'Furnace Knight', 'ember', 4, 5, 4, ['Burn'], 'Rare', 'knight', 'Burn 2. The armour is the furnace.', { burn: 2 }),
  unit('magma-brute', 'Magma Brute', 'ember', 5, 6, 5, ['Pierce'], 'Rare', 'brute', 'Pierce. Diplomacy, melted.'),
  unit('phoenix-herald', 'Phoenix Herald', 'ember', 5, 4, 6, ['Burn', 'Mend'], 'Epic', 'phoenix', 'Burn 2. Mend 3. Death is a draft.', { burn: 2, mend: 3 }),
  unit('pyre-dragon', 'Pyre Dragon', 'ember', 6, 7, 6, ['Pierce', 'Burn'], 'Legend', 'dragon', 'Pierce. Burn 2. The court’s last candle.', { burn: 2 }),
  spell('kindle', 'Kindle', 'ember', 1, 'Common', 'flame', 'Deal 2 damage to a foe in a lane. Burn 1.', { damage: 2, burn: 1, target: 'lane' }),
  spell('wildfire', 'Wildfire', 'ember', 3, 'Rare', 'wildfire', 'Deal 2 damage to ALL rival units. Burn 1.', { damage: 2, burn: 1, target: 'all' }),
  spell('meteor-edict', 'Meteor Edict', 'ember', 4, 'Epic', 'meteor', 'Deal 5 damage to the rival hero.', { damage: 5, target: 'hero' }),
  spell('ember-rain', 'Ember Rain', 'ember', 2, 'Rare', 'rain', 'Deal 1 damage to ALL rival units. Draw 1.', { damage: 1, draw: 1, target: 'all' }),

  // ---- Tide: draw cards, hide behind shield -------------------------
  unit('reef-warden', 'Reef Warden', 'tide', 2, 2, 4, ['Guard', 'Shield'], 'Common', 'warden', 'Guard. Shield 2. The reef remembers.', { shield: 2 }),
  unit('tide-sprite', 'Tide Sprite', 'tide', 1, 1, 2, ['Draw'], 'Common', 'sprite', 'Draw 1. Giggles in currents.', { draw: 1 }),
  unit('harbour-golem', 'Harbour Golem', 'tide', 4, 3, 7, ['Guard'], 'Rare', 'golem', 'Guard. Moored to the lane.'),
  unit('storm-singer', 'Storm Singer', 'tide', 3, 3, 3, ['Draw', 'Shield'], 'Rare', 'singer', 'Draw 1. Shield 2. Sings the tide in.', { draw: 1, shield: 2 }),
  unit('abyss-whale', 'Abyss Whale', 'tide', 6, 6, 8, ['Guard', 'Shield'], 'Legend', 'whale', 'Guard. Shield 3. The deep, visiting.', { shield: 3 }),
  unit('mist-duellist', 'Mist Duellist', 'tide', 3, 4, 3, ['Pierce'], 'Common', 'duellist', 'Pierce. You saw nothing.'),
  unit('pearl-oracle', 'Pearl Oracle', 'tide', 4, 2, 5, ['Draw'], 'Epic', 'oracle', 'Draw 2. The pearl has opinions.', { draw: 2 }),
  unit('breaker-crab', 'Breaker Crab', 'tide', 2, 3, 3, ['Shield'], 'Common', 'crab', 'Shield 2. Sideways, but certain.', { shield: 2 }),
  spell('glass-tide', 'Glass Tide', 'tide', 2, 'Rare', 'wave', 'Shield 4 on your hero. Draw 1.', { shield: 4, draw: 1, target: 'self' }),
  spell('undertow', 'Undertow', 'tide', 2, 'Common', 'undertow', 'Deal 3 damage to a foe in a lane.', { damage: 3, target: 'lane' }),
  spell('deep-current', 'Deep Current', 'tide', 3, 'Rare', 'current', 'Draw 3 cards.', { draw: 3, target: 'self' }),
  spell('floodgate', 'Floodgate', 'tide', 4, 'Epic', 'flood', 'Deal 4 damage to a foe in a lane. Shield 3.', { damage: 4, shield: 3, target: 'lane' }),

  // ---- Thorn: guard the lanes, mend the hero ------------------------
  unit('briar-squire', 'Briar Squire', 'thorn', 1, 1, 3, ['Guard'], 'Common', 'squire', 'Guard. Mostly thorns, some squire.'),
  unit('moss-stag', 'Moss Stag', 'thorn', 3, 3, 5, ['Guard', 'Mend'], 'Rare', 'stag', 'Guard. Mend 2. Antlers like a garden.', { mend: 2 }),
  unit('rose-fox', 'Rose Fox', 'thorn', 2, 3, 2, ['Mend'], 'Common', 'fox', 'Mend 2. Smells wonderful. Bites.', { mend: 2 }),
  unit('ironbark-elder', 'Ironbark Elder', 'thorn', 5, 5, 7, ['Guard'], 'Epic', 'elder', 'Guard. Older than the court.'),
  unit('thorn-druid', 'Thorn Druid', 'thorn', 3, 2, 4, ['Mend', 'Draw'], 'Rare', 'druid', 'Mend 3. Draw 1. Prunes the wounded.', { mend: 3, draw: 1 }),
  unit('worldroot-titan', 'Worldroot Titan', 'thorn', 6, 6, 9, ['Guard', 'Mend'], 'Legend', 'titan', 'Guard. Mend 4. The floor is roots now.', { mend: 4 }),
  unit('nettle-imp', 'Nettle Imp', 'thorn', 1, 2, 1, ['Burn'], 'Common', 'imp', 'Burn 1. It stings for days.', { burn: 1 }),
  unit('hedge-knight', 'Hedge Knight', 'thorn', 4, 4, 5, ['Guard', 'Shield'], 'Rare', 'knight', 'Guard. Shield 2. Sworn to the hedge.', { shield: 2 }),
  spell('second-spring', 'Second Spring', 'thorn', 2, 'Common', 'spring', 'Heal your hero 5.', { heal: 5, target: 'self' }),
  spell('bramble-wall', 'Bramble Wall', 'thorn', 2, 'Common', 'wall', 'Shield 5 on your hero.', { shield: 5, target: 'self' }),
  spell('overgrowth', 'Overgrowth', 'thorn', 3, 'Rare', 'overgrowth', 'Heal your hero 4. Draw 1.', { heal: 4, draw: 1, target: 'self' }),
  spell('thorn-volley', 'Thorn Volley', 'thorn', 3, 'Rare', 'volley', 'Deal 3 damage to a foe in a lane. Mend 2.', { damage: 3, mend: 2, target: 'lane' }),

  // ---- Star: rally chains reward sequencing -------------------------
  unit('spark-moth', 'Spark Moth', 'star', 1, 2, 1, ['Rally'], 'Common', 'moth', 'Rally. Drawn to brighter fires.'),
  unit('comet-rider', 'Comet Rider', 'star', 3, 4, 3, ['Rally'], 'Rare', 'rider', 'Rally. Arrives with the tailwind.'),
  unit('nova-herald', 'Nova Herald', 'star', 4, 5, 4, ['Rally'], 'Epic', 'herald', 'Rally. Announces the end, politely.'),
  unit('star-page', 'Star Page', 'star', 1, 1, 2, ['Rally', 'Draw'], 'Common', 'page', 'Rally. Draw 1. Carries the charts.', { draw: 1 }),
  unit('eclipse-queen', 'Eclipse Queen', 'star', 6, 7, 7, ['Rally', 'Guard'], 'Legend', 'queen', 'Rally. Guard. The court goes dark.'),
  unit('void-acolyte', 'Void Acolyte', 'star', 2, 2, 3, ['Rally', 'Shield'], 'Common', 'acolyte', 'Rally. Shield 2. Prays to the gap.', { shield: 2 }),
  unit('astral-lancer', 'Astral Lancer', 'star', 4, 5, 3, ['Rally', 'Pierce'], 'Rare', 'lancer', 'Rally. Pierce. Lance first, questions later.'),
  unit('moon-sentinel', 'Moon Sentinel', 'star', 3, 2, 6, ['Guard', 'Rally'], 'Rare', 'sentinel', 'Guard. Rally. Watches all three lanes.'),
  spell('starfall', 'Starfall', 'star', 3, 'Rare', 'starfall', 'Deal 2 damage to ALL rival units.', { damage: 2, target: 'all' }),
  spell('wish', 'Wish', 'star', 2, 'Common', 'wish', 'Draw 2 cards. Shield 2.', { draw: 2, shield: 2, target: 'self' }),
  spell('supernova', 'Supernova', 'star', 5, 'Epic', 'supernova', 'Deal 4 damage to ALL rival units. Burn 1.', { damage: 4, burn: 1, target: 'all' }),
  spell('lucky-star', 'Lucky Star', 'star', 1, 'Common', 'lucky', 'Draw 1. Heal your hero 2.', { draw: 1, heal: 2, target: 'self' }),

  // ---- Court neutrals: drafted by anyone ----------------------------
  unit('candle-golem', 'Candle Golem', 'star', 3, 3, 5, ['Guard'], 'Common', 'golem', 'Guard. Melts, but slowly.'),
  spell('court-feast', 'Court Feast', 'thorn', 3, 'Rare', 'feast', 'Heal your hero 6. Shield 2.', { heal: 6, shield: 2, target: 'self' }),
  unit('gilded-herald', 'Gilded Herald', 'ember', 3, 3, 4, ['Draw'], 'Rare', 'herald', 'Draw 1. Announces itself.', { draw: 1 }),
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));
export const UNIT_COUNT = CARDS.filter((c) => c.kind === 'unit').length;
export const SPELL_COUNT = CARDS.filter((c) => c.kind === 'spell').length;

// Draft relics: permanent campaign bonuses, offered beside card spoils.
export const RELICS = [
  { id: 'ember-signet', name: 'Ember Signet', glyph: '◆', text: 'Your Burn deals +1.' },
  { id: 'tide-pearl', name: 'Tide Pearl', glyph: '≈', text: 'Start each duel with Shield 4.' },
  { id: 'thorn-crown', name: 'Thorn Crown', glyph: '♣', text: 'Your Mend and heals +2.' },
  { id: 'star-chart', name: 'Star Chart', glyph: '★', text: 'Rally chains give +1 extra link.' },
  { id: 'gilded-key', name: 'Gilded Key', glyph: '⚿', text: 'Draw +1 card on your first turn.' },
  { id: 'candle-heart', name: 'Candle Heart', glyph: '♥', text: '+6 max life in every duel.' },
];

// The five rival courts. Each court also carries an EDICT: a named rule
// modifier that applies to BOTH sides for that duel, shown on the title
// screen and on the table so the player can plan around it.
export const COURTS = [
  {
    name: 'Baron Cinders', title: 'Keeper of the Ash Parlour', place: 'The Ash Parlour',
    suit: 'ember', life: 38, skill: 0.68, taunt: 'Mind the furniture. It burns.',
    edict: { id: 'burn-plus', name: 'Ember Edict', text: 'All Burn deals +1 damage.' },
    deck: ['coal-hound', 'spark-imp', 'ash-squire', 'cinder-archer', 'kindle', 'coal-hound',
      'furnace-knight', 'ember-rain', 'cinder-archer', 'gilded-herald', 'wildfire',
      'magma-brute', 'furnace-knight', 'kindle', 'phoenix-herald', 'meteor-edict'],
  },
  {
    name: 'Lady Undertow', title: 'Duchess of the Drowned Gallery', place: 'The Drowned Gallery',
    suit: 'tide', life: 31, skill: 0.72, taunt: 'The tide always collects.',
    edict: { id: 'shield-plus', name: 'Tide Edict', text: 'All Shield gains +1.' },
    deck: ['tide-sprite', 'reef-warden', 'breaker-crab', 'undertow', 'glass-tide', 'tide-sprite',
      'mist-duellist', 'storm-singer', 'reef-warden', 'deep-current', 'harbour-golem',
      'pearl-oracle', 'floodgate', 'breaker-crab', 'storm-singer', 'abyss-whale'],
  },
  {
    name: 'Warden Bramble', title: 'Gardener of Last Resorts', place: 'The Briar Conservatory',
    suit: 'thorn', life: 32, skill: 0.72, taunt: 'Everything here bites.',
    edict: { id: 'mend-plus', name: 'Thorn Edict', text: 'All Mend and healing +1.' },
    deck: ['briar-squire', 'rose-fox', 'nettle-imp', 'moss-stag', 'second-spring', 'briar-squire',
      'thorn-druid', 'hedge-knight', 'bramble-wall', 'moss-stag', 'rose-fox', 'overgrowth',
      'ironbark-elder', 'thorn-volley', 'court-feast', 'worldroot-titan'],
  },
  {
    name: 'Astrologer Vex', title: 'Reader of the Observatory', place: 'The Observatory',
    suit: 'star', life: 34, skill: 0.82, taunt: 'I have seen your hand. Twice.',
    edict: { id: 'rally-plus', name: 'Star Edict', text: 'Rally chains count +1 extra link.' },
    deck: ['spark-moth', 'star-page', 'void-acolyte', 'comet-rider', 'wish', 'spark-moth',
      'moon-sentinel', 'astral-lancer', 'starfall', 'nova-herald', 'star-page', 'lucky-star',
      'comet-rider', 'candle-golem', 'supernova', 'eclipse-queen'],
  },
  {
    name: 'The Candle King', title: 'Sovereign of the Ember Throne', place: 'The Ember Throne',
    suit: 'ember', life: 56, skill: 0.97, taunt: 'Kneel, or be kindling.',
    edict: { id: 'throne-tax', name: 'Throne Edict', text: 'Each hero takes 1 damage at the start of their turn.' },
    deck: ['coal-hound', 'furnace-knight', 'nova-herald', 'pyre-dragon', 'meteor-edict',
      'phoenix-herald', 'eclipse-queen', 'wildfire', 'magma-brute', 'ironbark-elder',
      'abyss-whale', 'supernova', 'cinder-archer', 'astral-lancer', 'court-feast', 'pyre-dragon'],
  },
];

export const LANE_NAMES = ['West Lane', 'Court Lane', 'East Lane'];
