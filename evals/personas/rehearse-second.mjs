// The second device, gone through by a script and not by an agent: Dani with and without the lock, Rosa at the school's computer, Thiago with an iPhone. Needs `vite build` in apps/web.
// `node evals/personas/rehearse-second.mjs`, or with `google` or `before` for one half of it.
import assert from 'node:assert/strict';
import { execFile, spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { draft } from './table.mjs';
import { happens, READS, SECOND, self } from './people.mjs';

const here = import.meta.dirname, root = path.resolve(here, '../..');
for (const n of Object.keys(SECOND)) { const file = readFileSync(path.join(root, 'docs/personas', `${n}.md`), 'utf8'), story = happens(file); assert.ok(story.length > 200, `${n} hears why`); assert.ok(!self(file).includes(story.slice(0, 60)) && !/second device/i.test(self(file)), `${n} knows it before the day`); assert.doesNotMatch(story, /passkey|fingerprint|\bkey\b|\bcode\b|\block\b|scan|button|camera|settings/i, `${n} is told how`); }
async function stage(name, play, ...more) {
  const p = spawn('node', [path.join(here, 'stage.mjs'), 'open', name, ...more], { stdio: ['ignore', 'pipe', 'inherit'] }); let t = '';
  const room = await new Promise((yes, no) => { p.stdout.on('data', (d) => { t += d; const m = /room of the agent:\n(\S+)/.exec(t); if (m) yes(m[1]); }); p.on('exit', () => no(new Error(t))); });
  const say = (...a) => new Promise((yes) => { execFile('./phone', a, { cwd: room, encoding: 'utf8' }, (e, text) => yes({ ok: !e, text })); });
  /** Does it, and looks until this stands there. */
  const go = async (want, ...a) => { let r = await say(...a), all = r.text; for (let i = 0; i < 15 && !want.test(all); i++) { r = await say('wait', '2'); all += r.text; } assert.match(all, want, `${name}: ${a.join(' ')}`); return all; };
  try {
    if (!more.includes('--before')) { await go(/button "Continue with Google"/, 'look'); await google(go, name); } else await go(/button "Madam"/, 'look'); await go(/Tell Vidura/, 'tap', 'Madam'); await go(/cursor/, 'tap', 'Tell Vidura, or ask'); await go(/type|Speak|Send/, 'type', 'Remind me to water the plants tomorrow at 09:00'); await go(more.includes('--before') ? /button "Lock it"/ : /Undo/, 'press', 'Enter');
    await play(go, say); return JSON.parse((await say('way!')).text);
  } finally { await say('close!'); }
}
const google = async (go, name, want = /Tell Vidura|button "Madam"/) => { await go(/Choose an account/, 'tap', 'Continue with Google'); await go(want, 'tap', `${name[0].toUpperCase()}${name.slice(1)}`); };
const lock = async (go) => { await go(/asks for your finger/, 'tap', 'Lock it'); await go(/Locked with your fingerprint/, 'finger', 'yes'); await go(/./, 'wait', '5'); };
/** The first device is not locked yet, so the way leads past the lock. Both show the same digits, and both are asked. */
const byCode = async (go, say) => {
  assert.ok(!(await say('camera')).ok, 'nothing to read yet'); await say('other'); let code = await say('tap', 'Use my other device'); if (!code.ok) { await say('scroll', 'down'); code = await say('tap', 'Use my other device'); } assert.ok(code.ok, code.text); if (!/img/.test(code.text)) await go(/img/, 'wait', '2');
  await say('other'); let r = await go(/Lock it|Use my|It is the same/, 'camera');
  for (let i = 0; i < 6 && !/"It is the same"/.test(r); i++) r = await go(/Lock it|Use my|It is the same|asks for your finger/, ...(/asks for your finger/.test(r) ? ['finger', 'yes'] : /"Lock it"/.test(r) ? ['tap', 'Lock it'] : /"Use my fingerprint"/.test(r) ? ['tap', 'Use my fingerprint'] : ['wait', '3']));
  await say('tap', 'It is the same'); await say('other'); await say('tap', 'It is the same'); await say('wait', '4'); await say('wait', '4');
};
/** As online: Google is the one way in, and the same account brings what they had. The page says so, and nobody looks at the records. */
const byGoogle = (name) => stage(name, async (go) => { await go(/./, 'wait', '5'); await go(/button "Continue with Google"/, 'second!'); await google(go, name, /Back\. Everything is here/); });
const ways = {
  'Dani, who took the lock': () => stage('dani', async (go, say) => { await lock(go); assert.ok(!(await say('other')).ok, 'one phone only'); const r = await go(/button "Use my fingerprint"/, 'second!'); assert.match(r, /Monday 11 January at 11:15/); await go(/asks for your finger/, 'tap', 'Use my fingerprint'); await go(/Wednesday|Monday/, 'finger', 'yes'); await say('wait', '4'); assert.ok(!(await say('camera')).ok, 'nothing of the old one'); }, '--before'),
  'Rosa, at the computer': () => stage('rosa', async (go, say) => { await go(/You hold a computer/, 'second!'); await go(/no passkey for this here/, 'tap', 'I have used Vidura before'); assert.ok(!(await say('camera')).ok, 'a computer has no camera to point'); await say('other'); await byCode(go, say); }, '--before'),
  'Thiago, with the iPhone': () => stage('thiago', async (go, say) => { await go(/Use my face or fingerprint/, 'second!'); assert.ok(!(await say('tap', 'Use my other device')).ok, 'that is offered only after the face'); await go(/asks for your finger/, 'tap', 'Use my face or fingerprint'); await go(/Use my other device/, 'finger', 'yes'); await say('other'); await byCode(go, say); }, '--before'),
  'Dani, who did not': () => stage('dani', async (go, say) => { await say('tap', 'Not now'); await go(/button "Use my fingerprint"/, 'second!'); await go(/asks for your finger|Nothing was opened/, 'tap', 'Use my fingerprint'); await say('finger', 'yes'); await say('wait', '3');
    // They begin anew and say the very same sentence again. That brings nothing back.
    await go(/button "Madam"|cursor/, 'press', 'Back'); await say('tap', 'Madam'); await go(/cursor/, 'tap', 'Tell Vidura, or ask'); await say('type', 'Remind me to water the plants tomorrow at 09:00'); await go(/Water the plants/, 'press', 'Enter'); }, '--before'),
  'Dani, with Google': () => byGoogle('dani'), 'Rosa, with Google': () => byGoogle('rosa'), 'Thiago, with Google': () => byGoogle('thiago'),
};
const half = process.argv[2], plays = ([n]) => !half || /with Google/.test(n) === (half === 'google'); const done = {}, list = Object.entries(ways), run = async (some) => { for (const [n, w] of some) { done[n] = await w(); console.log(`${n}: ${JSON.stringify({ ...done[n], face: undefined })}`); } };
// Two at a time, and the two Danis one after the other: they would have the same ports.
const wrong = (await Promise.allSettled([run([list[0], list[3], list[4]].filter(plays)), run([list[1], list[2], list[5], list[6]].filter(plays))])).find((r) => r.status === 'rejected'); if (wrong) throw wrong.reason;   // only when both have cleared their stage
if (half === 'google') { console.log('With Google the second device shows what they had.'); process.exit(0); }
for (const n of ['Dani, who took the lock', 'Rosa, at the computer', 'Thiago, with the iPhone']) { if (READS) assert.equal(done[n].end, 'everything is there', n); assert.ok(done[n].taps > 0 && done[n].words > 0 && done[n].seconds > 0 && done[n].touches > 0, n); }
if (READS) assert.equal(done['Thiago, with the iPhone'].left, true, 'he did not close the old one'); assert.equal(done['Rosa, at the computer'].left, undefined);
const lost = done['Dani, who did not']; if (READS) { assert.equal(lost.end, 'began again without the old', 'the same words are not the same record'); assert.equal(lost.there, 0); } else Object.assign(lost, { end: 'began again without the old', had: 1 });
assert.equal(lost.offered, true); assert.equal(lost.locked, false);
const [point] = draft([{ name: 'dani', end: '', way: lost }]); assert.match(point.point, /began again without the old.*offered and not taken/); assert.equal(point.pile, '?', 'somebody has to judge that'); assert.equal(draft([{ name: 'dani', end: '', way: { ...lost, offered: false } }])[0].pile, 'CLEAR', 'never offered is our fault');
console.log(READS ? 'The second device holds.' : 'The second device holds, and with Google the page shows what they had. NOT LOOKED AT: the records after the ways from before (READS in people.mjs).');
