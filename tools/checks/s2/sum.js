const fs=require("fs"); let p=0,f=0;
const files=fs.readdirSync("tools/checks/s2").filter(n=>n.startsWith("r-")&&n.endsWith(".json")).sort();
for (const n of files) { if (fs.readFileSync("tools/checks/s2/"+n,"utf8").trim().length<5) f_miss(n); let d=JSON.parse(fs.readFileSync("tools/checks/s2/"+n,"utf8")); if(!Array.isArray(d)) d=d.results||[];
  for (const r of d) { if(r.pass) p++; else f++; console.log((r.pass?"PASS ":"FAIL ")+r.step+(r.pass?"":"  "+JSON.stringify(r.at).slice(0,400))); } }
for (const set of ["lab","extra","extra2"]) { let j=[]; try { j=JSON.parse(fs.readFileSync("tools/checks/s2/"+set+".json","utf8")); } catch { continue; } for (const x of j) if (x.save && !files.includes(x.save.split("/").pop())) { f_miss(x.save.split("/").pop()); } }
function f_miss(n) { f++; console.log("FAIL The lab job "+n+" never ran (out of time?)"); }
console.log("Lab checks:",p,"pass,",f,"fail");
