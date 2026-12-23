// One sentence of the set, said on a device that said no to a model: does it end as it should? For run.mjs and for the engine's own test.
import { readFileSync } from 'node:fs';
import { createEngine } from '../../packages/engine/src/host.ts';

export const cases = readFileSync(new URL('./cases.jsonl', import.meta.url), 'utf8').trim().split('\n').map((x) => JSON.parse(x));
const NOW = Date.parse('2026-12-22T09:40:00+05:30'), India = (at) => new Date(at + 5.5 * 3_600_000).toISOString(), same = (a, b) => JSON.stringify(a) === JSON.stringify([...b].sort());
export async function check(c) {
  const e = createEngine({ clock: () => NOW, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: async () => { throw new Error('something went to a model'); } });
  await e.run({ do: 'connect', source: 'model', on: false }); const t = await e.say(c.text);
  let all = []; const stop = e.agenda((a) => { all = a.entries; }); await new Promise((r) => { setTimeout(r, 5); }); stop();
  const asks = [...new Set(all.filter((x) => !x.after && x.about?.startsWith('hour@')).map((x) => India(x.at).slice(11, 16)))].sort();
  const lines = new Set(e.store.things('line').filter((l) => l.line?.unit === 'dose').map((l) => l.id)), rules = e.store.things('rhythm').filter((r) => lines.has(r.serves)), doses = rules.map((r) => r.rule.at).sort(), is = asks.length ? 'asked' : doses.length ? 'filed' : 'no';
  const good = is === c.is && (c.is === 'filed' ? same(doses, c.rings) && (!c.weekly || rules.every((r) => r.rule.freq === 'week')) && (!c.name || rules.every((r) => r.name.includes(c.name)))
      && rules.every((r) => (!c.on || (r.rule.freq === 'week' && same(r.rule.on.map(String), c.on.map(String)))) && (!c.starts || r.rule.from === c.starts) && (!c.ends || r.rule.until === c.ends) && (!c.each || (r.rule.freq === 'day' && (r.rule.every ?? 1) === c.each && !r.rule.until)))
    : c.is === 'asked' ? c.rings === null || same(asks, c.rings) : !doses.length); e.stop?.();
  return { good, told: `${is} ${doses.join()} | asks ${asks.join()} | ${t.state}: ${t.line ?? t.question?.text} | ${rules.map((r) => `${r.name} ${JSON.stringify(r.rule)}`).join(', ')}` };
}
