import {eng} from './lib.mts'; const F=process.argv[2]; const J=(x:any)=>JSON.stringify(x);
const B={ do: '', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' }; let acts:any[]=[];
const relay=(async(job:string)=>job==='understand'&&acts.length?{ok:true,out:{acts:acts.map(a=>({...B,...a})),unsure:'none'}}:{ok:false,why:'late'}) as any;
const T=(what:string,more:any={})=>({do:'task',what,...more});
const cases:[string,any[]][]=[
 ['Write the report, 3 hours, by Friday',[T('write the report, 3 hours',{until:'fri'})]],
 ['I have to finish the tax return by Thursday, it takes 4 hours',[T('finish the tax return',{until:'thu'})]],
 ['Prepare the slides for Divya, 2 hours, due tomorrow',[T('prepare the slides',{until:'tomorrow',who:'Divya'})]],
 ['Finish the report, 3 hours, by Friday, and remind me on Thursday at 6 pm',[T('finish the report, 3 hours',{until:'fri'}),T('finish the report',{day:'thu',time:'18:00'})]],
 ['Finish the report by Friday, 3 hours. Remind me on Thursday at 6 pm',[T('finish the report, 3 hours',{until:'fri',day:'thu',time:'18:00'})]],
 ['Write the report, 3 hours, by Friday, and buy milk',[T('write the report, 3 hours',{until:'fri'}),T('buy milk')]],
 ['Take on the Meridian website, 14 hours, due the 8th',[T('take on the Meridian website, 14 hours',{until:'2027-01-08'})]],
];
for (const [s,a] of cases) {
 const l=await eng(F,{engine:{relay}}); await l.e.run({do:'connect',source:'model',on:true}); acts=a; const t=await l.say(s); console.log('\n##',s,'\n',t.state,J(t.line),J(t.shows),J(t.question?.text)); console.log(l.plan());
 if(t.shows?.view==='ahead'){const v=await l.view('ahead',{turn:t.id}); console.log(' page:',v.line,'|',v.status);}
 const show=async(w:string)=>{const b=await l.view('bell'); console.log(` ${w}: bell ${J(b.line)} ${J((b.tasks??[]).map((x:any)=>[x.name,x.right]))} rings ${(await l.agenda()).length} ${J((await l.agenda()).map((x:any)=>[x.at,x.title??x.text??x.say]))}`)}; await show('now');
 l.st.n+=3*864e5; l.e.tick(); await l.e.idle(); await show('Thu'); l.st.n+=864e5; l.e.tick(); await show('Fri'); l.e.stop(); }
process.exit(0)
