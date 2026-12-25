import { person, trial } from './lib.ts';
import { registerHooks } from 'node:module';
// 1. The lazy file is missing, for the person who moves something that repeats.
if (process.env.MISS) registerHooks({ resolve(s, c, n) { if (s === './days-said.ts' && c.parentURL?.endsWith('assistant/src/turn.ts') ) throw new Error('offline'); if (process.env.MISS === 'all' && /(days-said|gate|when-said)\.ts$/.test(s)) throw new Error('offline'); return n(s, c); } });
const Y: any = ['Yoga every Wednesday at 7', { do: 'event', what: 'yoga', day: 'wed', time: '19:00', repeat: 'weekly' }];
if (process.env.MISS) {
  const p = person(); await p.connect(); const t0 = await p.say(...Y as [string, any]); console.log('SETUP', t0.line, t0.state, t0.change);
  for (const [w, a] of [['Move yoga on 6 January to 7 January', { do: 'move', what: 'yoga', day: '2027-01-07' }], ['Move yoga to 8 pm', { do: 'move', what: 'yoga', time: '20:00' }], ['No yoga next week', { do: 'drop', what: 'yoga', day: 'next-week' }], ['Buy milk', { do: 'task', what: 'buy milk' }]] as any) { const n = p.calls(); try { const t = await p.say(w, a); console.log(w, '|', t.state, '|', t.line, '|', t.question?.text, '|', p.list('2026-12-28', '2027-01-20').join(' '), '| model calls', p.calls() - n); } catch (e) { console.log(w, 'THROWS', String(e)); } }
  p.e.stop();
} else {
  await trial('done weekly', [Y], ['Yoga on Wednesday is done', { do: 'done', what: 'yoga', day: 'wed' }], { from: '2026-12-15' });
  await trial('yoga done monday', [Y], ['Yoga done', { do: 'done', what: 'yoga' }], { from: '2026-12-15' });
}
