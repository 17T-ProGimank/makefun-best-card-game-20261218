# Ember Court II — methodology

## What changed from round 1, and why

Round 1 ("Ember Court — Duels of the Four Suits") ranked #1049 of 9,960 in the
first blind round. The neighbours above it won on clarity: feature-list titles,
cleaner tables, and screenshot sets that lead with gameplay. Round 2 is a
measured iteration on the same game — same theme, same 3-lane mechanics, same
four suits and keywords — with three substantive additions and a legibility pass:

1. **Forecast panel.** Round 1's face-up rival hand was a promise the HUD never
   cashed in. `forecastIntent()` in `ai-rival.js` now reads the rival's visible
   hand, both boards and its next-turn energy, greedily simulates its spend with
   the *same scoring function the AI itself uses*, and reports likely plays with
   target lanes, profitable attacks, open-lane hero damage, board attack, and a
   lethal warning. Because forecast and AI share `scorePlay()`, the panel is an
   honest read (skill noise aside), which makes every player turn a planning
   decision instead of a guess.
2. **Court Edicts.** Each court now carries a named rule modifier applying to
   both sides, shown on the title screen and as a banner on the table: Ember
   (Burn +1), Tide (Shield +1), Thorn (Mend/healing +1), Star (Rally +1 link),
   Throne (1 damage to each hero at the start of their turn). All modifiers flow
   through `combat.js`, so edicts and relics compose in exactly one place.
3. **51 cards** (34 units, 17 spells), up from 37 — a full 8 units + 4 spells per
   suit plus three court neutrals — and 6 draft relics.
4. **Legibility.** Bigger board/hand cards with keyword summary lines on compact
   faces, a large face-up rival hand, huge hero life totals, bold lane strips
   with attack totals, and fewer, larger side panels (heroes + forecast + record
   on the left; court/edict/chain + inspect + end turn on the right). Suits read
   by colour and shape glyph (◆ ≈ ♣ ★) so they survive a thumbnail.
5. **Screenshot order.** The cover is now the mid-duel table (both hands, both
   boards, forecast, edict, life totals, a selected card and a glowing lane),
   followed by title, victory with the draft spoils, and the defeat screen —
   round 1 wasted the cover slot on the title and never showed a loss.

## Balance simulation

`tools/selftest.mjs` runs the real simulation modules headlessly: AI-vs-AI ladder
matches (a skill-0.80 autopilot stands in for a competent player, drafting one
spoil per cleared court as in a real run), a mirror match, random-legal fuzz,
forecast sanity checks and a determinism check. Final run, 300 games per
matchup (2,100 duels total), every duel terminated, no crashes:

| Matchup | Player win | Avg turns | Avg best chain |
|---|---|---|---|
| Court I — Baron Cinders (skill 0.68, ♥38, Ember Edict) | 77.0% | 9.6 | 2.51 |
| Court II — Lady Undertow (skill 0.72, ♥31, Tide Edict) | 70.0% | 10.0 | 2.04 |
| Court III — Warden Bramble (skill 0.72, ♥32, Thorn Edict) | 51.3% | 16.3 | 2.87 |
| Court IV — Astrologer Vex (skill 0.82, ♥34, Star Edict) | 43.7% | 9.7 | 2.36 |
| Court V — The Candle King (skill 0.97, ♥56, Throne Edict) | 20.7% | 9.1 | 1.80 |
| Mirror (equal decks and skill) | 49.3% | 17.6 | — |
| Random-legal fuzz (all courts) | 47.3% | 10.4 | — |

### What the simulation changed

1. **Court I was a formality (98% player wins)** with the round-1 deck and life
   total. Giving Baron Cinders a real Ember deck (two Furnace Knights, Phoenix
   Herald, Meteor Edict), ♥38 and skill 0.68 brought it to 77% — a gentle but
   real opener that teaches Burn under the Ember Edict.
2. **The Candle King was easier than Court IV** (69% vs 35%) before tuning:
   the Throne Edict taxes both heroes and the player's drafted deck is strong by
   then. ♥56 and skill 0.97 make him a genuine final boss at 21%; retries keep
   the drafted deck, so the campaign is a climb, not a wall.
3. **Thorn Edict at +2 healing stalled duels** (17+ turns, mirror-like grind).
   At +1, Court III still runs long (16.3 turns — endurance is the Thorn
   identity) but resolves, and sits near a coin flip for the autopilot. A human
   who reads the forecast and sequences Rally chains does better than 51%.
4. **First-player edge is negligible** (49.3% mirror win rate going first), so
   no compensation rule is needed beyond guaranteed cheap opening cards.
   Fatigue after one reshuffle guarantees termination; the fuzz suite confirms
   no legal-action sequence crashes or stalls the simulation.

## Screenshot staging

`?shot=table|title|victory|defeat&seed=1` builds real states through the same
`createDuel` machinery, arranges a legible mid-action frame (full rival board,
both hands face-up, forecast and edict panels live, chain meter lit, a card
selected with its lane glowing, a damage number in flight) and freezes animation
time. The four screenshots are headless-Chrome renders of those scenes at
1280×720, converted to JPEG (quality 80) to sit under the 256 KiB cap:
1-table.jpg is the cover. A How-to-Play scene exists the same way (`?shot=howto`).
