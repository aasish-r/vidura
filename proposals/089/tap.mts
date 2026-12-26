process.argv[3]='x'; const {guest,show,rec}=await import('../089/first.mts'); const {readFileSync}=await import('node:fs');
const S=readFileSync(new URL('../090/ways.mts',import.meta.url),'utf8').split('`')[1].split('\n');
for(const s of S){ const g=guest(); await g.e.run({do:'connect',source:'model',on:false}); const t=await g.say(s); if(t.state!=='kept'){g.e.stop();continue;} const d:any=await g.e.run({do:'choose',turn:t.id,key:'task'}); await g.e.idle(); const u:any=await g.e.once('turn',{id:t.id}); console.log(`${s}\n     -> ${d.ok} ${show(u).slice(0,230)}\n      = ${g.recs().filter((r:any)=>r.role!=='side').map(rec).join(' ; ')}`); g.e.stop(); }
process.exit(0);
