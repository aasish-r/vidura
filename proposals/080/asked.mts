// Questions about one's own plan, without a model. What is answered from the days, and what ends as a note?
import {eng} from '../077/lib.mts'; const F=process.argv[2];
const S=`What do I have on Tuesday?
What do I have today?
What do I have tomorrow?
What's on tomorrow?
What is on Friday?
What is on my plan for tomorrow?
What's my day like tomorrow?
What does my week look like?
What have I got this week?
What's next?
What now?
What should I do now?
Do I have anything on Friday?
Am I free on Friday?
Am I free on Friday evening?
Do I have time on Friday?
When am I free this week?
When is the dentist?
When do I have the dentist?
What time is the dentist?
When is the report due?
What is due this week?
What did I promise Divya?
What do I still have to do?
What are my tasks?
Show me Friday
Show my week
Plan tomorrow
Plan my week
How long will the report take?
What did I do yesterday?
Did I finish the report?`.split('\n');
const n={answered:0,note:0,other:0}; const l=await eng(F); for (const s of ['Dentist on Friday at 5 pm','Write the report, 3 hours, by Friday','Call Amma tomorrow at 6 pm','I work Monday to Friday, 10 to 6']) { const t=await l.say(s); console.log('told:',s,'→',t.line); }
for (const s of S) { const t=await l.say(s); const k=/did not understand/.test(t.line??'')?'note':t.state==='asking'?'other':'answered'; n[k]++; console.log(k.padEnd(9),s.padEnd(36),(t.line??t.question?.text??'').slice(0,150),t.shows?.view??t.go?.to??''); }
console.log(n); const nt=await l.view('notes',{}); console.log('questions that stand in Notes now:',(nt.rows??nt.groups?.flatMap((g:any)=>g.rows)??[]).filter((r:any)=>/\?/.test(r.name)).length); process.exit(0)
