// A new person tells what they pay every month. Where does it stand, and does anything remind them?
import {eng} from '../077/lib.mts'; const F=process.argv[2]; const J=(x:any)=>JSON.stringify(x);
const B={ do: '', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' }; let acts:any[]=[];
const relay=(async(job:string)=>job==='understand'&&acts.length?{ok:true,out:{acts:acts.map(a=>({...B,...a})),unsure:'none'}}:{ok:false,why:'late'}) as any;
const A=(d:string,what:string,m:any={})=>({do:d,what,...m}), at=(n:number)=>new Date(n+19800000).toISOString().slice(5,16);
const S:[string,any[]][]=[
 ['Rent 22000 every month on the 5th',[A('spend','rent',{amount:'22000',repeat:'monthly',day:'2027-01-05'})]],
 ['The rent of 22000 is due on the 5th of every month',[A('task','pay the rent',{amount:'22000',repeat:'monthly',day:'2027-01-05'})]],
 ['The rent of 22000 is due on the 5th',[A('task','pay the rent of 22000',{until:'2027-01-05'})]],
 ['Pay the rent every month on the 5th',[A('task','pay the rent',{repeat:'monthly',day:'2027-01-05'})]],
 ['Remind me to pay the rent every month on the 5th',[A('task','pay the rent',{repeat:'monthly',day:'2027-01-05'})]],
 ['Netflix 649 renews on the 30th of every month',[A('spend','Netflix',{amount:'649',repeat:'monthly',day:'2026-12-30'})]],
 ['Pay the credit card bill every month on the 5th at 10 am',[A('task','pay the credit card bill',{repeat:'monthly',day:'2027-01-05',time:'10:00'})]],
 ['Water the plants every Sunday',[A('task','water the plants',{repeat:'weekly',day:'sun'})]],
 ['Send the invoice to Divya every Friday',[A('task','send the invoice',{who:'Divya',repeat:'weekly',day:'fri'})]],
];
for (const model of [true,false]) { console.log(`\n######## ${model?'read by hand':'without a model'}`);
for (const [s,x] of S) { const l=await eng(F,{engine:{relay}}); if(model) await l.e.run({do:'connect',source:'model',on:true}); acts=model?x:[]; const t=await l.say(s); acts=[];
 const where:string[]=[]; for (const d of ['2026-12-30','2027-01-01','2027-01-03','2027-01-05','2027-02-05']) { const v=await l.view('day',{day:d}); const r=[...v.above,...v.today,...v.below]; if(r.length) where.push(d.slice(5)+' '+r.map((y:any)=>y.name).join('+')); }
 for (const side of ['work','personal']) { const v=await l.view('tasks',{side}); for(const g of v.groups) for(const r of g.rows) where.push(`tasks: ${r.name} ${r.right??''}`); if(v.repeats||v.every) where.push(J(v.repeats??v.every)); }
 const tk=await l.view('track',{page:'goals'}); if((tk.coming??[]).length||tk.rows.length) where.push('track '+J([tk.coming,tk.rows]));
 const ring=(await l.agenda()).filter((e:any)=>!/Open Vidura/.test(e.title)).map((e:any)=>at(e.at)+' '+e.title);
 l.st.n=Date.parse('2027-01-05T09:30:00+05:30'); l.e.tick(); await l.e.idle(); const b=await l.view('bell');
 console.log(`\n${s}\n  → ${t.state} ${t.line??''} ${t.question?.text??''} ${J(t.became.map((r:any)=>[r.name,r.go?.to]))}\n  stands: ${where.join(' | ')||'NOWHERE'}\n  rings: ${ring.slice(0,4).join(', ')||'never'}\n  bell on the 5th: ${b.line} ${J((b.tasks??[]).map((y:any)=>y.name))}`); l.e.stop(); } }
process.exit(0)
