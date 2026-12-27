import {eng,f,OD,WEEK,Q} from './common.mts'; const F=OD;
const pg=async(l:any,d:string)=>{const v=await l.view('day',{day:d});return v};
if(process.argv[2]==='empty'){const l=await eng(F);for(const q of Q)console.log(q,' → ',f(await l.say(q)));console.log(l.plan())}
else{const l=await eng(F);for(const s of WEEK)console.log('told',s,' → ',f(await l.say(s)));console.log(l.plan());
 if(process.argv[2]==='pages'){console.log(JSON.stringify(await pg(l,'2027-01-01'),null,1).slice(0,5000))}
 else for(const q of Q)console.log(q,' → ',f(await l.say(q)));
 }
process.exit(0)
