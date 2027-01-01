// "Undo", said after anything, takes nothing older unasked (#150). Something is put down, then comes each act that the one reader knows, where it asks something also each of its buttons, and then "undo".
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DOES } from '../../assistant/src/acting.ts';
import type { Host } from '../src/host.ts';
import { replyOf } from '../src/reply.ts';
import { createOwn as createEngine } from './ai.ts';
import { mind, type Reads, type Says } from './hears.ts';

const START = Date.parse('2026-12-23T14:00:00+05:30'), TODAY = '2026-12-23', LATER = '2026-12-29';
/** What each act needs beside its name, so that it does something. More than one where it may go either way. */
const WITH: Partial<Record<Says['do'] & string, (Says & Reads)[]>> = {
  spend: [{ what: 'Tea', sum: '40' }, { what: 'Dinner', sum: '900', who: 'Kiran' }], receive: [{ sum: '500', who: 'Asha', kind: 'back' }], lend: [{ sum: '300', who: 'Kiran' }], borrow: [{ sum: '300', who: 'Kiran' }], task: [{ what: 'Call the bank', day: LATER }, { medicine: 'yes', name: 'Pan', times: ['08:00'] }, { medicine: 'yes', name: 'Pan' }, { medicine: 'yes', name: 'Pan', kind: 'past' }], event: [{ what: 'Dentist', day: LATER, time: '16:00' }],
  move: [{ of: 'OLD', day: LATER }, { what: 'Something else' }, { of: 'OLD', time: '09:00' }], done: [{ of: 'OLD' }, { what: 'Washed the car' }, { medicine: 'yes', name: 'Pan' }, { medicine: 'yes', name: 'Pan', kind: 'doubt', what: 'Half of it' }], drop: [{ of: 'OLD' }, { of: 'OLD', day: TODAY, until: TODAY }, { medicine: 'yes', name: 'Pan' }, { medicine: 'yes', name: 'Pan', kind: 'missed' }], log: [{ what: 'Headache' }, { what: 'Slept', n: 6, unit: 'h' }], track: [{ what: 'Push-ups' }], goal: [{ what: 'Goa', sum: '50000', until: '2027-06-01' }], put_in: [{ sum: '500' }], take_out: [{ sum: '500' }],
  remember: [{ what: 'Asha likes lilies', who: 'Asha' }], avoid: [{ what: 'nuts' }], forget: [{ what: 'lilies' }], correct: [{ sum: '600' }, { day: LATER }], note: [{ what: 'The gate code changed' }], words: [{ what: 'A long day' }],
  choice: [{ what: 'A new bike', sum: '30000', kind: 'buy' }], ask_records: [{ kind: 'spent', day: TODAY }, { kind: 'dose' }, { kind: 'due' }], ask_words: [{ what: 'the doctor' }], ask_known: [{}], plan_day: [{ day: TODAY }], plan_week: [{ day: TODAY }], week_was: [{ day: '2026-12-14', until: '2026-12-20' }], work_hours: [{ on: [1, 2, 3, 4, 5], time: '09:00', end: '17:00' }], app: [{ what: 'Chess', kind: 'takes' }],
  focus: [{ what: 'The deck', n: 20, unit: 'minutes' }], focus_more: [{ n: 15, unit: 'minutes' }], worked: [{ what: 'The deck', n: 3, unit: 'h' }], help: [{ what: 'privacy' }], cannot: [{ kind: 'pay' }, { kind: 'medical' }],
};
/** What stands on record, without the words that were said. */
const records = (e: Host) => new Map([...e.store.haps(), ...e.store.things()].filter((r) => !('act' in r && r.act === 'said') && !r.id.startsWith('reads:')).map((r) => [r.id, JSON.stringify(r)]));
async function walk(first: Says, old: string, acts: Says[], more: Reads = {}, key?: string) {
  let now = START; const ai = mind(), e = createEngine({ relay: ai.relay, clock: () => now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }) }), say = async (s: string, a: Says[], m?: Reads) => { now += 60_000; return ai.say(e, s, a, m); };
  try {
    await say('the first thing', [first]); const was = records(e); assert.ok(was.size); let t = await say('and then this', acts.map((a) => (a.of ? { ...a, of: old } : a)), more); const options = (t.question?.options ?? []).map((o) => o.key);
    if (key) { now += 60_000; await e.run({ do: 'choose', turn: t.id, key }); t = await e.once('turn', { id: t.id }); }
    const then = records(e), r = replyOf(e.store.get(t.id) as never), u = await say('undo', [{ do: 'undo' }]), after = records(e);
    // Taken back with one line, and nothing of it had been touched by what was said last.
    return { lost: [...was].filter(([id, x]) => then.get(id) === x && after.get(id) !== x).map(([, x]) => x), undo: u.line ?? u.question?.text ?? '', asks: !!u.question, options, shown: r?.state === 'done' && !!(r.show?.length || r.sums?.length || r.go || r.could || r.ask || (r.shows && r.shows.view !== 'ahead')) };
  } finally { e.stop(); }
}
for (const [first, old] of [[{ do: 'task', what: 'Buy a ladder', until: '2026-12-25' }, 'Buy a ladder'], [{ do: 'task', medicine: 'yes', name: 'Thyronorm', times: ['07:00'], every: 'day' }, 'Thyronorm']] as [Says, string][]) test(`after any act "undo" takes nothing older unasked: ${old}`, async () => {
  const bad: string[] = []; let played = 0, asked = 0;
  for (const what of [...DOES, 'nothing', 'asks'] as const) for (const x of what === 'nothing' || what === 'asks' ? [{}] : WITH[what] ?? [{}]) {
    const acts: Says[] = what === 'nothing' || what === 'asks' ? [] : [{ do: what, ...x }], more: Reads = what === 'asks' ? { sure: false, ask: 'Which of the two?', options: ['One', 'Two'] } : {}, why = JSON.stringify(acts[0] ?? what); if (what === 'undo') continue;
    const one = await walk(first, old, acts, more); played++; if (one.lost.length && !one.shown) bad.push(`${why}: ${one.undo}`); if (one.asks) asked++;
    for (const key of one.options.filter((k) => k !== 'look')) { const two = await walk(first, old, acts, more, key); if (two.lost.length && !two.shown) bad.push(`${why}, then ${key}: ${two.undo}`); }
  }
  assert.deepEqual(bad, []); assert.ok(played > 50 && asked > 8, `it asked ${asked} times of ${played}`);
});
