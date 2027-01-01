// A tablet for one day is kept as a rule that begins and ends on that day. Nobody is told that it repeats, and it does not ring on the next day.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { life } from './acted.ts';
import { SnoozingPhone } from './snoozing-phone.ts';

const D = '2027-01-01' as const;
test('a tablet for today only is once: on its page, in the answer and where it was used, and it does not ring on the next day, also when its ring was put off over midnight', async () => {
  for (const time of ['12:53', '23:30'] as const) {
    const l = await life(`${D}T10:00`), t = await l.say('Remind me to take Dolo today', [{ do: 'task', medicine: 'yes', name: 'Dolo 650', times: [time], day: D, until: D }]), { id } = l.e.store.things('rhythm')[0]; assert.match(t.line!, /once/); assert.doesNotMatch(JSON.stringify(t), /repeats|every day/i);
    const page = await l.e.once('task', { id }); assert.deepEqual(page.facts.find((f) => f.value.includes(time)), { label: 'Once', value: `Today, ${time}` }); assert.doesNotMatch(JSON.stringify(page), /repeat/i);
    const found = await l.say('what do I take', [{ do: 'ask_records', kind: 'medicines' }]); assert.doesNotMatch(JSON.stringify(found), /repeats|every day/i);
    const p = new SnoozingPhone(); await p.open(l.e); l.to(time); p.to(l.t.now + 20_000); assert.equal(p.heard.length, 1); p.press('hour', l.t.now + 30_000); for (const h of [1, 2, 3]) p.to(l.t.now + h * 3_600_000 + 60_000); const first = p.heard.length; assert.equal(first, 2);
    l.to('2027-01-02T09:00'); await p.open(l.e); for (let h = 0; h < 72; h++) p.to(l.t.now + h * 3_600_000); assert.deepEqual(p.heard.slice(first).filter((x) => x.includes('Medicine')), [], 'the next days are silent'); assert.ok(!(await l.agenda()).entries.some((e) => e.about?.startsWith('dose@')));
  }
});
