// Sunny Cove Fishing — entrypoint for the make.fun fishing bounty.
// Hands the static game and its screenshots to the grader: copies game/
// and screenshots/ from this repository into the output directory and
// writes dossier.json there with the kit's buildDossier, so the judge
// reads exactly the files this repository ships. Outside the grader,
// MAKEFUN_OUTPUT_DIR stands in for /output.

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The dossier caps this bounty grades under: 160 KiB of source text and
// at most 4 screenshots of at most 256 KiB each.
const dossierCaps = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
};

function copyEntryTree(name: string): void {
  cpSync(join(repoRoot, name), join(outputDir, name), { recursive: true });
}

function handInFishingGame(): void {
  mkdirSync(outputDir, { recursive: true });
  copyEntryTree('game');
  copyEntryTree('screenshots');
  const dossier = buildDossier(repoRoot, dossierCaps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(`Sunny Cove Fishing handed in: game/, screenshots/ and dossier.json (${dossier.length} bytes) in ${outputDir}`);
}

handInFishingGame();
