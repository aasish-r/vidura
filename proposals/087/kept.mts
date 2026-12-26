// The owner's own example, from the first word to the sum. Where a model would read, a reading is given by hand. What stands is read from the page of the thing.
import {eng} from '../077/lib.mts'; const F=process.argv[2];
const B={ do: '', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' };
const spend=(what:string,amount:string)=>({do:'spend',what,amount}), ask=(what:string)=>({do:'ask_records',what,gloss:'spending'});
const FIRST:[string,any][]=[['Take on the Meridian website, 14 hours, due the 20th',{do:'task',what:'Take on the Meridian website, 14 hours',until:'2027-01-20'}],['Take on the Meridian website, due the 20th',{do:'task',what:'Take on the Meridian website',until:'2027-01-20'}],['Pay the electricity by the 20th',{do:'task',what:'Pay the electricity',until:'2027-01-20'}]];
for(const [first,a0] of FIRST) for(const model of [true,false]) { let acts:any[]=[]; const relay=(async(j:string)=>j==='understand'&&acts.length?{ok:true,out:{acts:acts.map(a=>({...B,...a})),unsure:'none'}}:{ok:false,why:'late'}) as any;
 const l=await eng(F,{engine:{relay}}); await l.e.run({do:'connect',source:'model',on:model}); const say=async(s:string,...a:any[])=>{acts=model?a:[]; const t=await l.say(s); acts=[]; console.log(`  ${s.padEnd(52)} [${t.state}] ${(t.line??(t.opens??'')).slice(0,150)}${t.question?` ? ${t.question.text} [${t.question.options.map((o:any)=>o.label).join('|')}]`:''}`); return t;};
 console.log(`\n# ${model?'a model reads':'the phone alone'}`); const t=await say(first,a0);
 try{ const v:any=await Promise.race([l.e.once('ahead',{turn:t.id}),new Promise((_,n)=>setTimeout(()=>n(0),1500))]); if(v?.keep) { await l.e.run({do:'choose',turn:t.id,key:v.keep.key}); console.log('    kept:',v.keep.label); } }catch{}
 const it=[...l.e.store.things('task')].find((x:any)=>/Meridian|electric/i.test(x.name)) as any; console.log('    on record:',it?.role,JSON.stringify(it?.name),it?.minutes,it?.guessed??'');
 const el=/electric/i.test(first), w=el?'the electricity':'the Meridian website';
 await say(`Spent 200 dollars on ${w}`,spend(w.slice(4),'200 dollars')); await say('It was 250, not 200',{do:'correct',amount:'250'}); if(!el) await say('Spent 40 dollars on the website',spend('website','40 dollars'));
 await say(`How much have I spent on ${w}?`,ask(w.slice(4)));
 const p:any=it&&await l.e.once('task',{id:it.id}); console.log('    page:',p?.title,p?.facts.map((f:any)=>`${f.label}: ${f.value}`).join(' | '),'done',p?.done); l.e.stop(); }
process.exit(0)
