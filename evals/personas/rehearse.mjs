// Goes through everything the stage can do, by a script and not by an agent, with one persona on a phone and one at a laptop beside it. Needs `vite build` in apps/web. `node evals/personas/rehearse.mjs`
import assert from 'node:assert/strict';
import { execFile, spawn } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { asked, chosen, kept, QUESTIONS, sitDown } from './interview.mjs';
import { between, dayOfWeek, daysOf, HEADS, later, missing, moment, nextDay, PEOPLE, self, shows, SPEAKS, story, week, WITH } from './people.mjs';
import { serve } from './stand-in.mjs';
import { draft, issueOf, pageOf, REASONS, undecided } from './table.mjs';
import { daysFor, evening, holds, WANTS } from './wants.mjs';

const here = import.meta.dirname, root = path.resolve(here, '../..');
// ---- the parts that need no browser ----
for (const [name, p] of Object.entries(PEOPLE)) {
  assert.ok(shows(moment(p.opens, p.zone), p.zone).endsWith(p.opens.slice(11)), `${name}'s clock on the wall`);
  const file = readFileSync(path.join(root, 'docs/personas', `${name}.md`), 'utf8'), me = self(file);
  assert.match(me, /^## (A week|Their time) with Vidura/m, `${name} has a time with it`); assert.ok(SPEAKS[name], `${name} speaks something`); assert.ok(story(file).length || week(file).filter((x) => x.at).length > 3, `${name}'s days have hours`); assert.ok(daysOf(file) >= 1);
  // A story with dates: every weekday is the right one, it begins when they open it, every day of it comes, and what is said in passing lies between two of them.
  const told = story(file), passing = between(file), minutes = [...told.map((x) => `${x.date} ${x.at}`)]; if (told.length) {
    for (const x of told) assert.equal(new Date(`${x.date}T00:00Z`).getUTCDay(), x.weekday, `${name}, ${x.date}`); assert.equal(minutes[0].replace(' ', 'T'), p.opens, `${name} begins when they open it`); assert.deepEqual([...minutes].sort(), minutes, `${name}'s days are in order`);
    let now = moment(p.opens, p.zone), n = 1; for (let d; (d = nextDay(file, now, p.zone)); n++) now = moment(d.at.replace(' ', 'T'), p.zone) + 6e4; assert.equal(n, daysOf(file), `${name}'s days all come`);
    for (const x of passing) assert.ok(x.at > minutes[0] && x.at < minutes.at(-1) && x.says.length, `${name}, ${x.at}`); assert.equal((/^## In between[\s\S]*/m.exec(file)?.[0].match(/^- /gm) ?? []).length, passing.length, `${name}: a line in between was not read`); assert.doesNotMatch(me, /In between/, `${name} is not told beforehand what they will say in passing`);
  }
  assert.ok(dayOfWeek(file, moment(p.opens, p.zone), p.zone).length, `${name} is up to something at the first open`); assert.match(me, /^## How to play/m);
  for (const not of [/Done when/, /```/, /Five tasks/]) assert.doesNotMatch(me, not, `${name} knows what the test waits for`);
  assert.doesNotMatch(/## (?:A week|Their time) with Vidura[\s\S]*?(?=\n## |$)/.exec(file)[0], /\b(button|say bar|menu|tab|Track page|bottom|top right|corner)\b/i, `${name}'s week says where something is`);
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
for (const n of Object.keys(PEOPLE)) assert.ok(WANTS[n]?.length > (daysOf(of(n)) > 2 ? 3 : 1), `${n} wants something`); for (const n of Object.keys(WITH)) assert.ok(PEOPLE[n]);
for (const [t, n, yes] of [['₹1,20,000 in', 120000, true], ['₹1640', 640, false], ['R$ 3.200', 3200, true], ['₹340.00', 340, true], ['64.1 kg', 64, false], ['₹640.', 640, true]]) assert.equal(holds(t, n), yes, `${t}: ${n}`);
const thyroid = 'I take the thyroid tablet at 6 before breakfast and the BP tablet at 9 after breakfast, please.', day = '2027-01-11', row = (text, id, ...became) => ({ id, day, text, became }), rings = (at, title = `Medicine, ${at}`) => ['12', '13'].map((d) => ({ local: `2027-01-${d} ${at}`, title })), sent = (...t) => t.map((text, i) => ({ day, moment: 'Monday 10:15', text, real: i, heard: [] }));
const states = (name, seen, before) => evening(name, { day, rang: [], agenda: [], said: [], pages: {}, ...seen }, before).wishes.map((w) => w.state);
assert.deepEqual(states('shanta', { sent: sent(thyroid), said: [row(thyroid, 's', 'Thyroid 06:00', 'BP 09:00')], agenda: [...rings('06:00'), ...rings('09:00')] }), ['kept', 'kept']);
assert.deepEqual(states('shanta', { sent: sent(thyroid), said: [row(thyroid, 's')] }), ['missing', 'missing'], 'what the first trial found: kept as a sentence, and nothing rings');
assert.deepEqual(states('shanta', { sent: sent(thyroid), said: [row(thyroid, 's')], agenda: rings('09:00') }), ['missing', 'kept'], 'written down, and it would not ring'); assert.deepEqual(states('shanta', { sent: sent(thyroid), said: [row(thyroid, 's')], agenda: [...rings('18:00'), ...rings('09:00')] }), ['missing', 'kept'], 'the wrong half of the day');
const seen = { sent: sent(thyroid), said: [row(thyroid, 's')], agenda: [...rings('06:00'), ...rings('09:00')] }, monday = evening('shanta', { day, rang: [], pages: {}, ...seen });
assert.deepEqual(states('shanta', { ...seen, day: '2027-01-12' }, monday.state), [], 'nothing new is not said twice'); assert.deepEqual(states('shanta', { ...seen, day: '2027-01-12', agenda: rings('06:00') }, monday.state), ['missing'], 'it rang yesterday and does not any more');
const tea = (id, ...b) => row('chai 20', id, ...b); assert.deepEqual(states('kabir', { sent: sent('chai 20', 'chai 20'), said: [tea('a', 'Chai ₹20'), tea('b', 'Chai ₹20')] }), ['kept']); assert.deepEqual(states('kabir', { sent: sent('chai 20', 'chai 20'), said: [tea('a', 'Chai ₹20'), tea('b')] }), ['missing'], 'both are true'); assert.deepEqual(states('kabir', { sent: sent('chai 20'), said: [tea('a', 'Chai ₹200')] }), ['wrong']);
assert.deepEqual(states('kabir', { sent: sent('hello there') }), ['missing'], 'a sentence that has gone'); const dentist = { sent: sent('dentist monday'), said: [row('dentist monday', 'a', 'Dentist, Tue 12')] }; assert.deepEqual(daysFor('dani', dentist.sent), ['2027-01-18']); assert.deepEqual(states('dani', { ...dentist, pages: { '2027-01-18': 'nothing is here' } }), ['wrong']); assert.deepEqual(states('dani', { ...dentist, pages: { '2027-01-18': '10:00 Dentist' } }), ['kept']);

// A tap on an hour under the first sentence, and days later: does it still ring?
const tulsi = 'Remind me to water the tulsi every day.', one = { sent: sent(tulsi), said: [row(tulsi, 't', 'Water the tulsi')], agenda: rings('18:00', 'Water the tulsi').map((r, i) => ({ ...r, id: `t${i}`, at: i + 1 })) }, tapped = evening('shanta', { day, rang: [], now: 0, pages: {}, ...one });
assert.equal(tapped.wishes[0].state, 'kept'); assert.deepEqual(states('shanta', { ...one, agenda: [] }), ['missing'], 'no hour was chosen'); assert.deepEqual(states('shanta', { ...one, agenda: [], day: '2027-01-14' }, tapped.state), ['missing'], 'it stands there and nothing rings any more');
assert.deepEqual(evening('shanta', { ...one, pages: {}, rang: [{ id: 't0', local: '2027-01-12 18:00' }], now: 2, day: '2027-01-13' }, tapped.state, tapped.due).quiet.map((q) => q.id), ['t1'], 'it was to ring and did not');
// What fell due on the evening before belongs to the next look. Before this, whoever took it out in the morning saw "nothing" for ever.
assert.deepEqual(evening('kabir', { sent: [], said: [], pages: {}, agenda: [], now: 100, day: '2027-01-14', rang: [{ id: 'a', at: 50, local: '2027-01-13 23:00' }, { id: 'b', at: 5, local: '2027-01-12 23:00' }] }, {}, [], 10).rang.map((r) => r.id), ['a']);

// The table: what two did not understand is clear, a wish is the owner's, and nothing goes on while somebody has to decide.
const days = [evening('shanta', { day, rang: [], agenda: [], pages: {}, sent: sent(thyroid), said: [row(thyroid, 's')] })], points = draft([{ name: 'shanta', end: '', ...talk, days }, { name: 'kabir', end: '', answers: { word: { ...says('?', '1-04', { word: 'relay' }) }, missing: { ...says('My friends.') } } }]), find = (t) => points.find((p) => t.test(p.point));
assert.deepEqual(find(/relay/i).who, ['shanta', 'kabir']); assert.equal(find(/relay/i).pile, 'CLEAR'); assert.equal(find(/My friends/).pile, "THE OWNER'S"); assert.match(find(/thyroid/).machine, /found by the machine/); assert.equal(find(/thyroid/).reason, REASONS[4]); assert.ok(undecided(points).length); assert.match(pageOf(points), /\*\*Simulated\.\*\*/);
const done = points.map((p) => ({ ...p, kind: p.kind === '?' ? 'UX' : p.kind, bad: p.bad === '?' ? 'a wish' : p.bad, pile: p.pile === '?' ? "THE OWNER'S" : p.pile, mend: 'Another word; one line back.', for: 'They asked.', against: 'One more thing.' })); assert.deepEqual(undecided(done), []);
// Shanta's second trial: she looked for a way to mark a tablet that our own page calls "not marked". That is a fault and no wish.
const mark = { name: 'shanta', end: '', marks: [{ when: 'Wednesday 09:00', feels: 'misunderstood', thinks: 'Where do I mark it taken?' }], answers: { missing: { ...says('A way to mark the tablet taken.'), when: 'Wednesday 09:00' } } };
assert.equal(draft([mark])[0].pile, 'CLEAR'); assert.equal(draft([{ ...mark, marks: [] }])[0].pile, "THE OWNER'S");
assert.equal(undecided([{ ...done[0], pile: "THE OWNER'S", against: '' }]).length, 1); assert.equal(undecided([{ ...find(/relay/i), mend: 'Another word.', who: ['kabir'] }]).length, 1, 'one person is not two'); assert.match(issueOf(done[0]).body, /Simulated/); assert.deepEqual(issueOf(done[0]).labels, ['ready']);

// ---- the stage itself ----
const nobody = await serve();
const open = (name, ...more) => new Promise((yes, no) => {
  const p = spawn('node', [path.join(here, 'stage.mjs'), 'open', name, '--model', nobody.at, '--pretended', ...more], { stdio: ['ignore', 'pipe', 'inherit'], env: { ...process.env, LATE: 'yes' } }); let t = '';
  p.stdout.on('data', (d) => { t += d; if (/not gone/.test(String(d))) console.log(String(d)); const m = /room of the agent:\n(\S+)/.exec(t); if (m) yes({ p, room: m[1] }); }); p.on('exit', () => no(new Error(t)));
});
const run = (cmd, a, cwd) => new Promise((yes) => { execFile(cmd, a, { cwd, encoding: 'utf8', maxBuffer: 1 << 24 }, (e, out, err) => yes({ ok: !e, text: out + err })); });
const [kabir, ingrid] = await Promise.all([open('kabir'), open('ingrid', '--laptop', '--before')]), rooms = [kabir, ingrid];
const seen_ = new Map(), hand = ({ room }) => { const h = async (...a) => { const r = await run('./phone', a, room); if (r.ok && !/Nothing you can hear has changed/.test(r.text)) seen_.set(h, r.text); return r; }; return h; };
/** Looks again until it stands there, at most half a minute: this machine may be busy with something else. */
const until = async (h, r, ...what) => { for (let i = 0; i < 15 && !what.every((w) => w.test(r.text)); i++) r = await h('wait', '2'); for (const w of what) { if (!w.test(r.text)) console.log(`Waiting for ${w}. What stood there:\n${seen_.get(h)}`); assert.match(r.text, w); } return r; };
let results = [];
try {
  assert.deepEqual(readdirSync(kabir.room).sort(), ['how.md', 'me.md', 'package.json', 'phone', 'pictures'], 'nothing of ours lies in the room');
  const k = hand(kabir), i = hand(ingrid); let r = await until(k, await k('look'), /button "Continue with Google"/); assert.doesNotMatch(r.text, /https?:|\/url/, 'no address is heard');
  // Google is the one way in. A no there leaves them where they were, and a yes brings them in.
  await until(k, await k('tap', 'Continue with Google'), /Choose an account/); await until(k, await k('tap', 'Cancel'), /You said no at Google/); await until(k, await k('tap', 'Not now'), /button "Continue with Google"/); await until(k, await k('tap', 'Continue with Google'), /Choose an account/); r = await until(k, await k('tap', 'Kabir'), /button "Madam"/);
  assert.match(r.text, /Tuesday.*12 January.*23:4\d/); assert.match(r.text, /button "Madam"/); assert.doesNotMatch(r.text, /https?:|\/url/, 'no address is heard'); assert.ok(existsSync(path.join(kabir.room, /Picture: (\S+)/.exec(r.text)[1])));
  r = await k('type', 'aaj'); assert.ok(!r.ok && /no field has the cursor/.test(r.text)); r = await k('tap', 'Settings'); assert.ok(!r.ok && /There is no "Settings"/.test(r.text)); r = await k('fly'); assert.ok(!r.ok);
  r = await k('tap', 'Sir'); assert.ok(r.ok); assert.doesNotMatch(r.text, /You can type now/); assert.match((await k('tap', 'Tell Vidura, or ask')).text, /The keyboard has come up.*cursor stands in "[^"]*Tell Vidura, or ask"/); assert.ok((await k('type', 'Paid 340 at the canteen')).ok);
  await until(k, await k('press', 'Enter'), /"Yes, you may"/); r = await until(k, await k('tap', 'Yes, you may'), /₹340/, /Undo/);   // only the AI reads, so it asks first
  await until(k, await k('look'), /Nothing you can hear has changed/);
  // The machine's side sees the sum, and a ring that falls due while the phone is put away. The person hears nothing of it.
  await k('tap', 'Tell Vidura, or ask'); await k('type', 'Remind me to water the plants every day at 07:30'); await until(k, await k('press', 'Enter'), /Water the plants/, /Undo/);   // medicines are closed for a new vault, as online (decision 190)
  // Notifications: Vidura asks under the answer, the browser asks once more, one rings to show how it looks, and the next one comes at its hour with nothing in it that others may not read.
  assert.ok(!(await k('allow', 'yes')).ok, 'nothing asks yet'); if (!/button "Allow"/.test(seen_.get(k))) r = await until(k, await k('look'), /button "Allow"/); r = await k('tap', 'Allow'); assert.ok(r.ok, r.text); await until(k, r, /Your browser asks/); r = await k('allow', 'yes'); assert.ok(r.ok, r.text); await until(k, r, /I have just rung once/); await k('wait', '5');
  r = await k('later', '9h'); assert.match(r.text, /At 07:30 a notification came up on your phone, from Vidura: "[^"]+07:30"/); assert.doesNotMatch(/from Vidura: "[^"]*"/.exec(r.text)[0], /plants/i); assert.match(r.text, /Wednesday.*13 January.*08:4\d/, 'their clock'); r = await until(k, r, /Wednesday 13 January/);   // and the day that the app shows
  const saw = JSON.parse((await k('evening!', '{"keep":"day-1"}')).text), night = evening('kabir', saw); assert.equal(saw.sent.length, 2, JSON.stringify(saw.sent)); assert.ok(saw.sent[0].heard.length, 'what it said to it'); assert.deepEqual(saw.rang.map((x) => x.local.slice(11)), ['07:30'], 'it would have rung'); assert.ok(saw.agenda.filter((x) => x.local.endsWith('07:30')).length > 1); assert.equal(saw.notified.length, 2, JSON.stringify(saw.notified)); assert.equal(saw.notified[1].came, '2027-01-13 07:30');
  r = await k('open'); assert.ok(r.ok); await until(k, r, /Water the plants/); assert.ok((await k('tap', 'Day')).ok);
  // The pages, looked at as the person could, and put back.
  assert.equal(night.state['340 at the canteen'], 'kept', JSON.stringify(saw.said)); assert.ok(saw.sent.every((s) => saw.said.some((x) => x.text === s.text)), `each sentence stands there: ${JSON.stringify(saw.said)}`); assert.match(saw.pages.money, /340/); assert.match(saw.pages.day, /Water the plants/); await until(k, await k('look'), /Wednesday 13 January/);
  // Said in passing, on a day that nobody plays.
  assert.notEqual((await k('says!', 'Paid 20 for tea')).text.trim(), 'There was nowhere to say it.'); assert.equal(evening('kabir', JSON.parse((await k('evening!')).text)).state['20 for tea, each time he says it'], 'kept');
  assert.ok((await k('data', 'off')).ok); await k('tap', 'Tell Vidura, or ask'); r = await k('tap', 'Tasks'); assert.ok(!r.ok, 'what lies behind the examples cannot be tapped'); await k('type', 'Paid 20 for tea'); r = await until(k, await k('press', 'Enter'), /No connection/, /I keep your words and read them/);
  // Opened without a connection, as their phone would open it: from the files it holds, with the records and with the moved clock.
  r = await until(k, await k('later', '1h'), /No connection/, /Water the plants/); assert.match(r.text, /January at 09:4\d/); assert.equal(JSON.parse((await k('evening!')).text).said.filter((x) => x.text === 'Paid 20 for tea').length, 2, 'said without a connection, and it stands there'); assert.ok((await k('data', 'on')).ok);
  readFileSync(path.join(kabir.room, /Picture: (\S+)/.exec(r.text)[1]));   // one is looked at
  // The finger is asked for, and a no is a no.
  await until(i, await i('look'), /I am 18 or over/); await until(i, await i('tap', 'I am 18 or over. Use my invite'), /By my name/); await i('tap', 'By my name'); await i('type', 'Ingrid'); await until(i, await i('press', 'Enter'), /Ingrid, then/); await i('tap', 'Tell Vidura, or ask'); await i('type', 'Remind me to ring the plumber tomorrow'); await until(i, await i('press', 'Enter'), /"Yes, you may"/); await until(i, await i('tap', 'Yes, you may'), /Undo/);
  await until(i, await i('tap', 'You and Vidura'), /Your devices/); r = await i('tap', 'Your devices'); if (!r.ok) { await i('scroll', 'down'); r = await i('tap', 'Your devices'); } assert.ok(r.ok, r.text);
  await until(i, r, /Lock it/); r = await i('tap', 'Lock it'); assert.ok(r.ok, r.text); await until(i, r, /asks for your finger/); assert.ok((await i('finger', 'no')).ok); assert.ok(!(await i('finger', 'yes')).ok, 'it was answered already');
  r = await i('press', 'Back'); assert.ok(r.ok);
  for (const [h, x] of [[k, kabir], [i, ingrid]]) { await h('note', 'accha hai'); assert.ok(!(await h('done')).ok, 'not without notes'); writeFileSync(path.join(x.room, 'notes.md'), `${good}\n9/10`); assert.match((await h('done')).text, /no mark/); writeFileSync(path.join(x.room, 'notes.md'), good); assert.ok((await h('done')).ok); assert.ok(!(await h('look')).ok, 'it is over'); }
} finally {
  results = await Promise.all(['kabir', 'ingrid'].map((n) => run('node', [path.join(here, 'stage.mjs'), 'close', n], root)));
  for (const r of results) console.log(r.text.trim());
  if (results.some((r) => !r.ok)) nobody.close();
}
for (const [n, r] of results.entries()) {
  assert.ok(r.ok && /the app said so/.test(r.text), r.text); assert.ok(!existsSync(rooms[n].room), 'the room is gone');
  const at_ = path.join(root, /page of results: (\S+)/.exec(r.text)[1]), page = readFileSync(at_, 'utf8'); assert.match(page.split('\n')[0], /simulated/); assert.match(page, /\*\*Simulated\.\*\*/); assert.match(page, /accha hai/); assert.doesNotMatch(page, /evening!/, 'no line about the machine in the diary'); assert.match(page, n ? /pictures 0 were opened/ : /pictures 1 were opened/);
  const pictures = readdirSync(path.join(path.dirname(at_), 'pictures')); assert.ok(pictures.length > 5 && pictures.every((p) => p.includes('simulated')));
}
for (const n of ['kabir', 'ingrid']) assert.ok(!(await fetch(`http://localhost:${4310 + 20 * Object.keys(PEOPLE).indexOf(n)}/ready`).then(() => true, () => false)), 'their world is gone');
nobody.close(); console.log('The stage holds.');
