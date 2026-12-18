# Ember Court III — methodology

## What changed from round II, and why

Round III is a measured iteration on Ember Court II, not a new game: same
candlelit court, same three lanes, same four suits and seven keywords, same
face-up rival hand with its Forecast panel, same five edict-ruled courts.
What grows is depth and replay value — the three things a returning player
runs out of first:

1. **64 cards** (43 units, 21 spells), up from 51. Every suit gains two units
   and a spell, and one more court neutral joins the pool, so draft offers
   stay varied deeper into a run. New cards include the Ash Lancer and Cinder
   Witch (Ember), Kelp Knight (Tide), Briar Wolf (Thorn), Orbit Fox and
   Zenith Archer (Star) and the Constellation spell.
2. **12 relics**, up from 6. The six new relics (Lantern Ward, War Drum,
   Briar Seed, Phoenix Feather, Comet Tail, Court Spyglass) are deliberately
   build-defining rather than numeric: each one changes how you sequence a
   turn or value a lane, which is what makes a draft choice interesting.
3. **Endless Court**, a third mode beside Campaign and Quick Duel. The five
   courts cycle, the rival scales with your streak (formula below), you
   draft after every win, and streak/best streak persist. It gives the
   drafted deck somewhere to go after the Candle King falls, and turns the
   campaign's gentle difficulty curve into an open-ended score chase.
4. **Forecast and edicts kept, legibility kept.** The round-II HUD (huge life
   totals, large face-up rival hand, forecast panel, edict banner, chain
   meter, lane attack totals) carries over unchanged in structure; new
   content slots into the same panels instead of adding new ones.

## Design method

- **One decision per turn, made legible.** The core loop is: read the
  face-up hand and the Forecast, decide which lane to contest, sequence
  same-suit cards for Rally links, then attack. Every system serves that
  loop — edicts tilt the value of keywords per court, relics tilt it per
  run, and Endless scaling tilts it per streak level.
- **Suits as verbs.** Each suit owns two keywords and a tempo: Ember
  (Burn/Pierce) races, Tide (Draw/Shield) outlasts, Thorn (Guard/Mend)
  grinds, Star (Rally) snowballs through sequencing. New cards were placed
  to deepen their suit's verb, not to blur it — the Kelp Knight is a Tide
  wall, the Briar Wolf a Thorn body that wants to trade, the Orbit Fox and
  Zenith Archer reward Star chains.
- **Drafting as the difficulty valve.** The starter deck is honest but
  plain; power comes from drafted cards and relics. Because a loss keeps
  your deck, campaign difficulty can sit above a coin flip for a first
  attempt and still resolve over retries.
- **Determinism everywhere.** A duel is a pure function of its seed, decks,
  relics and actions. That makes balance simulation, screenshot staging and
  bug reproduction all use the exact code the player runs.

## Card pool breakdown

| Suit | Units | Spells | Total | Identity |
|---|---|---|---|---|
| ◆ Ember | 11 | 5 | 16 | Burn & Pierce — race and reach |
| ≈ Tide | 10 | 5 | 15 | Draw & Shield — cards and armour |
| ♣ Thorn | 10 | 6 | 16 | Guard & Mend — walls and recovery |
| ★ Star | 12 | 5 | 17 | Rally — same-suit sequencing |
| **Total** | **43** | **21** | **64** | |

Seven keywords across the pool: Guard, Pierce, Burn, Mend, Draw, Rally,
Shield. Suits read by colour and shape glyph (◆ ≈ ♣ ★) so a card's suit
survives a thumbnail, a screenshot, or colour-blindness.

## Relics

Twelve draft relics. The six returning relics amplify a keyword or a
resource; the six new ones bend a rule. All effects compose through the
same combat path as court edicts, so a relic and an edict that touch the
same number stack in exactly one place.

| Relic | Effect |
|---|---|
| Ember Signet | Your Burn deals +1. |
| Tide Pearl | Start each duel with Shield 4. |
| Thorn Crown | Your Mend and heals +2. |
| Star Chart | Rally chains give +1 extra link. |
| Gilded Key | Draw +1 card on your first turn. |
| Candle Heart | +6 max life in every duel. |
| Lantern Ward | Your Shield gains +2. |
| War Drum | Your first unit each duel arrives +1/+1. |
| Briar Seed | Heal 1 at the start of your turn. |
| Phoenix Feather | Once per duel, lethal damage leaves you at 1 life. |
| Comet Tail | Your Pierce spill deals +1. |
| Court Spyglass | Draw +1 opening card. |

## Forecast honesty

The Forecast panel is not a hint system and does not peek at hidden
information. It reads exactly what the player can see — the rival's
face-up hand, both boards, both heroes, the court edict and the rival's
next-turn energy — and greedily simulates the rival's spend using the
*same scoring function the rival AI itself uses* to choose plays. It then
reports, in plain words, the likely plays and their target lanes, which of
your units the rival can profitably destroy, how much damage comes through
open lanes, the rival's board attack and next-turn energy, and a lethal
warning when the numbers add up to your death.

Because forecast and AI share the scoring code, the panel cannot drift
into lying about the rival's priorities: if the AI's values change, the
forecast changes with them. The only honest uncertainty left is the AI's
skill noise — a low-skill rival sometimes plays a worse card than the
forecast expects, which is a pleasant surprise, never a betrayal. That is
the point of the face-up hand: the game is about planning against a known
threat, and the forecast makes that planning readable at a glance.

## Endless Court scaling

Endless Court cycles the five courts in order. Let `L` be the current
streak level (duels already won in this endless run, starting at 0):

- **Court:** `courtIndex = L mod 5`, with that court's edict, deck and
  portrait.
- **Rival life:** `life = courtBaseLife + 4 × L`. Three streak levels in,
  the same court returns with +12 life; the self-test asserts exactly this
  difference between level 0 and level 3.
- **Rival skill:** `skill = min(0.98, courtBaseSkill + 0.02 × L)` — the
  rival makes fewer scoring mistakes as the streak grows, approaching
  near-perfect play without ever becoming literally deterministic.
- **Drafting:** after every win you draft 1 of 3 spoils (card or relic),
  exactly as in the campaign, so your deck grows alongside the rival.
- **Persistence:** current streak and best streak are saved; losing ends
  the run and resets the streak, but the best streak and your drafted
  collection remain.

Life scaling is linear rather than exponential on purpose: the player's
power also grows roughly linearly through drafting, so the race stays
about sequencing and lane choices instead of a hard stat wall. Skill
scaling is the real clock — eventually the rival stops giving you free
trades, and the streak ends on decisions, not arithmetic.

## Balance simulation

`tools/selftest.mjs` runs the real simulation modules headlessly — no DOM,
no rendering, the same `createDuel` / `playCard` / `attack` / `endTurn`
code the browser game uses. It checks, with deterministic seeds:

- **Static data:** 64 cards, 12 relics, unique ids, and every court deck
  and the starter deck resolving to real card ids; every court carrying
  an edict.
- **AI-vs-AI ladder:** a skill-0.80 autopilot stands in for a competent
  player and climbs all five courts, drafting one spoil per cleared court
  as a real run would, so later courts are measured against a grown deck.
- **Mirror match:** identical decks and skill on both sides, to measure
  first-player advantage in isolation.
- **Endless scaling:** level 0 vs level 3 rival life differs by exactly 12.
- **Relic behaviour:** Phoenix Feather survives lethal damage once; War
  Drum units arrive with +1 health.
- **Random-legal fuzz:** both sides play uniformly random legal actions
  across all courts, a few hundred actions in total; no crashes, every
  duel terminates (fatigue after one reshuffle guarantees an ending).
- **Forecast sanity and determinism:** forecast lines are always readable,
  and the same seed reproduces a byte-identical outcome summary.

Win rates are read as a difficulty curve, not a target number: Court I
should teach, the middle courts should sit near a coin flip for the
autopilot (a human who reads the Forecast and sequences Rally chains does
better), and the Candle King should be a genuine final boss that retries
with a drafted deck eventually crack. The mirror match should sit near
50% — a large deviation would mean the first player needs compensation.

## Results

`node tools/selftest.mjs` — all 16 checks PASS (pool/relic counts and
unique ids, deck resolution, endless +12 life at level 3, Phoenix Feather
survives lethal once, War Drum +1 health, 5,150-action fuzz with no crash,
forecast lines readable, determinism, every duel terminates).

Balance — 200 games per matchup, autopilot skill 0.80, drafting between courts:

| Matchup | Player win | Avg turns | Avg best chain |
|---|---|---|---|
| Baron Cinders | 81.0% | 9.5 | 2.34 |
| Lady Undertow | 55.5% | 10.7 | 2.08 |
| Warden Bramble | 57.5% | 16.7 | 2.77 |
| Astrologer Vex | 56.5% | 9.6 | 2.30 |
| The Candle King | 25.5% | 9.3 | 1.82 |
| Mirror (equal decks/skill) | 59.5% | 18.2 | — |
| Random-legal fuzz (80 games) | 41.3% | 10.0 | — |

Court I teaches, the middle courts sit just above a coin flip for the
autopilot, and the Candle King remains a genuine final boss that a drafted
deck and Forecast reading crack over retries.

## Endless Court, measured

Scaling formulas are easy to state and easy to get wrong, so
`tools/endless-sim.mjs` plays the mode instead of trusting the
arithmetic. Sixty deterministic runs, the skill-0.80 autopilot on the
player side, a campaign-grown deck (starter plus five drafted spoils)
at level 0, one spoil drafted after every win, courts cycling with
+4 rival life and +0.02 rival skill per streak level:

| Level reached | Runs still alive |
|---|---|
| 0 | 100.0% |
| 1 | 78.3% |
| 2 | 38.3% |
| 3 | 20.0% |
| 4 | 5.0% |

Mean streak 1.42, median 1, best 4, and no run approached the level
cap. Read that against the ladder table above: the middle courts are
only just above a coin flip for this autopilot even before scaling,
so an endless streak is a product of several near-even duels in a
row, and the survival curve thins exactly the way that product says
it should. The mode is a score chase, not a second campaign: a
streak of 3 already beats four runs in five, and the saved best
streak is the number to chase.

Which court ends runs matters as much as how fast they end:

| Court | Times reached | Runs ended here | End rate |
|---|---|---|---|
| Baron Cinders | 60 | 13 | 21.7% |
| Lady Undertow | 47 | 24 | 51.1% |
| Warden Bramble | 23 | 11 | 47.8% |
| Astrologer Vex | 12 | 9 | 75.0% |
| The Candle King | 3 | 3 | 100.0% |

The danger order matches the campaign's difficulty order, which is
the property worth checking: no early court's edict scales out of
proportion, and the Candle King remains the wall he is in the
campaign, only taller. A human who reads the Forecast, holds removal
for the lane the rival is about to contest, and sequences Rally
chains deliberately should outlast this autopilot — it plays the
same scoring function the Forecast reports, but without the
multi-turn planning the panel exists to enable. That gap between
autopilot streaks and human streaks is the mode's headroom, and it
is deliberate: Endless Court should end on decisions, not on a stat
wall nobody can see coming.

Two tuning alternatives were considered and rejected. Exponential
life scaling would make the second cycle a formality nobody reaches
and the first cycle identical to the campaign. Skill-only scaling
would leave long streaks decided by the rival's mistake rate rather
than by the board. Linear life plus slow skill growth keeps both
clocks visible on the table: the rival hero's life total and the
Forecast's pressure line tell you exactly how much harder this level
is than the last.

## Pricing the relic pool

Doubling the relic pool is only a gain if the new relics are worth
drafting and none of them is an automatic pick. `tools/relic-impact.mjs`
prices each relic alone against no relic on paired seeds: the same
200 duels (40 per court, campaign-grown deck, skill-0.80 autopilot),
the same shuffles, only the relic changing. Baseline win rate is
46.0%; the deltas, strongest first:

| Relic | Win rate | Delta |
|---|---|---|
| Briar Seed | 63.5% | +17.5 pts |
| War Drum | 61.5% | +15.5 pts |
| Star Chart | 56.5% | +10.5 pts |
| Candle Heart | 55.5% | +9.5 pts |
| Gilded Key | 54.0% | +8.0 pts |
| Court Spyglass | 54.0% | +8.0 pts |
| Lantern Ward | 52.0% | +6.0 pts |
| Tide Pearl | 50.5% | +4.5 pts |
| Thorn Crown | 50.5% | +4.5 pts |
| Phoenix Feather | 50.0% | +4.0 pts |
| Comet Tail | 48.5% | +2.5 pts |
| Ember Signet | 48.0% | +2.0 pts |

Every relic helps, none is a trap, and the spread is the story:
sustain and tempo relics lead because this autopilot trades lanes
aggressively, while keyword amplifiers (Ember Signet, Comet Tail)
only pay when the deck is built around their keyword — exactly the
draft decision the pool is meant to offer. The measurement also
caught a genuine balance error before it shipped. War Drum as first
written gave every unit +0/+1 and priced at +32.5 points, more than
double the next relic; once per turn still priced at +28.5. One
health flips lane trades all game long, so the shipped War Drum
beats once per duel — your first unit arrives +1/+1 — and prices in
line with the rest of the pool. That is the loop this round was
built around: add depth, measure it with the real simulation, and
tune what the measurement indicts.

## Screenshot staging

`?shot=table|title|victory|defeat&seed=1` builds real states through the
same `createDuel` machinery, arranges a legible mid-action frame (full
rival board, both hands face-up, Forecast and edict panels live, chain
meter lit, a card selected with its lane glowing) and freezes animation
time. The four screenshots are headless-Chrome renders of those scenes at
1280×720, converted to JPEG (quality 86) to sit under the 256 KiB cap:
1-table.jpg is the cover, then 2-title.jpg, 3-victory.jpg and
4-defeat.jpg. A How-to-Play scene exists the same way (`?shot=howto`).
