// Pardon Run - hand-in program for the make.fun turkey escape game bounty
// (Node 22, standard library only).
//
// The game itself is the static site in game/: game/index.html and the
// scripts under game/src/, playable offline in a desktop browser with no
// build step. This program hands it in: it copies game/ and screenshots/
// from beside this file into the output directory and writes dossier.json
// there with buildDossier from the vendored make.fun library, so the judge
// sees the screenshots and the source outline exactly as the gate rebuilds
// them.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Serve the game locally with: node serve.ts

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The gate's own caps, passed to the dossier builder so an entry the scorer
// would refuse (too many screenshots, one screenshot too large, too many or
// too large game files) is refused here first instead.
const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(out, 'dossier.json'), dossier);

// A one-line summary of what was handed in, so a local run shows the shape
// of the entry (file counts and the dossier size) without opening it.
const gameFileCount = readdirSync(join(out, 'game'), { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile()).length;
const screenshotCount = readdirSync(join(out, 'screenshots'))
  .filter((name) => name.toLowerCase().endsWith('.jpg')).length;
console.log(
  `Pardon Run hand-in: ${gameFileCount} game files, ${screenshotCount} screenshots, `
  + `dossier ${Buffer.byteLength(dossier)} bytes -> ${out}`,
);
