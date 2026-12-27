const fs=require("fs"); let P=0,F=0;
for (const n of process.argv.slice(2)) { let d=JSON.parse(fs.readFileSync("tools/checks/a2/"+n+".json")); if(!Array.isArray(d)) d=d.results; for (const r of d) { r.pass?P++:F++; if(!r.pass||process.env.ALL) console.log(r.pass?"PASS":"FAIL", r.step, r.pass?"":JSON.stringify(r.at).slice(0,300)); } }
console.log(P+" pass, "+F+" fail");
