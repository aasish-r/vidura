// "A reminder did not come": the real cause is made to happen, on a made-up phone and in a browser with a server, and then it is asked what happened (docs/decisions/242). No model answers anything here.
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import type { Rec, Thing } from '@vidura/core';
import { Offline, type Seeds } from '@vidura/sync';
import { MemoryServer } from '@vidura/sync/memory';
import { diaryOf, fits, type Mark, MOST } from '../src/diary.ts';
import { createEngine, type Host, type Options } from '../src/host.ts';
import type { Agenda, Fact, MailBody } from '../src/phone.ts';
import { kept } from '../src/saved.ts';
import type { Wrong } from '../src/views/wrong.ts';
import { mind } from './hears.ts';
import { MadeUpPhone, MIN } from './made-up-phone.ts';
import { nodeSql, onDisk, whole } from './node-sql.ts';
import { meeting } from './meeting.ts';
import { forgetAll } from './twice.ts';

const ist = (s: string) => Date.parse(`${s}:00+05:30`), D = '2026-12-17', base = { by: 'me', via: 'said' as const, made: '2026-12-01T10:00' }, open: { stop(): void }[] = []; after(() => { for (const e of open) e.stop(); });
const tablet: Rec[] = [{ id: 'thy-line', role: 'line', name: 'Thyronorm', ...base, line: { unit: 'dose', shape: 'sum', kind: 'body' } }, { id: 'thy', role: 'rhythm', name: 'Thyronorm', ...base, serves: 'thy-line', rule: { freq: 'day', from: '2026-12-01', at: '08:00' } }] as Rec[];
const call = (day = D, at = '12:00', id = 'plumber', more: Partial<Thing> = {}): Rec[] => [{ id, role: 'task', name: 'Call the plumber', state: 'open', ...base, ...more }, { id: `${id}-at`, act: 'do', thing: id, state: 'planned', effects: [], when: { day, start: `${day}T${at}` }, ...base }] as Rec[];
/** One phone, and its engine. What the Kotlin notes in `Notes.kt` while the app is closed is noted here by the same rules: shown, not allowed, "Later", switched on. */
function phone(o: Partial<Options> = {}) {
  const w = { now: ist(`${D}T07:00`), may: 'yes' as 'yes' | 'no' | 'ask', on: true }, sql = nodeSql(), p = new MadeUpPhone(), noted: Mark[] = []; let e: Host, stop = () => {}, shown = 0;
  const m = () => Math.floor(w.now / MIN), begin = () => { e = createEngine({ clock: () => w.now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }), sql, ...o }); open.push(e); };
  const ring = () => { if (!w.on) return; const due = p.entries.filter((x) => x.at <= w.now && w.now < x.until && !p.shown.has(x.id) && !x.after); if (w.may !== 'yes') { for (const x of due) if (!noted.some((n) => n.is === 'shut' && n.id === x.about)) noted.push({ at: m(), is: 'shut', id: x.about! }); return; } p.ring(w.now); for (const r of p.rang.slice(shown)) { const x = p.entries.find((y) => y.id === r.id); if (x?.about) noted.push({ at: m(), is: 'rang', id: x.about }); } shown = p.rang.length; };
  const x = {
    w, sql, p, noted, get e() { return e; }, put: (...r: Rec[]) => e.change(() => e.store.commit('me', r)),
    /** The app stands open: the page says whether it may ring, and hands over what is to ring. */
    async opens() { if (w.on) { await e.run({ do: 'ringing', ring: w.may }); stop(); stop = e.agenda((a: Agenda) => { p.set({ ...a, entries: a.entries }, w.now); shown = p.rang.length; void e.run({ do: 'handed' }); }); await new Promise((r) => { setImmediate(r); }); } }, closes() { stop(); stop = () => {}; },
    /** The clock goes on, minute by minute. */
    to(s: string) { for (const end = ist(s); w.now < end;) { w.now = Math.min(end, w.now + MIN); ring(); } }, ring, again() { e.stop(); begin(); },
    ask: (what: Wrong, of?: string) => e.once('wrong', { what, marks: noted, ...(of ? { of } : {}) }),
  }; begin(); return x;
}
const text = (a: { line?: string; more?: string[] }) => [a.line, ...a.more ?? []].join(' ');

test('a reminder on the phone: it rang and when, once more, and that “Later” was tapped; nothing is said about taking it', async () => {
  const x = phone(); x.put(...tablet); await x.opens(); x.closes(); x.to(`${D}T08:03`); x.noted.push({ at: x.w.now / MIN, is: 'answered', id: `dose@${D}T08:00#thy`, why: 'later' }); x.to(`${D}T09:00`);
  const which = await x.ask('reminder'); assert.deepEqual(which.which?.map((r) => [r.label, r.note]), [['Thyronorm', '08:00'], ['Thyronorm', 'yesterday at 08:00'], ['Thyronorm', 'Tue 15 at 08:00'], ['Another one', undefined]].slice(0, which.which!.length));
  const a = await x.ask('reminder', `thy@${D}`); assert.equal(a.line, 'It rang here at 08:00.'); assert.deepEqual(a.more?.slice(0, 2), ['It rang once more at 08:30.', '“Later” was tapped on it at 08:03.']); assert.doesNotMatch(text(a), /\btake\b|doctor|dose|should/i);
});
test('it rang, and went quiet because it was settled on another device: that is said, and of a ring that went on it is not', async () => {
  const x = phone(); x.put(...tablet); await x.opens(); x.closes(); x.to(`${D}T08:00`); assert.doesNotMatch(text(await x.ask('reminder', `thy@${D}`)), /quiet/); x.noted.push({ at: x.w.now / MIN, is: 'elsewhere', id: `dose@${D}T08:00#thy` });
  const a = await x.ask('reminder', `thy@${D}`); assert.equal(a.line, 'It rang here at 08:00.'); assert.ok(a.more?.includes('It went quiet at 08:00, because it was done or changed on another device of yours.'), text(a));
});
test('notifications were off at its hour: that is said, with the way to the settings; and once they are on again, that the next one can come', async () => {
  const x = phone(); x.put(...call()); await x.opens(); x.closes(); x.w.may = 'no'; x.to(`${D}T12:30`); await x.opens(); const a = await x.ask('reminder', 'plumber-at');
  assert.equal(a.line, 'Notifications were off for Vidura at 12:00, so nothing could be shown.'); assert.deepEqual(a.fix, { label: 'Open the settings', do: 'settings' }); x.w.may = 'yes'; await x.e.run({ do: 'ringing', ring: 'yes' }); const b = await x.ask('reminder', 'plumber-at'); assert.equal(b.fix, undefined); assert.match(text(b), /They are allowed now/);
});
test('never asked for leave: the tap asks for it', async () => {
  const x = phone(); x.w.may = 'ask'; x.put(...call()); await x.opens(); x.to(`${D}T12:30`); x.noted.length = 0; const a = await x.ask('reminder', 'plumber-at'); assert.equal(a.line, 'At 12:00 I had no leave to ring here, and I have none now.'); assert.deepEqual(a.fix, { label: 'Let it ring here', do: 'ring' });
});
test('the phone was off at that hour: it came late, and why', async () => {
  const x = phone(); x.put(...call()); await x.opens(); x.closes(); x.w.on = false; x.to(`${D}T12:40`); x.w.on = true; x.noted.push({ at: x.w.now / MIN, is: 'started' }); x.ring(); const a = await x.ask('reminder', 'plumber-at');
  assert.equal(a.line, 'It was due at 12:00, and came at 12:40.'); assert.deepEqual(a.more, ['This phone was switched on at 12:40. What came due before that rang then.']);
});
test('it came late and nobody knows why: that is said', async () => {
  const x = phone(); x.put(...call()); await x.opens(); x.closes(); x.w.on = false; x.to(`${D}T12:40`); x.w.on = true; x.ring(); assert.equal(text(await x.ask('reminder', 'plumber-at')), 'It was due at 12:00, and came at 12:40. What held it up I do not know.');
});
test('the phone lost it and noted nothing: Vidura does not know, says so, and says what was ruled out', async () => {
  const x = phone(); x.put(...call()); await x.opens(); x.closes(); x.w.on = false; x.to(`${D}T15:30`); x.w.on = true; const a = await x.ask('reminder', 'plumber-at');
  assert.equal(a.line, 'I do not know why it did not come.'); assert.deepEqual(a.more, ['This phone had it since 07:00, and notifications are allowed.', 'It was not marked, moved or left out before its hour.']); assert.equal(a.fix, undefined);
});
test('what the records say: done before its hour, moved or written down too late, an appointment, a calendar', async () => {
  const x = phone(); x.put(...call(), ...call(D, '11:00', 'late', { made: `${D}T11:20` }), { id: 'dentist', act: 'do', text: 'Dentist', state: 'planned', effects: [], when: { day: D, start: `${D}T10:00` }, ...base } as Rec, { id: 'cal:x', act: 'do', text: 'Review', state: 'planned', effects: [], when: { day: D, start: `${D}T10:30` }, ...base, via: 'read' } as Rec); x.put(...tablet); await x.opens();
  x.to(`${D}T07:40`); await x.e.run({ do: 'tick', id: `thy@${D}`, done: true }); x.to(`${D}T09:00`); await x.e.run({ do: 'tick', id: 'plumber', done: true }); x.to(`${D}T13:00`);
  assert.equal((await x.ask('reminder', `thy@${D}`)).line, 'It was marked at 07:40, so nothing rang at 08:00.'); assert.equal((await x.ask('reminder', 'plumber')).line, 'It was marked as done at 09:00, before its hour, so nothing rang at 12:00.');
  assert.match((await x.ask('reminder', 'late-at')).line!, /^It was written down at 11:20, and its hour, 11:00, was over by then\.$/); assert.match((await x.ask('reminder', 'dentist')).line!, /^An appointment rings only when I am asked/); assert.match((await x.ask('reminder', 'cal:x')).line!, /^It stands in your calendar/);
  assert.deepEqual((await x.ask('reminder')).which!.slice(-3).map((w) => w.label), ['Review', 'Dentist', 'Another one'], 'what never rings stands behind what does');
  await x.e.run({ do: 'move', id: 'late', day: D, at: '12:30' }); assert.match((await x.ask('reminder', 'late-at')).line!, /^It was moved to 12:30 at 13:00/);
});
test('just after midnight an hour of the new day is asked about as well', async () => {
  const x = phone(); x.put(...call('2026-12-18', '00:20')); x.w.now = ist(`${D}T23:50`); await x.opens(); x.to('2026-12-18T00:34'); assert.equal((await x.ask('reminder')).which?.[0].note, '00:20'); assert.equal((await x.ask('reminder', 'plumber-at')).line, 'It rang here at 00:20.');
});
test('a diary that is damaged, missing or full stops nothing: what rings still rings, and the answer says that there are no notes', async () => {
  for (const bad of ['{', '"x"', '[{"at":1,"is":"words","why":"Asha"},7,null]', undefined]) {
    const x = phone(); x.put(...call()); if (bad !== undefined) x.sql.run('INSERT INTO kept VALUES (?, ?)', ['diary', bad]); x.again(); await x.opens(); x.to(`${D}T12:01`); assert.equal(x.p.rang.length, 1, `it rings: ${bad}`); assert.equal((await x.ask('reminder', 'plumber-at')).line, 'It rang here at 12:00.');
    // And with nothing noted anywhere.
    const y = phone(); y.put(...call()); if (bad !== undefined) y.sql.run('INSERT INTO kept VALUES (?, ?)', ['diary', bad]); y.again(); y.to(`${D}T12:30`); const a = await y.ask('reminder', 'plumber-at'); assert.match(text(a), /^I do not know why it did not come\. I have no notes from that time\./);
  }
  const x = phone(), full = x.sql.transaction.bind(x.sql); x.put(...call()); x.sql.transaction = (s) => { if (s.some((q) => JSON.stringify(q.args ?? []).includes('diary'))) throw new Error('full'); full(s); }; await x.opens(); x.to(`${D}T12:01`); assert.equal(x.p.rang.length, 1); x.e.stop(); assert.equal(kept(x.sql, 'diary'), undefined);
});
test('it keeps fourteen days and no more than so many lines, is no record, and goes with “Forget everything”', async () => {
  const x = phone({ wipe: async () => { x.sql.db.exec('DELETE FROM kept'); x.sql.db.exec('DELETE FROM rec'); return true; } }); x.put(...tablet); const was = whole(x.e.store);
  for (let i = 0; i < 40; i++) { await x.opens(); await x.e.run({ do: 'mailFailed' }); x.to(new Date(x.w.now + 864e5 + 19_800_000).toISOString().slice(0, 16)); } x.e.stop(); const all = kept<Mark[]>(x.sql, 'diary')!; assert.ok(all.length > 10 && all.length < MOST); assert.ok(all.every((m) => Math.max(m.at, m.to ?? 0) >= x.w.now / MIN - 15 * 1440), 'nothing older');
  assert.equal(all.filter((m) => m.is === 'given').length, 1, 'a tablet that rings every day is one line'); assert.equal(whole(x.e.store), was); assert.equal(onDisk(x.sql), was); x.again(); await x.opens(); await forgetAll(x.e); x.e.stop(); assert.equal(kept(x.sql, 'diary'), undefined);
});
test('nothing of a person’s words, names, sums or senders is in it, whatever is said, handed over or read', async () => {
  const x = phone({ mail: {} }), words = /plumber|Asha|Thyronorm|Zephyr|4,?321|hdfc/i; x.put(...tablet, ...call(D, '12:00', 'k3v9q0', { name: 'Call Asha about 4,321' })); await x.e.run({ do: 'connect', source: 'mail', on: true }); await x.opens();
  await x.e.run({ do: 'mail' }); await x.e.run({ do: 'mail', read: { from: x.w.now, facts: [], seen: ['m1'], opened: 1, others: 0, end: 'later', why: 'Zephyr owes 4321' as 'line', read: 3, of: 9, wrote: { hdfc: { name: 'HDFC', n: 3 } }, said: { Asha: 1 } } });
  await x.e.take([{ id: 'r1', at: x.w.now, source: 'reminder', kind: 'answered', body: { entry: 'Asha', about: 'dose@Asha', button: 'Asha' } } as Fact], async () => null); x.to(`${D}T12:30`); x.e.stop();
  const all = JSON.stringify(kept(x.sql, 'diary')); assert.ok(all.length > 60, all); assert.doesNotMatch(all, words);
  // The ids that a page hands over have to be records of this person, or a word could pass for one.
  x.again(); x.noted.length = 0; x.noted.push({ at: x.w.now / MIN, is: 'rang', id: 'Asha' }, { at: x.w.now / MIN, is: 'rang', id: 'k3v9q0', why: 'Zephyr' } as Mark); assert.doesNotMatch(text(await x.ask('reminder', 'k3v9q0-at')), /It rang/);
  const at = Math.floor(x.w.now / MIN), known = (id: string) => id === 'k3v9q0'; assert.deepEqual(fits([{ at, is: 'rang', id: 'Asha' }, { at, is: 'rang', id: 'k3v9q0', text: 'Asha' }, { at, is: 'rang', id: 'k3v9q0' }, 'Asha', null], known), [{ at, is: 'rang', id: 'k3v9q0' }]); assert.deepEqual(fits('Asha', known), []);
  const d = diaryOf({ read: () => undefined, write: () => {}, clock: () => at, known }), entry = (about: string) => ({ id: `${about}/${D}T13:00`, at: x.w.now, about }); d.given([entry('Asha'), entry('k3v9q0')]); assert.deepEqual(d.all().map((m) => m.id), ['k3v9q0']); d.clear();
  // Nor does what somebody else wrote into its place stay there.
  x.sql.run('INSERT INTO kept VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v', ['diary', JSON.stringify([{ at, is: 'rang', id: 'k3v9q0', text: 'Asha' }])]); x.again(); await x.opens(); x.e.stop(); const left = JSON.stringify(kept(x.sql, 'diary')); assert.match(left, /"may"/); assert.doesNotMatch(left, words);
});
test('nothing about it is in any request: neither to the AI, with a sentence that asks for it, nor to the server', async () => {
  const m = mind(), x = phone({ relay: m.relay }); x.put(...call()); await x.e.run({ do: 'connect', source: 'model', on: true }); await x.opens(); x.to(`${D}T12:30`);
  const t = await m.say(x.e, 'the plumber reminder did not come', [{ do: 'help', what: 'fault', of: 'Call the plumber' }]); assert.deepEqual(t.wrong, { of: 'plumber' }); assert.equal(t.line, 'Let me see what happened. I look it up on this device.'); assert.equal((await x.ask('reminder', t.wrong!.of)).line, 'It rang here at 12:00.');
  for (const what of ['reminder', 'device', 'told'] as Wrong[]) await x.ask(what); assert.equal(m.asked.length, 1, 'only the sentence itself'); assert.doesNotMatch(JSON.stringify(m.asked), /diary|"given"|"rang"|handed/);
});
test('the button’s own name, said without any AI, opens it; and words of danger go their own way first', async () => {
  const x = phone(), t = await x.e.say('Tell us what went wrong'); assert.deepEqual(t.wrong, {}); const m = mind(), y = phone({ relay: m.relay }); await y.e.run({ do: 'connect', source: 'model', on: true });
  const d = await m.say(y.e, 'the reminder did not come and I took all my tablets', [{ do: 'help', what: 'fault' }, { do: 'care' }]); assert.equal(d.state, 'care'); assert.equal(d.wrong, undefined);
});
test('mail stopped before the end: at which hour, how far it came and why, with the way on; and one that nobody heard of again', async () => {
  const x = phone({ mail: {} }), read = (r: Partial<MailBody>) => x.e.run({ do: 'mail', read: { from, facts: [], seen: [], opened: 0, others: 0, end: 'later', ...r } as MailBody }); assert.ok(!(await x.e.once('wrong', {})).kinds!.some((k) => k.key === 'mail')); assert.equal((await x.ask('mail')).line, 'I do not read your mail on this device.');
  await x.e.run({ do: 'connect', source: 'mail', on: true }); assert.ok((await x.e.once('wrong', {})).kinds!.some((k) => k.key === 'mail')); assert.match((await x.ask('mail')).line!, /^I know of no reading/);
  let from = x.w.now; await x.e.run({ do: 'mail' }); x.to(`${D}T07:01`); await read({ more: true, read: 120, of: 800 }); assert.match((await x.ask('mail')).line!, /^I am still reading\. It began at 07:00/); x.to(`${D}T07:04`); await read({ why: 'limit', read: 300, of: 800 });
  const a = await x.ask('mail'); assert.equal(a.line, 'The last reading stopped at 07:04. Google’s limit for one hour was used up.'); assert.deepEqual(a.more, ['It had looked at 300 of 800 mails.', 'What I read is kept, and the next reading goes on from there.']); assert.equal(a.fix?.do, 'mail');
  x.to(`${D}T09:00`); from = x.w.now; await x.e.run({ do: 'mail' }); await read({ more: true, read: 20, of: 500 }); x.to(`${D}T10:00`); const b = await x.ask('mail'); assert.equal(b.line, 'The reading that began at 09:00 was last heard of at 09:00, and did not come to an end.'); assert.match(text(b), /Whether that was it, I do not know/);
  from = x.w.now; await read({ end: 'all', read: 480, of: 480 }); assert.equal((await x.ask('mail')).line, 'It did not stop early: the last reading came to the end at 10:00.'); await x.e.run({ do: 'mailFailed' }); assert.match((await x.ask('mail')).line!, /stopped at 10:00\. The phone could not read it/);
  // A real end, and then a phone that gave its leave back: each is told as what it is, and the old end is not told again after it was connected anew.
  from = x.w.now; await read({ end: 'ended' }); let m = await x.ask('mail'); assert.match(m.line!, /^Google no longer lets me read it since 10:00\.$/); assert.match(text(m), /Google does not say why: a new password can be the reason, or/);
  await read({ end: 'none' }); m = await x.ask('mail'); assert.equal(m.line, 'Your mail is not connected on this phone yet, so I read none here. Nothing has stopped.'); assert.doesNotMatch(text(m), /password|no longer/); assert.deepEqual(m.fix?.go, { to: 'reads' });
  await x.e.run({ do: 'connect', source: 'mail', on: true }); assert.doesNotMatch(text(await x.ask('mail')), /password|no longer|had gone/);
});
test('something they said is not where it is expected: what became of it, that it was moved, taken back, waits, or is only words', async () => {
  const m = mind(), x = phone({ relay: m.relay }), id = async (s: string) => (await x.ask('told')).which!.find((w) => w.label === s)!.key; assert.match((await x.ask('told')).line!, /^You have told me nothing/); await x.e.run({ do: 'connect', source: 'model', on: true });
  await m.say(x.e, 'Call the plumber today at 11', [{ do: 'task', what: 'Call the plumber', day: D, time: '11:00' }]); const a = await x.ask('told', await id('Call the plumber today at 11')); assert.match(a.line!, /^It became “Call the plumber”/); assert.equal(a.fix?.go?.to, 'task');
  const task = x.e.store.things('task')[0].id; x.to(`${D}T09:00`); await x.e.run({ do: 'move', id: task, day: '2026-12-19', at: '10:00' }); assert.match(text(await x.ask('told', await id('Call the plumber today at 11'))), /It was moved from 11:00, at 09:00, by hand\./);
  const t = await m.say(x.e, 'Buy a ladder', [{ do: 'task', what: 'Buy a ladder' }]); await x.e.run({ do: 'undo', change: t.change! }); assert.match((await x.ask('told', t.id)).line!, /^It was taken back at 09:00/);
  m.out('offline'); const w = await m.say(x.e, 'The bank called', [{ do: 'words' }]); const b = await x.ask('told', w.id); assert.match(text(b), /have not read them yet\. I did not get through to the AI/); assert.equal(b.fix?.do, 'again'); m.out(); m.next([{ do: 'words' }]); await x.e.run({ do: 'lookNow' }); await x.e.idle(); assert.match((await x.ask('told', w.id)).line!, /^I kept it as your own words/);
  assert.match((await x.ask('told', 'other')).line!, /^I have no other sentence/);
});
/** Two devices of one person with a server between them. A browser rings when that server wakes it, so its hours are left there. */
async function two(kinds: ('web' | 'phone')[]) {
  const t = { now: ist(`${D}T07:00`) }, server = new MemoryServer(() => t.now), met = meeting(), m = mind();
  const make = async (kind: 'web' | 'phone', name: string) => {
    const d = { cut: false, no: false }, held = new Map<string, Uint8Array>(), seeds: Seeds = { load: async (w) => (held.get(w) ?? null) as never, save: async (w, x) => { held.set(w, x); }, ...(kind === 'web' ? { drop: async (w: string) => { held.delete(w); } } : {}) }, clockwork = { now: () => t.now, random: () => 0.5, after: () => 0, cancel: () => {} }, wait = met.waits();
    const transport = server.transport((what, _, done) => { met.heard(what, done); if (d.cut || (d.no && what === 'remind')) throw new Offline('cut'); }), sql = nodeSql();
    const e = createEngine({ medicines: true, clock: () => t.now, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind }), sql, relay: m.relay, joins: { base: 'https://app.example', host: 'app.example', name, seeds, transport, clockwork, wait, post: (async () => { throw new Offline('none'); }) as never, send: async () => ({}) } });
    open.push(e); return { d, e, v: await e.vault({ seeds, host: 'app.example', transport, clockwork, wait }) };
  };
  const a = await make(kinds[0], 'Laptop'), b = await make(kinds[1], 'Phone'); await a.v.account.begin(server.invite()); await a.v.go(); const paper = await a.v.account.newPaper(); await a.v.account.wroteDown(); assert.ok(await b.v.account.enterWithPaper(paper));
  const go = async (...ds: (typeof a)[]) => { for (let i = 0; i < 2; i++) for (const d of ds) { await d.v.go().catch(() => {}); await d.e.idle(); } for (let i = 0; i < 40; i++) await new Promise((r) => { setTimeout(r, 2); }); };
  await a.e.run({ do: 'connect', source: 'model', on: true }); await go(a, b); return { t, a, b, m, go, at(s: string) { t.now = ist(s); a.e.tick(); b.e.tick(); } };
}
const allowed = async (e: Host) => { await e.run({ do: 'ringing', ring: 'yes' }); const pair = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']) as CryptoKeyPair; assert.ok((await e.run({ do: 'ringHere' })).ok); assert.ok((await e.run({ do: 'ringHere', at: { url: 'https://fcm.googleapis.com/fcm/send/one', key: new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey)), auth: crypto.getRandomValues(new Uint8Array(16)) }, page: 'https://app.example/' })).ok); };
const plumber = [{ do: 'task' as const, what: 'Call the plumber', day: D, time: '12:00' }];

test('missing on another device: nobody is signed in; no connection, and what has not gone; in step, and when the other was last heard of', async () => {
  const a = await phone().ask('device'); assert.match(a.line!, /^What is here stays on this device/); assert.deepEqual(a.fix?.go, { to: 'devices' });
  const t = await two(['web', 'phone']), ask = () => t.a.e.once('wrong', { what: 'device' }); t.at(`${D}T08:00`); await t.b.e.run({ do: 'write', text: 'Paint' }); await t.go(t.b, t.a); t.at(`${D}T08:05`); await t.go(t.a); const b = await ask(); assert.equal(b.line, 'This device is in step: at 08:05 it had sent everything, and taken in all that was there.'); assert.match(text(b), /The last I heard from (?:Phone|another device) was at 08:0\d\./, text(b));
  t.at(`${D}T09:00`); t.a.d.cut = true; await t.a.e.run({ do: 'write', text: 'Paint for the door' }); await t.go(t.a); const c = await ask(); assert.equal(c.line, 'One change from here has not gone out yet. All was in step here at 08:05.'); assert.deepEqual([c.more, c.fix], [['There is no connection to our server.'], { label: 'Try now', do: 'again' }]);
  t.at(`${D}T09:30`); t.a.d.cut = false; await t.a.e.run({ do: 'lookNow' }); await t.go(t.a); const d = await ask(); assert.match(text(d), /in step: at 09:30.*Before that it had no connection from 09:00 to 09:30\./);
});
test('written down on the laptop, and the phone heard of it after its hour', async () => {
  const t = await two(['web', 'phone']); await t.b.e.run({ do: 'ringing', ring: 'yes' }); t.at(`${D}T10:00`); await t.go(t.b); t.b.d.cut = true; t.at(`${D}T11:00`); await t.m.say(t.a.e, 'Call the plumber today at 12', plumber); await t.go(t.a); t.at(`${D}T12:10`); await t.go(t.b); t.at(`${D}T13:00`); t.b.d.cut = false; await t.go(t.b);
  const a = await t.b.e.once('wrong', { what: 'reminder', of: t.b.e.store.things('task')[0].id }); assert.match(a.line!, /^It was written down on (?:Laptop|another device) at 11:00\. This device heard of it at 13:00, after its hour\.$/);
});
test('a browser: not signed in, never asked, its hours waited at our server and nothing came, or could not be left there', async () => {
  const x = phone({ place: () => ({ kind: 'web' }) }); x.put(...call()); x.to(`${D}T12:30`); const alone = await x.ask('reminder', 'plumber-at'); assert.match(alone.line!, /^This page cannot ring: .* not signed in here\.$/); assert.deepEqual(alone.fix?.go, { to: 'devices' });
  const t = await two(['web', 'web']), ask = (marks: Mark[] = []) => t.a.e.once('wrong', { what: 'reminder', of: t.a.e.store.things('task')[0].id, marks }); await t.m.say(t.a.e, 'Call the plumber today at 12', plumber); await t.a.e.run({ do: 'ringing', ring: 'ask' }); t.at(`${D}T12:30`); assert.deepEqual((await ask()).fix, { label: 'Let it ring here', do: 'ring' });
  const u = await two(['web', 'web']), id = async () => u.a.e.store.things('task')[0].id, asks = async (marks: Mark[] = []) => u.a.e.once('wrong', { what: 'reminder', of: await id(), marks }); await allowed(u.a.e); u.at(`${D}T08:00`); await u.m.say(u.a.e, 'Call the plumber today at 12', plumber); await u.go(u.a); u.at(`${D}T13:00`); const lost = await asks(); assert.equal(lost.line, 'I do not know why it did not come.'); assert.match(text(lost), /Its hour waited at our server since 08:00/);
  assert.equal((await asks([{ at: ist(`${D}T12:00`) / MIN, is: 'rang', id: await id() }])).line, 'It rang here at 12:00.'); assert.match(text(await asks([{ at: ist(`${D}T12:45`) / MIN, is: 'rang', id: await id() }])), /came at 12:45\. What held it up I do not know\. A browser gets a reminder only while it runs/);
  const v = await two(['web', 'web']); await allowed(v.a.e); await v.go(v.a); v.at(`${D}T08:00`); v.a.d.no = true; await v.m.say(v.a.e, 'Call the plumber today at 12', plumber); await v.go(v.a); v.at(`${D}T12:30`); const none = await v.a.e.once('wrong', { what: 'reminder', of: v.a.e.store.things('task')[0].id }); assert.match(none.line!, /^I could not leave the hour at our server/, text(none));
});
test('mail on a phone where nobody said yes: what went wrong does not repeat the reason that was none, whatever this phone had written down', async () => {
  const x = phone({ mail: {} }); await x.e.run({ do: 'connect', source: 'mail', on: true }); const none = { from: x.w.now, facts: [], seen: [], opened: 0, others: 0 };
  for (const end of ['ended', 'none'] as const) { await x.e.run({ do: 'mail', read: { ...none, end } }); const a = await x.ask('mail'); assert.match(a.line!, /^Your mail is not connected on this phone yet/); assert.doesNotMatch(text(a), /password|no longer/); }
  x.e.stop(); assert.equal((kept<Mark[]>(x.sql, 'diary') ?? []).filter((m) => m.is === 'mail' && m.why !== 'ended').length, 0, 'it was no reading, and none is noted');
});
test('a search for mail that Google refused: its number is said as the log has it, and no word of a mail, a sender or a bank; an older line is not blamed', async () => {
  const x = phone({ mail: {} }), read = (r: Partial<MailBody>) => x.e.run({ do: 'mail', read: { from: x.w.now, facts: [], seen: [], opened: 0, others: 0, read: 3, of: 3, end: 'all', ...r } as MailBody }); await x.e.run({ do: 'connect', source: 'mail', on: true });
  await read({ left: { 'hdfcbank.net': 5 }, said: { '400.badRequest': 7, 'meera@mail.example': 1, '403.Meera': 1 } }); const a = await x.ask('mail'); assert.match(a.line!, /stopped at 07:00\. Google refused a search for mail, so I could not look everywhere\.$/); assert.equal(a.more![0], 'Google’s answer was number 400 (badRequest), 7 times.'); assert.doesNotMatch(text(a), /hdfc|meera/i);
  await read({ end: 'later', why: 'some', said: { '500': 6, '0': 1 } }); assert.match(text(await x.ask('mail')), /Google’s answer was none at all; number 500, 6 times\./); x.e.stop(); x.again(); assert.match(text(await x.ask('mail')), /number 500/);
  await x.e.run({ do: 'mailFailed' }); assert.match((await x.ask('mail')).line!, /The phone could not read it/); assert.doesNotMatch(text(await x.ask('mail')), /number/, 'that one wrote no number down');
  await read({ end: 'later', why: 'time' }); assert.match(text(await x.ask('mail')), /time for one reading/); assert.doesNotMatch(text(await x.ask('mail')), /number/); await read({}); assert.match((await x.ask('mail')).line!, /did not stop early/);
});
