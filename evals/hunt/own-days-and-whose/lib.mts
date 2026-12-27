export async function eng(F:string,o:any={}){ const { createEngine } = await import(`${F}/packages/engine/src/host.ts`);
 const st={n:Date.parse(o.now??'2026-12-28T09:00:00+05:30')}; let x=o.seed??99; const e=createEngine({ rules: true,clock:()=>st.n,random:(k:number)=>{const b=new Uint8Array(k);for(let i=0;i<k;i++){x^=x<<13;x>>>=0;x^=x>>>17;x^=x<<5;x>>>=0;b[i]=x&255}return b},zone:'Asia/Kolkata',locale:'en-IN',place:()=>({kind:'phone'}),...(o.engine??{})});
 await e.run({do:'ringing',ring:'yes'}); await e.run({do:'connect',source:'model',on:false});
 const say=async(t:string,here?:any)=>{ st.n+=9000; const r:any=await e.say(t,here); await e.idle(); return r; };
 const recs=()=>[...(e.store as any).recs.values()].filter((r:any)=>!r.gone);
 const plan=()=>recs().filter((r:any)=>r.act==='do'||['task','rhythm'].includes(r.role)).map((r:any)=>r.act?`   H ${r.id} ${r.state} ${r.when?.start??r.when?.day} ${r.when?.minutes??''} of ${r.thing}`:`   T ${r.id} ${r.role} "${r.name}" ${r.state} due ${r.due?.day??'-'} min ${r.minutes??'-'} ${r.give??''}`).join('\n');
 const agenda=async()=>{const a:any=await new Promise(y=>{const s=e.agenda((a:any)=>queueMicrotask(()=>{s();y(a)}))}); return a.entries.filter((r:any)=>!r.after)};
 const view=(name:string,inn:any={})=>new Promise<any>(y=>{let s:any;s=e.watch(name,inn,(v:any)=>queueMicrotask(()=>{s?.();y(v)}))});
 return {e,st,say,recs,plan,agenda,view}; }
