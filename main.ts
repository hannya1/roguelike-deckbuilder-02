// The Drowned Post — hand-in program for the make.fun deckbuilder bounty.
//
// The game itself lives in game/ as plain static files (index.html plus ES
// modules, canvas art, no network). This program is only the courier: it
// copies game/ and screenshots/ into the output directory and writes
// dossier.json with the vendored make.fun library, so the judge reads exactly
// the files a player would open. Locally, MAKEFUN_OUTPUT_DIR stands in for
// the grader's /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Walk a directory once, counting files and bytes, so the hand-in log can say
// what actually went into the envelope before the dossier is sealed.
function tally(dir: string): { files: number; bytes: number } {
  let files = 0;
  let bytes = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      const sub = tally(path);
      files += sub.files;
      bytes += sub.bytes;
    } else if (entry.isFile()) {
      files += 1;
      bytes += statSync(path).size;
    }
  }
  return { files, bytes };
}

// A hand-in with no screenshots is a letter with no stamp: refuse early with a
// plain message instead of letting the dossier step fail obscurely.
const shotsDir = join(here, 'screenshots');
const shotNames = existsSync(shotsDir)
  ? readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort()
  : [];
if (shotNames.length === 0) {
  console.error('main.ts: screenshots/ is empty — take the game screenshots before handing in.');
  process.exit(1);
}
if (!existsSync(join(here, 'game', 'index.html'))) {
  console.error('main.ts: game/index.html is missing — there is no game to hand in.');
  process.exit(1);
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(shotsDir, join(out, 'screenshots'), { recursive: true });

// Caps mirror the scorer's: at most 4 screenshots of 256 KiB, game/ within
// 993 entries and 48 MiB, paths within 1000 bytes, dossier text 160 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: dossier refused this hand-in: ${err.message}`);
    process.exit(1);
  }
  throw err;
}

const gameTally = tally(join(out, 'game'));
const shotBytes = shotNames.reduce((sum, name) => sum + statSync(join(shotsDir, name)).size, 0);
console.log(
  `The Drowned Post handed in: ${gameTally.files} game files (${gameTally.bytes} bytes), ` +
    `${shotNames.length} screenshots (${shotBytes} bytes: ${shotNames.join(', ')}), ` +
    `dossier.json written to ${out}.`,
);
