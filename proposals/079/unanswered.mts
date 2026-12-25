// "Remind me" with a day and no hour, and nobody answers the question. Does anything ring? Plain words, without a model.
import {eng} from '../077/lib.mts'; const F=process.argv[2], at=(n:number)=>new Date(n+19800000).toISOString().slice(5,16);
for (const s of ['Remind me to pay the rent every month on the 5th','Remind me to pay the rent on the 5th','Remind me to water the plants every Sunday','Remind me to call Amma every day','Remind me to call Amma tomorrow','Remind me to call Amma','Remind me to send the invoice every Friday','Remind me to back up my laptop every week','Take Telma 40 every day','Pay the rent every month on the 5th','Pay the rent on the 5th','Pay the rent by the 5th','Water the plants every Sunday','Water the plants on Sunday']) {
 const l=await eng(F); const t=await l.say(s); const r=(await l.agenda()).filter((e:any)=>!/Open Vidura/.test(e.title)).map((e:any)=>at(e.at)+' '+e.title);
 const bell=[]; for (const d of ['2026-12-29','2027-01-03','2027-01-05']) { l.st.n=Date.parse(d+'T11:00:00+05:30'); l.e.tick(); await l.e.idle(); const b=await l.view('bell'); bell.push(d.slice(5)+':'+(b.tasks??[]).concat(b.questions??[]).length); }
 console.log(s.padEnd(50),t.state.padEnd(7),'|',(t.question?.text??t.line??'').slice(0,60).padEnd(60),'| rings',r.slice(0,2).join(', ')||'NEVER','| bell',bell.join(' ')); l.e.stop(); }
process.exit(0)
