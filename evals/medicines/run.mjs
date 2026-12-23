// Medicines on the phone alone: what becomes of a sentence with a medicine and an hour when no model is asked. It calls no model and needs no key.
// node evals/medicines/run.mjs [--show]
//   filed   every dose that was said rings at its hour, and no other does
//   asked   nothing is filed, and the question itself rings at the hours that were said (`rings`; null: at any hour, as long as it rings)
//   no      a no, a stop, a skip, an errand or something that is over: no medicine rings and none is asked about
// One wrong hour, one silence or one ring after a no fails the run. There is no share that is good enough.
import { cases, check } from './check.mjs';

const show = process.argv.includes('--show'), count = { filed: [0, 0], asked: [0, 0], no: [0, 0] }; let right = 0;
for (const c of cases) { const { good, told } = await check(c); count[c.is][1]++; if (good) { count[c.is][0]++; right++; } if (!good || show) console.log(`${good ? '  ' : 'X '}${c.id} ${c.lang} ${c.text}\n     wanted ${c.is} ${c.rings?.join() ?? ''}, is ${told}`); }
console.log(`medicines on the phone alone: ${right} of ${cases.length} right; filed ${count.filed.join(' of ')}, asked ${count.asked.join(' of ')}, a no stays a no ${count.no.join(' of ')}`);
process.exit(right < cases.length ? 1 : 0);
