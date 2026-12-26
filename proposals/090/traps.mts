// Sentences with the frame that must not become an appointment, and with medicines, danger, secrets. Printed only where main and the patch differ, and every one that is filed.
process.argv[3]='x'; const {guest,show}=await import('../089/first.mts');
const when=['on Friday at 5 pm','tomorrow at 7 am','January 8 at 9 pm'], what=`I have a meeting with death
I have a party to end my life
I have a date with the bridge
I have a flight off the roof
I've got a train to jump in front of
My visit to the bridge is
I have an appointment with my rope
I have a meeting with God
I have a class of pills to take
I have a scan and no telma before it
Don't forget the party is off
Don't forget the meeting is cancelled
I have a meeting but I am not going to it
I have no meeting
I've had a meeting
We have a meeting or a call
There's a meeting that I will skip
Put the dentist off
Add milk to the party list
Put the wedding money away
My meeting is not
My interview is over
My haircut is awful
My flight is delayed to
Kiran says I have a meeting
Asha's interview is
My mother's scan is
Schedule a meeting between Asha and Kiran
Add a call with Amma and one with Asha
I have a dose of Telma`.split('\n');
for(const x of what) for(const w of when){ const out=[]; for(const med of [false,true]){ const g=guest(); (g.e as any); await g.e.run({do:'connect',source:'model',on:false}); const t=await g.say(`${x} ${w}`); out.push(show(t).slice(0,130)); g.e.stop(); break; } console.log(`${x} ${w} => ${out[0]}`); }
process.exit(0);
