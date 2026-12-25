import {eng} from '../077/lib.mts'; const F=process.argv[2];
const B={ do: '', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' }; let acts:any[]=[];
const relay=(async(job:string)=>job==='understand'&&acts.length?{ok:true,out:{acts:acts.map(a=>({...B,...a})),unsure:'none'}}:{ok:false,why:'late'}) as any;
const l=await eng(F,{engine:{relay}}); for (const s of ['Dentist on Friday at 5 pm','Write the report, 3 hours, by Friday','Call Amma tomorrow at 6 pm','I work Monday to Friday, 10 to 6']) await l.say(s);
await l.e.run({do:'connect',source:'model',on:true});
for (const [s,a] of [['What do I have on Friday?',{do:'ask_records',day:'fri'}],['What do I have today?',{do:'ask_records',day:'today'}],['What do I have this week?',{do:'ask_records',day:'this_week'}],['Am I free on Friday?',{do:'ask_records',day:'fri'}],['When is the dentist?',{do:'ask_records',what:'dentist'}],['When is the report due?',{do:'ask_records',what:'report'}],['What is due this week?',{do:'ask_records',day:'this week'}]] as [string,any][]) { acts=[a]; const t=await l.say(s); console.log(s.padEnd(30),'→',t.state,'|',t.line,'|',JSON.stringify((t.found??t.became??[]).map((x:any)=>[x.name,x.right,x.note])),JSON.stringify(t.go??t.shows??'')); }
process.exit(0)
