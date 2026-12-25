import { person } from './lib.ts';
/** tick the 08:00 as taken; take that back; leave it out today; take that back. What stands? */
async function run(how: 'undo' | 'untick', min: number, hours = '8 am') {
  const p = person('2026-12-30T10:00'); await p.say(`Metformin at ${hours} every day`); await p.connect(); let m = 0; const next = () => p.at(`2027-01-01T09:${String((m++) * min).padStart(2, '0')}`); next();
  const f = () => p.list('2027-01-01', '2027-01-01').join(' '), o = [f()];
  const a = await p.say('Metformin le li', { do: 'done', what: 'Metformin' }); o.push(`"Metformin le li" -> ${a.line} ${f()}`); next();
  if (how === 'undo') await p.e.run({ do: 'undo', change: a.change! }); else { const id = p.e.ctx().s.between('2027-01-01', '2027-01-01').find((h: any) => h.state === 'done' && h.act === 'do')!.id; await p.e.run({ do: 'tick', id, done: false } as any); } o.push(`${how} -> ${f()}`); next();
  const d = await p.say('No Metformin today', { do: 'drop', what: 'Metformin', day: 'today' }); o.push(`"No Metformin today" -> ${d.line ?? d.question?.text} ${f()}`); let ch = d.change; if (d.question) { const r: any = await p.e.run({ do: 'choose', turn: d.id, key: d.question.options[0].key }); ch = r.change ?? (await p.e.once('turn', { id: d.id } as any) as any).change; o.push(`   chose ${d.question.options[0].label}: ${f()}`); } next();
  await p.e.run({ do: 'undo', change: ch! }); o.push(`undo -> ${f()}`); p.e.stop(); return o;
}
for (const h of ['undo', 'untick'] as const) for (const m of [0, 5]) for (const x of ['8 am', '8 am and 8 pm']) console.log(`--- ${h}, ${m} minutes apart, ${x}\n${(await run(h, m, x)).join('\n')}`);
// and the same for a class, on this piece's own road (turns)
for (const m of [0, 5]) { const p = person('2026-12-28T12:00'); await p.connect(); await p.say('Yoga every Friday at 8 am', { do: 'event', what: 'yoga', day: 'fri', time: '08:00', repeat: 'weekly' }); let k = 0; const next = () => p.at(`2027-01-01T07:${String((k++) * m).padStart(2, '0')}`), f = () => p.list('2027-01-01', '2027-01-01').join(' '); next();
  const a = await p.say('Yoga done', { do: 'done', what: 'yoga', day: 'today' }); const s1 = f(); next(); await p.e.run({ do: 'undo', change: a.change! }); const s2 = f(); next(); const d = await p.say('No yoga today', { do: 'drop', what: 'yoga', day: 'today' }); const s3 = f(); next(); await p.e.run({ do: 'undo', change: d.change! }); console.log('class', m, [s1, s2, s3, f()].join(' | ')); p.e.stop(); }
