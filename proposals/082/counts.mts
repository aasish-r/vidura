// What a new look counts of work that was kept in pieces, day after day. Said on Monday 28 December: 14 hours, due Friday 8 January. Kept: Mon 8h, Tue 6h.
import {eng} from '../077/lib.mts'; const F=process.argv[2];
const B={ do: '', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' };
for (const [name,ticks] of [['nothing marked',[]],['first piece (8h) marked done',[1]]] as [string,number[]][]) for (const d of [0,1,2,3]) {
 let acts:any[]=[]; const relay=(async(job:string)=>job==='understand'&&acts.length?{ok:true,out:{acts:acts.map(a=>({...B,...a})),unsure:'none'}}:{ok:false,why:'late'}) as any;
 const l=await eng(F,{engine:{relay}}); await l.e.run({do:'connect',source:'model',on:true}); const say=async(s:string,a:any)=>{acts=[a];const t=await l.say(s);acts=[];return t;};
 const t=await say('Take on the Meridian website, 14 hours, due the 8th',{do:'task',what:'take on the Meridian website, 14 hours',until:'2027-01-08'}); const v:any=await l.e.once('ahead',{turn:t.id}); await l.e.run({do:'choose',turn:t.id,key:v.keep.key}); const id=([...l.e.store.things('task')].find((x:any)=>/Meridian/.test(x.name)) as any).id;
 for(const k of ticks) await l.e.run({do:'tick',id:`plan:${id}:${k}`,done:true});
 l.st.n+=d*864e5; l.e.tick(); await l.e.idle();
 const u=await say('Take on the Harbour brochure, 10 hours, due the 8th',{do:'task',what:'take on the Harbour brochure, 10 hours',until:'2027-01-08'}); const w:any=await l.e.once('ahead',{turn:u.id}); let h=0; for(const r of w.days.rows) for(const p of r.before) if(/Meridian/.test(p.name??p.text??p.label??JSON.stringify(p))) h+=p.minutes??0;
 const m=w.days.rows.map((r:any)=>/Before:([^]*?)After/.exec(r.spoken)?.[1]??'').join(' ').match(/Meridian website (one|[\d.]+) hour/g)??[]; const sum=m.reduce((n:number,x:string)=>n+(/one/.test(x)?1:parseFloat(x.slice(17))),0);
 const big=await say('Take on the Harbour catalogue, 60 hours, due the 8th',{do:'task',what:'take on the Harbour catalogue, 60 hours',until:'2027-01-08'}); const bw:any=await l.e.once('ahead',{turn:big.id}); const free=w.changes.rows.find((r:any)=>r.id==='free'); console.log(name.padEnd(30),['Mon','Tue','Wed','Thu'][d],'| Meridian counted:',String(sum).padStart(4),'h | free',free?.from,'>',free?.to,'|','| 60 h more:',bw.line.slice(0,60)); l.e.stop(); }
process.exit(0)
