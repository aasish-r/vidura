// all sentences that name a tablet, with the readings a model once gave them
import fs from 'node:fs'; import path from 'node:path';
const S=process.argv[2], R=S+'/mine7', {saysMedicine,namesOne}=await import(R+'/packages/assistant/src/medicine.ts');
const all=new Map(), add=(t)=>{ if(typeof t==='string'&&t.length>3&&t.length<300&&!t.includes('${')&&!/[{}<>\\]|=>/.test(t)) all.set(t.trim(),all.get(t.trim())??[]); };
const byId=new Map(), outs=[];
const deep=(o)=>{ if(typeof o==='string') add(o); else if(Array.isArray(o)) o.forEach(deep); else if(o&&typeof o==='object') Object.values(o).forEach(deep); };
const walk=(d)=>{ for(const f of fs.readdirSync(d,{withFileTypes:true})){ const p=path.join(d,f.name); if(f.name==='node_modules'||f.name==='.git') continue; if(f.isDirectory()){walk(p);continue}
  if(/\.jsonl?$/.test(f.name)){ for(const l of f.name.endsWith('l')?fs.readFileSync(p,'utf8').split('\n'):[fs.readFileSync(p,'utf8')]){ let o; try{o=JSON.parse(l)}catch{continue} if(o?.out){ if(o.job==='understand'&&o.id&&o.out.acts) outs.push(o); continue } if(o?.id&&typeof (o.text??o.said)==='string') byId.set(o.id,o.text??o.said); deep(o); } }
  else if(/\.txt$/.test(f.name)) fs.readFileSync(p,'utf8').split('\n').forEach(add);
  else if(/\.(m?[jt]s)$/.test(f.name)) for(const m of fs.readFileSync(p,'utf8').matchAll(/'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\\n]|\\.)*)`/g)) add((m[1]??m[2]??m[3]).replace(/\\'/g,"'")); } };
for(const d of ['evals','packages/engine/test','packages/assistant/test','packages/engine/tools','apps/web/e2e']) walk(path.join(R,d)); walk(S+'/hunt'); if(fs.existsSync(S+'/i159')) for(const d of ['evals','packages/engine/test','packages/assistant/test']) walk(S+'/i159/'+d);
for(const o of outs){ const t=byId.get(o.id); if(t&&all.has(t.trim())) { const a=all.get(t.trim()), j=JSON.stringify(o.out.acts); if(!a.includes(j)&&a.length<4) a.push(j); } }
const names=/(?<!\p{L})(metformin|telma|thyronorm|xyzol|zorvex|ecosprin|glycomet|insulin|dolo|crocin|pantop|vitamin|bp|tablet|pill|dose|goli|dawa|medicine|amlo\w*|atorva\w*)(?!\p{L})/iu;
const rows=[...all].filter(([t])=>/\s/.test(t)&&(saysMedicine(t)||namesOne(t)||names.test(t))).map(([t,a])=>({t,a:a.map((x)=>JSON.parse(x))}));
fs.writeFileSync(S+'/side/rows.json',JSON.stringify(rows)); console.log(all.size,'sentences,',rows.length,'name a tablet,',rows.filter((r)=>r.a.length).length,'with readings of a model');
