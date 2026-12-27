// One sentence of the set, said on a device that said no to a model: does it end as it should? For run.mjs and for the engine's own test.
import '../../packages/assistant/test/many-languages.ts';   // its rows in other languages play the old way until they leave main (#183, part 2)
import { readFileSync } from 'node:fs';
import { createEngine } from '../../packages/engine/src/host.ts';

export const cases = readFileSync(new URL('./cases.jsonl', import.meta.url), 'utf8').trim().split('\n').map((x) => JSON.parse(x));
const NOW = Date.parse('2026-12-22T09:40:00+05:30'), India = (at) => new Date(at + 5.5 * 3_600_000).toISOString(), same = (a, b) => JSON.stringify(a) === JSON.stringify([...b].sort());
export async function check(c) {
  const e = createEngine({ rules: true, clock: () => NOW, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: async () => { throw new Error('something went to a model'); } });
  await e.run({ do: 'connect', source: 'model', on: false }); let t = await e.say(c.text);
  // What is not simply every day is said back in full, and nothing is filed or rings before the yes. The yes is given here, and what it files is what counts.
  const right = t.question?.options.some((o) => o.key === 'right') && e.store.things('rhythm').length === 0; if (right) t = await e.run({ do: 'choose', turn: t.id, key: 'right' }) ?? t;
  let all = []; const stop = e.agenda((a) => { all = a.entries; }); await new Promise((r) => { setTimeout(r, 5); }); stop();
  const asks = [...new Set(all.filter((x) => !x.after && x.about?.startsWith('hour@')).map((x) => India(x.at).slice(11, 16)))].sort();
  const lines = new Set(e.store.things('line').filter((l) => l.line?.unit === 'dose').map((l) => l.id)), rules = e.store.things('rhythm').filter((r) => lines.has(r.serves)), doses = rules.map((r) => r.rule.at).sort(), is = asks.length ? 'asked' : doses.length ? 'filed' : 'no';
  // `whichday`: a day of the month that nobody could place is asked for, and none is offered (#149).
  // `right`, or any day that was said: it has to be asked before it is filed. Simply every day has not.
  const some = !c.once && !!(c.right || c.weekly || c.on || c.starts || c.ends || (c.each ?? 1) > 1), often = (r) => (!c.weeks || (r.rule.freq === 'week' && (r.rule.every ?? 1) === c.weeks)) && (!c.month || (r.rule.freq === 'month' && (r.rule.every ?? 1) === c.month));
  const good = !!right === some && rules.every(often) && (!c.often || t.question?.options.some((o) => o.key === 'week')) && (!c.whichday || (/Which day of the month/.test(t.question?.text) && t.question.options.every((o) => !o.deeds))) && is === c.is && (c.is === 'filed' ? same(doses, c.rings) && (!c.weekly || rules.every((r) => r.rule.freq === 'week')) && (!c.name || rules.every((r) => r.name.includes(c.name)))
      && rules.every((r) => (!c.on || (r.rule.freq === 'week' && same(r.rule.on.map(String), c.on.map(String)))) && (!c.starts || r.rule.from === c.starts) && (!c.ends || r.rule.until === c.ends) && (!c.each || (r.rule.freq === 'day' && (r.rule.every ?? 1) === c.each && !r.rule.until)))
    : c.is === 'asked' ? c.rings === null || same(asks, c.rings) : !doses.length); e.stop?.();
  return { good, told: `${is} ${doses.join()} | asks ${asks.join()} | ${t.state}: ${t.line ?? t.question?.text} | ${rules.map((r) => `${r.name} ${JSON.stringify(r.rule)}`).join(', ')}` };
}
