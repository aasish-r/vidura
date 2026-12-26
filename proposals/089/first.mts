// The first minutes of a guest in New York: medicines closed, nobody has said yes or no to a model. Each sentence on an empty app.
const F=process.argv[2], { createEngine } = await import(`${F}/packages/engine/src/host.ts`);
export const guest=(o:any={})=>{ const st={n:Date.parse(o.now??'2026-12-28T09:00:00-05:00')}; let x=99; const e=createEngine({clock:()=>st.n,random:(k:number)=>{const b=new Uint8Array(k);for(let i=0;i<k;i++){x^=x<<13;x>>>=0;x^=x>>>17;x^=x<<5;x>>>=0;b[i]=x&255}return b},zone:o.zone??'America/New_York',locale:o.locale??'en-US',medicines:false,place:()=>({kind:o.kind??'phone'})});
 return {e,st,say:async(t:string,h?:any)=>{st.n+=9000;const r:any=await e.say(t,h);await e.idle();return r;},recs:()=>[...e.store.recs.values()].filter((r:any)=>!r.gone&&r.act!=='said'&&r.role!=='person')}; };
export const show=(t:any)=>`[${t.state}] ${t.line??''}${t.opens?` >opens ${JSON.stringify(t.opens)}`:''}${t.waits?` (waits ${t.waits})`:''}${t.question?` ? ${t.question.text} [${t.question.options.map((o:any)=>o.label).join(' | ')}]`:''}`;
export const rec=(r:any)=>`${r.role??r.act}:${r.name??r.text??''}${r.rule?' R'+JSON.stringify(r.rule):''}${r.due?' due '+(r.due.day??''):''}${r.when?' '+(r.when.start??r.when.day??''):''}${r.minutes?' '+r.minutes+'m':''}`;
const S=`Dentist on Tuesday at four, and call the landlord
Buy milk and eggs
I want to save for a trip by March
Count my headaches
What can you do?
Pick up Maya from school at 3
Pick up the kids at 3:15 every weekday
Lunch with Sam on Friday at 12:30
Dinner with Priya 1/15 at 7pm
Flight to Denver on January 8 at 6:40 am
Mom's birthday is March 4
Remind me to call the bank tomorrow at 10
Remind me to send the invoice on Friday
Pay rent on the 1st of every month
Rent is $1,850 due on the 1st
Call the plumber
Gym Monday Wednesday Friday at 6 am
Team standup every weekday at 9:30
Finish the pitch deck by Thursday, about 6 hours
The pitch deck is due Thursday and will take 6 hours
Can I take on a logo for Kiran, 8 hours, by Friday?
Should I say yes to dinner tonight?
Take on the Meridian website, 14 hours, due the 20th
I work 9 to 5 on weekdays
I'm off on Fridays
What's on today?
What do I have this week?
What's on Friday?
Cancel my dentist appointment
I have a meeting with Ravi at 2 for an hour
Meeting with Ravi from 2 to 3 tomorrow
Kids' soccer practice Saturday at 10am
Car service next Wednesday 8:30am
Trash goes out every Tuesday night
Water the plants every Sunday
Wake me up at 6
Set an alarm for 6:30 am
Set a timer for 20 minutes
Remind me in 2 hours to move the car
I need to renew my passport
My passport expires in June
I'm vacationing in Maine July 3 to July 10
Paid $40 for lunch
I ran 3 miles this morning
I'm so tired
I have too much on my plate
Plan my day
What should I do first?
Dentist 1/5 2pm
Parent teacher conference on the 14th at 4:30`.split('\n');
if(!process.argv[3]) for(const s of S){ const g=guest(); try{ const t=await g.say(s); console.log(`${s}\n   ${show(t).slice(0,420)}\n   = ${g.recs().map(rec).join(' ; ').slice(0,300)}`);}catch(x:any){console.log(s,'THROW',x.message)} g.e.stop(); }
if(!process.argv[3]) process.exit(0);
