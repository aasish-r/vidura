// Can the reckoning that is there lay work anew from another day on? No app code is changed: `lookAhead` with `mine`, `still` and the days before it kept free.
import {eng} from '../077/lib.mts'; const F=process.argv[2]; const { lookAhead, addDays } = await import(`${F}/packages/core/src/index.ts`);
const B={ do: '', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' };
for(const doneFirst of [false,true]) for (const day of ['2027-01-01','2027-01-04']) { let acts:any[]=[{...B,do:'task',what:'take on the Meridian website, 14 hours',until:'2027-01-08'}]; const relay=(async(j:string)=>j==='understand'?{ok:true,out:{acts,unsure:'none'}}:{ok:false,why:'late'}) as any;
 const l=await eng(F,{engine:{relay}}); await l.e.run({do:'connect',source:'model',on:true}); const t=await l.say('Take on the Meridian website, 14 hours, due the 8th'); const v:any=await l.e.once('ahead',{turn:t.id}); await l.e.run({do:'choose',turn:t.id,key:v.keep.key}); const w=[...l.e.store.things('task')].find((x:any)=>/Meridian/.test(x.name)) as any;
 if(doneFirst) await l.e.run({do:'tick',id:`plan:${w.id}:1`,done:true});
 const free:string[]=[]; for(let d='2026-12-28';d<day;d=addDays(d,1)) free.push(d);
 const a=lookAhead({s:l.e.store,now:Math.floor(l.st.n/6e4),zone:'Asia/Kolkata',me:'me'},[{id:w.id,name:w.name,minutes:doneFirst?360:840,due:w.due.day,mine:true}],{still:true,free}); console.log('\nfrom',day,doneFirst?'(8h done)':'',a.fresh[0].pieces); for(const r of a.recs) if(r.act) console.log('  ',r.id,r.state,r.when.start,r.when.minutes); l.e.stop(); }
process.exit(0)
