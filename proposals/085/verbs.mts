// Every everyday verb x every kind of thing. Without a model, and with a reading given by hand. What stands is read back from the records.
import { eng } from '../077/lib.mts'; const F=process.argv[2], only=process.argv[3];
const B={ do: '', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' };
const kinds:[string,string,string,string][]=[ // kind, first sentence, name, id-ish
 ['task+day','Call the bank on Wednesday','Call the bank','the bank call'],['task+last day','Finish the report by Thursday','Finish the report','the report'],['event','Lunch with Dan on Wednesday at 12:30','Lunch with Dan','lunch with Dan'],['event alone','Dentist on Wednesday at 4 pm','Dentist','the dentist'],['chore each day','Water the plants every day at 3 pm','Water the plants','watering the plants'],['event each week','Yoga every Wednesday at 6 pm','Yoga','yoga']];
const verbs:[string,(n:string)=>string,(n:string)=>any][]=[
 ['move day',n=>`Move ${n} to Friday`,n=>({do:'move',what:n,day:'fri'})],
 ['move hour',n=>`Move ${n} to 5 pm`,n=>({do:'move',what:n,time:'17:00'})],
 ['moved, told',n=>`${n[0].toUpperCase()+n.slice(1)} is on Friday now`,n=>({do:'move',what:n,day:'fri'})],
 ['cancel',n=>`Cancel ${n}`,n=>({do:'drop',what:n})],
 ['cancel wed',n=>`Cancel ${n} on Wednesday`,n=>({do:'drop',what:n,day:'wed'})],
 ['skip wed',n=>`Skip ${n} on Wednesday`,n=>({do:'skip',what:n,day:'wed'})],
 ['done',n=>`${n[0].toUpperCase()+n.slice(1)} is done`,n=>({do:'done',what:n})]];
const M:Record<string,string>={'Call the bank':'call the bank','Finish the report':'finish the report','Lunch with Dan':'lunch with Dan','Dentist':'the dentist','Water the plants':'water the plants','Yoga':'yoga'};
for(const model of [false,true]) for(const [k,first,name] of kinds) for(const [v,s,a] of verbs){ if(only&&!`${k} ${v}`.includes(only)) continue;
 let acts:any[]=[]; const relay=(async(j:string)=>j==='understand'&&acts.length?{ok:true,out:{acts:acts.map(a=>({...B,...a})),unsure:'none'}}:{ok:false,why:'late'}) as any;
 const l=await eng(F,{engine:{relay}}); const t0=await l.say(first); if(!l.plan()) console.log('NOT FILED',first,t0.line);
 await l.e.run({do:'connect',source:'model',on:model}); acts=model?[a(name)]:[]; const words=s(M[name]); const t=await l.say(words); acts=[];
 const days=l.recs().filter((h:any)=>h.act==='do'&&!h.gone).map((h:any)=>`${h.state} ${(h.when.start??h.when.day).slice(5)}`).slice(0,5).join(', '), th=l.recs().filter((r:any)=>['task','rhythm'].includes(r.role)).map((r:any)=>`${r.role} ${r.state}${r.due?` due ${r.due.day.slice(5)}`:''}${r.rule?` at ${r.rule.at??'-'} on ${(r.rule.on??[]).join('')}${r.rule.until?` until ${r.rule.until.slice(5)}`:''}${r.rule.not?` not ${JSON.stringify(r.rule.not)}`:''}`:''}`).join(', ');
 const wk=await l.say('What do I have on Wednesday?'), fr=await l.say('What do I have on Friday?');
 console.log(`${model?'M':'-'} ${k.padEnd(15)} ${words.padEnd(42)} [${t.state}] ${(t.line??'').slice(0,95)}${t.question?` ? ${t.question.text} [${t.question.options.map((o:any)=>o.label).join('|')}]`:''}\n      ${th} :: ${days}\n      ${wk.line} / ${fr.line}`); l.e.stop(); }
process.exit(0)
