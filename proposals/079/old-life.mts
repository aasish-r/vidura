// Says everyday sentences to the app that is online (with readings given by hand), hands its whole store to a newer app, and shows what that one makes of it.
import {eng} from '../077/lib.mts'; const [,, OLD, NEW]=process.argv; const J=(x:any)=>JSON.stringify(x);
const B={ do: '', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' }; let acts:any[]=[];
const relay=(async(job:string)=>job==='understand'&&acts.length?{ok:true,out:{acts:acts.map(a=>({...B,...a})),unsure:'none'}}:{ok:false,why:'late'}) as any;
const a=await eng(OLD,{engine:{relay}}); await a.e.run({do:'connect',source:'model',on:true});
const A=(d:string,what:string,m:any={})=>({do:d,what,...m});
for (const [s,x] of [['Lunch 400',A('spend','lunch',{amount:'400'})],['Rent 22000 every month on the 5th',A('spend','rent',{amount:'22000',repeat:'monthly',day:'2027-01-05'})],['Netflix 649 every month on the 30th',A('spend','Netflix',{amount:'649',repeat:'monthly',day:'2026-12-30'})],
 ['The electricity bill of 1200 is due on Wednesday',A('spend','electricity bill',{amount:'1200',until:'wed'})],['Ravi owes me 500',A('lend','',{who:'Ravi',amount:'500'})],['I want to save 120000 for Goa by 31 March',A('goal','Goa',{amount:'120000',until:'2027-03-31'})],
 ['Put 5000 into Goa every month on the 3rd',A('spend','Goa',{amount:'5000',repeat:'monthly',day:'2027-01-03'})],['Salary 80000 on the 1st of every month',A('receive','salary',{amount:'80000',repeat:'monthly',day:'2027-01-01'})],['My weight is 72 kg',A('log','weight 72 kg')],
 ['I am allergic to penicillin',A('fact','allergic to penicillin')],['I have 50000 in my bank account',A('log','bank account',{amount:'50000'})],['Take Telma 40 at 9 pm every day',A('task','Telma 40',{time:'21:00',repeat:'daily'})],['Buy milk tomorrow at 10 am',A('task','buy milk',{day:'tomorrow',time:'10:00'})]] as [string,any][])
 { acts=[x]; const t=await a.say(s); console.log(s.padEnd(52),'→',t.state,t.line??'',t.question?.text??'', J((t.became??[]).map((r:any)=>[r.name,r.right,r.go?.to]))); }
acts=[]; const snap=(a.e.store as any).snapshot(); const at=(n:any)=>typeof n==='number'?new Date(n+19800000).toISOString().slice(5,16):n;
const show=async(l:any,w:string)=>{ console.log('\n=====',w); const b=await l.view('bell'); console.log('bell |',b.line,J(b).slice(0,900));
 for (const d of ['2026-12-28','2026-12-30','2027-01-01','2027-01-03','2027-01-05']) { const v=await l.view('day',{day:d}); console.log('day',d,J([...v.above,...v.today,...v.below].map((r:any)=>[r.name,r.note,r.right,r.go?.to])),v.empty??''); }
 for (const side of ['work','personal']) { const v=await l.view('tasks',{side}); console.log('tasks',side,J(v).slice(0,900)); }
 const tk=await l.view('track',{page:'goals'}); console.log('track',J(tk).slice(0,2200)); console.log('rings',J((await l.agenda()).filter((x:any)=>!/Medicine/.test(x.title)).map((x:any)=>[at(x.at),x.title,x.body]))); };
await show(a,'online itself');
const b=await eng(NEW,{seed:12345,now:'2026-12-28T10:00:00+05:30'}); b.e.store.join(snap); await b.e.idle(); await show(b,'newer app, same life');
const c=await eng(NEW,{seed:777,now:'2027-01-05T10:00:00+05:30'}); c.e.store.join(snap); await c.e.idle(); await show(c,'newer app, on 5 January');
console.log('\n== what can be done about it');
for (const s of ['Stop the rent','Cancel Netflix','The rent is 25000 now','Delete the lunch','Paid the rent','How much does Ravi owe me?','Ravi paid me back','What is my weight?','How much do I have for Goa?','Take Augmentin at 9 am every day','What am I allergic to?','When is the rent due?','Can I buy a phone for 20000?','Can I take Friday off?','What do I have on Tuesday?']) { const t=await b.say(s); console.log(s.padEnd(34),'→',t.state,t.line??'',t.question?.text??'',J((t.question?.ways??t.question?.options??[]).map((w:any)=>w.label??w.text)),J((t.became??[]).map((r:any)=>[r.name,r.right]))); }
process.exit(0)
