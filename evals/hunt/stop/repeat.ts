// The same question twice on one road, and how long the longest road is.
import { A, life, ONE, TWO, BOTH } from './lab.ts';
let longest = 0; const seen = new Set<string>();
for (const at of ['07:00', '10:00', '20:05', '22:30']) for (const [r, recs] of [['one', ONE], ['two hours', TWO], ['two medicines', BOTH]] as any[]) for (const s of ['Stop Metformin for a few days', 'I forgot Metformin', 'I forgot my tablet', 'Skip Metformin tomorrow', 'Stop the Metformin alarm', 'Stop my tablet', 'Stop my tablet today', 'Skip my tablet tonight', 'Skip my tablet', 'Stop my tablet for a few days', 'Skip Metformin tonight', 'Stop Metformin', 'No tablet tonight']) for (const by of [A('drop'), A('drop', { day: 'today' }), A('log')]) {
  if (s.includes('tablet')) by.what = 'tablet';
  const walk = async (path: string[], asked: string[]): Promise<void> => { const l = life(at, ...recs()); let t: any = await l.say(s, [by]); const labels: string[] = []; for (const k of path) { labels.push(t.question.options.find((o: any) => o.key === k).label); t = await l.tap(t.id, k); } if (t.state !== 'asking') return; longest = Math.max(longest, path.length + 1); const q = t.question.text;
    if (asked.includes(q)) { const k = `${r} ${at} | ${s} | ${by.do} ${by.day} | ${labels.join(' > ')} | again: ${q} [${t.question.options.map((o: any) => o.label).join('/')}]`; if (!seen.has(k)) { seen.add(k); console.log(k); } if (path.length > 3) return; }
    if (path.length < 4) for (const o of t.question.options) if (!['other', 'leave'].includes(o.key)) await walk([...path, o.key], [...asked, q]); };
  await walk([], []);
}
console.log('longest road', longest, 'questions;', seen.size, 'roads with the same question twice');
for (const [at, s] of [['07:00', 'I forgot Metformin last night'], ['10:00', 'I forgot Metformin']] as const) { const l = life(at, ...ONE()), t: any = await l.say(s, [A('log')]), x: any = await l.tap(t.id, 'yes'); const y: any = [...l.e.store.haps()].filter((h: any) => h.act === 'do' && h.when.start?.startsWith('2026-12-22')).map((h: any) => h.state); console.log(s, '> yes |', x.eff, '|', x.line, '| yesterday:', y.join()); }
process.exit(0);
