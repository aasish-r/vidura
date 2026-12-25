import {eng} from '../077/lib.mts'; const F=process.argv[2];
for (const know of ['I am allergic to penicillin','Dentist because my gum hurts, Friday at 5 pm','I am allergic to nuts']) { const l=await eng(F); await l.say(know); console.log('\n##',know);
for (const s of ['What do I have on Tuesday?','What do I have today?','What do I have on Friday?','How much do I have for Goa?','Do I have time on Friday?','Can I have Friday off?','Do I have anything tomorrow?','What have I got this week?','What should I do now?','What is on my plan for tomorrow?','When do I have the dentist?']) { const t=await l.say(s); console.log(s.padEnd(36),'→',t.state,t.line??'',t.shows?.view??''); } l.e.stop(); }
process.exit(0)
