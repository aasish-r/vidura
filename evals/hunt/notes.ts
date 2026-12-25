import { life } from './life.ts';
const find = (l: any, words: string) => l.view('find', { words }, (x: any) => ({ line: x.line ?? x.title ?? x.count, groups: (x.groups ?? x.lists)?.map((g: any) => [g.title, g.rows?.slice(0, 3).map((r: any) => r.name), g.rows?.length]) }));
const a = await life({ at: '2026-12-22T10:00', no: true }).start();
await a.say('Note: tiles from Kajaria'); const t = [...a.e.store.things('note')][0]; const v: any = await a.view('note', { id: t.id }); await a.run({ do: 'write', id: t.id, text: `${v.words} 45 a foot` }); await a.view('note', { id: t.id });
await a.run({ do: 'write', text: 'Kitchen tile is Ivory 7721' }); await a.say('What did I say about tiles?'); 
const b = await life({ at: '2026-12-01T10:00', no: true }).start(); for (const x of ['Tea from Munnar', 'Team meeting moved', 'PF 100234 is with the old office', 'Asha school number 98450 12345', 'Order AB-12/77 for the sofa']) await b.run({ do: 'write', text: x }); b.at('2027-01-20T10:00'); await b.say('What did I say about tea?'); await b.say('What did I say about the sofa?'); await find(b, 'PF number'); await find(b, 'PF');
const c = await life({ at: '2026-01-01T10:00', no: true }).start(); for (let i = 1; i <= 75; i++) { c.at(`2026-0${i < 32 ? 1 : i < 60 ? 2 : 3}-${String(i < 32 ? i : i < 60 ? i - 31 : i - 59).padStart(2, '0')}T10:00`); await c.e.run({ do: 'write', text: `Garden log ${i}` }); } await c.view('find', { words: 'garden' }, (x: any) => JSON.stringify(x).slice(0, 300) + ` ... rows ${JSON.stringify(x).match(/Garden log/g)?.length}`);
process.exit(0);
