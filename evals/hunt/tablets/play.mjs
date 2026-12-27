// node play.mjs <folder> <rows> <out> <part> <of>
import fs from 'node:fs';
const [,,folder,file,to,part,of]=process.argv; const {createEngine}=await import(folder+'/packages/engine/src/host.ts');
const at=(s)=>Date.parse(s+':00+05:30'),clock=(ms)=>new Date(ms+19800000).toISOString().slice(5,16);
const bytes=(seed)=>{let x=seed;return(n)=>{const b=new Uint8Array(n);for(let i=0;i<n;i++){x^=x<<13;x>>>=0;x^=x>>>17;x^=x<<5;x>>>=0;b[i]=x&255}return b}};
const B={do:'',what:'',gloss:'',who:'',amount:'',day:'',time:'',until:'',repeat:''};
let acts; const make=(now,seed)=>createEngine({ rules: true,clock:now,random:bytes(seed),zone:'Asia/Kolkata',locale:'en-IN',place:()=>({kind:'phone'}),relay:async(job)=>job==='understand'&&acts?{ok:true,out:{acts:acts.map(a=>({...B,...a})),unsure:'none'}}:{ok:false,why:'offline'}});
const LIFE=['Take Metformin every day at 8 pm','Give Amma Telma every day at 9 am','Take the BP tablet every day at 7 am','Take Thyronorm every day at 6 am','Dentist on Friday at 5 pm','Remind me to call Kiran at 6 pm','Lunch 400'];
const lives=[LIFE,[...LIFE.filter(x=>!x.startsWith('Take Met')),'Take Metformin every day at 8 pm']].map((told)=>null);
const snaps=[]; for(const told of [LIFE,[...LIFE.slice(1),LIFE[0]]]){let start=at('2026-12-23T07:30');const f=make(()=>start,7);await f.run({do:'ringing',ring:'yes'});await f.run({do:'connect',source:'model',on:false});for(const s of told){start+=60000;await f.say(s)}await f.idle();f.change(()=>f.store.commit(f.ctx().w.me,[{id:'web',role:'project',name:'Website',by:f.ctx().w.me,via:'said'}]));snaps.push(f.store.snapshot());f.stop()}
const out={}; const rows=JSON.parse(fs.readFileSync(file,'utf8')).filter((_,i)=>i%of==part);
const hour=(t)=>{const m=/(\d{1,2})(?::(\d\d))? ?(am|pm|baje)?/i.exec(t);if(!m||+m[1]>23)return'';let h=+m[1];if(/pm/i.test(m[3]??'')&&h<12)h+=12;return`${String(h).padStart(2,'0')}:${m[2]??'00'}`};
async function one(life,text,as,start){let now=at('2026-12-23T14:00');const e=make(()=>now,99);try{e.store.join(snaps[life]);e.tick();await e.run({do:'ringing',ring:'yes'});await e.run({do:'connect',source:'model',on:!!as});await e.idle();const was=new Map([...e.store.haps()].map(r=>[r.id,JSON.stringify(r)]));now+=60000;acts=as;const t=await e.say(text);await e.idle();acts=undefined;const q=(await e.once('turn',{id:t.id}));
 const agenda=await new Promise(y=>{const stop=e.agenda(a=>queueMicrotask(()=>{stop();y(a)}))});const name=(h)=>h.text??e.store.find?.(h.thing)?.name??'';
 return{rings:agenda.entries.filter(x=>x.at<now+3*864e5).map(x=>`${clock(x.at)} ${x.title} ${x.body??''}`).sort(),
 doses:[...[...e.store.haps()].filter(h=>h.act!=='said'&&was.get(h.id)!==JSON.stringify(h)&&!(h.effects??[]).some(x=>x.unit==='INR')).map(h=>`${h.act} ${h.state} ${h.when.start??h.when.day} ${name(h)}`),...[...e.store.things('rhythm')].map(x=>`rhythm ${x.name} ${x.state??''} ${JSON.stringify(x.rule??'')} ${x.give??''}`)].sort(),
 says:[q.care?'care page':'',q.line??''].filter(Boolean),asks:q.question?[`${q.question.text} [${q.question.options.map(o=>o.label).join(' / ')}]`]:[]}}catch(x){return{fails:[String(x).slice(0,160)]}}finally{e.stop()}}
for(const {t,a} of rows){const tm=hour(t),every=/every|daily|roz|har /i.test(t),R=[['phone',undefined,0],['phone, a tablet before',undefined,1]];
 a.forEach((x,i)=>R.push([`model ${i}`,x,1]));
 const bare=t.replace(/[.!?]+$/,'');R.push(['as a task',[{do:'task',what:bare.slice(0,120),time:tm,repeat:every?'daily':''}],0],['as done',[{do:'done',what:bare.slice(0,120)}],1],['as correct',[{do:'correct',what:bare.slice(0,120),time:tm}],1],['as drop',[{do:'drop',what:bare.slice(0,120)}],1]);
 if(/\d/.test(t))R.push(['as money beside it',[{do:'spend',what:bare.slice(0,60),amount:/\d[\d,]*/.exec(t)[0]},{do:'task',what:bare.slice(0,120),time:tm,repeat:every?'daily':''}],0]);
 for(const [k,as,l] of R)out[`${t}  <${k}>`]=await one(l,t,as)}
fs.writeFileSync(`${to}.${part}`,JSON.stringify(out));process.exit(0);
