# Ember Court — methodology

## Design

A lane-battler deckbuilder, chosen because it makes a complete card game legible in a
single screenshot: both hands, both boards, three labelled lanes, life totals, energy,
and a log — no hidden zones. The rival's hand is face-up on purpose: the duel becomes
a readable tactical puzzle instead of a memory test, and the screenshots prove the game
is really being played.

Four suits give the 37-card pool four mechanical identities (Ember: Burn/Pierce,
Tide: Draw/Shield, Thorn: Guard/Mend, Star: Rally). **Rally** is the signature system:
same-suit cards played consecutively in a turn chain, and Rally units arrive +1/+1 per
link. It rewards sequencing over raw curve and gives the HUD a combo meter worth
watching. The campaign (5 rival courts, draft 1-of-3 after each, occasional relic)
provides the deckbuilder arc in ~10-minute runs; Quick Duel is the same duel without
the ladder.

Everything is procedural: card art is per-motif canvas silhouettes over suit-coloured
skies, portraits are coded busts with distinct headgear, sound is WebAudio oscillators
and filtered noise. No assets, no network, deterministic from a seed.

## Balance simulation

`tools/selftest.mjs` runs the real simulation modules headlessly: AI-vs-AI ladder
matches (a skill-0.75 autopilot standing in for a competent player, drafting one pick
per cleared court as in a real run), a mirror match, and random-legal fuzz. Final run,
300 games per matchup (2,100 duels total):

| Matchup | Player win | Avg turns | Avg best chain |
|---|---|---|---|
| Court I — Baron Cinders (skill 0.55, ♥30) | 93.3% | 9.5 | 2.02 |
| Court II — Lady Undertow (skill 0.50, ♥25) | 56.7% | 10.7 | 2.00 |
| Court III — Warden Bramble (skill 0.70, ♥34) | 61.7% | 13.0 | 2.02 |
| Court IV — Astrologer Vex (skill 0.90, ♥38) | 47.7% | 9.8 | 2.00 |
| Court V — The Candle King (skill 0.95, ♥50) | 19.0% | 11.7 | 1.99 |
| Mirror (Warden deck both sides, equal skill) | 47.3% | 12.7 | 2.22 |
| Random-legal fuzz (all courts) | 59.7% | 9.4 | 1.91 |

Every duel terminated (fatigue after one reshuffle guarantees an ending), no crashes
in fuzz play, and the same seed reproduces a duel exactly.

### What the simulation changed

1. **Summoning sickness removed.** With it, the defender won every trade — units died
   before ever swinging, Court II sat at a 3% player win rate and duels stalled past
   28 turns. Units now attack the turn they arrive; average duel length dropped to
   9–13 turns and face damage actually happens.
2. **Lane spells are removal-only.** Kindle/Undertow originally hit the hero through an
   empty lane; after a reshuffle they looped cheap face damage and stalled games.
   They now require a foe standing in the target lane (face damage comes from units,
   Pierce, and Meteor Edict).
3. **Rival life totals are the difficulty dial.** Deck themes stay flavourful; life
   (30/25/34/38/50) and AI skill set the ladder. Court I is a gentle tutorial (93%),
   Courts II–IV sit near a coin flip for the autopilot (a human who sequences Rally
   chains and reads the face-up hand does better), and the Candle King at 19% is a
   genuine final boss — retries keep your drafted deck, so the campaign is a climb,
   not a wall.
4. **First-player edge is small** (47.3% mirror win rate going first), so no
   compensation rule was needed beyond the guaranteed cheap opening cards.

## Screenshot staging

`?shot=title|table|draft|victory&seed=1` builds real duel states through the same
`createDuel` machinery, arranges a legible mid-action frame (full boards, both hands,
chain meter lit, damage number in flight, a card selected with lanes glowing), and
freezes animation time. The four screenshots are headless-Chrome renders of those
scenes at 1280×720, converted to JPEG (quality 80) to sit under the 256 KiB cap.
Defeat and How-to-Play scenes exist the same way (`?shot=defeat`, `?shot=howto`) and
were visually checked, even though only four shots ship.
