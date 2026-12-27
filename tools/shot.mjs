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
// Chrome picks a free port itself (port 0) and writes it to DevToolsActivePort in its own profile:
// with a random port, two runs side by side sometimes shared one browser and mixed up their results
const profile = mkdtempSync(join(tmpdir(), 'kai-shot-'));
const chrome = spawn(CHROME_BIN, [
  '--headless=new', ...(process.env.KAI_LOCKED ? ['--disable-gpu-vsync', '--disable-frame-rate-limit'] : []),   // (18 Dec) with the Mac's screen locked no page redraws at all: KAI_LOCKED=1 draws without the screen
  '--remote-debugging-port=0', `--user-data-dir=${profile}`, `--window-size=${W},${H}`,
  '--hide-scrollbars', '--mute-audio', '--force-device-scale-factor=1', '--use-angle=metal', '--disk-cache-size=1',
  '--autoplay-policy=user-gesture-required', 'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let port = null;
for (let i = 0; i < 100 && !port; i++) {
  try { port = parseInt(readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0], 10) || null; } catch { await sleep(100); }
}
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
  if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) {
    console.log('console.' + m.params.type + ':', m.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 300));
  }
});
const send = (method, params = {}) => new Promise((r) => { const i = ++seq; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
await send('Runtime.enable');
await send('Network.enable');
await send('Network.setCacheDisabled', { cacheDisabled: true });
await send('Emulation.setDeviceMetricsOverride', { width: +W, height: +H, deviceScaleFactor: 1, mobile: false });
for (const j of jobs) {
  if (j.url) { await send('Page.navigate', { url: j.url }); await sleep(j.wait ?? 3000); }
  if (j.js) {
    const r = await send('Runtime.evaluate', { expression: `(async () => { ${j.js} })()`, awaitPromise: true, returnByValue: true });
    if (r.result?.exceptionDetails) console.log('JS ERROR:', r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text);
    // (18 Dec) a job that crashes is a failed check, never an empty (and so silent) result
    const crash = r.result?.exceptionDetails;
    const v = crash && j.save ? [{ step: `The script crashed: ${String(crash.exception?.description || crash.text).split('\n')[0]}`, pass: false, at: j.save }] : r.result?.result?.value;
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
