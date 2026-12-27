// Copies the Mixamo clips from games/mocaps/ into this game's assets/mocap/ and writes manifest.json,
// so the game also works on its own (for example once it's put online, where there's no folder listing).
//   node tools/sync-mocap.mjs
import { readdirSync, copyFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { keyForFile } from '../src/anim/clip-names.js';

const game = join(dirname(fileURLToPath(import.meta.url)), '..');
const drop = join(game, '..', 'mocaps');
const out = join(game, 'assets', 'mocap');
mkdirSync(out, { recursive: true });
const manifest = {};
for (const f of readdirSync(drop).filter((n) => /\.fbx$/i.test(n)).sort()) {
  const key = keyForFile(f);
  if (!key) { console.log('no move matches   ', f); continue; }
  if (manifest[key]) { console.log(`slot ${key} taken, skipped`, f); continue; }
  const slug = f.toLowerCase().replace(/\.fbx$/i, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.fbx';
  copyFileSync(join(drop, f), join(out, slug));
  manifest[key] = slug;
  console.log(key.padEnd(10), '<-', f);
}
writeFileSync(join(out, 'manifest.json'), JSON.stringify(manifest, null, 1) + '\n');
console.log(`${Object.keys(manifest).length} clips in assets/mocap/manifest.json`);
