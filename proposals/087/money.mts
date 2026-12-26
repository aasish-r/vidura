// Money said for a plan, without a model and with a reading given by hand. Read back: what stands on the page of the plan.
import {eng} from '../077/lib.mts'; const F=process.argv[2];
const show=(l:any)=>l.recs().filter((r:any)=>['project','task','entry','note','money','payment','goal'].includes(r.role)||['spend','paid','pay','give'].includes(r.act)||r.serves).map((r:any)=>`${r.id.slice(0,6)} ${r.role??r.act} "${r.name??r.text??''}" ${r.state??''} ${r.of??''} ${JSON.stringify(r.serves??r.what??'')}`.slice(0,170));
const runs:string[][]=[
['I am building a website for my project','Spent 200 dollars on the website','How much have I spent on the website?'],
['New project: website for Asha','Spent 200 dollars on the website for Asha','How much have I spent on the website for Asha?'],
['Start a project called Website','Spent 200 on the website','How much did I spend on the website?'],
['My goal is to launch the website by March','Spent 200 on the website','How much did I spend on the website?'],
['Finish the website by 8 January','Spent $200 on the website','How much did I spend on the website?'],
['Plan a trip to Goa','Paid 300 for the Goa trip','How much have I spent on the trip?'],
['Trip to Goa on 20 January','Paid 300 for the Goa trip','How much have I spent on the trip?'],
['Birthday party for Kiran on 20 January','Spent 80 on the birthday party','What did the party cost?'],
['Lunch 400','How much did I spend this month?'],
];
for(const r of runs){ const l=await eng(F); console.log('\n#'); for(const s of r){ const t=await l.say(s); console.log(`  ${s.padEnd(48)} [${t.state}] ${(t.line??'').slice(0,150)}${t.question?` ? ${t.question.text} [${t.question.options.map((o:any)=>o.label).join('|')}]`:''}`);} for(const x of show(l)) console.log('      ',x); l.e.stop(); }
process.exit(0)
