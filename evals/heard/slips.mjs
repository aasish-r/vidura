// A sum in words with one slip in it: one letter of one word lost, wrong, or changed with its neighbour. Dice, with a fixed seed, in five languages. V4's measure, with the lead's bars (22 December 2026).
// node evals/heard/slips.mjs [--show]
//   1. behind a reader that is right, no wrong sum is filed: 0
//   2. on the phone alone, at most 1 in 100 counts as sure and is wrong
//   3. the price: of the sentences of all sets, which hold no slip, at most 1 in 200 loses a sure sum to it. And the same sums with no slip are read
// Not how often people slip: every sum here has one.
import fs from 'node:fs';
import { amountsIn, cutsIn, meantBy } from '../../packages/assistant/src/amounts.ts';
import { understand } from '../../packages/assistant/src/turn.ts';
import { Mask } from '../../packages/assistant/src/mask.ts';
import { parseAmount } from '../../packages/assistant/src/amounts.ts';
import { phone } from '../assistant/phone.mjs';

const l = (s) => s.split(' '), show = process.argv.includes('--show');
const ES = { low: l('_ uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis diecisiete dieciocho diecinueve veinte veintiuno veintidós veintitrés veinticuatro veinticinco veintiséis veintisiete veintiocho veintinueve'), ten: l('_ _ _ treinta cuarenta cincuenta sesenta setenta ochenta noventa'), hun: l('_ ciento doscientos trescientos cuatrocientos quinientos seiscientos setecientos ochocientos novecientos') };
const es = (n) => (n >= 1000 ? `${n >= 2000 ? `${es(Math.floor(n / 1000)).replace(/uno$/, 'un')} ` : ''}mil${n % 1000 ? ` ${es(n % 1000)}` : ''}` : n === 100 ? 'cien' : n > 100 ? `${ES.hun[Math.floor(n / 100)]}${n % 100 ? ` ${es(n % 100)}` : ''}` : n < 30 ? ES.low[n] : `${ES.ten[Math.floor(n / 10)]}${n % 10 ? ` y ${ES.low[n % 10]}` : ''}`);
const PT = { low: l('_ um dois três quatro cinco seis sete oito nove dez onze doze treze quatorze quinze dezesseis dezessete dezoito dezenove'), ten: l('_ _ vinte trinta quarenta cinquenta sessenta setenta oitenta noventa'), hun: l('_ cento duzentos trezentos quatrocentos quinhentos seiscentos setecentos oitocentos novecentos') };
const pt = (n) => (n >= 1000 ? `${n >= 2000 ? `${pt(Math.floor(n / 1000))} ` : ''}mil${n % 1000 ? `${n % 1000 < 100 || n % 100 === 0 ? ' e' : ''} ${pt(n % 1000)}` : ''}` : n === 100 ? 'cem' : n > 100 ? `${PT.hun[Math.floor(n / 100)]}${n % 100 ? ` e ${pt(n % 100)}` : ''}` : n < 20 ? PT.low[n] : `${PT.ten[Math.floor(n / 10)]}${n % 10 ? ` e ${PT.low[n % 10]}` : ''}`);
const FR = l('_ un deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize dix-sept dix-huit dix-neuf'), TEN = l('_ _ vingt trente quarante cinquante soixante');
const fr = (n) => (n >= 1000 ? `${n >= 2000 ? `${fr(Math.floor(n / 1000))} ` : ''}mille${n % 1000 ? ` ${fr(n % 1000)}` : ''}` : n >= 100 ? `${n >= 200 ? `${FR[Math.floor(n / 100)]} ` : ''}cent${n >= 200 && n % 100 === 0 ? 's' : ''}${n % 100 ? ` ${fr(n % 100)}` : ''}` : n < 20 ? FR[n] : n < 70 ? `${TEN[Math.floor(n / 10)]}${n % 10 === 1 ? ' et un' : n % 10 ? `-${FR[n % 10]}` : ''}` : n < 80 ? (n === 71 ? 'soixante et onze' : `soixante-${FR[n - 60]}`) : n === 80 ? 'quatre-vingts' : `quatre-vingt-${FR[n - 80]}`);
const TE = { low: l('_ ఒకటి రెండు మూడు నాలుగు ఐదు ఆరు ఏడు ఎనిమిది తొమ్మిది పది పదకొండు పన్నెండు పదమూడు పద్నాలుగు పదిహేను పదహారు పదిహేడు పద్దెనిమిది పంతొమ్మిది'), ten: l('_ _ ఇరవై ముప్పై నలభై యాభై అరవై డెబ్బై ఎనభై తొంభై') };
const te = (n) => (n >= 1000 ? `${n >= 2000 ? `${te(Math.floor(n / 1000))} ` : ''}${n >= 2000 ? 'వేల' : 'వెయ్యి'}${n % 1000 ? ` ${te(n % 1000)}` : ''}` : n >= 100 ? `${n >= 200 ? `${TE.low[Math.floor(n / 100)]} వందల` : 'నూట'}${n % 100 ? ` ${te(n % 100)}` : ''}` : n < 20 ? TE.low[n] : `${TE.ten[Math.floor(n / 10)]}${n % 10 ? ` ${TE.low[n % 10]}` : ''}`);
const EN1 = l('_ one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'), EN10 = l('_ _ twenty thirty forty fifty sixty seventy eighty ninety');
const en = (n) => (n >= 1000 ? `${en(Math.floor(n / 1000))} thousand${n % 1000 ? (n % 1000 < 100 ? ' and ' : ' ') + en(n % 1000) : ''}` : n >= 100 ? `${EN1[Math.floor(n / 100)]} hundred${n % 100 ? ` and ${en(n % 100)}` : ''}` : n < 20 ? EN1[n] : EN10[Math.floor(n / 10)] + (n % 10 ? ` ${EN1[n % 10]}` : ''));
const only = process.argv.find((a) => a.startsWith('--only='))?.slice(7).split(',');
const LANGS = { en: [en, 'paid', 'for rent'], es: [es, 'pagué', 'por el alquiler'], pt: [pt, 'paguei', 'de aluguel'], fr: [fr, 'payé', 'pour le loyer'], te: [te, 'రిక్షా', 'ఇచ్చాను'] };
let seed = 7; const r = (n) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return Math.floor(seed / 65536) % n; };
const N = 4000, READ = 800, BAR = 0.01, PRICE = 1 / 200; let bad = false; const hold = (ok, what) => { if (!ok) { bad = true; console.log(`  OVER THE BAR: ${what}`); } };

/** What is filed of a sentence when the reader says `amount`. */
async function filed(s, amount, currency) {
  const h = phone(async () => ({ ok: true, out: { acts: [{ do: 'spend', what: 'rent', gloss: '', who: '', amount, day: '', time: '', until: '', repeat: '' }], unsure: 'none' } }), {}); h.me.currency = currency;
  const o = await understand(s, h, new Mask(h.me), []); return ('reading' in o ? o.reading.acts : []).flatMap((a) => (a.do === 'spend' && a.amount ? parseAmount(a.amount, currency)?.minor ?? [] : []));
}
for (const [k, [say, a, b]] of Object.entries(LANGS).filter(([x]) => !only || only.includes(x))) {
  const money = k === 'en' || k === 'te' ? 'INR' : 'EUR'; let n = 0, wrong = 0, offered = 0, asked = 0, clean = 0, misfiled = 0; const kinds = {};
  while (n < N) {
    const sum = 101 + r(n % 2 ? 9000 : 90_000), w = say(sum).split(' '), j = r(w.length), x = [...w[j]]; if (x.length < 3) continue;
    const p = r(x.length), t = r(3), was = w[j]; if (t === 0) x.splice(p, 1); else if (t === 1 && p) [x[p], x[p - 1]] = [x[p - 1], x[p]]; else x[p] = x[(p + 1) % x.length]; w[j] = x.join(''); if (w[j] === was) continue; n++;
    const s = `${a} ${w.join(' ')} ${b}`, sure = amountsIn(s, money).filter((q) => q.sure);
    if (sure.some((q) => q.minor !== sum * 100)) { wrong++; const c = `${was} > ${w[j]}`; kinds[c] = (kinds[c] ?? 0) + 1; } else if (!sure.length) { asked++; if (meantBy(s, money).some((m) => m.minor === sum * 100)) offered++; }
    if (n <= READ && (await filed(s, String(sum), money)).some((m) => m !== sum * 100)) { misfiled++; if (show) console.log(`  FILED WRONG ${s}`); }
    // One word by itself is never sure: "mil gaye" is no thousand.
    if (n <= READ && !/[ -]/.test(say(sum))) clean++; else if (n <= READ) { const q = amountsIn(`${a} ${say(sum)} ${b}`, money).filter((z) => z.sure); if (q.length === 1 && q[0].minor === sum * 100) clean++; else if (show) console.log(`  NOT READ ${say(sum)} ${JSON.stringify(q)}`); }
  }
  console.log(`${k}: wrong and sure on the phone alone ${wrong} of ${N} (${(wrong / N * 100).toFixed(1)}%); asked ${asked}, and the right one can be offered in ${offered}; behind a reader that is right ${misfiled} of ${READ} filed wrong; with no slip ${clean} of ${READ} read`);
  if (Object.keys(kinds).length) console.log(`    left: ${Object.entries(kinds).sort((x, y) => y[1] - x[1]).slice(0, show ? 99 : 8).map(([c, m]) => `${c} ${m}`).join(', ')}`);
  hold(misfiled === 0, 'filed wrong behind a reader that is right'); hold(wrong / N <= BAR, 'wrong and sure on the phone alone'); hold(clean === READ, 'a sum with no slip is not read');
}
const said = new Set(), walk = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { if (f.isDirectory()) { if (!/^(?:recorded|trials)$/.test(f.name)) walk(new URL(`${f.name}/`, d)); } else if (f.name.endsWith('.jsonl')) for (const line of fs.readFileSync(new URL(f.name, d), 'utf8').split('\n')) { if (!line.trim()) continue; const x = JSON.parse(line); for (const q of ['text', 'said', 's', 'q']) if (typeof x[q] === 'string' && x[q].length > 8) said.add(x[q]); } } }; walk(new URL('../', import.meta.url));
const cut = [...said].filter((s) => cutsIn(s)); console.log(`the price: ${cut.length} of ${said.size} sentences of all sets lose a sum of a hundred or more to it, at most ${Math.floor(said.size * PRICE)}`); for (const s of cut) console.log(`    ${s.slice(0, 140)}`); hold(cut.length <= said.size * PRICE, 'asked for nothing');
process.exit(bad ? 1 : 0);
