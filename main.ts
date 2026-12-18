// Ember Court III — grader entry point.
//
// The game is the static site in game/ (index.html plus ES modules,
// canvas 2D, no network, no build step): a 3-lane deckbuilder with 64
// cards across four suits, rally chains, a face-up rival hand read by
// a forecast panel, five edict-ruled courts, 12 draft relics and three
// modes (Campaign, Quick Duel, Endless Court). This program hands it
// in: it copies game/ and screenshots/ from beside this file into the
// output directory (/output under the grader, MAKEFUN_OUTPUT_DIR
// locally) and writes dossier.json there with the vendored make.fun
// library, which summarises the game for the judge.
//
// Local check:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play locally:
//   node serve.ts   then open http://localhost:8142

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outDir, { recursive: true });
cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

// The scorer's caps, stated explicitly so the dossier is built exactly
// the way the gate rebuilds it: at most 4 screenshots of 256 KiB each,
// game/ at most 993 entries and 48 MiB in total, paths under game/ at
// most 1000 bytes, plus the dossier text budget. Ember Court III sits
// far inside every cap.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
  console.log(`Ember Court III handed in: game/, screenshots/ and dossier.json written to ${outDir}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // The grader keeps a run's output from us, so surface the refusal
  // here where a local run can read it before submitting.
  console.error(`main.ts: no dossier.json written: buildDossier refuses this entry: ${err.message}`);
  process.exitCode = 1;
}
