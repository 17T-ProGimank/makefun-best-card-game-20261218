// card-data.js — Ember Court III: suits, the 64-card pool, relics, courts.
//
// Four suits, each readable by colour and by glyph shape so a card
// still parses at thumbnail size:
//   Ember ◆ orange — Burn + Pierce, the aggressive suit
//   Tide  ≈ blue   — Draw + Shield, the tempo suit
//   Thorn ♣ green  — Guard + Mend, the endurance suit
//   Star  ★ violet — Rally chains, the sequencing suit
//
// A card record carries: id, name, suit, kind ('unit' | 'spell'), cost,
// atk, hp, keywords, optional effect numbers (burn, mend, draw,
// shield, damage, heal), rarity, motif (key for the procedural art)
// and one line of rules-plus-flavour text.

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

// 64 cards: 43 units, 21 spells. Round III adds 13 fresh designs
// (marked NEW) so every suit gains a mid-cost option it lacked.
export const CARDS = [
  // ---- Ember: burn the board down, pierce through to the hero ------
  unit('coal-hound', 'Coal Hound', 'ember', 1, 2, 1, ['Burn'], 'Common', 'hound', 'Burn 1. Loyal. Warm.', { burn: 1 }),
  unit('spark-imp', 'Spark Imp', 'ember', 1, 1, 2, ['Pierce'], 'Common', 'imp', 'Pierce. Small, rude, everywhere.'),
  unit('ash-squire', 'Ash Squire', 'ember', 2, 2, 3, [], 'Common', 'squire', 'Holds the banner. And the matches.'),
  unit('cinder-archer', 'Cinder Archer', 'ember', 2, 3, 2, ['Pierce'], 'Common', 'archer', 'Pierce. Arrows arrive pre-lit.'),
  unit('ash-lancer', 'Ash Lancer', 'ember', 3, 4, 3, ['Pierce'], 'Rare', 'lancer', 'Pierce. Charges through the smoke.'), // NEW
  unit('cinder-witch', 'Cinder Witch', 'ember', 3, 2, 4, ['Burn', 'Draw'], 'Rare', 'oracle', 'Burn 2. Draw 1. Reads fortunes in ash.', { burn: 2, draw: 1 }), // NEW
  unit('furnace-knight', 'Furnace Knight', 'ember', 4, 5, 4, ['Burn'], 'Rare', 'knight', 'Burn 2. The armour is the furnace.', { burn: 2 }),
  unit('magma-brute', 'Magma Brute', 'ember', 5, 6, 5, ['Pierce'], 'Rare', 'brute', 'Pierce. Diplomacy, melted.'),
  unit('phoenix-herald', 'Phoenix Herald', 'ember', 5, 4, 6, ['Burn', 'Mend'], 'Epic', 'phoenix', 'Burn 2. Mend 3. Death is a draft.', { burn: 2, mend: 3 }),
  unit('pyre-dragon', 'Pyre Dragon', 'ember', 6, 7, 6, ['Pierce', 'Burn'], 'Legend', 'dragon', 'Pierce. Burn 2. The court’s last candle.', { burn: 2 }),
  spell('kindle', 'Kindle', 'ember', 1, 'Common', 'flame', 'Deal 2 damage to a foe in a lane. Burn 1.', { damage: 2, burn: 1, target: 'lane' }),
  spell('backdraft', 'Backdraft', 'ember', 2, 'Rare', 'flame', 'Deal 3 damage to a foe in a lane. Burn 1.', { damage: 3, burn: 1, target: 'lane' }), // NEW
  spell('ember-rain', 'Ember Rain', 'ember', 2, 'Rare', 'rain', 'Deal 1 damage to ALL rival units. Draw 1.', { damage: 1, draw: 1, target: 'all' }),
  spell('wildfire', 'Wildfire', 'ember', 3, 'Rare', 'wildfire', 'Deal 2 damage to ALL rival units. Burn 1.', { damage: 2, burn: 1, target: 'all' }),
  spell('meteor-edict', 'Meteor Edict', 'ember', 4, 'Epic', 'meteor', 'Deal 5 damage to the rival hero.', { damage: 5, target: 'hero' }),

  // ---- Tide: draw deeper, hide behind shield ------------------------
  unit('tide-sprite', 'Tide Sprite', 'tide', 1, 1, 2, ['Draw'], 'Common', 'sprite', 'Draw 1. Giggles in currents.', { draw: 1 }),
  unit('reef-warden', 'Reef Warden', 'tide', 2, 2, 4, ['Guard', 'Shield'], 'Common', 'warden', 'Guard. Shield 2. The reef remembers.', { shield: 2 }),
  unit('breaker-crab', 'Breaker Crab', 'tide', 2, 3, 3, ['Shield'], 'Common', 'crab', 'Shield 2. Sideways, but certain.', { shield: 2 }),
  unit('moon-jelly', 'Moon Jelly', 'tide', 2, 2, 3, ['Draw', 'Shield'], 'Common', 'sprite', 'Draw 1. Shield 1. Drifts through moonlight.', { draw: 1, shield: 1 }), // NEW
  unit('mist-duellist', 'Mist Duellist', 'tide', 3, 4, 3, ['Pierce'], 'Common', 'duellist', 'Pierce. You saw nothing.'),
  unit('storm-singer', 'Storm Singer', 'tide', 3, 3, 3, ['Draw', 'Shield'], 'Rare', 'singer', 'Draw 1. Shield 2. Sings the tide in.', { draw: 1, shield: 2 }),
  unit('kelp-knight', 'Kelp Knight', 'tide', 3, 3, 5, ['Guard', 'Shield'], 'Rare', 'knight', 'Guard. Shield 2. Sworn to the shallows.', { shield: 2 }), // NEW
  unit('harbour-golem', 'Harbour Golem', 'tide', 4, 3, 7, ['Guard'], 'Rare', 'golem', 'Guard. Moored to the lane.'),
  unit('pearl-oracle', 'Pearl Oracle', 'tide', 4, 2, 5, ['Draw'], 'Epic', 'oracle', 'Draw 2. The pearl has opinions.', { draw: 2 }),
  unit('abyss-whale', 'Abyss Whale', 'tide', 6, 6, 8, ['Guard', 'Shield'], 'Legend', 'whale', 'Guard. Shield 3. The deep, visiting.', { shield: 3 }),
  spell('undertow', 'Undertow', 'tide', 2, 'Common', 'undertow', 'Deal 3 damage to a foe in a lane.', { damage: 3, target: 'lane' }),
  spell('glass-tide', 'Glass Tide', 'tide', 2, 'Rare', 'wave', 'Shield 4 on your hero. Draw 1.', { shield: 4, draw: 1, target: 'self' }),
  spell('deep-current', 'Deep Current', 'tide', 3, 'Rare', 'current', 'Draw 3 cards.', { draw: 3, target: 'self' }),
  spell('riptide', 'Riptide', 'tide', 3, 'Rare', 'wave', 'Deal 2 damage to ALL rival units. Shield 2.', { damage: 2, shield: 2, target: 'all' }), // NEW
  spell('floodgate', 'Floodgate', 'tide', 4, 'Epic', 'flood', 'Deal 4 damage to a foe in a lane. Shield 3.', { damage: 4, shield: 3, target: 'lane' }),

  // ---- Thorn: guard every lane, mend the hero -----------------------
  unit('briar-squire', 'Briar Squire', 'thorn', 1, 1, 3, ['Guard'], 'Common', 'squire', 'Guard. Mostly thorns, some squire.'),
  unit('nettle-imp', 'Nettle Imp', 'thorn', 1, 2, 1, ['Burn'], 'Common', 'imp', 'Burn 1. It stings for days.', { burn: 1 }),
  unit('rose-fox', 'Rose Fox', 'thorn', 2, 3, 2, ['Mend'], 'Common', 'fox', 'Mend 2. Smells wonderful. Bites.', { mend: 2 }),
  unit('briar-wolf', 'Briar Wolf', 'thorn', 2, 3, 3, ['Guard'], 'Common', 'hound', 'Guard. The hedge hunts back.'), // NEW
  unit('moss-stag', 'Moss Stag', 'thorn', 3, 3, 5, ['Guard', 'Mend'], 'Rare', 'stag', 'Guard. Mend 2. Antlers like a garden.', { mend: 2 }),
  unit('thorn-druid', 'Thorn Druid', 'thorn', 3, 2, 4, ['Mend', 'Draw'], 'Rare', 'druid', 'Mend 3. Draw 1. Prunes the wounded.', { mend: 3, draw: 1 }),
  unit('hedge-knight', 'Hedge Knight', 'thorn', 4, 4, 5, ['Guard', 'Shield'], 'Rare', 'knight', 'Guard. Shield 2. Sworn to the hedge.', { shield: 2 }),
  unit('sapling-giant', 'Sapling Giant', 'thorn', 4, 4, 6, ['Guard', 'Mend'], 'Rare', 'elder', 'Guard. Mend 2. Still growing.', { mend: 2 }), // NEW
  unit('ironbark-elder', 'Ironbark Elder', 'thorn', 5, 5, 7, ['Guard'], 'Epic', 'elder', 'Guard. Older than the court.'),
  unit('worldroot-titan', 'Worldroot Titan', 'thorn', 6, 6, 9, ['Guard', 'Mend'], 'Legend', 'titan', 'Guard. Mend 4. The floor is roots now.', { mend: 4 }),
  spell('second-spring', 'Second Spring', 'thorn', 2, 'Common', 'spring', 'Heal your hero 5.', { heal: 5, target: 'self' }),
  spell('bramble-wall', 'Bramble Wall', 'thorn', 2, 'Common', 'wall', 'Shield 5 on your hero.', { shield: 5, target: 'self' }),
  spell('root-snare', 'Root Snare', 'thorn', 2, 'Common', 'wall', 'Deal 2 damage to a foe in a lane. Heal 3.', { damage: 2, heal: 3, target: 'lane' }), // NEW
  spell('overgrowth', 'Overgrowth', 'thorn', 3, 'Rare', 'overgrowth', 'Heal your hero 4. Draw 1.', { heal: 4, draw: 1, target: 'self' }),
  spell('thorn-volley', 'Thorn Volley', 'thorn', 3, 'Rare', 'volley', 'Deal 3 damage to a foe in a lane. Mend 2.', { damage: 3, mend: 2, target: 'lane' }),

  // ---- Star: rally chains reward playing in sequence ----------------
  unit('spark-moth', 'Spark Moth', 'star', 1, 2, 1, ['Rally'], 'Common', 'moth', 'Rally. Drawn to brighter fires.'),
  unit('star-page', 'Star Page', 'star', 1, 1, 2, ['Rally', 'Draw'], 'Common', 'page', 'Rally. Draw 1. Carries the charts.', { draw: 1 }),
  unit('void-acolyte', 'Void Acolyte', 'star', 2, 2, 3, ['Rally', 'Shield'], 'Common', 'acolyte', 'Rally. Shield 2. Prays to the gap.', { shield: 2 }),
  unit('orbit-fox', 'Orbit Fox', 'star', 2, 3, 2, ['Rally'], 'Common', 'fox', 'Rally. Circles the court, tail ablaze.'), // NEW
  unit('court-jester', 'Court Jester', 'star', 2, 2, 3, ['Rally', 'Draw'], 'Rare', 'imp', 'Rally. Draw 1. The joke is on the throne.', { draw: 1 }), // NEW
  unit('comet-rider', 'Comet Rider', 'star', 3, 4, 3, ['Rally'], 'Rare', 'rider', 'Rally. Arrives with the tailwind.'),
  unit('moon-sentinel', 'Moon Sentinel', 'star', 3, 2, 6, ['Guard', 'Rally'], 'Rare', 'sentinel', 'Guard. Rally. Watches all three lanes.'),
  unit('nova-herald', 'Nova Herald', 'star', 4, 5, 4, ['Rally'], 'Epic', 'herald', 'Rally. Announces the end, politely.'),
  unit('astral-lancer', 'Astral Lancer', 'star', 4, 5, 3, ['Rally', 'Pierce'], 'Rare', 'lancer', 'Rally. Pierce. Lance first, questions later.'),
  unit('zenith-archer', 'Zenith Archer', 'star', 4, 5, 3, ['Rally', 'Pierce'], 'Epic', 'archer', 'Rally. Pierce. Shoots from the highest point.'), // NEW
  unit('eclipse-queen', 'Eclipse Queen', 'star', 6, 7, 7, ['Rally', 'Guard'], 'Legend', 'queen', 'Rally. Guard. The court goes dark.'),
  spell('lucky-star', 'Lucky Star', 'star', 1, 'Common', 'lucky', 'Draw 1. Heal your hero 2.', { draw: 1, heal: 2, target: 'self' }),
  spell('wish', 'Wish', 'star', 2, 'Common', 'wish', 'Draw 2 cards. Shield 2.', { draw: 2, shield: 2, target: 'self' }),
  spell('starfall', 'Starfall', 'star', 3, 'Rare', 'starfall', 'Deal 2 damage to ALL rival units.', { damage: 2, target: 'all' }),
  spell('constellation', 'Constellation', 'star', 3, 'Rare', 'starfall', 'Draw 2 cards. Shield 3.', { draw: 2, shield: 3, target: 'self' }), // NEW
  spell('supernova', 'Supernova', 'star', 5, 'Epic', 'supernova', 'Deal 4 damage to ALL rival units. Burn 1.', { damage: 4, burn: 1, target: 'all' }),

  // ---- Court neutrals: any deck may draft these ---------------------
  unit('candle-golem', 'Candle Golem', 'star', 3, 3, 5, ['Guard'], 'Common', 'golem', 'Guard. Melts, but slowly.'),
  unit('gilded-herald', 'Gilded Herald', 'ember', 3, 3, 4, ['Draw'], 'Rare', 'herald', 'Draw 1. Announces itself.', { draw: 1 }),
  spell('court-feast', 'Court Feast', 'thorn', 3, 'Rare', 'feast', 'Heal your hero 6. Shield 2.', { heal: 6, shield: 2, target: 'self' }),
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));
export const UNIT_COUNT = CARDS.filter((c) => c.kind === 'unit').length;
export const SPELL_COUNT = CARDS.filter((c) => c.kind === 'spell').length;

// Relics are permanent campaign bonuses drafted beside card spoils.
// Round III doubles the pool to twelve; every effect is implemented in
// combat.js / duel-state.js and applies to the player side only.
export const RELICS = [
  { id: 'ember-signet', name: 'Ember Signet', glyph: '◆', text: 'Your Burn deals +1.' },
  { id: 'tide-pearl', name: 'Tide Pearl', glyph: '≈', text: 'Start each duel with Shield 4.' },
  { id: 'thorn-crown', name: 'Thorn Crown', glyph: '♣', text: 'Your Mend and heals +2.' },
  { id: 'star-chart', name: 'Star Chart', glyph: '★', text: 'Rally chains give +1 extra link.' },
  { id: 'gilded-key', name: 'Gilded Key', glyph: '⚿', text: 'Draw +1 card on your first turn.' },
  { id: 'candle-heart', name: 'Candle Heart', glyph: '♥', text: '+6 max life in every duel.' },
  { id: 'lantern-ward', name: 'Lantern Ward', glyph: '✦', text: 'Your Shield gains +2.' },
  { id: 'war-drum', name: 'War Drum', glyph: '◎', text: 'Your first unit each duel arrives +1/+1.' },
  { id: 'briar-seed', name: 'Briar Seed', glyph: '❀', text: 'Heal 1 at the start of your turn.' },
  { id: 'phoenix-feather', name: 'Phoenix Feather', glyph: '🪶', text: 'Once per duel, lethal damage leaves you at 1 life.' },
  { id: 'comet-tail', name: 'Comet Tail', glyph: '☄', text: 'Your Pierce spill deals +1.' },
  { id: 'court-spyglass', name: 'Court Spyglass', glyph: '🔭', text: 'Draw +1 opening card.' },
];

// The five rival courts. Each court carries an EDICT — a named rule
// modifier binding BOTH sides for that duel — and a fixed 16-card
// deck. Round III decks weave in the new cards, replacing duplicates.
export const COURTS = [
  {
    name: 'Baron Cinders', title: 'Keeper of the Ash Parlour', place: 'The Ash Parlour',
    suit: 'ember', life: 38, skill: 0.68, taunt: 'Mind the furniture. It burns.',
    edict: { id: 'burn-plus', name: 'Ember Edict', text: 'All Burn deals +1 damage.' },
    deck: ['coal-hound', 'spark-imp', 'ash-squire', 'cinder-archer', 'kindle', 'ash-lancer',
      'furnace-knight', 'ember-rain', 'cinder-archer', 'gilded-herald', 'wildfire',
      'magma-brute', 'furnace-knight', 'backdraft', 'phoenix-herald', 'meteor-edict'],
  },
  {
    name: 'Lady Undertow', title: 'Duchess of the Drowned Gallery', place: 'The Drowned Gallery',
    suit: 'tide', life: 31, skill: 0.72, taunt: 'The tide always collects.',
    edict: { id: 'shield-plus', name: 'Tide Edict', text: 'All Shield gains +1.' },
    deck: ['tide-sprite', 'reef-warden', 'breaker-crab', 'undertow', 'glass-tide', 'tide-sprite',
      'mist-duellist', 'storm-singer', 'riptide', 'deep-current', 'harbour-golem',
      'pearl-oracle', 'floodgate', 'kelp-knight', 'storm-singer', 'abyss-whale'],
  },
  {
    name: 'Warden Bramble', title: 'Gardener of Last Resorts', place: 'The Briar Conservatory',
    suit: 'thorn', life: 32, skill: 0.72, taunt: 'Everything here bites.',
    edict: { id: 'mend-plus', name: 'Thorn Edict', text: 'All Mend and healing +1.' },
    deck: ['briar-squire', 'rose-fox', 'nettle-imp', 'moss-stag', 'second-spring', 'briar-wolf',
      'thorn-druid', 'hedge-knight', 'bramble-wall', 'moss-stag', 'root-snare', 'overgrowth',
      'ironbark-elder', 'thorn-volley', 'court-feast', 'worldroot-titan'],
  },
  {
    name: 'Astrologer Vex', title: 'Reader of the Observatory', place: 'The Observatory',
    suit: 'star', life: 34, skill: 0.82, taunt: 'I have seen your hand. Twice.',
    edict: { id: 'rally-plus', name: 'Star Edict', text: 'Rally chains count +1 extra link.' },
    deck: ['spark-moth', 'star-page', 'void-acolyte', 'comet-rider', 'wish', 'orbit-fox',
      'moon-sentinel', 'astral-lancer', 'starfall', 'nova-herald', 'constellation', 'lucky-star',
      'comet-rider', 'candle-golem', 'supernova', 'eclipse-queen'],
  },
  {
    name: 'The Candle King', title: 'Sovereign of the Ember Throne', place: 'The Ember Throne',
    suit: 'ember', life: 56, skill: 0.97, taunt: 'Kneel, or be kindling.',
    edict: { id: 'throne-tax', name: 'Throne Edict', text: 'Each hero takes 1 damage at the start of their turn.' },
    deck: ['coal-hound', 'furnace-knight', 'nova-herald', 'pyre-dragon', 'meteor-edict',
      'phoenix-herald', 'eclipse-queen', 'wildfire', 'magma-brute', 'ironbark-elder',
      'abyss-whale', 'supernova', 'cinder-witch', 'astral-lancer', 'court-feast', 'zenith-archer'],
  },
];

export const LANE_NAMES = ['West Lane', 'Court Lane', 'East Lane'];
