// Chainspell entrypoint (Node 22, standard library only): hands the game in by copying
// game/ and screenshots/ from beside this file to /output and writing /output/dossier.json
// with the vendored make.fun dossier library. Outside the grader, MAKEFUN_OUTPUT_DIR
// stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

// Screenshot dimensions, read from the file headers (PNG IHDR, JPEG SOF): the gate
// needs every shot's long side at most 1280 and its short side at least 480 pixels.
// Fail loudly here, before the dossier is built, instead of shipping a bad shot.
function shotDimensions(path: string): { width: number; height: number } {
  const buf = readFileSync(path);
  if (buf.length > 24 && buf[0] === 0x89 && buf[1] === 0x50) {
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  }
  if (buf.length > 2 && buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) break;
      const marker = buf[i + 1];
      const len = buf.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
      }
      i += 2 + len;
    }
  }
  throw new Error(`${path}: cannot read PNG/JPEG dimensions`);
}

function checkScreenshotSizes(dir: string): void {
  for (const name of readdirSync(dir).filter((n) => !n.startsWith('.')).sort()) {
    const { width, height } = shotDimensions(join(dir, name));
    const longSide = Math.max(width, height);
    const shortSide = Math.min(width, height);
    if (longSide > 1280 || shortSide < 480) {
      throw new Error(
        `screenshots/${name} is ${width}x${height}: long side must be at most 1280 and short side at least 480`,
      );
    }
    console.log(`screenshots/${name}: ${width}x${height} OK`);
  }
}

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}
checkScreenshotSizes(join(out, 'screenshots'));

// The gate's own caps, from this bounty kit's RULES.txt: dossier text 160 KiB, at most
// 4 screenshots of 256 KiB each, game/ at most 993 entries and 48 MiB, paths at most
// 1000 bytes. buildDossier refuses anything over them; the report below names each one.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('dossier.json written.');
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
