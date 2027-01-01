import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Passkeys as CryptoPasskeys } from '@vidura/crypto';
import type { Seeds } from '@vidura/sync';
import * as fc from 'fast-check';
import { ours, phoneHere } from '../src/here.ts';
import { androidPhone, type Bridge, languages, PART, replyFrom } from '../src/android.ts';
import { b64url, unb64 } from '../src/bytes.ts';
import type { Agenda, Fact, Nudge, Phone } from '../src/index.ts';
import { type Desk, join, reader } from '../src/join.ts';
import { passkeysOver, type Reply, type Sheet } from '../src/passkeys.ts';
import { webPhone } from '../src/web.ts';

const of = (...n: number[]) => new Uint8Array(n);
const PRF = { vault: of(1), sealed: of(2) };
const tick = () => new Promise((r) => { setTimeout(r, 0); });

test('the phone hands over what crypto and sync ask for, without either side importing the other', () => {
  const web = webPhone('example.test'), phone = androidPhone('example.test', bridge({})), passkeys: CryptoPasskeys[] = [web.passkeys, phone.passkeys], seeds: Seeds = phone.keys!;
  assert.ok(passkeys.every(Boolean) && seeds); assert.equal('drop' in seeds, false, 'without `drop`, sync takes it for a device with a fingerprint');
  assert.equal(web.keys, undefined, 'a browser cannot keep a sealed seed, so it offers no keys that would fail halfway through joining');
});

test('base64 goes both ways, in either alphabet', async () => {
  await fc.assert(fc.property(fc.uint8Array({ maxLength: 300 }), (b) => {
    assert.deepEqual(unb64(b64url(b)), new Uint8Array(b));
    assert.deepEqual(unb64(Buffer.from(b).toString('base64')), new Uint8Array(b));
  }));
});

test('a passkey that gives nothing when made is asked once more, and only that one', async () => {
  const asked: unknown[] = [];
  const sheet = (created: Reply, got: Reply | null): Sheet => ({ create: async () => created, get: async (q) => { asked.push(q.only); return got; } });
  const late = await passkeysOver(sheet({ id: of(9) }, { id: of(9), user: of(7), prf: { first: of(3), second: of(4) } }), 'h.test').create(of(7), PRF);
  assert.deepEqual(late, { credential: of(9), host: 'h.test', vault: of(7), prf: { vault: of(3), sealed: of(4) } });
  assert.deepEqual(asked, [of(9)]);
  const never = await passkeysOver(sheet({ id: of(9) }, { id: of(9), user: of(7) }), 'h.test').create(of(7), PRF);
  assert.equal(never.prf, undefined, 'a passkey without a value must not look like one that opens');
  const atOnce = await passkeysOver(sheet({ id: of(9), prf: { first: of(3), second: of(4) } }, null), 'h.test').create(of(7), PRF);
  assert.ok(atOnce.prf); assert.equal(asked.length, 2, 'no second touch when the first gave the values');
});

test('signing in: cancelled is null, and an answer that does not name its vault is no answer', async () => {
  const sheet = (r: Reply | null): Sheet => ({ create: async () => { throw new Error(); }, get: async () => r });
  assert.equal(await passkeysOver(sheet(null), 'h').get(PRF), null);
  assert.equal(await passkeysOver(sheet({ id: of(1), prf: { first: of(3), second: of(4) } }), 'h').get(PRF), null);
});

test('a passkey made at another address of ours is asked for when somebody comes in, and never after a closed sheet of one who has theirs here', async () => {
  const asked: string[] = []; let has: string[] = [], one = false;
  const sheet: Sheet = { create: async () => ({ id: of(9), prf: { first: of(3), second: of(4) } }), get: async (q) => { if (one && asked.length) throw new DOMException('no tap', 'NotAllowedError'); asked.push(q.host); if (q.host === 'refused.test') throw new DOMException('', 'SecurityError'); return has.includes(q.host) ? { id: of(9), user: of(7), prf: { first: of(3), second: of(4) } } : null; } };
  const at = () => passkeysOver(sheet, 'new.test', ['old.test']), round = async (p: ReturnType<typeof at>, coming?: true) => { asked.length = 0; const r = await p.get(PRF, coming).catch(() => null); return [r?.host ?? null, ...asked]; };
  has = ['old.test']; let p = at(); assert.deepEqual(await round(p, true), ['old.test', 'new.test', 'old.test']); assert.deepEqual(await round(p), ['old.test', 'old.test'], 'and from then on that one alone');
  await p.create(of(7), PRF); has = ['new.test', 'old.test']; assert.deepEqual(await round(p), ['new.test', 'new.test'], 'once one is made here, it is this one');
  has = ['new.test']; p = at(); assert.deepEqual(await round(p), ['new.test', 'new.test']); has = []; assert.deepEqual(await round(p), [null, 'new.test'], 'closed: nothing else opens'); has = ['new.test']; assert.deepEqual(await round(p), ['new.test', 'new.test']);
  has = ['old.test']; p = at(); assert.deepEqual(await round(p), [null, 'new.test'], 'a device that was joined by its code, first tap'); assert.deepEqual(await round(p), ['old.test', 'new.test', 'old.test'], 'and the second');
  one = true; p = at(); assert.deepEqual(await round(p, true), [null, 'new.test'], 'a browser with one sheet for one tap'); assert.deepEqual(await round(p, true), ['old.test', 'old.test'], 'has it at the second');
  one = false; has = []; assert.deepEqual(await round(passkeysOver(sheet, 'new.test', ['refused.test']), true), [null, 'new.test', 'refused.test'], 'a browser that does not know related addresses');
});

test('a passkey is asked for at our own addresses and nowhere else', async () => {
  const mine = ['new.test', 'old.test']; assert.deepEqual(['new.test', 'old.test', 'localhost', 'x.old.test', 'new.test.example', 'NEW.test', ''].map((h) => ours(h, mine)), [true, true, true, false, false, false, false]); assert.equal(ours('x', []), true, 'no build made this page');
  const p = (await phoneHere('x.old.test', mine)).passkeys; assert.equal(await p.get(PRF, true), null); await assert.rejects(p.create(of(7), PRF), /not at this address/);
});

test('Android’s answer is read, and half of the values counts as none', () => {
  const json = (results: object) => JSON.stringify({ id: 'CQ', rawId: 'CQ', response: { userHandle: 'Bw' }, clientExtensionResults: { prf: { results } } });
  assert.deepEqual(replyFrom(json({ first: 'Aw', second: 'BA' })), { id: of(9), user: of(7), prf: { first: of(3), second: of(4) } });
  assert.equal(replyFrom(json({ first: 'Aw' })).prf, undefined);
});

test('the phone’s own languages are listened for, in their order, and none is guessed from the country', () => {
  assert.deepEqual(languages(['te-IN', 'en-IN']), ['te-IN', 'en-IN']);
  assert.deepEqual(languages(['en-IN']), ['en-IN'], 'Hindi is not everybody’s in India');
  assert.deepEqual(languages(['ta-IN', 'en-IN', 'en-US', 'hi-IN', 'ml-IN']), ['ta-IN', 'en-IN', 'hi-IN']);
  assert.deepEqual(languages(['pt-BR', 'pt', 'en-US']), ['pt-BR', 'en-US']);
  assert.deepEqual(languages([]), ['en-US']);
});

test('what the person says they speak comes before the settings, and a phone that cannot say is not guessed for', async () => {
  Object.defineProperty(globalThis.navigator, 'languages', { value: ['en-IN'], configurable: true });
  const kept: unknown[] = [], b = bridge({ 'Speech.languages': () => ({ here: ['en-IN'], could: ['te-IN'], mine: kept.at(-1) ?? [] }), 'Speech.speaks': (o) => { kept.push(o.languages); return {}; } }), { speech } = androidPhone('h', b);
  assert.deepEqual((await speech.languages())!.mine, ['en-IN']);
  await speech.speaks(['te-IN', 'en-IN', 'hi-IN', 'ta-IN']);
  assert.deepEqual((await speech.languages())!.mine, ['te-IN', 'en-IN', 'hi-IN'], 'three at most');
  assert.equal(await androidPhone('h', bridge({ 'Speech.languages': () => ({}) })).speech.languages(), undefined);
  assert.equal(await androidPhone('h', bridge({})).speech.languages(), undefined);
});

test('a browser says cannot, and never yes', async () => {
  const p = webPhone('h.test');
  assert.deepEqual([...new Set(Object.values(await p.sources.leave()))], ['cannot']);
  assert.equal((await p.reminders.leave()).ring, 'cannot'); assert.equal(await p.offerTile(), 'cannot'); assert.equal(await p.tile(), 'cannot'); assert.equal(await p.save({ name: 'a', type: 'b', bytes: of(1) }), 'cannot');
  const why = await new Promise((ended) => { p.speech.listen(() => {}, ended); });
  assert.equal(why, 'none', 'no speech on the device means no speech, not speech elsewhere');
  assert.equal(await p.speech.fetch(), false);
  assert.equal('keys' in p, false, 'no keys that it could not use anyway: it has no lock that waits for a finger');
});

test('a browser may ring where it can and only after a yes that is asked for by a tap; on an iPhone nothing is asked', async (t) => {
  let asked = 0; const Notification = Object.assign(class {}, { permission: 'default', requestPermission: async () => { asked++; Notification.permission = 'granted'; return 'granted'; } });
  for (const [name, value] of Object.entries({ Notification, PushManager: class {}, localStorage: { getItem: () => null }, navigator: { userAgent: 'Chrome', platform: 'Linux', maxTouchPoints: 0, language: 'en-IN', serviceWorker: { getRegistration: async () => undefined } } })) { const was = Object.getOwnPropertyDescriptor(globalThis, name); Object.defineProperty(globalThis, name, { value, configurable: true, writable: true }); t.after(() => { if (was) Object.defineProperty(globalThis, name, was); else Reflect.deleteProperty(globalThis, name); }); }
  const { reminders } = webPhone('h.test'); assert.equal((await reminders.leave()).ring, 'ask'); assert.equal(asked, 0, 'looking asks nothing'); assert.equal(await reminders.reached!(), null);
  assert.equal((await reminders.ask()).ring, 'yes'); assert.equal(asked, 1); Notification.permission = 'denied'; assert.equal((await reminders.leave()).ring, 'no');
  Notification.permission = 'default'; (navigator as { userAgent: string }).userAgent = 'iPhone'; assert.equal((await reminders.leave()).ring, 'cannot'); assert.equal((await reminders.ask()).ring, 'cannot'); assert.equal(asked, 1);
});

/** A browser as far as rings need one: what is on the screen, and whether somebody looks at the page. */
function screen(t: { after(f: () => void): void }) {
  const on: { title: string; tag: string; close(): void }[] = [], look = { hidden: false, hasFocus: () => !look.hidden }, show = async (title: string, { tag = '' }: { tag?: string }) => { const n = { title, tag, close() { on.splice(on.indexOf(n), 1); } }; const old = on.findIndex((x) => x.tag === tag); if (old >= 0) on.splice(old, 1); on.push(n); };
  for (const [name, value] of Object.entries({ Notification: { permission: 'granted' }, PushManager: class {}, localStorage: { getItem: () => null }, location: { href: 'https://app.example/' }, document: look, navigator: { userAgent: 'Chrome', platform: 'Linux', maxTouchPoints: 0, language: 'en-IN', serviceWorker: { getRegistration: async () => ({ showNotification: show, getNotifications: async () => [...on] }) } } })) { const was = Object.getOwnPropertyDescriptor(globalThis, name); Object.defineProperty(globalThis, name, { value, configurable: true, writable: true }); t.after(() => { if (was) Object.defineProperty(globalThis, name, was); else Reflect.deleteProperty(globalThis, name); }); }
  return { show, look, seen: () => on.map((n) => n.title) };
}
test('a notice in a browser goes from the screen when its tablet is marked or its task is done, and any other stays', async (t) => {
  const s = screen(t), { reminders } = webPhone('h.test'); await s.show('Tablet, 08:00', { tag: 'dose@a' }); await s.show('A reminder, 08:00', { tag: 'call' }); await reminders.set({ entries: [], over: ['dose@a', 'elsewhere'] }); assert.deepEqual(s.seen(), ['A reminder, 08:00']);
});
test('asked by name in a group, an open page that nobody looks at says so once; what stood there before does not, and the notice goes with the answer', async (t) => {
  const s = screen(t), { news } = webPhone('h.test'), flat = (...asked: string[]) => [{ id: 'flat', title: 'Something new in Flat 402', text: '', go: '{"to":"group","id":"flat"}', space: '', token: '', after: 0, epoch: 0, key: '', who: 'me', asked }]; s.look.hidden = true;
  await news!.set(flat('gas')); assert.deepEqual(s.seen(), [], 'it stood there when the page opened'); await news!.set(flat('gas', 'milk')); assert.deepEqual(s.seen(), ['Something new in Flat 402']); await news!.set(flat()); assert.deepEqual(s.seen(), []);
  s.look.hidden = false; await news!.set(flat('bins')); assert.deepEqual(s.seen(), [], 'they are looking at it');
});

/** A stand-in for Capacitor's bridge, answering as the Kotlin side does. */
function bridge(answers: Record<string, (o: Record<string, unknown>) => unknown>): Bridge & { calls: string[]; hear(d: unknown): void } {
  const calls: string[] = []; let back: (d: unknown) => void = () => {};
  const ask = async (p: string, m: string, o: object = {}) => { calls.push(`${p}.${m}`); const f = answers[`${p}.${m}`]; if (!f) throw new Error(`no ${p}.${m}`); return f(o as Record<string, unknown>); };
  return { calls, nativePromise: ask, nativeCallback: (p, m, _o, b) => { calls.push(`${p}.${m}`); back = b; return '1'; }, addListener: () => ({ remove: async () => {} }), hear: (d) => back(d) };
}

test('a shared file arrives whole, however many parts it takes', async () => {
  await fc.assert(fc.asyncProperty(fc.uint8Array({ maxLength: 50 }), fc.integer({ min: 1, max: 9 }), async (file, size) => {
    const parts = Math.max(1, Math.ceil(file.length / size));
    const p = androidPhone('h', bridge({ 'Inbox.bytes': (o) => { const n = o.part as number; return { data: b64url(file.slice(n * size, (n + 1) * size)), more: n + 1 < parts }; } }));
    assert.deepEqual(await p.inbox.bytes('x'), new Uint8Array(file));
  }));
  assert.equal(await androidPhone('h', bridge({ 'Inbox.bytes': () => ({ more: false }) })).inbox.bytes('gone'), null);
});

test('a file goes out whole and in order, and one that breaks off is taken back and not called saved', async () => {
  const life = new Uint8Array(PART * 2 + 77).map((_, i) => (i * 31) % 251), file = { name: 'vidura.html', type: 'text/html', bytes: life };
  const place = (more: Record<string, (o: Record<string, unknown>) => unknown> = {}) => { const parts: Uint8Array[] = []; return { parts, b: bridge({ 'Save.open': () => ({ open: true }), 'Save.write': (o) => { parts.push(unb64(o.data as string)); return {}; }, 'Save.close': () => ({}), 'Save.drop': () => ({ gone: true }), ...more }) }; };
  const good = place(); assert.equal(await androidPhone('h', good.b).save(file), 'saved'); assert.deepEqual(Buffer.concat(good.parts), Buffer.from(life)); assert.deepEqual(good.b.calls, ['Save.open', 'Save.write', 'Save.write', 'Save.write', 'Save.close']);
  const shut = place({ 'Save.open': () => ({ open: false }) }); assert.equal(await androidPhone('h', shut.b).save(file), 'closed'); assert.deepEqual(shut.b.calls, ['Save.open']);
  const no = (code: string) => () => { throw Object.assign(new Error(code), { code }); };
  for (const [step, code, says] of [['Save.write', 'full', 'full'], ['Save.close', 'full', 'full'], ['Save.write', 'IOException', 'failed'], ['Save.open', 'busy', 'failed']] as const) { const { b } = place({ [step]: no(code) }); assert.equal(await androidPhone('h', b).save(file), says, `${step} ${code}`); assert.equal(b.calls.at(-1), 'Save.drop'); }
});

test('a file tells how far it is, can be stopped even when the place no longer answers, and what could not be taken away is said', async () => {
  const file = { name: 'vidura.html', type: 'text/html', bytes: new Uint8Array(PART * 3) }, plain = { 'Save.open': () => ({ open: true }), 'Save.write': () => ({}), 'Save.close': () => ({}), 'Save.drop': () => ({ gone: true }) };
  const far: number[] = []; assert.equal(await androidPhone('h', bridge(plain)).save(file, { on: (n) => { far.push(n); }, stop: new AbortController().signal }), 'saved'); assert.deepEqual(far, [0, PART, PART * 2, PART * 3]);
  const end = new AbortController(); let n = 0; const b = bridge({ ...plain, 'Save.write': () => (++n === 2 ? new Promise(() => { setTimeout(() => { end.abort(); }); }) : {}) });
  assert.equal(await androidPhone('h', b).save(file, { on: () => {}, stop: end.signal }), 'stopped'); assert.deepEqual(b.calls, ['Save.open', 'Save.write', 'Save.write', 'Save.drop']);
  const full = { ...plain, 'Save.write': () => { throw Object.assign(new Error('full'), { code: 'full' }); } }; assert.equal(await androidPhone('h', bridge({ ...full, 'Save.drop': () => ({ gone: false }) })).save(file), 'half', 'nothing is called gone that is not');
});

test('speech: words come as they are heard, the end comes once, and its reason is told', () => {
  Object.defineProperty(globalThis.navigator, 'languages', { value: ['en-IN'], configurable: true });
  const b = bridge({ 'Speech.stop': () => ({}) }), heard: string[] = [], ends: unknown[] = [];
  androidPhone('h', b).speech.listen((h) => { heard.push(h.words); }, (w) => { ends.push(w); });
  b.hear({ words: 'sir', final: false }); b.hear({ words: 'sir dard', final: true }); b.hear({ ended: 'fetch' }); b.hear({ words: 'late', final: true }); b.hear({ ended: '' });
  assert.deepEqual(heard, ['sir', 'sir dard']); assert.deepEqual(ends, ['fetch']);
});

test('an empty seed is none here, and a failure is not', async () => {
  assert.equal(await androidPhone('h', bridge({ 'Keys.load': () => ({}) })).keys!.load('vault'), null);
  await assert.rejects(androidPhone('h', bridge({ 'Keys.load': () => { throw new Error('unreadable'); } })).keys!.load('vault'));
});
test('the phone’s lock: only its own yes is a yes, only its own word means that there is none, and a closed prompt is no lost key', async () => {
  for (const [says, is] of [[{ lock: 'yes' }, 'yes'], [{ lock: 'none' }, 'none'], [{ lock: 'no' }, 'no'], [{}, 'no'], [{ lock: 'perhaps' }, 'no']] as const) assert.equal(await androidPhone('h', bridge({ 'Keys.prove': () => says })).keys!.prove(), is);
  assert.equal(await androidPhone('h', bridge({ 'Keys.prove': () => { throw new Error('none'); } })).keys!.prove(), 'no');
  for (const how of ['load', 'save'] as const) { const { keys } = androidPhone('h', bridge({ [`Keys.${how}`]: () => { throw Object.assign(new Error('x'), { code: 'cancelled' }); } })); await assert.rejects(how === 'load' ? keys!.load('sealed') : keys!.save('sealed', of(1)), /^Error: cancelled$/); }
});

/** A phone whose inbox lives in this test. */
function pretend(facts: Fact[]) {
  let tell: (n: Nudge) => void = () => {}; const set: Agenda[] = [], base = webPhone('h');
  const phone: Phone = { ...base, on: (t) => { tell = t; return () => { tell = () => {}; }; },
    inbox: { take: async () => [...facts], done: async (ids) => { for (const id of ids) { const i = facts.findIndex((f) => f.id === id); if (i >= 0) facts.splice(i, 1); } }, bytes: async () => of(5) },
    reminders: { ...base.reminders, set: async (a) => { await tick(); set.push(a); } } };
  return { phone, set, nudge: () => tell({ is: 'facts' }) };
}
const tap = (id: string): Fact => ({ id, at: 1, source: 'reminder', kind: 'answered', body: { entry: 'e', button: 'taken' } });
const settle = async () => { for (let i = 0; i < 20; i++) await tick(); };

test('a fact leaves the inbox only when it is on disk', async () => {
  const facts = [tap('a'), tap('b')], { phone, nudge } = pretend(facts), seen: string[][] = [];
  let broken = true;
  const desk: Desk = { agenda: () => () => {}, take: async (f) => { seen.push(f.map((x) => x.id)); if (broken) throw new Error('disk full'); return ['a']; } };
  join(phone, desk); await settle();
  assert.equal(facts.length, 2, 'a write that failed takes nothing away');
  broken = false; nudge(); await settle();
  assert.deepEqual(facts.map((f) => f.id), ['b'], 'only what was filed is done');
  assert.deepEqual(seen, [['a', 'b'], ['a', 'b']]);
});

test('facts that arrive during a write are not lost and not handed over at the same time', async () => {
  const facts = [tap('a')], { phone, nudge } = pretend(facts); let busy = 0, most = 0;
  join(phone, { agenda: () => () => {}, take: async (f) => { busy++; most = Math.max(most, busy); await tick(); if (f.length === 1 && f[0].id === 'a') { facts.push(tap('b')); nudge(); nudge(); } await tick(); busy--; return f.map((x) => x.id); } });
  await settle();
  assert.equal(most, 1); assert.equal(facts.length, 0);
});

test('of many agendas drawn quickly, the last one is always written, and never an older one after it', async () => {
  const { phone, set } = pretend([]); let draw: (a: Agenda) => void = () => {};
  join(phone, { take: async () => [], agenda: (d) => { draw = d; return () => {}; } });
  for (const id of ['1', '2', '3']) draw({ entries: [], over: [id] });
  await settle();
  assert.deepEqual(set.map((a) => a.over[0]), ['1', '3']);
});

test('a focus goes to the phone with the agenda and apart from the rings; its end is said, and a phone that cannot watch still rings (#191)', async () => {
  const { phone, set } = pretend([]), heard: (string | null)[] = []; let draw: (a: Agenda) => void = () => {}, broken = false;
  const desk: Desk = { take: async () => [], agenda: (d) => { draw = d; return () => {}; } }, about = { id: 'focus:1', from: 0, last: 9, apps: [], about: 'Meridian deck', left: '', why: [], own: '', back: '', running: '', locked: '', done: '' };
  join({ ...phone, focus: { leave: async () => ({ see: 'yes', over: 'yes' }), set: async (f) => { heard.push(f && f.id); if (broken) throw new Error('no'); } } }, desk);
  draw({ entries: [], over: ['1'], focus: about }); await settle(); broken = true; draw({ entries: [], over: ['2'] }); await settle(); draw({ entries: [], over: ['3'] }); await settle();
  assert.deepEqual(heard, ['focus:1', null, null]); assert.deepEqual(set.map((a) => a.over[0]), ['1', '2', '3']); assert.ok(set.every((a) => !('focus' in a)), 'what somebody works on stands in one place of the phone');
});

test('only what was switched on is read, and the phone is asked only for what was switched on just now', async () => {
  const done: string[] = [], base = webPhone('h'), steps: Fact = { id: 'steps@1', at: 1, source: 'steps', kind: 'days', body: { from: 0, to: 1, days: [] } }, given: Fact[][] = [];
  const phone: Phone = { ...base, sources: { leave: base.sources.leave, ask: async (n) => { done.push(`ask ${n}`); return base.sources.leave(); }, follow: async (n) => { done.push(`follow ${n}`); }, read: async (n) => { done.push(`read ${n}`); return { facts: n.includes('steps') ? [steps] : [], refused: [] }; } } };
  const read = reader(phone, async (f) => { given.push(f); }).list;
  await read(['calendar']); await read(['calendar']); void read(['calendar', 'steps']); await read([]);
  assert.deepEqual(done, ['follow calendar', 'read calendar', 'ask steps', 'follow calendar,steps', 'read calendar,steps', 'follow ']);
  assert.deepEqual(given, [[steps]]);
});

test('only what was read counts as had: a leave that the phone does not keep, an empty source and a no are each told as what they are', async () => {
  const base = webPhone('h'), stretch = { from: 0, to: 1 }, told: unknown[] = [];
  let leave: Record<string, string> = { calendar: 'yes', sleep: 'yes', steps: 'yes', weight: 'no', cycle: 'ask', exercise: 'yes', screen: 'cannot' }, refused: string[] = ['sleep', 'weight', 'cycle'], broken = false, asked = 0;
  const facts = [{ id: 'calendar@1', at: 1, source: 'calendar', kind: 'events', body: { ...stretch, events: [{ id: 'a', title: 'Review', calendar: 'Mine', from: 0, to: 1 }] } }, { id: 'steps@1', at: 1, source: 'steps', kind: 'days', body: { ...stretch, days: [] } }] as Fact[];
  const phone = { ...base, sources: { ...base.sources, leave: async () => leave, ask: async () => { asked++; return leave; }, read: async () => { if (broken) throw new Error('gone'); return { facts, refused }; } } } as unknown as Phone;
  const r = reader(phone, async () => {}, (s) => { told.push(s); }), all = ['calendar', 'sleep', 'steps', 'weight', 'cycle', 'exercise', 'screen'] as const;
  await r.list([...all]); assert.deepEqual(told.at(-1), { calendar: 'had', sleep: 'refused', steps: 'empty', weight: 'no', cycle: 'ask', exercise: 'failed', screen: 'cannot' }); assert.equal(asked, 0, 'what was on already asks nobody');
  leave = { ...leave, weight: 'yes' }; refused = []; facts.push({ id: 'weight@1', at: 1, source: 'weight', kind: 'readings', body: { ...stretch, readings: [{ at: 0, grams: 61_500 }] } } as Fact);
  await r.again(); assert.equal((told.at(-1) as { weight: string }).weight, 'had'); assert.equal(asked, 0);
  await r.ask(['cycle']); assert.equal(asked, 1);
  broken = true; await r.again(); assert.deepEqual([...new Set(Object.values(told.at(-1) as object))], ['failed']);
  await r.list([]); assert.deepEqual(told.at(-1), {});
});

test('mail without a leave is not "had", whatever the phone hands over, so Connect asks Google; what became of its page is told before anything is read', async () => {
  const base = webPhone('h'), done: string[] = [], told: unknown[] = []; let end = 'ended', why: string | undefined, leave = 'ask', how = 'closed';
  const phone = { ...base, sources: { ...base.sources, leave: async () => ({ mail: leave }), ask: async (n: string[]) => { done.push(`ask ${n}`); return { mail: leave, mailAsked: how }; }, follow: async () => {}, read: async (n: string[], _: unknown, asked: boolean) => { done.push(`read ${n}${asked ? ' now' : ''}`); return { facts: [{ id: 'mail:1', at: 1, source: 'mail', kind: 'read', body: { from: 1, facts: [], seen: [], opened: 0, others: 0, end, ...(why ? { why } : {}) } }], refused: [] }; } } } as unknown as Phone;
  const r = reader(phone, async () => {}, (s) => { told.push(s); }, () => {}, (x) => { done.push(x); });
  await r.list(['mail']); assert.deepEqual(told.at(-1), { mail: 'ask' }, 'an end'); assert.deepEqual(done, ['read mail'], 'mail was on already, so nobody is asked'); end = 'none'; await r.again(); assert.deepEqual(told.at(-1), { mail: 'ask' }, 'never given');
  done.length = 0; await r.ask(['mail']); assert.deepEqual(done, ['ask mail', 'closed', 'read mail now']); how = 'yes'; leave = 'yes'; end = 'all'; done.length = 0; await r.ask(['mail']); assert.deepEqual(done, ['ask mail', 'yes', 'read mail now'], 'at once, also when it was looked at a moment ago'); assert.deepEqual(told.at(-1), { mail: 'had' });
  end = 'ended'; why = 'no'; await r.again(); assert.deepEqual(told.at(-1), { mail: 'had' }, 'the leave stands, and only this mailbox is closed');
});
test("Google's hidden folder: four calls cross, a fault keeps its word, and a browser has none", async () => {
  const kept = new Map<string, string>(), b = bridge({
    'Google.ask': () => ({ is: 'yes' }), 'Google.list': () => ({ ids: [...kept.keys()] }), 'Google.read': (o) => { if (!kept.has(o.id as string)) throw Object.assign(new Error('gone'), { code: 'gone' }); return { text: kept.get(o.id as string) }; },
    'Google.write': (o) => { const id = `f${kept.size}`; kept.set(id, o.text as string); return { id }; }, 'Google.remove': (o) => { kept.delete(o.id as string); return {}; },
  }), g = androidPhone('h', b).google!;
  assert.deepEqual(await g.ask(), { is: 'yes' }); assert.deepEqual(await g.list(), []);
  const id = await g.write('{"a":1}'); assert.deepEqual(await g.list(), [id]); assert.equal(await g.read(id), '{"a":1}');
  assert.equal(await g.remove(id), undefined); await assert.rejects(g.read(id), { code: 'gone' });
  const off = androidPhone('h', bridge({ 'Google.list': () => { throw Object.assign(new Error('offline'), { code: 'offline' }); } })).google!; await assert.rejects(off.list(), { code: 'offline' }, 'and never an empty folder');
  assert.equal(webPhone('h').google, undefined);
});
