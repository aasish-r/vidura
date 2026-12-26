process.argv[3]='x'; const {guest,show}=await import('../089/first.mts');
const does=(g:any)=>g.recs().filter((r:any)=>r.act==='do'&&r.when.start).map((r:any)=>`${r.when.start.slice(5)} ${r.when.minutes??''}m`).sort().join(' ; ')||'nothing';
for(const mins of [2,3,6,14,20]) { const job=`the pitch deck, ${mins} hours`;
 const a=guest(); await a.e.run({do:'connect',source:'model',on:false}); await a.say('I work 9 to 5 on weekdays'); const t=await a.say(`Take on ${job}, due January 8`); let one='?'; try{ const v:any=await Promise.race([a.e.once('ahead',{turn:t.id}),new Promise((_,n)=>setTimeout(()=>n(0),1500))]); if(v?.keep){await a.e.run({do:'choose',turn:t.id,key:v.keep.key}); one=does(a);} else one='no keep';}catch{ one='no view'; }
 const b=guest(); await b.e.run({do:'connect',source:'model',on:false}); await b.say('I work 9 to 5 on weekdays'); await b.say(`Finish ${job}, by January 8`); const p=await b.say('Plan my week');
 console.log(`${mins} h\n   look ahead:   ${one}\n   plan my week: "${p.line}" ${does(b)}`); a.e.stop(); b.e.stop(); }
process.exit(0);
