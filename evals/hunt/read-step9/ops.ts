import { person } from './lib.ts';
const p = person('2027-01-01T07:30'); await p.say('Metformin at 8 am every day'); await p.connect(); p.at('2027-01-01T09:00');
const a = await p.say('Metformin le li', { do: 'done', what: 'Metformin' }); await p.e.run({ do: 'undo', change: a.change! }); const d = await p.say('No Metformin today', { do: 'drop', what: 'Metformin', day: 'today' }); await p.e.run({ do: 'undo', change: d.change! });
for (const [k, c] of [...p.e.store.log] as any) for (const o of c.ops) if (['did', 'state', 'when', 'lasts'].includes(o.f) && /@|rhythm/.test(o.id + 'x')) if (o.id.includes('@')) console.log(k.slice(-12), c.undoes ? 'UNDO' : '', JSON.stringify(o)); p.e.stop();
