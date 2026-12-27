const fs=require("fs"); let p=0,f=0;
for (const n of ["route-1","route-2","flow-1","flow-2","leak-1","shaft-1","seals-1"]) {
  const file="tools/checks/a1/"+n+".json"; if(!fs.existsSync(file)){console.log("MISSING",n); f++; continue;}
  let d; try { d=JSON.parse(fs.readFileSync(file,"utf8")); } catch(e) { d=null; } if(d && !Array.isArray(d)) d=d.results;
  if(!Array.isArray(d)){console.log("MISSING",n,"(the job stopped before its results)"); f++; continue;}
  for (const r of d) { if(r.pass) p++; else {f++; console.log("FAIL",n,r.step,JSON.stringify(r.at).slice(0,200));} }
}
console.log("Area 1 checks:",p,"pass,",f,"fail");
