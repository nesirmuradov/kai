// Stage 5 test copy of tools/shot.mjs: adds { block: [url patterns] }, { key: 'Enter' } (a real key event,
// so audio unlocks like a player's press) and prints the browser's own log lines (Log domain) as LOG:.
// Silent, exact screenshots of the game in headless Chrome (Node 22+, DevTools protocol).
//   node tools/shot.mjs <width> <height> <jobs.json>
// jobs.json: [{ "url": "...", "wait": ms } | { "js": "async code", "after": ms, "save": "file" } | { "out": "file.png" }]
// The page runs normally (requestAnimationFrame works headless), sound is muted.
import { spawn } from 'node:child_process';
import { writeFileSync, readFileSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
// (15 Dec) Chrome from Applications, or the spare test Chrome in the puppeteer cache when it's missing
import { existsSync as __ex, readdirSync as __rd } from 'node:fs';
import { homedir as __home } from 'node:os';
const CHROME_BIN = (() => {
  const app = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  if (process.env.CHROME_BIN) return process.env.CHROME_BIN;
  if (__ex(app)) return app;
  try { const d = __home() + '/.cache/puppeteer/chrome'; for (const v of __rd(d).sort().reverse()) { const p = `${d}/${v}/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`; if (__ex(p)) return p; } } catch { /* none */ }
  return app;
})();


const [, , W, H, jobsFile] = process.argv;
const jobs = JSON.parse(readFileSync(jobsFile, 'utf8'));
const port = 9400 + Math.floor(Math.random() * 400);
const profile = mkdtempSync(join(tmpdir(), 'kai-shot-'));
const chrome = spawn(CHROME_BIN, [
  '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, `--window-size=${W},${H}`,
  '--hide-scrollbars', '--mute-audio', '--force-device-scale-factor=1', '--use-angle=metal', '--disk-cache-size=1',
  '--autoplay-policy=user-gesture-required', 'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let targets;
for (let i = 0; i < 60 && !targets; i++) {
  try { targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); } catch { await sleep(200); }
}
const page = targets.find((t) => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let seq = 0;
const pending = new Map();
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') console.log('PAGE ERROR:', m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text);
  if (m.method === 'Log.entryAdded') console.log('LOG ' + m.params.entry.level + ':', m.params.entry.source, (m.params.entry.text || '').slice(0, 200), m.params.entry.url || '');
  if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) {
    console.log('console.' + m.params.type + ':', m.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 300));
  }
});
const send = (method, params = {}) => new Promise((r) => { const i = ++seq; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
await send('Runtime.enable');
await send('Network.enable');
await send('Log.enable');
await send('Network.setCacheDisabled', { cacheDisabled: true });
await send('Emulation.setDeviceMetricsOverride', { width: +W, height: +H, deviceScaleFactor: 1, mobile: false });
const KEYS = { Enter: [13, '\r'], Space: [32, ' '], Escape: [27, ''], KeyS: [83, 's'], KeyW: [87, 'w'], KeyD: [68, 'd'], KeyA: [65, 'a'], KeyP: [80, 'p'], KeyJ: [74, 'j'] };
for (const j of jobs) {
  if (j.block) await send('Network.setBlockedURLs', { urls: j.block });
  if (j.key) {
    const [kc, txt] = KEYS[j.key];
    const keyName = j.key === 'Space' ? ' ' : j.key.startsWith('Key') ? j.key.slice(3).toLowerCase() : j.key;
    await send('Input.dispatchKeyEvent', { type: 'keyDown', code: j.key, key: keyName, windowsVirtualKeyCode: kc, text: txt || undefined });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', code: j.key, key: keyName, windowsVirtualKeyCode: kc });
    await sleep(j.after ?? 200);
  }
  if (j.url) { await send('Page.navigate', { url: j.url }); await sleep(j.wait ?? 3000); }
  if (j.js) {
    const r = await send('Runtime.evaluate', { expression: `(async () => { ${j.js} })()`, awaitPromise: true, returnByValue: true });
    if (r.result?.exceptionDetails) console.log('JS ERROR:', r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text);
    const v = r.result?.result?.value;
    if (j.save && v !== undefined) { writeFileSync(j.save, typeof v === 'string' ? v : JSON.stringify(v)); console.log('wrote', j.save, (String(v).length / 1024).toFixed(0) + ' KB'); }
    else if (v !== undefined) console.log('js:', typeof v === 'string' ? v : JSON.stringify(v));
    await sleep(j.after ?? 300);
  }
  if (j.out) {
    const r = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(j.out, Buffer.from(r.result.data, 'base64'));
    console.log('saved', j.out);
  }
}
ws.close();
chrome.kill();
