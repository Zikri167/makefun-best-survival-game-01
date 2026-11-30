// EMBERFALL's hand-in (Node 22, standard library only): copy game/ and
// screenshots/ from beside this file into /output and write
// /output/dossier.json with the vendored make.fun library, so the sealed
// scorer can check the game and the judge can read its dossier.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// Pre-flight: fail loudly, before the dossier, if a competition cap is
// broken — a missing index.html or an oversized screenshot should never
// reach the scorer as a silent empty dossier.
const indexHtml = join(out, 'game', 'index.html');
if (!existsSync(indexHtml)) {
  console.error('main.ts: game/index.html is missing — cannot build a dossier');
  process.exitCode = 1;
} else if (statSync(indexHtml).size > 1048576) {
  console.error('main.ts: game/index.html exceeds the 1 MiB cap');
  process.exitCode = 1;
}
const shotsDir = join(out, 'screenshots');
if (existsSync(shotsDir)) {
  for (const shot of readdirSync(shotsDir)) {
    if (statSync(join(shotsDir, shot)).size > 262144) {
      console.error(`main.ts: screenshot ${shot} exceeds the 256 KiB cap`);
      process.exitCode = 1;
    }
  }
}
if (process.exitCode === 1) process.exit(1);

try {
  writeFileSync(
    join(out, 'dossier.json'),
    buildDossier(out, {
      text_max_bytes: 163840,
      screenshots: { max: 4, max_bytes: 262144 },
      game_max_files: 993,
      game_max_bytes: 50331648,
      game_path_max_bytes: 1000,
    }),
  );
  console.log('dossier.json written');
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
