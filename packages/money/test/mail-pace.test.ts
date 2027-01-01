// A long mailbox is read to the end: how fast Gmail is asked, what its refusals mean, and what is kept when a reading stops. Google's limit is played on a clock of its own, so ten minutes take a moment.
import assert from 'node:assert/strict';
import test from 'node:test';
import { type Asked, gmailReader, pace, readBox } from '../src/index.ts';
import type { ReadBox, Run } from '../src/gmail.ts';
import { mailLog, reasonOf, refusal } from '../src/gmail-pace.ts';
import { COUNTS, idOf, playClock, playGmail, playLimit, REFUSED, unitsOf } from './make/gmail.ts';
import { mail, ME } from './make/mails.ts';

const many = (n: number, of = 'SHOP') => Array.from({ length: n }, (_, i) => mail('hdfc', `Rs.${i + 1}.00 has been debited from account 1234 to ${of} SAMPLE on 17-12-26.`));
const MIN = 60_000, no = (status: number, reason?: string): Asked => ({ status, ...(reason ? { body: { error: { code: status, message: 'about meera@mail.example', errors: [{ reason }] } } } : {}) });
type Mails = ReturnType<typeof many>; type Limit = ReturnType<typeof playLimit>;
/** One reading by one device. An answer takes a quarter of a second. `late`: a timer that a browser slows down. */
async function reads(c: ReturnType<typeof playClock>, mails: Mails, o: { limit?: Limit; trouble?: (path: string, nth: number, at: number) => Asked | undefined; late?: (ms: number) => number; run?: Partial<Run> } & Parameters<typeof gmailReader>[0] = {}) {
  const g = playGmail({ me: ME, mails }), from = c.now(), asked: [number, string][] = []; let n = 0;
  const r = await readBox(gmailReader(o), async (p) => { asked.push([c.now(), p]); const ok = !o.limit || o.limit.lets(c.now(), p), bad = o.trouble?.(p, ++n, c.now() - from); await c.rest(250); return bad ?? (ok ? g.ask(p) : REFUSED); }, (ms) => c.rest(o.late?.(ms) ?? ms), undefined, { now: c.now, ...o.run });
  return { r: r!, took: (c.now() - from) / MIN, asked, g };
}
/** The most units that were asked in any 60 seconds. */
const most = (asked: [number, string][]) => Math.max(...asked.map(([t]) => asked.reduce((s, [x, p]) => (x >= t && x < t + MIN ? s + unitsOf(p) : s), 0)));

for (const how of COUNTS) for (const refusals of [false, true]) test(`400 mails are read to the end below Google's limit, counted by ${how}${refusals ? ', and refusals count too' : ''}`, async () => {
  const limit = playLimit(how, { refusals }), { r, took, asked } = await reads(playClock(), many(400), { limit });
  assert.deepEqual([r.end, r.facts.length, r.read, r.of, limit.refused], ['all', 400, 400, 400, 0]); assert.ok(most(asked) <= 5000, `${most(asked)} units in a minute`); assert.ok(took < 8, `${took} minutes`);
});
test('1,000 mails and more: read to the end when there is time, in under 20 minutes', async () => {
  const limit = playLimit('any 60 seconds'), { r, took } = await reads(playClock(), many(1100), { limit, most: Infinity }); assert.deepEqual([r.end, r.facts.length, limit.refused], ['all', 1100, 0]); assert.ok(took < 20, `${took}`);
});
test('a few new mails do not wait', async () => { const { r, took } = await reads(playClock(), many(5)); assert.equal(r.facts.length, 5); assert.ok(took * 60 < 5, `${took * 60} seconds`); });
for (const how of COUNTS) test(`two devices at once share the limit, counted by ${how}: each is refused, goes slower, and both come to the end`, async () => {
  const c = playClock(), limit = playLimit(how, { refusals: true }), all = await Promise.all([reads(c, many(250), { limit }), reads(c, many(250), { limit })]);
  for (const { r, took } of all) { assert.deepEqual([r.end, r.facts.length], ['all', 250]); assert.ok(took < 15, `${took}`); } assert.ok(limit.refused > 0 && limit.refused <= 10, `${limit.refused} refusals: at the old speed it is refused again and again`);
});
test('a timer that the browser slows down to once a minute does not make it slower than half, nor faster than the limit', async () => {
  const limit = playLimit('any 60 seconds'), { r, took, asked } = await reads(playClock(), many(400), { limit, late: (ms) => Math.ceil(ms / MIN) * MIN }); assert.deepEqual([r.end, r.facts.length, limit.refused], ['all', 400, 0]); assert.ok(took < 14, `${took}`); assert.ok(most(asked) <= 5000);
});
test('too fast is waited out for a minute at least, whatever word Google has for it, and is no real no', async () => {
  for (const bad of [no(403, 'rateLimitExceeded'), no(403, 'userRateLimitExceeded'), no(429), no(429, 'rateLimitExceeded'), REFUSED, { status: 403, body: { error: { status: 'RESOURCE_EXHAUSTED' } } }]) {
    let at = 0; const { r, asked } = await reads(playClock(), many(30), { trouble: (_, n, t) => { if (n === 20) { at = t; return bad; } return undefined; } }); assert.deepEqual([r.end, r.facts.length], ['all', 30], JSON.stringify(bad));
    const t0 = asked[0][0]; assert.deepEqual(asked.filter(([t]) => t > t0 + at + 250 && t < t0 + at + MIN), [], 'nothing is asked in that minute');
  }
});
test('two devices that were refused at one moment do not come back at one moment', async () => { const when = new Set<number>(); for (let i = 0; i < 5; i++) { const c = playClock(), from = c.now(), { asked } = await reads(c, many(3), { trouble: (_, n) => (n === 1 ? no(429) : undefined) }); when.add(asked[1][0] - from); } assert.ok(when.size > 1); for (const t of when) assert.ok(t >= MIN && t < 1.5 * MIN); });
test('Google goes on refusing: it stops after some minutes, says that it was the limit, and the next reading brings the rest and nothing twice', async () => {
  const mails = many(100), { r, took } = await reads(playClock(), mails, { trouble: (_, n) => (n > 80 ? REFUSED : undefined) }); assert.deepEqual([r.end, r.why], ['later', 'limit']); assert.ok(r.facts.length > 20 && r.facts.length < 100); assert.ok(took > 4 && took < 12, `${took}`);
  const next = await reads(playClock(), mails, { have: r.seen }), ids = [...r.facts, ...next.r.facts].map((f) => f.id); assert.equal(next.r.end, 'all'); assert.equal(ids.length, 100); assert.equal(new Set(ids).size, 100);
  assert.deepEqual([(await reads(playClock(), mails, { trouble: () => no(403, 'dailyLimitExceeded') })).r.why], ['limit']);
});
test('a real no ends it at once and is called by its name: the leave is gone, or Google does not allow it', async () => {
  for (const [bad, why] of [[no(401), 'leave'], [no(401, 'authError'), 'leave'], [no(403, 'domainPolicy'), 'no'], [no(403, 'insufficientPermissions'), 'no'], [no(403, 'accessNotConfigured'), 'no'], [no(403, 'somethingNew'), 'no']] as const) {
    const { r, asked } = await reads(playClock(), many(60), { trouble: (_, n) => (n >= 40 ? bad : undefined) }); assert.deepEqual([r.end, r.why], ['ended', why]); assert.ok(asked.length <= 44, `${asked.length}`); assert.ok(r.facts.length > 0, 'what was read counts');
  }
  const { r, took } = await reads(playClock(), many(60), { trouble: (_, n) => (n >= 40 ? no(403) : undefined) }); assert.deepEqual([r.end, r.why], ['ended', 'no'], 'one without a word is waited out first'); assert.ok(took > 2);
});
test('a line that breaks for two minutes is waited out; one that stays broken ends it, and that is not called the limit', async () => {
  for (const status of [0, 500, 503]) {
    const { r } = await reads(playClock(), many(100), { trouble: (_, __, t) => (t > MIN && t < 3 * MIN ? { status } : undefined) }); assert.deepEqual([r.end, r.facts.length], ['all', 100], `${status}`);
    const gone = await reads(playClock(), many(100), { trouble: (_, __, t) => (t > MIN ? { status } : undefined) }); assert.deepEqual([gone.r.end, gone.r.why], ['later', 'line']); assert.ok(gone.r.facts.length > 0 && gone.r.facts.length < 100); assert.ok(gone.took < 8, `${gone.took}`); assert.equal(gone.r.failed, undefined, 'no mail is blamed for it');
  }
});
test('one mail that never comes stops no other. It is asked for once more in the next reading, and then it is unread and not asked for again', async () => {
  for (const status of [500, 0]) for (const nth of [0, 10, 39]) {
    const mails = many(40), bad = idOf(mails[nth]), trouble = (p: string) => (p.includes(`${bad}?format=full`) ? { status } : undefined), { r } = await reads(playClock(), mails, { trouble }); assert.deepEqual([r.end, r.why, r.failed, r.facts.length], ['later', 'some', [bad], 39], `${status} ${nth}`); assert.ok(!r.seen.includes(bad));
    const two = await reads(playClock(), mails, { have: r.seen, hard: r.failed, trouble }); assert.deepEqual([two.r.end, two.r.facts.map((f) => f.is), two.r.seen], ['all', ['unread'], [bad]]); const well = await reads(playClock(), mails, { have: r.seen, hard: r.failed }); assert.deepEqual([well.r.end, well.r.facts.map((f) => f.is)], ['all', ['entry']]);
  }
  const mails = many(20), wrong = await reads(playClock(), mails, { trouble: (p) => (p.includes(`${idOf(mails[3])}?format=full`) ? { status: 400 } : undefined) }); assert.deepEqual([wrong.r.end, wrong.r.facts.filter((f) => f.is === 'unread').length, wrong.r.facts.length], ['all', 1, 20]);
});
test('a mail that is too large, and one whose shape breaks the reader, are unread, and all others are read', async () => {
  const mails = many(30), at = (i: number, p: string) => p.includes(`/${idOf(mails[i])}?format=full`), odd = { status: 200, get body(): unknown { return new Proxy({ id: idOf(mails[9]) }, { get: (t, k) => { if (k === 'payload') throw new RangeError('meera@mail.example'); return Reflect.get(t, k) as unknown; } }); } };
  const { r } = await reads(playClock(), mails, { trouble: (p) => (at(4, p) ? { status: 413 } : at(9, p) ? odd : undefined) }); assert.deepEqual([r.end, r.facts.filter((f) => f.is === 'entry').length, r.facts.filter((f) => f.is === 'unread').map((f) => f.id).sort(), r.seen.length], ['all', 28, [mails[4].id, mails[9].id].sort(), 30]);
});
test('it is handed over in pieces, each before anything more is asked: all of them together are the whole, and a page that closes loses none that was handed over', async () => {
  const mails = many(230), pieces: ReadBox[] = [], far: [number, number | undefined][] = [], run: Partial<Run> = { piece: async (x) => { pieces.push(x); return true; }, far: (n, of) => { far.push([n, of]); } };
  const { r } = await reads(playClock(), mails, { piece: 50, run }), all = [...pieces, r]; assert.ok(pieces.length >= 3); for (const p of pieces) { assert.deepEqual([p.end, p.more], ['later', true]); assert.ok(p.seen.length >= 50 && p.seen.length < 60, `${p.seen.length}`); } assert.equal(r.end, 'all');
  const ids = all.flatMap((p) => p.facts.map((f) => f.id)); assert.equal(ids.length, 230); assert.equal(new Set(ids).size, 230); assert.ok(far.every(([n], i) => !i || n >= far[i - 1][0])); assert.equal(far[0][1], undefined, 'not said before it is known'); assert.deepEqual([...new Set(far.map(([, of]) => of).filter((x) => x !== undefined))], [230]);
  const some: ReadBox[] = []; let left = 2; const gone = await reads(playClock(), mails, { piece: 50, run: { piece: async (x) => { some.push(x); return --left > 0; } } }); assert.equal(gone.r, undefined); const rest = await reads(playClock(), mails, { have: some.flatMap((p) => p.seen) }), both = [...some, rest.r].flatMap((p) => p.facts.map((f) => f.id)); assert.equal(both.length, 230); assert.equal(new Set(both).size, 230);
});
test('its time is over: it stops before a wait that would go beyond, says why, and the next one goes on', async () => {
  const mails = many(1000), c = playClock(), { r, took } = await reads(c, mails, { most: Infinity, run: { until: c.now() + 14 * MIN } }); assert.deepEqual([r.end, r.why, r.of], ['later', 'time', 1000]); assert.ok(took <= 14.1, `${took}`); assert.ok(r.facts.length > 700, `${r.facts.length}`);
  const next = await reads(playClock(), mails, { most: Infinity, have: r.seen }); assert.deepEqual([next.r.end, next.r.of, r.facts.length + next.r.facts.length], ['all', 1000 - r.seen.length, 1000]);
});
test('the stretches of a year share one pace, and a clock that is set back does not stop it', async () => {
  const c = playClock(), one = pace(), limit = playLimit('any 60 seconds'), asked: [number, string][] = []; for (let i = 0; i < 6; i++) { const x = await reads(c, many(40), { limit, pace: one }); assert.equal(x.r.end, 'all'); asked.push(...x.asked); } assert.equal(limit.refused, 0); assert.ok(most(asked) <= 5000);
  let n = 0; const back = await reads(playClock(), many(100), { run: { now: () => (++n < 40 ? 1_790_000_000_000 + n * 250 : 1_789_000_000_000) } }); assert.deepEqual([back.r.end, back.r.facts.length], ['all', 100]);
});
test('Google\'s word for a no is taken from its answer, and nothing else of it', () => {
  assert.equal(reasonOf(REFUSED.body), 'rateLimitExceeded'); assert.equal(reasonOf({ error: { details: [{ reason: 'RATE_LIMIT_EXCEEDED' }], status: 'PERMISSION_DENIED' } }), 'RATE_LIMIT_EXCEEDED'); for (const x of [null, undefined, 7, 'x', {}, { error: 'x' }, { error: { errors: 'x', details: [null, 7] } }]) assert.equal(reasonOf(x), undefined); assert.equal(reasonOf({ error: { errors: [{ reason: 'Meera owes 4,000' }] } }), 'other');
  assert.deepEqual([refusal(403, 'rateLimitExceeded'), refusal(403, 'forbidden'), refusal(403, undefined), refusal(401, undefined), refusal(429, undefined), refusal(0, undefined), refusal(503, 'backendError'), refusal(404, 'notFound')], ['fast', 'no', 'unsaid', 'no', 'fast', 'again', 'again', 'lost']);
});
test('the line for the log holds kinds, counts, statuses and Google\'s word: no address, id, subject, sum or word of a mail, whoever hands it over', async () => {
  const mails = many(100), { r } = await reads(playClock(), mails, { trouble: (_, n) => (n > 80 ? REFUSED : n % 20 === 0 ? { status: 0 } : undefined) }), line = mailLog(r)!; assert.match(line, /^Mail limit \d+\/100 0:\d+ 403\.rateLimitExceeded:\d+$/); assert.ok(!JSON.stringify(r.said).includes('meera'));
  const odd = await reads(playClock(), mails, { trouble: (_, n) => (n > 80 ? no(403, 'meera@mail.example') : undefined) }); assert.equal(mailLog(odd.r)!.replace(/\d+\/100/, 'n'), `Mail no n 403.other:${odd.r.said!['403.other']}`);
  assert.equal(mailLog({ end: 'later', why: 'Meera owes', read: 'Rs 5' as unknown as number, said: { 'meera@mail.example': 1, '403.Meera': 2, '403.other.x': 1, '0': 'x' as unknown as number, 500: 3 } }), 'Mail later 500:3'); assert.equal(mailLog({ end: 'all', read: 5, of: 5 }), undefined, 'nothing went wrong, nothing to note');
});

// A whole search that Google refuses (a phone, 1 January 2027): every reading ended after two seconds and never came to its end.
const q = (p: string) => new URLSearchParams(p.split('?')[1]).get('q') ?? '', isList = (p: string) => p.startsWith('messages?'), namesOf = (p: string) => /from:\(([^)]*)\)/.exec(q(p))?.[1].split(' OR ') ?? [];
const some = () => [...many(12), ...Array.from({ length: 3 }, (_, i) => mail('sbi.co.in', `Rs.${i + 1}.00 has been debited from account 1234 to SHOP SAMPLE on 17-12-26.`))], NOW = 1_790_000_000;
test('a search that Google refuses is asked again in smaller parts: only whose mail it refuses is left out, that is handed over, and the reading comes to its end', async () => {
  for (const status of [400, 404, 413, 302]) for (const bad of ['sbi.co.in', 'hdfcbank.net', 'ing.nl']) {
    const { r, took } = await reads(playClock(), some(), { now: NOW, trouble: (p) => (isList(p) && namesOf(p).includes(bad) ? no(status, 'badRequest') : undefined) });
    assert.deepEqual([r.end, r.why, r.failed, r.left], ['all', undefined, undefined, { [bad]: NOW - 90 * 86_400 }], `${status} ${bad}`); assert.ok(r.facts.length >= 12 || bad === 'hdfcbank.net'); assert.ok(took < 1, `${took}`); assert.ok(r.said![`${status}.badRequest`] > 4); assert.match(mailLog(r)!, new RegExp(`^Mail search \\d+/\\d+ ${status}\\.badRequest:\\d+$`));
  }
});
test('a search that finds nothing is no refusal, also when Google answers it with 204 and no body: nobody is left out, and it is asked once', async () => {
  for (const bare of [true as const, undefined]) { const g = playGmail({ me: ME, mails: some() }, bare ? { bare } : {}), r = (await readBox(gmailReader({ now: NOW, left: { 'cred.club': NOW - 5 } }), g.ask, async () => {}))!; assert.deepEqual([r.end, r.left, r.said, r.facts.length], ['all', undefined, undefined, 15]); const lists = g.asked.filter(isList); assert.equal(new Set(lists).size, lists.length); assert.ok(lists.length < 8, `${lists.length}`); assert.ok(lists.every((p) => p.includes('resultSizeEstimate'))); }
});
test('ninety days, stopped and gone on with several times, and then what is new: nobody is called refused when they have sent nothing lately, and no mail of theirs is missing', async () => {
  const day = 86_400, all = [['cred.club', 80], ['cred.club', 30], ['amazonpay.in', 60], ['hdfcbank.net', 70], ['hdfcbank.net', 2], ['cred.club', 1]] as const, mails = all.map(([d, ago], i) => ({ ...mail(d, `Rs.${i + 1}.00 has been debited from account 1234 to SHOP SAMPLE on 17-12-26.`), at: (NOW - ago * day) * 1000 })), g = playGmail({ me: ME, mails }, { now: NOW * 1000, bare: true }), have: string[] = []; let end = '', left: Record<string, number> | undefined, n = 0;
  while (end !== 'all') { assert.ok(n++ < 12); const r = gmailReader({ now: NOW, have, ...(left ? { left } : {}) }); let s = r.start(0), steps = 0; while (!('done' in s) && steps++ < 2 + n) s = r.next(await Promise.all(s.ask.map(g.ask)), 0); const got = 'done' in s ? s.done : r.stop('time'); have.push(...got.seen); end = got.end; left = got.left; }
  assert.equal(left, undefined); assert.equal(new Set(have).size, mails.length); assert.ok(n > 2, `${n} readings`);
  // A day later: nearly everybody has sent nothing since, and that is an empty answer and no refusal.
  const next = (await readBox(gmailReader({ now: NOW + day, after: NOW - day / 2, have }), g.ask, async () => {}))!; assert.deepEqual([next.end, next.left, next.seen], ['all', undefined, []]);
});
test('a search that is only too long, or whose words Google does not like, leaves nobody out, and every mail is read once', async () => {
  const mails = some();
  for (const trouble of [(p: string) => (isList(p) && namesOf(p).length > 6 ? no(400, 'badRequest') : undefined), (p: string) => (isList(p) && q(p).includes('subject') ? no(400) : undefined), (() => { let n = 0; return (p: string) => (isList(p) && n++ < 4 ? no(400, 'failedPrecondition') : undefined); })()]) {
    const { r } = await reads(playClock(), mails, { trouble }); assert.deepEqual([r.end, r.left, r.facts.length, new Set(r.facts.map((f) => f.id)).size], ['all', undefined, 15, 15]);
  }
});
test('a later page that Google refuses is begun again in halves, and no mail is read twice', async () => {
  const mails = some(), g = playGmail({ me: ME, mails }, { page: 5 }), asked: string[] = []; let n = 0;
  const r = (await readBox(gmailReader({}), async (p) => { asked.push(p); return isList(p) && p.includes('pageToken=5') && !n++ ? no(400) : g.ask(p); }, async () => {}))!; assert.deepEqual([r.end, r.left, r.facts.length], ['all', undefined, 15]); const heads = asked.filter((p) => p.includes('format=metadata')); assert.equal(new Set(heads).size, heads.length); assert.equal(heads.length, 15);
});
test('what was left out is asked for by the next reading from its own first day, and nothing of it is lost', async () => {
  const day = 86_400, mails = some().map((m, i) => ({ ...m, at: (NOW - 50 * day + i) * 1000 })), bad = (p: string) => (isList(p) && namesOf(p).includes('hdfcbank.net') ? no(400) : undefined), one = (await reads(playClock(), mails, { now: NOW, trouble: bad })).r; assert.deepEqual(Object.keys(one.left!), ['hdfcbank.net']);
  const after = NOW - day, still = await reads(playClock(), mails, { now: NOW + day, after, have: one.seen, left: one.left, trouble: bad }); assert.deepEqual([still.r.end, still.r.left], ['all', one.left], 'it keeps its first day');
  const well = await reads(playClock(), mails, { now: NOW + day, after, have: one.seen, left: one.left }); assert.deepEqual([well.r.end, well.r.left], ['all', undefined]); const ids = [...one.facts, ...well.r.facts].map((f) => f.id); assert.equal(new Set(ids).size, 15); assert.equal(ids.length, 15);
  assert.ok(well.asked.filter(([, p]) => isList(p) && namesOf(p).includes('hdfcbank.net')).every(([, p]) => q(p).includes(`after:${NOW - 90 * day}`)));
  let n = 0; const cut = await reads(playClock(), mails, { now: NOW + day, after, have: one.seen, left: one.left, trouble: (p) => (!isList(p) && ++n > 4 ? { status: 401 } : undefined) }); assert.deepEqual([cut.r.end, cut.r.left], ['ended', one.left], 'found and not read yet: it stays owed');
  const odd = await reads(playClock(), mails, { left: { 'evil.example': 5, 'sbi.co.in) OR (x': 1, constructor: 1 } }); assert.ok(odd.asked.every(([, p]) => !/evil|OR\+?%20\(x|constructor/.test(p)), 'only names on our list are asked for');
});
test('Google refuses every search: that is no end and no few mails, it takes a moment, and nothing moves on', async () => {
  const { r, took, asked } = await reads(playClock(), some(), { now: NOW, trouble: (p) => (isList(p) ? no(400, 'badRequest') : undefined) }); assert.deepEqual([r.end, r.why, r.left, r.read], ['later', 'search', undefined, 0]); assert.ok(took < 1.5, `${took}`); assert.ok(asked.length < 300, `${asked.length}`);
  const owed = { 'sbi.co.in': NOW - 5 }; assert.deepEqual((await reads(playClock(), some(), { left: owed, trouble: (p) => (isList(p) ? no(400) : undefined) })).r.left, owed);
});
test('a search on which Google stumbles again and again is left out in the same way, within the time of one reading', async () => {
  const { r, took } = await reads(playClock(), some(), { trouble: (p) => (isList(p) && namesOf(p).includes('ing.nl') ? { status: 500 } : undefined) }); assert.deepEqual([r.end, Object.keys(r.left ?? {})], ['all', ['ing.nl']]); assert.ok(took < 7, `${took}`);
});
