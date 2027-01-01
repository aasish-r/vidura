// Runs the lines of paid.txt, for .github/workflows/paid.yml. Every machine looks at all lines and at their caps together before it runs its own: PART is the number of a line that plays the personas, or `rest` for all others. `node paid.mjs parts` says which there are, and runs nothing. A line is one of the runners and its options, and names what it may spend.
import fs from 'node:fs'; import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

/** Its own, and not the one of phone.mjs: the lines are looked at before any package is there. */
const at = (f) => new URL(f, import.meta.url);

const MOST = 10;                                 // dollars for one push, all lines together
/** A line as the public log may show it. */
const bare = (l) => l.replace(/ ?--max-dollars \S*/g, '');
/** `ask.mjs`, `second.mjs` and the personas may name their cap in tokens. It counts here as what they cost at the most, so the cap of a push is the same. */
const tokens = (l) => (/^(?:ask\.mjs|second\.mjs|\.\.\/personas\/play\.mjs) /.test(l) ? /--max-tokens (\d{3,6})(?: |$)/.exec(l) : null);
const lines = fs.readFileSync(at('paid.txt'), 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')); let sum = 0;
for (const l of lines) {
  const some = tokens(l), cap = some ? [some[0], some[1] / 100_000] : /--max-dollars (\d?\.\d+|\d)(?: |$)/.exec(l);
  if (!/^(small\.mjs|spoken\.mjs|ask\.mjs|second\.mjs|warm\.mjs|\.\.\/road\/run\.mjs|\.\.\/road\/unseen\.mjs|\.\.\/personas\/play\.mjs|\.\.\/reader\/run\.mjs|\.\.\/dreaming\/run\.mjs)( --?[a-z-]+( [A-Za-z0-9.,-]+)?)*$/.test(l) || !cap) { console.error(`Not a line for this file: ${bare(l)}`); process.exit(2); }
  sum += +cap[1];
}
if (sum > MOST) { console.error('These lines together are above the cap of one push.'); process.exit(2); }
const plays = (l) => l.startsWith('../personas/play.mjs '), parts = [...(lines.some((l) => !plays(l)) || !lines.length ? ['rest'] : []), ...lines.flatMap((l, i) => (plays(l) ? [String(i + 1)] : []))];
if (process.argv[2] === 'parts') { console.log(JSON.stringify(parts)); process.exit(0); }
const part = process.env.PART; if (part && !parts.includes(part)) { console.error('There is no such part.'); process.exit(2); }
let failed = false;
for (const l of lines.filter((l, i) => !part || (part === 'rest' ? !plays(l) : part === String(i + 1)))) {
  const [file, ...args] = l.split(' '); console.log(`\n== ${bare(l)}`);
  if (spawnSync(process.execPath, [fileURLToPath(at(file)), 'live', '--yes-spend', ...args], { stdio: 'inherit' }).status) failed = true;
}
process.exit(failed ? 1 : 0);
