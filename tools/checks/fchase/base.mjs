// Where the game is served from: KAI_BASE, else this folder's own name under the local server (so the checks work in
// any copy of the game, before and after a merge).
export const ROOT = decodeURIComponent(new URL('../../../', import.meta.url).pathname);
export const BASE = process.env.KAI_BASE || `http://localhost:5310/${encodeURIComponent(ROOT.replace(/\/$/, '').split('/').pop())}/`;
