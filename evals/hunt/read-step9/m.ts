import { person } from './lib.ts';
const p = person('2026-12-30T10:00');
for (const w of ['Metformin at 8 am and 8 pm every day', 'Thyronorm at 11 am every day', "Amma's Amlodipine at 9 pm every day"]) { const t = await p.say(w); console.log(w, '->', t.line, t.question?.text ?? ''); }
await p.connect(); const L = () => p.list('2026-12-30', '2027-01-01').join(' ');
console.log(L());
const marks = async (tag: string) => { for (const l of [...p.e.store.things('line')]) { const d = (await p.e.once('line', { id: l.id })).doses; if (d) console.log(tag, l.name, JSON.stringify(d.map((r: any) => [r.time?.from, r.mark, r.note]))); } for (const r of [...p.e.store.things('rhythm')]) { const v = await p.e.once('task', { id: r.id }); console.log(tag, ' page', r.name, r.rule?.at, v.buttons.map((b: any) => b.label).join('/')); } };
p.at('2026-12-31T16:00'); await marks('16:00');
p.at('2026-12-31T19:59'); await marks('19:59');
// the button is pressed late: page shown at 19:59, pressed at 20:01, and in the morning with a stale id
const ev = p.e.ctx().s.between('2027-01-01', '2027-01-01').find((h: any) => h.when.start?.endsWith('20:00') && h.act === 'do')!; console.log('tick tomorrow evening directly', JSON.stringify(await p.e.run({ do: 'tick', id: ev.id, done: true } as any)), L());
p.at('2027-01-01T09:00'); console.log('tick 20:00 at 09:00 directly', JSON.stringify(await p.e.run({ do: 'tick', id: ev.id, done: true } as any)), L());
for (const [w, a] of [['I took my evening Metformin', { do: 'done', what: 'Metformin', time: 'evening' }], ['Metformin le li', { do: 'done', what: 'Metformin' }], ['Took Amlodipine', { do: 'done', what: 'Amlodipine' }], ['No Metformin tomorrow', { do: 'drop', what: 'Metformin', day: 'tomorrow' }], ['Move Metformin on 2 January to 9 pm', { do: 'move', what: 'Metformin', day: '2027-01-02', time: '21:00' }], ['Stop Metformin from February', { do: 'drop', what: 'Metformin', day: '2027-02' }], ['No Metformin from 5 January to 7 January', { do: 'drop', what: 'Metformin', day: '2027-01-05', until: '2027-01-07' }], ['No Metformin next week', { do: 'drop', what: 'Metformin', day: 'next-week' }]] as any) {
  const f = () => p.list('2026-12-31', '2027-01-12'), b = f(), t = await p.say(w, a), c = f(); console.log(`\n${w}\n  ${t.line ?? ''} ${t.question ? '?' + t.question.text + JSON.stringify(t.question.options.map((o: any) => o.label)) : ''}\n  gone ${b.filter((x) => !c.includes(x)).join(' ')}\n  new ${c.filter((x) => !b.includes(x)).join(' ')}`); if (t.change) { await p.e.run({ do: 'undo', change: t.change }); if (f().join() !== b.join()) console.log('  UNDO DIFFERS', f().filter((x) => !b.includes(x))); }
}
p.at('2027-01-01T16:30'); await marks('16:30');
p.e.stop();
