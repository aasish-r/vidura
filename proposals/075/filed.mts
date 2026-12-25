import fs from 'node:fs';
const F=process.argv[2], show=process.argv[4]; const { createEngine } = await import(`${F}/packages/engine/src/host.ts`);
const c:any={page:0,question:0,filed:0,note:0}; const out:string[]=[];
for (const said of fs.readFileSync(process.argv[3],'utf8').split('\n').filter(Boolean)) {
 let n=Date.parse('2026-12-23T14:00:00+05:30'),x=99; const e=createEngine({clock:()=>n,random:(k:number)=>{const b=new Uint8Array(k);for(let i=0;i<k;i++){x^=x<<13;x>>>=0;x^=x>>>17;x^=x<<5;x>>>=0;b[i]=x&255}return b},zone:'Asia/Kolkata',locale:'en-IN',place:()=>({kind:'phone'})});
 await e.run({do:'ringing',ring:'yes'}); await e.run({do:'connect',source:'model',on:false}); let t:any=await e.say(said); await e.idle();
 if(show==='full'){console.log(said,JSON.stringify(t,null,1).slice(0,1800));}
 const filed=()=>[...(e.store as any).recs.values()].some((r:any)=>!r.gone&&((r.act==='do')||['task','rhythm'].includes(r.role)));
 let k=t.care?'page':/has it passed/.test(t.question?.text??'')?'question':filed()?'filed':'note'; let after='';
 if(k==='question'){ n+=9000; await e.say('It has passed'); await e.idle(); after=filed()?' -> filed after "It has passed"':' -> still not filed'; }
 c[k]++; if(k!=='filed') out.push(`${k.padEnd(8)} ${said}${after}${k==='note'?'  => '+(t.question?.text??t.line??''):''}`); e.stop(); }
console.log(F,c); console.log(out.join('\n')); process.exit(0)
