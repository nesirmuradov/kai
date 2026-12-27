// Frame rate and size per area (run before and after a feature; the shared rules ask for both)
import fs from 'fs';
const jobs = [];
for (const a of ['1', '2', '3', 'lab']) {
  jobs.push({ url: `http://localhost:5310/kai-stunts/index.html?area=${a}&test`, wait: 9000 });
  jobs.push({ js: `const g=window.__kai; return new Promise(r=>setTimeout(()=>{ let tris=0; g.level.W && 0; const info=g.pipe.renderer.info; r({area:'${a}', fps:+g.fps.toFixed(1), verts:g.counts.verts, bakeMs:Math.round(g.counts.bake), thugs:g.thugs.length, calls:info.render.calls, tris:info.render.triangles}); }, 2500));`, save: `tools/checks/f00/perf-${a}.json` });
}
fs.writeFileSync('tools/checks/f00/perf.json', JSON.stringify(jobs, null, 1));
