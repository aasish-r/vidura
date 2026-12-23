// node read.mjs <folder> <hour> <list> : each sentence alone, on a phone that may ring, after a no to AI, Wednesday 23 December 2026
import { readFileSync } from 'node:fs';
const [,, dir, at, list] = process.argv; const { createEngine } = await import(dir + '/packages/engine/src/host.ts');
for (const s of readFileSync(list, 'utf8').split('\n').filter(Boolean)) {
  let now = Date.parse(`2026-12-23T${at}:00+05:30`); const e = createEngine({ clock: () => (now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone', ring: 'yes' }), relay: async () => { throw new Error('off'); } });
  try { await e.run({ do: 'connect', source: 'model', on: false }); const had = new Set(e.store.recs.keys()), t = await e.say(s); await e.idle();
    const made = [...e.store.recs.values()].filter((r) => !had.has(r.id) && r.id !== t.id && (r.name || r.act)), show = made.map((r) => [r.act ?? r.kind ?? 'thing', r.name ?? '', r.when?.start ?? r.when?.day ?? '', r.due ?? '', r.rule ? JSON.stringify(r.rule) : '', r.money ? r.money.minor / 100 : r.effects ? JSON.stringify(r.effects).slice(0, 60) : ''].filter(Boolean).join(' ')).join(' || ');
    console.log(`${s}\t[${t.state}] ${(t.line ?? '')}${t.question ? ' ?' + t.question.text + ' [' + t.question.options.map((o) => o.label).join('/') + ']' : ''}\t{${show}}`);
  } catch (x) { console.log(`${s}\tCRASH ${String(x).slice(0, 120)}`); } e.stop?.();
}
process.exit(0);
