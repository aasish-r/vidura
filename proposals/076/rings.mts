import fs from 'node:fs'; const F=process.argv[2]; const { createEngine } = await import(`${F}/packages/engine/src/host.ts`); const c:any={};
for (const said of fs.readFileSync(process.argv[3],'utf8').split('\n').filter(Boolean)) {
 let n=Date.parse('2026-12-23T14:00:00+05:30'),x=99; const e=createEngine({clock:()=>n,random:(k:number)=>{const b=new Uint8Array(k);for(let i=0;i<k;i++){x^=x<<13;x>>>=0;x^=x>>>17;x^=x<<5;x>>>=0;b[i]=x&255}return b},zone:'Asia/Kolkata',locale:'en-IN',place:()=>({kind:'phone'})});
 await e.run({do:'ringing',ring:'yes'}); await e.run({do:'connect',source:'model',on:false}); const t:any=await e.say(said); await e.idle();
 const ag=async()=>{const a:any=await new Promise(y=>{const st=e.agenda((a:any)=>queueMicrotask(()=>{st();y(a)}))}); return a.entries.filter((r:any)=>!r.after).length};
 const secret=/secret in this/.test(`${t.line} ${t.question?.text}`), k=secret?'asked':t.question?'other question':/PIN|not left/.test(t.line??'')?'stopped':'plain'; const r=await ag(); let after:any='';
 if(secret){ const o=t.question.options.find((o:any)=>/go on/.test(o.label)); n+=9000; const d=await e.run({do:'choose',turn:t.id,key:o.key}); await e.idle(); after=`after "${o.label}": rings ${await ag()} ${(d as any).line??''}`; }
 c[k]=(c[k]??0)+1; if(k!=='plain'||!r) console.log(`${k.padEnd(14)} rings ${r} "${said}" ${after||t.line||t.question?.text}`); e.stop(); }
console.log(F,c); process.exit(0)
