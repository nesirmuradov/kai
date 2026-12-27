// Puts the four areas' frame costs side by side (cost-*.json) into one check.
import fs from 'fs';
const dir = decodeURIComponent(new URL('.', import.meta.url).pathname), rows = ['1', '2', '3', 'chase'].map((a) => { try { return JSON.parse(fs.readFileSync(`${dir}cost-${a}.json`, 'utf8')); } catch { return null; } });
const c = rows[3], most = Math.max(...rows.slice(0, 3).map((r) => (r ? r.ms : 0)));
fs.writeFileSync(`${dir}r-cost.json`, JSON.stringify([{ step: 'A frame of the chase costs about what the other areas do (renderer ms, at most 1.6 times the dearest; 55 fps or more)', pass: !!c && rows.every(Boolean) && c.ms <= most * 1.6 + 0.2 && c.fps >= 55, at: rows }]));
