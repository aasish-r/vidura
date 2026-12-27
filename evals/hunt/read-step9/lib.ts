const root = process.env.OLD ?? '../../../packages/engine/src/host.ts';   // OLD=<path to another version's host.ts> plays the same on that one
const { createEngine } = await import(root);
export { createEngine };
export const blank = { do: '', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' };
export function person(clock = '2026-12-28T12:00', locale = 'en-IN', zone = 'Asia/Kolkata', off = '+05:30') {
  let acts: any[] = [], now = Date.parse(clock + ':00' + off), calls = 0;
  const e = createEngine({ rules: true, clock: () => now, random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone, locale, place: () => ({ kind: 'phone' as const }), relay: (async (job: string) => { calls++; return job === 'understand' ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'late' }; }) as never });
  const at = (t: string) => { now = Date.parse(t + ':00' + off); };
  const say = async (words: string, ...a: any[]) => { acts = a.map((x) => ({ ...blank, ...x })); return e.say(words); };
  const list = (from: string, to: string) => e.ctx().s.between(from, to).filter((h: any) => h.act === 'do').map((h: any) => `${h.text ?? e.store.find(h.thing)?.name}@${h.when.day.slice(5)}${h.when.start ? 'T' + h.when.start.slice(11) : ''}${h.state === 'planned' ? '' : ':' + h.state}`);
  return { e, at, say, list, connect: () => e.run({ do: 'connect', source: 'model', on: true }), calls: () => calls };
}
/** Setup sentences, then the one under test; prints before, answer, after, and after Undo. */
export async function trial(title: string, setup: [string, any][], then: [string, ...any[]], o: { clock?: string; from?: string; to?: string; choose?: string; later?: string } = {}) {
  const p = person(o.clock); await p.connect(); for (const [w, ...a] of setup) { const t = await p.say(w, ...a as any); if (!t.change) console.log('   SETUP', w, t.line, t.question?.text); }
  if (o.later) p.at(o.later);
  const from = o.from ?? (o.clock ?? '2026-12-28').slice(0, 10), to = o.to ?? '2027-01-29', a = p.list(from, to), t = await p.say(...then), b = p.list(from, to);
  const gone = a.filter((x) => !b.includes(x)), neu = b.filter((x) => !a.includes(x));
  console.log(`\n${title}\n  SAID   ${then[0]}\n  BEFORE ${a.slice(0, 8).join(' ')}${a.length > 8 ? ` … (${a.length})` : ''}\n  LINE   ${t.line ?? ''}${t.question ? ` ?${t.question.text} [${t.question.options.map((x: any) => x.label).join(' | ')}]` : ''}\n  GONE   ${gone.join(' ') || '-'}\n  NEW    ${neu.join(' ') || '-'}`);
  if (o.choose && t.question) { await p.e.run({ do: 'choose', turn: t.id, key: o.choose }); const c = p.list(from, to); console.log(`  CHOSE  ${o.choose}: gone ${a.filter((x) => !c.includes(x)).join(' ')} new ${c.filter((x) => !a.includes(x)).join(' ')}`); }
  if (t.change) { await p.e.run({ do: 'undo', change: t.change }); const c = p.list(from, to); if (JSON.stringify(c) !== JSON.stringify(a)) console.log('  UNDO DIFFERS', c.filter((x) => !a.includes(x)), a.filter((x) => !c.includes(x))); }
  p.e.stop();
}
