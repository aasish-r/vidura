import { A, life, ONE, TWO } from './lab.ts'; const { SAID } = await import(process.argv[4] ?? './said.ts');
const [part, of] = [Number(process.argv[2] ?? 0), Number(process.argv[3] ?? 1)], hours = ['10:00', '20:05'];
const READ: [string, any[] | undefined][] = [['phone', undefined], ['drop', [A('drop')]], ['drop today', [A('drop', { day: 'today' })]], ['drop tomorrow', [A('drop', { day: 'tomorrow' })]], ['log', [A('log')]], ['log today', [A('log', { day: 'today' })]], ['done', [A('done')]], ['done today', [A('done', { day: 'today' })]], ['log what=not taken', [A('log', { what: 'Metformin not taken', gloss: 'skipped Metformin' })]], ['drop + log', [A('drop'), A('log')]]];
for (const [i, x] of SAID.entries()) { if (i % of !== part) continue; for (const at of hours) for (const [name, by] of READ) for (const [two, recs] of [['', ONE], ...(name.length < 6 ? [['two hours', TWO]] : [])] as [string, () => any[]][]) {
  let t: any; try { t = await life(at, ...recs()).say(x.s, by); } catch (e) { console.log(['CRASH', x.kind, x.lang, x.s, name, at, two, String(e).slice(0, 80)].join('\t')); continue; }
  console.log([t.eff + ' ' + (t.how ?? ''), x.kind, x.lang, x.s, name, at, two, t.state, (t.line ?? '').slice(0, 90), (t.question?.text ?? '').slice(0, 90), t.question?.options.map((o: any) => o.label).join('/') ?? ''].join('\t')); } }
process.exit(0);
