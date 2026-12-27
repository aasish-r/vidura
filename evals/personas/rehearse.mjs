// Goes through everything the stage can do, by a script and not by an agent, with one persona on a phone and one at a laptop beside it. Needs `vite build` in apps/web. `node evals/personas/rehearse.mjs`
import assert from 'node:assert/strict';
import { execFile, spawn } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { asked, chosen, kept, QUESTIONS, sitDown } from './interview.mjs';
import { dayOfWeek, HEADS, later, missing, moment, nextDay, PEOPLE, READS, self, shows, SPEAKS, week } from './people.mjs';
import { draft, issueOf, pageOf, REASONS, undecided } from './table.mjs';
import { evening, WANTS } from './wants.mjs';

const here = import.meta.dirname, root = path.resolve(here, '../..');
// ---- the parts that need no browser ----
for (const [name, p] of Object.entries(PEOPLE)) {
  assert.ok(shows(moment(p.opens, p.zone), p.zone).endsWith(p.opens.slice(11)), `${name}'s clock on the wall`);
  const file = readFileSync(path.join(root, 'docs/personas', `${name}.md`), 'utf8'), me = self(file);
  assert.match(me, /^## A week with Vidura/m, `${name} has a week`); assert.ok(SPEAKS[name], `${name} speaks something`); assert.ok(week(file).filter((x) => x.at).length > 3, `${name}'s days have hours`);
  assert.ok(dayOfWeek(file, moment(p.opens, p.zone), p.zone).length, `${name} is up to something at the first open`); assert.match(me, /^## How to play/m);
  for (const not of [/Done when/, /```/, /Five tasks/]) assert.doesNotMatch(me, not, `${name} knows what the test waits for`);
  assert.doesNotMatch(/## A week with Vidura[\s\S]*?(?=\n## )/.exec(file)[0], /\b(button|say bar|menu|tab|Track page|bottom|top right|corner)\b/i, `${name}'s week says where something is`);
}
const at = moment('2027-03-13T23:00', 'America/Chicago');           // the night in which the clocks go forward
assert.match(shows(later(at, '2027-03-14 08:00', 'America/Chicago'), 'America/Chicago'), /14 March.*08:00/); assert.equal(later(at, '9h', 'America/Chicago') - at, 9 * 36e5);
assert.throws(() => later(at, '2027-03-13 22:00', 'America/Chicago')); assert.throws(() => later(at, 'tomorrow', 'America/Chicago'));
const good = HEADS.map((h) => `# ${h}\nSomething.\n`).join('\n');
assert.deepEqual(missing(good), []); assert.equal(missing(good.replace('# One thing I liked\nSomething.', '# One thing I liked\n')).length, 1); assert.equal(missing(`${good}\n8/10`).length, 1); assert.equal(missing(good.replace('Something.', 'I paid 340 at 7/1.')).length, 0);

const of = (n) => readFileSync(path.join(root, 'docs/personas', `${n}.md`), 'utf8'), after = (n, t) => nextDay(of(n), moment(t, PEOPLE[n].zone), PEOPLE[n].zone);
assert.equal(after('shanta', '2027-01-11T10:40').at, '2027-01-12 09:10'); assert.equal(after('kabir', '2027-01-13T00:20').at, '2027-01-13 13:15', 'the evening goes on after midnight, and his Wednesday is still to come'); assert.equal(after('dani', '2027-01-10T01:20').at, '2027-01-11 11:15'); assert.equal(after('rosa', '2027-01-13T03:20').at, '2027-01-13 20:40'); assert.equal(after('dani', '2027-01-12T23:59').at, '2027-01-15 23:55', 'on Wednesday they do not open it'); assert.match(after('shanta', '2027-01-11T10:40').says[0], /Eye doctor/);
// The interview: nobody is asked about money, a praise needs a moment that was, and "nothing" is an answer.
assert.doesNotMatch(JSON.stringify(QUESTIONS), /\b(price|cost|pay|paying|subscription)\b/i); assert.equal(asked(false).length, 12); assert.equal(asked(true).length, 13);
const lived = Array.from({ length: 60 }, (_, i) => ({ id: `1-${String(i + 1).padStart(2, '0')}`, day: 1, when: 'Monday 10:15', thinks: 'hm', feels: i === 30 ? 'annoyed' : 'fine', does: 'tap', words: 'x', image: 'AAAA' }));
const pics = chosen(lived); assert.equal(pics.length, 36); for (const id of ['1-01', '1-31', '1-60']) assert.ok(pics.some((m) => m.id === id), id);
assert.ok(!/price|philosophy|\.tsx?\b/i.test(JSON.stringify(sitDown(lived, [], false)))); const says = (answer, moment = 'none', more = {}) => ({ answer, english: '', moment, ...more });
const talk = kept({ worked: says('Lovely.'), in_the_way: says('Nothing.'), doubt: says('Would it ring?', '1-02'), rang: says('Nothing.'), fixed: says('Nothing.'), service: says('Nothing.'), ease: says('The long page', '1-03', { mark: 3 }), word: says('What is it?', '1-04', { word: '"Relay"' }), missing: says('I looked for what the subscription is.'), friend: says('The sum.', '1-99'), untouched: says('The bell.'), tomorrow: says('If it rings.', '1-05', { again: 'no' }) }, lived, false);
assert.deepEqual(Object.keys(talk.answers), ['in_the_way', 'doubt', 'rang', 'fixed', 'service', 'ease', 'word', 'untouched', 'tomorrow']); assert.equal(talk.left.length, 3); assert.ok(talk.answers.in_the_way.none); assert.ok(talk.answers.untouched.loose); assert.equal(talk.answers.doubt.when, 'Monday 10:15');

// The machine's side, with faults planted into it.
for (const n of Object.keys(PEOPLE)) assert.ok(WANTS[n]?.length > 3, `${n} wants something`);
const thyroid = 'I take the thyroid tablet at 6 before breakfast and the BP tablet at 9 after breakfast, please.', day = '2027-01-11', sentence = (text, id) => ({ id, act: 'said', text }), rule = (name, at) => ({ id: name, role: 'rhythm', name, rule: { freq: 'day', from: day, at } }), rings = (at) => ['12', '13'].map((d) => ({ local: `2027-01-${d} ${at}`, title: `Medicine, ${at}` })), sent = (...t) => t.map((text) => ({ day, moment: 'Monday 10:15', text, heard: [] }));
const states = (name, seen, before) => evening(name, { day, rang: [], agenda: [], records: [], ...seen }, before).wishes.map((w) => w.state), both = [rule('Thyroid tablet', '06:00'), rule('BP tablet', '09:00')];
assert.deepEqual(states('shanta', { sent: sent(thyroid), records: [sentence(thyroid, 's'), ...both], agenda: [...rings('06:00'), ...rings('09:00')] }), ['kept', 'kept']);
assert.deepEqual(states('shanta', { sent: sent(thyroid), records: [sentence(thyroid, 's')] }), ['missing', 'missing'], 'what the first trial found: kept as a sentence, and nothing rings');
assert.deepEqual(states('shanta', { sent: sent(thyroid), records: [sentence(thyroid, 's'), ...both], agenda: rings('09:00') }), ['missing', 'kept'], 'written down, and it would not ring');
assert.deepEqual(states('shanta', { sent: sent(thyroid), records: [sentence(thyroid, 's'), rule('Thyroid tablet', '18:00'), both[1]], agenda: [...rings('18:00'), ...rings('09:00')] }), ['wrong', 'kept'], 'the wrong half of the day');
const seen = { sent: sent(thyroid), records: [sentence(thyroid, 's'), ...both], agenda: [...rings('06:00'), ...rings('09:00')] }, monday = evening('shanta', { day, rang: [], ...seen });
assert.deepEqual(states('shanta', { ...seen, day: '2027-01-12' }, monday.state), [], 'nothing new is not said twice'); assert.deepEqual(states('shanta', { ...seen, day: '2027-01-12', agenda: rings('06:00') }, monday.state), ['missing'], 'it rang yesterday and does not any more');
const tea = (id) => ({ id, act: 'move', state: 'done', effects: [{ thing: 'cash', kind: 'moves', n: -2000, unit: 'inr.paisa' }] }), teas = [sentence('chai 20', 'a'), sentence('chai 20', 'b')];
assert.deepEqual(states('kabir', { sent: sent('chai 20', 'chai 20'), records: [...teas, tea('1'), tea('2')] }), ['kept']); assert.deepEqual(states('kabir', { sent: sent('chai 20', 'chai 20'), records: [...teas, tea('1')] }), ['missing'], 'both are true'); assert.deepEqual(states('kabir', { sent: sent('chai 20'), records: [teas[0], tea('1'), tea('2')] }), ['look'], 'gone off twice');
assert.deepEqual(states('kabir', { sent: sent('hello there') }), ['missing'], 'a sentence that has gone'); assert.deepEqual(states('dani', { sent: sent('dentist monday'), records: [sentence('dentist monday', 'a'), { id: 'x', act: 'do', text: 'Dentist', when: { day: '2027-01-12' } }] }), ['wrong']);

// A tap on an hour under the first sentence, and days later: does it still ring?
const tulsi = 'Remind me to water the tulsi every day.', one = { sent: sent(tulsi), records: [sentence(tulsi, 't'), rule('Water the tulsi', '18:00')], agenda: rings('18:00').map((r, i) => ({ ...r, id: `t${i}`, at: i + 1 })) }, tapped = evening('shanta', { day, rang: [], now: 0, ...one });
assert.equal(tapped.wishes[0].state, 'kept'); assert.deepEqual(states('shanta', { ...one, records: [one.records[0], rule('Water the tulsi')], agenda: [] }), ['missing'], 'no hour was chosen');
assert.deepEqual(states('shanta', { ...one, agenda: [], day: '2027-01-14' }, tapped.state), ['missing'], 'the rule stands and nothing rings any more');
assert.deepEqual(evening('shanta', { ...one, rang: [{ id: 't0', local: '2027-01-12 18:00' }], now: 2, day: '2027-01-13' }, tapped.state, tapped.due).quiet.map((q) => q.id), ['t1'], 'it was to ring and did not');

// What fell due on the evening before belongs to the next look. Before this, whoever took it out in the morning saw "nothing" for ever.
assert.deepEqual(evening('kabir', { sent: [], records: [], agenda: [], now: 20, day: '2027-01-14', rang: [{ id: 'a', at: 5, local: '2027-01-12 18:00' }, { id: 'b', at: 15, local: '2027-01-13 18:00' }] }, {}, [], 10).rang.map((r) => r.id), ['b']);

// The table: what two did not understand is clear, a wish is the owner's, and nothing goes on while somebody has to decide.
const days = [evening('shanta', { day, rang: [], agenda: [], sent: sent(thyroid), records: [sentence(thyroid, 's')] })], points = draft([{ name: 'shanta', end: '', ...talk, days }, { name: 'kabir', end: '', answers: { word: { ...says('?', '1-04', { word: 'relay' }) }, missing: { ...says('My friends.') } } }]), find = (t) => points.find((p) => t.test(p.point));
assert.deepEqual(find(/relay/i).who, ['shanta', 'kabir']); assert.equal(find(/relay/i).pile, 'CLEAR'); assert.equal(find(/My friends/).pile, "THE OWNER'S"); assert.match(find(/thyroid/).machine, /found by the machine/); assert.equal(find(/thyroid/).reason, REASONS[4]); assert.ok(undecided(points).length); assert.match(pageOf(points), /\*\*Simulated\.\*\*/);
const done = points.map((p) => ({ ...p, kind: p.kind === '?' ? 'UX' : p.kind, bad: p.bad === '?' ? 'a wish' : p.bad, pile: p.pile === '?' ? "THE OWNER'S" : p.pile, mend: 'Another word; one line back.', for: 'They asked.', against: 'One more thing.' })); assert.deepEqual(undecided(done), []);
// Shanta's second trial: she looked for a way to mark a tablet that our own page calls "not marked". That is a fault and no wish.
const mark = { name: 'shanta', end: '', marks: [{ when: 'Wednesday 09:00', feels: 'misunderstood', thinks: 'Where do I mark it taken?' }], answers: { missing: { ...says('A way to mark the tablet taken.'), when: 'Wednesday 09:00' } } };
assert.equal(draft([mark])[0].pile, 'CLEAR'); assert.equal(draft([{ ...mark, marks: [] }])[0].pile, "THE OWNER'S");
assert.equal(undecided([{ ...done[0], pile: "THE OWNER'S", against: '' }]).length, 1); assert.equal(undecided([{ ...find(/relay/i), mend: 'Another word.', who: ['kabir'] }]).length, 1, 'one person is not two'); assert.match(issueOf(done[0]).body, /Simulated/); assert.deepEqual(issueOf(done[0]).labels, ['ready']);

// ---- the stage itself ----
const open = (name, ...more) => new Promise((yes, no) => {
  const p = spawn('node', [path.join(here, 'stage.mjs'), 'open', name, ...more], { stdio: ['ignore', 'pipe', 'inherit'], env: { ...process.env, LATE: 'yes' } }); let t = '';
  p.stdout.on('data', (d) => { t += d; const m = /room of the agent:\n(\S+)/.exec(t); if (m) yes({ p, room: m[1] }); }); p.on('exit', () => no(new Error(t)));
});
const run = (cmd, a, cwd) => new Promise((yes) => { execFile(cmd, a, { cwd, encoding: 'utf8', maxBuffer: 1 << 24 }, (e, out, err) => yes({ ok: !e, text: out + err })); });
const [kabir, ingrid] = await Promise.all([open('kabir'), open('ingrid', '--laptop', '--before')]), rooms = [kabir, ingrid];
const hand = ({ room }) => async (...a) => run('./phone', a, room);
/** Looks again until it stands there, at most half a minute: this machine may be busy with something else. */
const until = async (h, r, ...what) => { for (let i = 0; i < 15 && !what.every((w) => w.test(r.text)); i++) r = await h('wait', '2'); for (const w of what) assert.match(r.text, w); return r; };
let results = [];
try {
  assert.deepEqual(readdirSync(kabir.room).sort(), ['how.md', 'me.md', 'package.json', 'phone', 'pictures'], 'nothing of ours lies in the room');
  const k = hand(kabir), i = hand(ingrid); let r = await until(k, await k('look'), /button "Continue with Google"/); assert.doesNotMatch(r.text, /https?:|\/url/, 'no address is heard');
  // Google is the one way in. A no there leaves them where they were, and a yes brings them in.
  await until(k, await k('tap', 'Continue with Google'), /Choose an account/); await until(k, await k('tap', 'Cancel'), /You said no at Google/); await until(k, await k('tap', 'Not now'), /button "Continue with Google"/); await until(k, await k('tap', 'Continue with Google'), /Choose an account/); r = await until(k, await k('tap', 'Kabir'), /button "Madam"/);
  assert.match(r.text, /Tuesday.*12 January.*23:4\d/); assert.match(r.text, /button "Madam"/); assert.doesNotMatch(r.text, /https?:|\/url/, 'no address is heard'); assert.ok(existsSync(path.join(kabir.room, /Picture: (\S+)/.exec(r.text)[1])));
  r = await k('type', 'aaj'); assert.ok(!r.ok && /no field has the cursor/.test(r.text)); r = await k('tap', 'Settings'); assert.ok(!r.ok && /There is no "Settings"/.test(r.text)); r = await k('fly'); assert.ok(!r.ok);
  r = await k('tap', 'Sir'); assert.ok(r.ok); assert.doesNotMatch(r.text, /You can type now/); assert.match((await k('tap', 'Tell Vidura, or ask')).text, /The keyboard has come up.*cursor stands in "[^"]*Tell Vidura, or ask"/); assert.ok((await k('type', 'Paid 340 at the canteen')).ok);
  r = await until(k, await k('press', 'Enter'), /₹340/, /Undo/);
  await until(k, await k('look'), /Nothing you can hear has changed/);
  // The machine's side sees the sum, and a ring that falls due while the phone is put away. The person hears nothing of it.
  await k('tap', 'Tell Vidura, or ask'); await k('type', 'Remind me to water the plants every day at 07:30'); await until(k, await k('press', 'Enter'), /Water the plants/, /Undo/);   // medicines are closed for a new vault, as online (decision 190)
  r = await k('later', '9h'); assert.match(r.text, /Wednesday.*13 January.*08:4\d/, 'their clock'); r = await until(k, r, /Wednesday 13 January/);   // and the day that the app shows
  const saw = JSON.parse((await k('records!')).text), night = evening('kabir', saw); assert.equal(saw.sent.length, 2, JSON.stringify(saw.sent)); assert.ok(saw.sent[0].heard.length, 'what it said to it'); assert.deepEqual(saw.rang.map((x) => x.local.slice(11)), ['07:30'], 'it would have rung'); assert.ok(saw.agenda.filter((x) => x.local.endsWith('07:30')).length > 1); assert.equal(saw.reads, READS); if (READS) assert.equal(night.state['340 at the canteen'], 'kept', JSON.stringify(night)); if (READS) assert.ok(!saw.sent.some((s) => !saw.records.some((x) => x.act === 'said' && x.text === s.text)), 'each sentence has its record');
  assert.ok((await k('data', 'off')).ok); await k('tap', 'Tell Vidura, or ask'); r = await k('tap', 'Tasks'); assert.ok(!r.ok, 'what lies behind the examples cannot be tapped'); await k('type', 'Paid 20 for tea'); r = await until(k, await k('press', 'Enter'), /No connection/, /₹20/);
  // Opened without a connection, as their phone would open it: from the files it holds, with the records and with the moved clock.
  r = await until(k, await k('later', '1h'), /No connection/, /Water the plants/); assert.match(r.text, /January at 09:4\d/); if (READS) assert.equal(evening('kabir', JSON.parse((await k('records!')).text)).state['20 for tea, each time he says it'], 'kept', 'said without a connection, and still there'); assert.ok((await k('data', 'on')).ok);
  readFileSync(path.join(kabir.room, /Picture: (\S+)/.exec(r.text)[1]));   // one is looked at
  // The finger is asked for, and a no is a no.
  await until(i, await i('look'), /By my name/); await i('tap', 'By my name'); await i('type', 'Ingrid'); await until(i, await i('press', 'Enter'), /Ingrid, then/); await i('tap', 'Tell Vidura, or ask'); await i('type', 'Remind me to ring the plumber tomorrow'); await until(i, await i('press', 'Enter'), /Undo/);
  await until(i, await i('tap', 'You and Vidura'), /Your devices/); r = await i('tap', 'Your devices'); if (!r.ok) { await i('scroll', 'down'); r = await i('tap', 'Your devices'); } assert.ok(r.ok, r.text);
  await until(i, r, /Lock it/); r = await i('tap', 'Lock it'); assert.ok(r.ok, r.text); await until(i, r, /asks for your finger/); assert.ok((await i('finger', 'no')).ok); assert.ok(!(await i('finger', 'yes')).ok, 'it was answered already');
  r = await i('press', 'Back'); assert.ok(r.ok);
  for (const [h, x] of [[k, kabir], [i, ingrid]]) { await h('note', 'accha hai'); assert.ok(!(await h('done')).ok, 'not without notes'); writeFileSync(path.join(x.room, 'notes.md'), `${good}\n9/10`); assert.match((await h('done')).text, /no mark/); writeFileSync(path.join(x.room, 'notes.md'), good); assert.ok((await h('done')).ok); assert.ok(!(await h('look')).ok, 'it is over'); }
} finally {
  results = await Promise.all(['kabir', 'ingrid'].map((n) => run('node', [path.join(here, 'stage.mjs'), 'close', n], root)));
  for (const r of results) console.log(r.text.trim());
}
for (const [n, r] of results.entries()) {
  assert.ok(r.ok && /the app said so/.test(r.text), r.text); assert.ok(!existsSync(rooms[n].room), 'the room is gone');
  const at_ = path.join(root, /page of results: (\S+)/.exec(r.text)[1]), page = readFileSync(at_, 'utf8'); assert.match(page.split('\n')[0], /simulated/); assert.match(page, /\*\*Simulated\.\*\*/); assert.match(page, /accha hai/); assert.doesNotMatch(page, /records!/, 'no line about the machine in the diary'); assert.match(page, n ? /pictures 0 were opened/ : /pictures 1 were opened/);
  const pictures = readdirSync(path.join(path.dirname(at_), 'pictures')); assert.ok(pictures.length > 5 && pictures.every((p) => p.includes('simulated')));
}
for (const n of ['kabir', 'ingrid']) assert.ok(!(await fetch(`http://localhost:${4310 + 20 * Object.keys(PEOPLE).indexOf(n)}/ready`).then(() => true, () => false)), 'their world is gone');
console.log(READS ? 'The stage holds.' : 'The stage holds. NOT LOOKED AT: what was filed. Three checks of it rest until the stage can read records again (READS in people.mjs).');
