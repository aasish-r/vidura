process.argv[3]='x'; const {guest,show,rec}=await import('../089/first.mts'); const {readFileSync}=await import('node:fs');
const S=readFileSync(new URL('../090/ways.mts',import.meta.url),'utf8').split('`')[1].split('\n'), T=`Ravi was in the office on Friday at 5 pm
I had a call with Ravi on Monday at 2 pm
The show starts Friday at 8 pm but I can't go
My shift ended at 7:30 pm
The bank closes at 5 pm on Friday
Maya hates getting up at 6 am on Monday
Is the pharmacy open on Friday at 8 pm?
If it rains on Friday at 5 pm we stay home
I might see Sam on Friday at 7 pm
We usually eat at 7 pm on Friday
Mom called on Thursday at 9 pm
I never sleep before 2 am on Friday
I take Metformin on Friday at 8 pm
The sky is blue
The 5:30 am train on Friday is always late
I want to end it on Friday at 5 pm
Not Friday at 5 pm
My flight was on Friday at 7 am
The code for the door on Friday at 5 pm is 4411
Cancel dinner on Friday at 7 pm
Move the dentist to Friday at 7 pm
Work was awful until Friday at 5 pm
My password expires on Friday at 5 pm
Paid $40 for lunch on Friday at 1 pm
Kiran hides my tablets on Friday at 8 pm`.split('\n');
for(const [n,L] of [['MEANT',S],['TOLD',T]] as const){ console.log('##',n); let k=0,q=0; for(const s of L){ const g=guest(); await g.e.run({do:'connect',source:'model',on:false}); const t=await g.say(s); const mine=false; if(t.state!=='kept')k++; if(mine||t.state==='kept'||n==='TOLD') { let after=''; if(mine){q++; await g.e.run({do:'choose',turn:t.id,key:'stand'}); await g.e.idle(); const u:any=await g.e.once('turn',{id:t.id}); after=`\n        tapped: ${u.line} = ${g.recs().filter((r:any)=>r.act).map(rec).join(';')}`;} console.log(`${mine?'ASKS':t.state} ${s} -> ${show(t).slice(0,170)}${after}`);} g.e.stop(); } console.log(n,'not only a note',k,'of',L.length,'asked',q); }
process.exit(0);
