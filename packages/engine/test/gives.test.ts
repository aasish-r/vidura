// Which fund gives way when money is spent that no plan knew of (docs/decisions/062). Every life here starts empty and is only spoken to:
// the example life carries the mark from its first day, and that is why nobody saw that nobody else ever had it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import type { Happening, Rec, Thing } from '@vidura/core';
import { IST, NOW } from '@vidura/core/demo';
import type { Turn } from '../src/api.ts';
import { createEngine, type Host } from '../src/host.ts';

const A = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m });
/** What a model makes of a sentence. Its numbers are hidden from it on the way, so this one is told what was said. */
function reading(said: string): Act | undefined {
  const save = /^Save ([\d,]+) (?:a|every) month for (?:a )?(\w+)/.exec(said), aim = /^Save ([\d,]+) for (\w+) by March/.exec(said), buy = /buy (\w+) for ([\d,]+)/.exec(said);
  return save ? A('goal', { what: save[2], amount: save[1], repeat: 'monthly' }) : aim ? A('goal', { what: aim[2], amount: aim[1], day: '2027-03' }) : buy ? A('choice', { what: `buy ${buy[1]}`, amount: buy[2] }) : /account has/.test(said) ? A('log', { what: 'account', amount: '40,000', day: 'today' }) : /dinner/.test(said) ? A('spend', { what: 'dinner', amount: '600', day: 'today' }) : undefined;
}
async function life(...said: string[]): Promise<{ e: Host; last: Turn; say(words: string): Promise<Turn> }> {
  let now = ''; const e = createEngine({ clock: () => NOW * 60_000, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: IST, locale: 'en-IN', relay: async (job) => { const act = reading(now); return job === 'understand' && act ? { ok: true, out: { acts: [act], unsure: 'none' } } : { ok: false, why: 'late' }; } });
  const say = (words: string) => { now = words; return e.say(words); }; await e.run({ do: 'connect', source: 'model', on: true }); let last!: Turn; for (const s of said) last = await say(s); return { e, last, say };
}
const GOA = 'Save 10,000 a month for Goa', LAPTOP = 'Save 5,000 every month for a laptop', SHOES = 'Should I buy shoes for 5,000?', LAMP = 'Should I buy lamp for 2,000?';
const costs = (t: Turn) => { assert.equal(t.state, 'choosing', t.line); return t.futures![0].costs.map((x) => x.text); };
const goal = (e: Host, name: string) => e.store.things('goal').find((t) => t.name === name)!, fund = (e: Host, name: string) => e.store.things('line').find((t) => t.line!.kind === 'fund' && t.name === name)!;
const marks = (e: Host) => e.store.things('line').filter((t) => t.takesSpare).map((t) => t.name), giving = async (e: Host, name: string) => (await e.once('goal', { id: goal(e, name).id })).giving;

/** Nothing that is said can share a fund in this release, so another device writes it. */
async function shared() {
  const { e, say } = await life(), by = e.ctx().w.me, base = { by, via: 'said' as const }, unit = 'INR';
  e.change(() => e.store.commit(by, [{ id: 'arjun', role: 'person', name: 'Arjun', ...base }, { id: 'account', role: 'line', name: 'Account', ...base, line: { unit, shape: 'level', kind: 'account' } }, { id: 'home', role: 'goal', name: 'Home', with: 'arjun', ...base }, { id: 'homefund', role: 'line', name: 'Home', parent: 'home', with: 'arjun', ...base, line: { unit, shape: 'level', kind: 'fund' } },
    { id: 'jan', act: 'do', state: 'planned', text: 'Deposit', with: 'arjun', ...base, when: { day: '2027-01-01' }, effects: [{ thing: 'arjun', kind: 'moves', n: -800_000, unit }, { thing: 'homefund', kind: 'moves', n: 800_000, unit }] } as Happening] as Rec[])); return { e, say };
}
test('a fund that is shared gives way only when the person marked it', async () => {
  const { e, say } = await shared(); assert.deepEqual(costs(await say(SHOES)), ['₹5,000 from the account']); assert.deepEqual(marks(e), []);
  assert.equal((await giving(e, 'Home'))!.button, 'Let this one give way'); await e.run({ do: 'edit', id: 'homefund', set: { givesWay: true } }); assert.deepEqual(costs(await say(SHOES)), ["₹5,000 out of January's Home deposit"]);
});
