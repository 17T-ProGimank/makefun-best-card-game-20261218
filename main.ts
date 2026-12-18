// Ember Court II — entry point for the grader.
//
// The game itself is the static site under game/ (index.html plus ES
// modules, canvas 2D, no network, no build step): a 3-lane deckbuilder
// with four suits, rally chains, a face-up rival hand with a forecast
// panel, and a named edict ruling each of the five courts. This
// program hands it in: it copies game/ and screenshots/ from beside
// this file into the output directory (/output in the grader,
// MAKEFUN_OUTPUT_DIR locally) and writes dossier.json there using the
// vendored make.fun library, which summarises the game for the judge.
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
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps: at most 4 screenshots of 256 KiB each, game/ at
// most 993 entries and 48 MiB in total, paths under game/ at most 1000
// bytes, and the dossier text budget. Ember Court II sits far inside
// every cap (17 game files, 4 screenshots); the caps are stated so
// the dossier is built exactly the way the gate rebuilds it.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`Ember Court II handed in: game/, screenshots/ and dossier.json written to ${out}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // The grader keeps a run's output from us, so surface the refusal
  // here where a local run can read it before submitting.
  console.error(`main.ts: no dossier.json written: buildDossier refuses this entry: ${err.message}`);
  process.exitCode = 1;
}
