const root = process.argv[2]; const { createEngine } = await import(root+'/packages/engine/src/host.ts'); const { medicine } = await import(root+'/packages/engine/test/medicines.ts');
import { readFileSync } from 'node:fs';
const DAYS = Array.from({ length: 60 }, (_, i) => new Date(Date.UTC(2026, 11, 23 + i)).toISOString().slice(0, 10));
for (const said of readFileSync(process.argv[3],'utf8').split('\n').filter(Boolean)) {
  const act = (x: object) => ({ do: 'task', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...x });
  const [text, js] = said.split(' ## ');
  const e = createEngine({ rules: true, clock: () => Date.parse('2026-12-23T15:26:00+05:30'), random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }), relay: async (job: string) => (job === 'understand' ? { ok: true, out: { acts: JSON.parse(js).map(act), unsure: 'none' } } : { ok: false, why: 'late' }) } as never);
  if (process.argv[4]) e.change(() => e.store.commit('meera', medicine('BP tablet', '09:00')));
  await e.run({ do: 'connect', source: 'model', on: !!js });
  const recs = () => { const by: Record<string, string[]> = {}; for (const x of e.store.between(DAYS[0], DAYS[59])) if (x.thing && x.state === 'planned') { const n = e.store.find(x.thing)?.name ?? '?'; (by[n] ??= []).push(x.when.start ?? x.when.day ?? ''); }
    return Object.entries(by).map(([n, d]) => { d.sort(); return `${n}: ${d.length}x ${d[0].slice(5,16)}..${d.at(-1)!.slice(5,16)} [${[...new Set(d.map((y) => y.slice(11,16)))]}]`; }).join(' | ') || 'nothing'; };
  try { const { id } = await e.say(text); await e.idle(); const out: string[] = [`before: ${recs()}`]; for (let i = 0; i < 7; i++) { const t = await e.once('turn', { id }), q = t.question; if (!q || q.options.every((o: any) => o.key === 'once')) { out.push(`= ${t.line ?? ''}`); break; } out.push(`? ${q.text} (${q.options.map((o: any) => o.label).join(' / ')})`); await e.run({ do: 'choose', turn: id, key: q.options[0].key }); await e.idle(); }
  console.log(`\n${text}\n  ${out.join('\n  ')}\n  RINGS ${recs()}`); } catch (x) { console.log(`\n${text}\n  THREW ${(x as Error).message}`); }
}
process.exit(0);
