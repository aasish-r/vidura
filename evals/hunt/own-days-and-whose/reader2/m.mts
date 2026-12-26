import {eng,f,OD,OM} from './common.mts';
for(const F of [OD,OM]){const l=await eng(F);for(const s of ['Call with Asha on Wednesday at 11 am','Call with the bank on Thursday at 3 pm','Lunch with Kiran on Friday at 1 pm'])await l.say(s);for(const s of ['bank wala call kab hai','When is the call with Kiran?','What day is it today?','Thursday ko meeting hai kya'])console.log(F.slice(-2),s,'→',f(await l.say(s)))}
process.exit(0)
