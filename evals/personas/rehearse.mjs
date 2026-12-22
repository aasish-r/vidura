// Goes through everything the stage can do, by a script and not by an agent, with one persona on a phone and one at a laptop beside it. Needs `vite build` in apps/web. `node evals/personas/rehearse.mjs`
import assert from 'node:assert/strict';
import { execFile, spawn } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { HEADS, later, missing, moment, PEOPLE, self, shows } from './people.mjs';

const here = import.meta.dirname, root = path.resolve(here, '../..');
// ---- the parts that need no browser ----
for (const [name, p] of Object.entries(PEOPLE)) {
  assert.ok(shows(moment(p.opens, p.zone), p.zone).endsWith(p.opens.slice(11)), `${name}'s clock on the wall`);
  const file = readFileSync(path.join(root, 'docs/personas', `${name}.md`), 'utf8'), me = self(file);
  assert.match(me, /^## A week with Vidura/m, `${name} has a week`); assert.match(me, /^## How to play/m);
  for (const not of [/Done when/, /```/, /Five tasks/]) assert.doesNotMatch(me, not, `${name} knows what the test waits for`);
  assert.doesNotMatch(/## A week with Vidura[\s\S]*?(?=\n## )/.exec(file)[0], /\b(button|say bar|menu|tab|Track page|bottom|top right|corner)\b/i, `${name}'s week says where something is`);
}
const at = moment('2027-03-13T23:00', 'America/Chicago');           // the night in which the clocks go forward
assert.match(shows(later(at, '2027-03-14 08:00', 'America/Chicago'), 'America/Chicago'), /14 March.*08:00/); assert.equal(later(at, '9h', 'America/Chicago') - at, 9 * 36e5);
assert.throws(() => later(at, '2027-03-13 22:00', 'America/Chicago')); assert.throws(() => later(at, 'tomorrow', 'America/Chicago'));
const good = HEADS.map((h) => `# ${h}\nSomething.\n`).join('\n');
assert.deepEqual(missing(good), []); assert.equal(missing(good.replace('# One thing I liked\nSomething.', '# One thing I liked\n')).length, 1); assert.equal(missing(`${good}\n8/10`).length, 1); assert.equal(missing(good.replace('Something.', 'I paid 340 at 7/1.')).length, 0);

// ---- the stage itself ----
const open = (name, ...more) => new Promise((yes, no) => {
  const p = spawn('node', [path.join(here, 'stage.mjs'), 'open', name, ...more], { stdio: ['ignore', 'pipe', 'inherit'] }); let t = '';
  p.stdout.on('data', (d) => { t += d; const m = /room of the agent:\n(\S+)/.exec(t); if (m) yes({ p, room: m[1] }); }); p.on('exit', () => no(new Error(t)));
});
const run = (cmd, a, cwd) => new Promise((yes) => { execFile(cmd, a, { cwd, encoding: 'utf8', maxBuffer: 1 << 24 }, (e, out, err) => yes({ ok: !e, text: out + err })); });
const [kabir, ingrid] = await Promise.all([open('kabir'), open('ingrid', '--laptop')]), rooms = [kabir, ingrid];
const hand = ({ room }) => async (...a) => run('./phone', a, room);
let results = [];
try {
  assert.deepEqual(readdirSync(kabir.room).sort(), ['how.md', 'me.md', 'package.json', 'phone', 'pictures'], 'nothing of ours lies in the room');
  const k = hand(kabir), i = hand(ingrid); let r = await k('look');
  assert.match(r.text, /Tuesday.*12 January.*23:4\d/); assert.match(r.text, /button "Madam"/); assert.doesNotMatch(r.text, /https?:|\/url/, 'no address is heard'); assert.ok(existsSync(path.join(kabir.room, /Picture: (\S+)/.exec(r.text)[1])));
  r = await k('type', 'aaj'); assert.ok(!r.ok && /no field has the cursor/.test(r.text)); r = await k('tap', 'Settings'); assert.ok(!r.ok && /There is no "Settings"/.test(r.text)); r = await k('fly'); assert.ok(!r.ok);
  assert.ok((await k('tap', 'Sir')).ok); assert.ok((await k('tap', 'Tell Vidura, or ask')).ok); assert.ok((await k('type', 'Paid 340 at the canteen')).ok);
  r = await k('press', 'Enter'); r = /340/.test(r.text) && /Undo/.test(r.text) ? r : await k('wait', '4'); assert.match(r.text, /₹340/); assert.match(r.text, /Undo/);
  await k('wait', '3'); assert.match((await k('look')).text, /Nothing you can hear has changed/);
  r = await k('later', '9h'); assert.match(r.text, /Wednesday.*13 January.*08:4\d/, 'their clock'); assert.match(r.text, /Wednesday 13 January/, 'and the day that the app shows');
  assert.ok((await k('data', 'off')).ok); await k('tap', 'Tell Vidura, or ask'); r = await k('tap', 'Tasks'); assert.ok(!r.ok, 'what lies behind the examples cannot be tapped'); await k('type', 'Paid 20 for tea'); r = await k('press', 'Enter'); r = /₹20/.test(r.text) ? r : await k('wait', '4'); assert.match(r.text, /No connection/); assert.match(r.text, /₹20/); assert.ok((await k('data', 'on')).ok);
  readFileSync(path.join(kabir.room, /Picture: (\S+)/.exec(r.text)[1]));   // one is looked at
  // The finger is asked for, and a no is a no.
  await i('look'); await i('tap', 'By my name'); await i('type', 'Ingrid'); await i('press', 'Enter'); await i('wait', '2'); await i('tap', 'Tell Vidura, or ask'); await i('type', 'Remind me to ring the plumber tomorrow'); await i('press', 'Enter'); await i('wait', '3');
  await i('tap', 'You and Vidura'); await i('wait', '1'); r = await i('tap', 'Your devices'); if (!r.ok) { await i('scroll', 'down'); r = await i('tap', 'Your devices'); } assert.ok(r.ok, r.text);
  r = await i('tap', 'Lock it'); if (!/asks for your finger/.test(r.text)) r = await i('wait', '3'); assert.match(r.text, /asks for your finger/); assert.ok((await i('finger', 'no')).ok); assert.ok(!(await i('finger', 'yes')).ok, 'it was answered already');
  r = await i('press', 'Back'); assert.ok(r.ok);
  for (const [h, x] of [[k, kabir], [i, ingrid]]) { await h('note', 'accha hai'); assert.ok(!(await h('done')).ok, 'not without notes'); writeFileSync(path.join(x.room, 'notes.md'), `${good}\n9/10`); assert.match((await h('done')).text, /no mark/); writeFileSync(path.join(x.room, 'notes.md'), good); assert.ok((await h('done')).ok); assert.ok(!(await h('look')).ok, 'it is over'); }
} finally {
  results = await Promise.all(['kabir', 'ingrid'].map((n) => run('node', [path.join(here, 'stage.mjs'), 'close', n], root)));
  for (const r of results) console.log(r.text.trim());
}
for (const [n, r] of results.entries()) {
  assert.ok(r.ok && /the app said so/.test(r.text), r.text); assert.ok(!existsSync(rooms[n].room), 'the room is gone');
  const at_ = path.join(root, /page of results: (\S+)/.exec(r.text)[1]), page = readFileSync(at_, 'utf8'); assert.match(page.split('\n')[0], /simulated/); assert.match(page, /\*\*Simulated\.\*\*/); assert.match(page, /accha hai/); assert.match(page, n ? /pictures 0 were opened/ : /pictures 1 were opened/);
  const pictures = readdirSync(path.join(path.dirname(at_), 'pictures')); assert.ok(pictures.length > 5 && pictures.every((p) => p.includes('simulated')));
}
for (const n of ['kabir', 'ingrid']) assert.ok(!(await fetch(`http://localhost:${4310 + 20 * Object.keys(PEOPLE).indexOf(n)}/ready`).then(() => true, () => false)), 'their world is gone');
console.log('The stage holds.');
