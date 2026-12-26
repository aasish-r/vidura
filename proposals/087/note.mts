// A sum that is a note, put right without its currency. What does the answer say, and what stands in the note?
import {eng} from '../077/lib.mts'; const F=process.argv[2];
const B={ do: '', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' };
for(const [said,amount,fix] of [['Lunch 40 dollars','40 dollars','It was 45, not 40'],['Spent $40 on lunch','$40','No, 45'],['Spent €40 on lunch','€40','It was 45, not 40'],['Lunch 400','400','It was 450, not 400'],['Spent $40 on lunch','$40','It was $45, not $40']]) for(const model of [true,false]) for(const zone of ['en-IN']) { let acts:any[]=[]; const relay=(async(j:string)=>j==='understand'&&acts.length?{ok:true,out:{acts:acts.map(a=>({...B,...a})),unsure:'none'}}:{ok:false,why:'late'}) as any;
 const l=await eng(F,{engine:{relay,locale:zone}}); await l.e.run({do:'connect',source:'model',on:model}); acts=model?[{do:'spend',what:'lunch',amount}]:[]; await l.say(said); acts=model?[{do:'correct',amount:/\$45/.test(fix)?'$45':fix.match(/45\d?/)![0]}]:[]; const t=await l.say(fix);
 console.log(model?'model':'alone',said.padEnd(20),fix.padEnd(22),`[${t.state}]`,(t.line??'').slice(0,90),'| notes:',l.recs().filter((r:any)=>r.role==='note').map((r:any)=>`"${r.text??r.name}"`).join(' ')); l.e.stop(); }
process.exit(0)
