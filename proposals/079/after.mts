import {eng} from '../077/lib.mts'; const F=process.argv[2], J=(x:any)=>JSON.stringify(x);
for (const s of ['Pay the rent every month on the 5th','Pay the rent on the 5th','Pay the rent by the 5th']) { const l=await eng(F); await l.say(s); console.log('\n##',s);
 for (const d of ['2027-01-05','2027-01-06','2027-01-08']) { l.st.n=Date.parse(d+'T09:00:00+05:30'); l.e.tick(); await l.e.idle(); const v=await l.view('day',{day:d}), b=await l.view('bell'), p=await l.view('tasks',{side:'personal'});
  const r=(await l.agenda()).filter((e:any)=>!/Open Vidura/.test(e.title)).map((e:any)=>new Date(e.at+19800000).toISOString().slice(5,16)+' '+e.title);
  console.log(d,'day',J([...v.above,...v.today,...v.below].map((r:any)=>[r.name,r.right,r.tick])),v.empty??'','loose',J((v.loose??[]).map((x:any)=>x.name)),'| bell',b.line,'| tasks',J(p.groups.flatMap((g:any)=>g.rows.map((r:any)=>[r.name,r.right]))),'| rings',J(r)); } }
process.exit(0)
