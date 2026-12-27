// What is held back until somebody says whether a secret is in it still rings, once, and says nothing of itself. And who pins a notice has said no PIN.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { blank, sealed } from '@vidura/assistant';
import { createEngine } from './ai.ts';
import type { Host } from '../src/host.ts';
import type { Agenda } from '../src/phone.ts';
import { nodeSql } from './node-sql.ts';

const at = (s: string) => Date.parse(`${s}:00+05:30`), LIST = readFileSync(new URL('./near-a-secret.txt', import.meta.url), 'utf8').split('\n').filter(Boolean);
function life(from = '2026-12-23T14:00') { const t = { now: at(from) }, sql = nodeSql(), make = () => createEngine({ clock: () => t.now, sql, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }) }); return { t, sql, make, e: make() }; }
const agenda = (e: Host) => new Promise<Agenda>((y) => { const stop = e.agenda((x) => { y(x); queueMicrotask(() => { stop(); }); }); });
const rings = async (e: Host) => (await agenda(e)).entries.filter((x) => !x.after);
const HELD = 'Remind me to take Metformin at 9 pm, the locker code is with Asha', local = (ms: number) => new Date(ms + 5.5 * 3_600_000).toISOString().slice(0, 16);

test('a sentence that is held back rings once, and the notice says nothing of it', async () => {
  const { t, make, e } = life(), a = await e.say(HELD); assert.equal(a.line, 'Is there a secret in this?'); const [r, ...more] = await rings(e); assert.deepEqual(more, []);
  assert.deepEqual([local(r.at), r.title, r.locked, r.buttons], ['2026-12-23T18:00', 'One thing needs an answer', 'One thing needs an answer', []]); assert.match(JSON.stringify(r.go), new RegExp(a.id)); assert.doesNotMatch(JSON.stringify(await agenda(e)), /metformin|asha|locker|21:00|secret/i);
  // Also after the app was closed, at the same minute, and once it has rung it does not begin again.
  e.stop(); const b = make(); assert.deepEqual((await rings(b)).map((x) => x.id), [r.id]); t.now = at('2026-12-23T18:01'); b.tick(); assert.deepEqual((await rings(b)).map((x) => x.id), [r.id], 'it still stands there'); t.now = at('2026-12-24T09:00'); b.tick(); assert.deepEqual((await rings(b)).filter((x) => x.at > t.now), []); b.stop();
});
test('an hour that stands in it as a clock shows it brings the ring forward, and an answer takes it away', async () => {
  for (const [from, said, when] of [['2026-12-23T14:00', 'the locker code is with Asha, call her at 5 pm', '2026-12-23T17:00'], ['2026-12-23T14:00', 'the locker code is with Asha, call her at 5', '2026-12-23T18:00'], ['2026-12-23T14:00', 'the locker code is with Asha, call her at 16:30', '2026-12-23T16:30'], ['2026-12-23T07:00', 'the locker code is with Asha, call her at 8:15 am', '2026-12-23T08:15'], ['2026-12-23T14:00', HELD, '2026-12-23T18:00'], ['2026-12-23T19:00', HELD, '2026-12-23T21:00'], ['2026-12-23T19:00', 'Amma forgot her PIN before the plumbers arrive', '2026-12-24T10:00'], ['2026-12-24T01:00', 'Amma forgot her PIN before the plumbers arrive', '2026-12-24T10:00']]) {
    const { t, e } = life(from), a = await e.say(said); assert.equal(a.line, 'Is there a secret in this?', said); assert.deepEqual((await rings(e)).map((r) => local(r.at)), [when], `${said} at ${from}`);
    for (const key of ['go', 'seal']) { if (key === 'go') { const o = life(from), b = await o.e.say(said); await o.e.run({ do: 'choose', turn: b.id, key }); assert.ok((await agenda(o.e)).entries.every((x) => !x.about?.startsWith('doubt@')), said); o.e.stop(); } else { t.now += 60_000; await e.run({ do: 'choose', turn: a.id, key }); assert.ok((await agenda(e)).entries.every((x) => !x.about?.startsWith('doubt@')), said); assert.ok((await agenda(e)).rang.open.every((x) => !x.startsWith('doubt@'))); } } e.stop();
  }
});
test('beside such words no reminder is silent, and nobody is refused: it rings, or its question does', async () => {
  for (const said of LIST) { const { e } = life(), a = await e.say(said); await e.idle(); assert.ok(a.state !== 'stopped' || a.doubt, `${said}: ${a.line}`); if (a.doubt || /^(?:Remind me|Take) .*(?:\d ?(?:am|pm)\b|\d:\d\d)/.test(said)) assert.ok((await rings(e)).length, `${said}: ${a.line ?? a.question?.text}`); e.stop(); }
});
test('who pins something has said no PIN, and a PIN beside the same words still stops', async () => {
  for (const s of ['Remind me to pin the notice on the board at 6 pm', 'Remind me to pin the message in the group at 10:30', 'Bowling with Kiran at 7 pm, ten pin', 'Pin the 3 photos on Friday at 6 pm', "Remind me to pin Asha's saree at 7 pm", 'notice board par pin kar do 6 baje']) assert.deepEqual(sealed(s), [], s);
  for (const s of ['my pin is 1030', 'my pin is 6 pm', 'pin 4471', 'pin it 4471', 'pin it 47 and 11 blue', 'Remind me to pin it four four seven one', 'please pin the number 44 71', 'pin kar do 4471', 'to pin the card use 4 4 7 1', 'change pin to 1030 at 6 pm', 'the pin is 9', 'remind me to pin the notice, my pin is 9', 'my atm pin is ten thirty']) assert.ok(sealed(s).some((h) => !h.doubt), s);
  for (const s of ['pin lagao 4471 rs', 'atm pin laga do ₹4471', 'atm ka pin lagao 4471 rs', 'remind me to pin my locker number rs 4471']) assert.ok(sealed(s).some((h) => !h.doubt), s);
  for (const s of ['pin my birthday backwards', "pin my mother's birth year"]) assert.ok(sealed(s).length, s);
});
test('an hour straight beside the name of a secret is asked about, and said as an hour it is one', async () => {
  for (const s of ['atm pin 12:45', 'new atm pin 12:45', 'remember atm pin 23:59', 'PIN 12:45 for the HDFC card', 'sim pin 09:31', 'mera atm pin 12:45 hai', 'locker code 12:45', 'door code 12:45', 'el pin de la tarjeta 12:45', 'mon code 12:45', '12:45 is my atm pin', '12:45 mera atm pin hai', 'pin for my hdfc card 12:45']) { const { e } = life(), a = await e.say(s); assert.ok(a.doubt, s); assert.doesNotMatch(JSON.stringify([...e.store.recs.values()]), /\d\d:\d\d(?!:|\+)(?=[^"]*pin)|pin[^"]*\d\d:\d\d/i, s); e.stop(); }
  for (let m = 0; m < 1440; m += 7) { const h = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`, s = [`atm pin ${h}`, `locker code ${h}`, `${h} is my card pin`, `mera pin ${h} hai`, `otp ${h}`, `el pin ${h}`][m % 6], left = blank(s); assert.ok(sealed(s).length && !left.includes(h), `${s} -> ${left}`); }
  for (const s of ['change my atm pin at 10:30', 'remind me at 12:45 to change my pin', 'change my pin 10:30 am', 'pin the photos up at 9', 'meeting 12:45, then the bank']) assert.deepEqual(sealed(s), [], s);
});
