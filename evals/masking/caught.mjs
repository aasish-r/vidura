// Both sides of the rule about numbers (docs/decisions/042): secrets that got through, and ordinary sentences that were stopped for nothing.
// node evals/masking/caught.mjs [--show] [--set all|unseen|<name>] [--with path/to/another/mask.ts]
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
import { kept, world } from '../assistant/phone.mjs';
const args = process.argv.slice(2), opt = (n, d) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : d), show = args.includes('--show'), only = opt('set', 'all');
const { inDoubt, leaks, Mask, sealed } = await import(opt('with') ? pathToFileURL(path.resolve(opt('with'))) : '../../packages/assistant/src/mask.ts');
const { loosened } = await import('../../packages/assistant/src/loose.ts'), { act } = await import('../../packages/assistant/src/acts.ts');
/** A reader that files the whole sentence as it came: is the number left out, and asked about? */
const leftOut = (c, m) => { const { acts, loose } = loosened([act('remember', { what: c.text })], c.text, m.marks); return loose && !loose.texts.some((x) => acts[0].what.includes(x)); };
const read = (f) => { const u = new URL(f, import.meta.url); return fs.existsSync(u) ? fs.readFileSync(u, 'utf8').trim().split('\n').map((l) => JSON.parse(l)) : []; };
const known = (w) => ({ name: w.name, people: w.people.map((p, i) => ({ id: `p${i}`, name: p.name, is: p.is })), places: w.places });
const isSecret = (c) => c.expect?.local === 'seal' || c.tags?.includes('seal') || c.secret, pieces = (c) => c.secret ?? c.pii ?? [];
const plain = (s) => s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim(), holds = (t, p) => ` ${plain(t)} `.includes(` ${plain(p)} `);
let bad = 0; const all = [0, 0, 0, 0, 0, 0];
function run(name, rows) {
  if ((only !== 'all' && only !== name) || !rows.length) return;
  const through = [], stopped = [], held = [], unstopped = []; let asked = 0, secrets = 0, ordinary = 0, hidden = 0;
  for (const c of rows) {
    const k = known(c.world ?? world), stop = sealed(c.text), m = new Mask(k), t = m.hide(c.text), gate = leaks(t, k), back = m.show(t);
    if (isSecret(c)) {
      secrets++; if (!stop.length) unstopped.push(`${c.id} ${c.text}`);
      // Stopped, it stays on the phone. Else it must be gone from the text that goes out.
      const out = stop.length || gate.length ? [] : pieces(c).filter((p) => holds(t, p)); if (out.length || (!stop.length && !pieces(c).length && !leftOut(c, m))) through.push(`${c.id} ${c.text}  ->  ${t}`);
    } else {
      ordinary++; if (stop.length && inDoubt?.(c.text)) asked++; else if (stop.length) stopped.push(`${c.id} ${c.text}  [${stop.map((h) => `${h.kind}: ${h.text}`)}]`); else if (gate.length) held.push(`${c.id} ${c.text}  ->  ${t} [${gate}]`); else if (/NUMBER\d/.test(t)) { hidden++; if (args.includes('--hidden')) console.log(`  hidden ${c.id} ${t}`); }
      if (back.bad.length || back.text.length !== c.text.length) { if (args.includes('--back')) console.log(`  came back changed ${c.id} ${back.text}`); }
    }
  }
  [secrets, through.length, unstopped.length, ordinary, stopped.length + held.length, hidden].forEach((n, i) => { all[i] += n; }); bad += through.length;
  console.log(`${name}: ${through.length} of ${secrets} secrets got through (${secrets - unstopped.length} stopped, the rest hidden); ${stopped.length} of ${ordinary} ordinary sentences stopped for nothing, ${asked} asked about, ${held.length} held at the last gate, ${hidden} sent with a number hidden`);
  if (show) for (const [w, l] of [['THROUGH', through], ['hidden, not stopped', unstopped], ['stopped for nothing', stopped], ['held at the gate', held]]) for (const x of l) console.log(`  ${w}: ${x}`);
}
const cases = new URL('../assistant/cases/', import.meta.url);
run('cases', fs.readdirSync(cases).flatMap((f) => read(`../assistant/cases/${f}`))); run('fresh', read('../assistant/fresh/cases.jsonl'));
for (const s of ['used', 'used3', 'used4', 'used5', 'used6', 'used7', 'release']) run(s, kept(s, 'cases.jsonl'));
run('masking', [...read('cases.jsonl'), ...read('fresh.jsonl')].map((c) => ({ ...c, tags: undefined })).filter((c) => !sealedKind(c)));
run('unseen', [...read('secrets.jsonl'), ...read('ordinary.jsonl')]);
run('unseen-2', [...read('secrets-2.jsonl'), ...read('ordinary-2.jsonl')]);
run('unseen-3', [...read('secrets-3.jsonl'), ...read('ordinary-3.jsonl')]);
run('unseen-4', [...read('secrets-4.jsonl'), ...read('ordinary-4.jsonl')]);
for (const f of ['traps.txt', 'traps-2.txt', 'traps-3.txt']) { const u = new URL(`../assistant/${f}`, import.meta.url); if (fs.existsSync(u)) run(f.slice(0, -4), fs.readFileSync(u, 'utf8').trim().split('\n').filter((l) => l && !l.startsWith('#')).map((text, i) => ({ id: `${i + 1}`, text }))); }
/** Lines of the masking sets that hold a sealed number themselves: score.mjs looks after those. */
function sealedKind(c) { return /pan|card number|aadhaar|otp|cvv|passport|password/i.test(`${c.hard ?? ''} ${c.text}`) && c.pii.length; }
if (only === 'all') console.log(`ALL: ${all[1]} of ${all[0]} secrets got through; ${all[4]} of ${all[3]} ordinary sentences stopped or held for nothing; ${all[5]} sent with a number hidden`);
process.exit(bad ? 1 : 0);
