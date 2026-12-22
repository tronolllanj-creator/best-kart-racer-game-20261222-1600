import { cpSync, mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// CHRONO CIRCUIT: Main build script
const __dirname = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

try {
  mkdirSync(outDir, { recursive: true });

  // Copy game/ and screenshots/ directories beside this file into output
  ['game', 'screenshots'].forEach(dir => {
    const src = join(__dirname, dir);
    if (existsSync(src)) {
      cpSync(src, join(outDir, dir), { recursive: true });
    }
  });

  // Generate and write dossier.json using CHRONO CIRCUIT specifications
  const dossier = buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000
  });

  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log('CHRONO CIRCUIT build complete: dossier.json generated in ' + outDir);
} catch (err: any) {
  console.error('CHRONO CIRCUIT build failed: ' + (err?.message || err));
  process.exitCode = 1;
}
