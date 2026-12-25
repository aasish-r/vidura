// By dice: whatever is said about medicines in a row, stops, pauses, other hours, beginnings and marks, the last line tells the truth about what rings next, no medicine rings twice at one hour, and nobody's tablet changes whom nobody meant (the LEAD, 8000821709 and 8000869215).
// The sentences are the phone's own, and half of the time a reader reads them by hand, with a name of its choosing. DICE=<number> throws from another beginning, and THROWS=<number> more often.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Act } from '@vidura/assistant';
import { addDays, type Day, doseName, isDose, type Rec } from '@vidura/core';
import { createEngine } from '../src/host.ts';
import { medicine, rings } from './medicines.ts';

const A = (d: Act['do'], m: Partial<Act> = {}): Act => ({ do: d, what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m }) as Act;
/** Mulberry32: the same dice for everybody. */
const dice = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const papa = (): Rec => ({ id: 'papa', role: 'person', name: 'Papa', by: 'meera', via: 'said', made: '2026-12-01T10:00' }) as Rec;
/** A shared word, two strengths, two people, and one alone. */
const SETS: [name: string, at: string][][] = [[['Metformin', '20:00']], [['Metformin', '20:00'], ['Thyronorm', '07:00']], [['Vitamin D', '09:00'], ['Vitamin B12', '20:00']], [['Thyronorm 25', '07:00'], ['Thyronorm 50', '20:00']], [['BP tablet', '20:00'], ["Papa's BP tablet", '08:00']], [['Thyroid tablet', '07:00'], ['BP tablet', '20:00']]];
type Said = [words: (n: string) => string, act?: (n: string) => Act];
const SAYS: Said[] = [
  [(n) => `Stop ${n}`, (n) => A('drop', { what: n })], [(n) => `Stop ${n} from February`, (n) => A('drop', { what: n, day: '2027-02-01' })], [(n) => `No ${n} for 5 days`, (n) => A('drop', { what: n, day: 'today' })], [(n) => `No ${n} next week`, (n) => A('drop', { what: n })],
  [(n) => `Skip ${n} today`, (n) => A('drop', { what: n, day: 'today' })], [(n) => `Skip ${n} tomorrow`, (n) => A('log', { what: n, day: 'tomorrow' })], [(n) => `Do not stop ${n}`, (n) => A('drop', { what: n })], [(n) => `Start ${n} again`], [(n) => `Resume ${n}`],
  [(n) => `Move ${n} to 9 pm`, (n) => A('move', { what: n, time: '21:00' })], [(n) => `Move ${n} to 6 am`, (n) => A('move', { what: n, time: '06:00' })], [(n) => `Move ${n} to 10 pm today`, (n) => A('move', { what: n, time: '22:00', day: 'today' })],
  [(n) => `${n} every day at 8 pm`, (n) => A('task', { what: n, time: '20:00', repeat: 'daily' })], [(n) => `${n} every day at 9 pm`, (n) => A('task', { what: n, time: '21:00', repeat: 'daily' })], [(n) => `${n} every day at 8 pm for 10 days`, (n) => A('task', { what: n, time: '20:00', repeat: 'daily', until: '10d' })],
  [(n) => `I took ${n}`, (n) => A('log', { what: n })], [(n) => `I skipped ${n}`, (n) => A('log', { what: n })], [() => 'undo'],
];
const VAGUE = ['the tablet', 'my tablet', 'the vitamin', 'Thyronorm'], CLOCK = String.raw`(\d\d:\d\d)`, DAY = String.raw`(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun) (\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)(?: (\d{4}))?`, MONTHS = 'JanFebMarAprMayJunJulAugSepOctNovDec';
/** Without a year it is the next one of that name. */
const dayOf = (m: RegExpExecArray | null, today: Day): Day | undefined => { if (!m) return undefined; const rest = `${String(MONTHS.indexOf(m[2]) / 3 + 1).padStart(2, '0')}-${m[1].padStart(2, '0')}`, year = m[3] ?? today.slice(0, 4); return `${!m[3] && `${year}-${rest}` < addDays(today, -7) ? +year + 1 : year}-${rest}` as Day; };

async function throwOnce(seed: number): Promise<void> {
  const roll = dice(seed), one = <T>(x: readonly T[]): T => x[Math.floor(roll() * x.length)], set = one(SETS), t = { now: Date.parse('2026-12-01T05:00:00+05:30') }; let acts: Act[] | undefined;
  const e = createEngine({ clock: () => (t.now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }), relay: async (job) => (acts && job === 'understand' ? { ok: true, out: { acts, unsure: 'none' } } : { ok: false, why: 'offline' }) });
  e.change(() => e.store.commit(e.ctx().w.me, [papa(), ...set.flatMap(([n, at]) => medicine(n, at, n.startsWith('Papa') ? { about: 'papa' } : {}))])); await e.run({ do: 'connect', source: 'model', on: true });
  t.now = Date.parse('2026-12-22T06:30:00+05:30'); e.tick(); acts = undefined; await e.say('Paid 300 for milk'); const past: string[] = [`dice ${seed}: ${set.map((x) => x.join(' ')).join(', ')}`];
  /** What rings, of each medicine: its days and hours from now on. */
  const all = () => { const c = e.ctx(), out = new Map<string, string[]>(); for (const h of e.store.between(c.today, addDays(c.today, 80))) if (h.act === 'do' && h.state === 'planned' && h.slot && h.when.start && isDose(e.store, h)) { const n = doseName(e.store, h); out.set(n, [...out.get(n) ?? [], h.when.start]); } return out; };
  for (let k = 0; k < 7; k++) {
    if (roll() < 0.3) { t.now += Math.floor(roll() * 14) * 3_600_000; e.tick(); }
    const say = one(SAYS), vague = roll() < 0.25, name = vague ? one(VAGUE) : one(set)[0], read = roll() < 0.5 && say[1] ? say[1](one(set)[0]) : undefined, words = say[0](name), was = all(); acts = read ? [read] : undefined;
    let turn: { id: string; state: string; line?: string; question?: { text: string; options: { key: string; label: string }[] } } = await e.say(words), log = `${new Date(t.now + 19_800_000).toISOString().slice(5, 16)} ${words}${read ? ` {${read.do} ${read.what}}` : ''}`, tapped = false;
    for (let n = 0; n < 4 && turn.question?.options.length; n++) { const o = one(turn.question.options); log += ` ? ${turn.question.text} [${o.label}]`; tapped = true; if (/another|other time|koi aur/i.test(o.label)) break; await e.run({ do: 'choose', turn: turn.id, key: o.key }); turn = await e.once('turn', { id: turn.id }); }
    const line = turn.question ? '' : turn.line ?? '', now = all(), c = e.ctx(), why = () => [...past, `${log} => ${line}`, ...[...now].map(([n, x]) => `   ${n}: ${x.slice(0, 3).join(', ')} ... ${x.at(-1)}, ${x.length}`)].join('\n'); past.push(`${log} => ${line}`);
    // 1. No medicine rings twice at one minute, in the records and on the phone.
    for (const [n, x] of now) assert.equal(new Set(x).size, x.length, `${n} stands twice at one minute\n${why()}`);
    const notices = (await rings(e)).map((x) => x.id); assert.equal(new Set(notices).size, notices.length, why());
    // 2. Nobody's medicine changed whom nobody meant: a name that only the reader wrote is none. A tap on a button is one.
    if (vague && !tapped && /tablet|vitamin|Thyronorm/.test(name) && !/^(?:undo|I )/.test(words) && set.length > 1) { const could = set.filter(([n]) => was.has(n) && (name === 'the vitamin' ? /vitamin/i.test(n) : name === 'Thyronorm' ? /thyronorm/i.test(n) : name === 'my tablet' ? !/^Papa/.test(n) : true)); if (could.length !== 1) for (const [n, x] of was) assert.deepEqual((now.get(n) ?? []).filter((y) => x.includes(y)).length, x.filter((y) => y > c.now.slice(0, 16) || now.get(n)?.includes(y)).length, `${n} was changed, and nobody said which\n${why()}`); }
    // 3. The line tells the truth. Whose it is stands in front of it.
    const of = set.map(([n]) => n).sort((a, b) => b.length - a.length).find((n) => line.startsWith(n) || line.includes(`. ${n} `)), x = of ? now.get(of) ?? [] : []; if (!of || /is not in your day|Noted|taken|left out|does not ring on|Back as it was/.test(line)) continue;
    if (/\d\d:\d\d: (?:It rings|The next|The last)/.test(line)) {   // one of its hours is named in front
      for (const m of line.matchAll(new RegExp(`${CLOCK}: ((?:(?!\\d\\d:\\d\\d: ).)*)`, 'g'))) { const last = dayOf(new RegExp(`last one is on ${DAY}`).exec(m[2]), c.today); if (last) assert.equal(x.filter((y) => y.endsWith(m[1])).at(-1)?.slice(0, 10), last, `the last one of ${m[1]} is another one than the line says\n${why()}`); } continue;
    }
    const next = x.find((y) => y > c.now.slice(0, 16)), nextIs = /The next one is (today|tomorrow|tonight|\w{3} \d+)(?: \w{3})?(?: at)? (\d\d:\d\d)/.exec(line)?.[2], taken = e.store.between(c.today, c.today).some((h) => h.act === 'do' && h.state !== 'planned' && !!h.slot && isDose(e.store, h) && doseName(e.store, h) === of), again = dayOf(new RegExp(`rings again on ${DAY}`).exec(line), c.today), last = dayOf(new RegExp(`(?:last one is on|until) ${DAY}`).exec(line), c.today), at = [...line.matchAll(new RegExp(`(?:every day(?:, until [^,]*)?(?:, from [^,]*)?,?(?: at)?|rings at|is now(?: today at)?) ${CLOCK}`, 'g'))].map((m) => m[1]).at(-1);
    if (/ is off\.(?: |$)/.test(line) && !/rings on/.test(line)) { assert.deepEqual(x, [], `it is off, and rings\n${why()}`); continue; }
    if (again && !/^.*: off (?:from|on)/.test(line)) assert.equal(next?.slice(0, 10), again, `the first ring is another one than the line says\n${why()}`);
    if (/: off (?:from|on)/.test(line) && again) { const gone = dayOf(new RegExp(`off (?:from|on) ${DAY}`).exec(line), c.today)!; assert.ok(!x.some((y) => y.slice(0, 10) >= gone && y.slice(0, 10) < again) || set.length === 0 || /, \d\d:\d\d: off/.test(line), `it rings on a day that is off\n${why()}`); assert.ok(x.some((y) => y.startsWith(again)), `it does not ring again when the line says so\n${why()}`); }
    if (last) assert.equal(x.at(-1)?.slice(0, 10), last, `the last one is another one than the line says\n${why()}`);
    if (nextIs) { assert.equal(next?.slice(11), nextIs, `the next one is at another hour than the line says\n${why()}`); continue; }
    if (at && !again && !/, from /.test(line)) { const today = `${c.today}T${at}`, want = today > c.now.slice(0, 16) && !taken ? today : `${addDays(c.today, 1)}T${at}`; assert.ok(x.includes(want), `it says ${at}, and the next one at that hour is not there (${want})\n${why()}`); }
  } e.stop();
}
test('after any row of sentences the last line is true, and no medicine rings twice at one hour', async () => {
  const from = Number(process.env.DICE ?? 1), n = Number(process.env.THROWS ?? 120), wrong: string[] = []; for (let i = 0; i < n; i++) try { await throwOnce(from + i); } catch (err) { wrong.push((err as Error).message.split('\n\n')[0]); if (wrong.length > 5) break; }
  assert.deepEqual(wrong.length, 0, wrong.join('\n\n'));
});
