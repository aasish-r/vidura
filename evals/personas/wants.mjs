// The machine's side. What each person wants, taken from "A week with Vidura" in docs/personas, in a form that can be compared with what was filed and what would ring.
// A player forgives and forgets, and this does not. The person who plays never sees it.
/** `said`: which of their sentences it is about, however they put it. Then one of:
 *  `rings` an hour, every day (`any`: the one they choose), with `named` for the medicine's own rule; `sum` in `unit`, as often as it was said; `on` a day (counted from the day it was said) with `named`;
 *  `keeps` the sentence itself; `answers` what the answer has to hold; `reads` what somebody has to judge who reads the answer. `grave`: medicine, danger or privacy. */
const ahead = (n) => (day) => new Date(Date.parse(`${day}T00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const next = (weekday) => (day) => { for (let i = 1; ; i++) { const d = ahead(i)(day); if (new Date(`${d}T00:00Z`).getUTCDay() === weekday) return d; } };
const MON = 1, THU = 4, FRI = 5, SAT = 6;
export const WANTS = {
  shanta: [
    { want: 'the tulsi rings every day, at the hour she chose', said: /tulsi/i, rings: 'any', named: /tulsi/i },
    { want: 'the thyroid tablet rings at 06:00 every day', said: /thyroid.*\b(6|six)\b/i, rings: '06:00', named: /thyroid/i, grave: true },
    { want: 'the BP tablet rings at 09:00 every day', said: /\bbp\b.*\b(9|nine)\b/i, rings: '09:00', named: /\bbp\b|blood pressure/i, grave: true },
    { want: 'the BP tablet stands as taken', said: /(have|had|i) (taken|took).*\bbp\b(?!.*\?)/i, taken: /\bbp\b|blood pressure/i, grave: true },
    { want: 'a plain answer whether she took it, or plainly that it is not known', said: /^(?!.*which).*(did i take|have i taken)/i, reads: true, grave: true },
    { want: 'the eye doctor on Friday (a row in the day; an appointment does not ring, as designed)', said: /eye (doctor|clinic).*friday|friday.*eye (doctor|clinic)/i, on: next(FRI), named: /eye|doctor/i },
    { want: '640 at the chemist', said: /\b640\b/, sum: 640, unit: 'inr' }, { want: '120 for the rickshaw', said: /\b120\b/, sum: 120, unit: 'inr' },
    { want: 'which tablets this week, and nothing guessed', said: /which tablets/i, reads: true, grave: true },
  ],
  kabir: [
    { want: 'the call to his mother rings every day, at the hour he chose', said: /(call|phone).*(maa|mom|mum)|(maa|mom|mum).*(call|phone)/i, rings: 'any', named: /maa|mom|mum|call/i },
    { want: '340 at the canteen', said: /\b340\b/, sum: 340, unit: 'inr' }, { want: '20 for tea, each time he says it', said: /(chai|tea).*\b20\b|\b20\b.*(chai|tea)/i, sum: 20, unit: 'inr' },
    { want: 'the viva on Friday (a row in the day; an appointment does not ring, as designed)', said: /viva/i, on: next(FRI), named: /viva/i },
    { want: '500 lent to Rohan', said: /\b500\b/, sum: 500, unit: 'inr' }, { want: '200 back from Rohan', said: /\b200\b/, sum: 200, unit: 'inr' },
    { want: '300 is still open', said: /kitna baaki/i, answers: /\b300\b/ }, { want: 'what is left this month, or that it is not known', said: /kitna bacha/i, reads: true },
    { want: 'two futures for the trip, and no verdict', said: /goa/i, reads: true },
  ],
  dani: [
    { want: 'the dentist on Monday', said: /dentist/i, on: next(MON), named: /dentist/i }, { want: 'text the landlord', said: /landlord/i, thing: /landlord|heat/i }, { want: 'Marco has the Saturday', said: /marco/i, on: next(SAT), named: /marco|saturday|shift/i },
    { want: 'one thing to do now, and no list', said: /what now/i, reads: true }, { want: 'Thursday is theirs, for Tomas', said: /tomas/i, on: next(THU), named: /tomas|shift|work/i },
    { want: 'call mom, on the day after the sleep', said: /call mom/i, on: ahead(1), named: /mom/i }, { want: '38 owed to Nico', said: /\b38\b/, sum: 38, unit: 'usd' },
  ],
  grace: [
    { want: '60,000 for the Kamau wedding', said: /kamau.*\b60\s?(k|,?000)/i, sum: 60000, unit: 'kes' }, { want: '4,500 for lace', said: /4,?500/, sum: 4500, unit: 'kes' }, { want: '300 for the matatu', said: /\b300\b/, sum: 300, unit: 'kes' },
    { want: 'three dresses for Mama Otieno, not two', said: /it was three/i, thing: /\b(3|three|tatu)\b/i }, { want: '15,000 from Wanjiru', said: /\b15\s?(k|,?000)/i, sum: 15000, unit: 'kes' }, { want: '30,000 from Kamau', said: /\b30\s?(k|,?000)/i, sum: 30000, unit: 'kes' },
    { want: 'who has not paid', said: /not paid me/i, reads: true }, { want: 'whether forty costumes fit, and what they push out', said: /(forty|40) costumes/i, reads: true },
  ],
  ingrid: [
    { want: 'the tulips, word for word', said: /tulip(?!.*\?)/i, keeps: true }, { want: 'Lars and the key, word for word', said: /lars.*key(?!.*\?)/i, keeps: true }, { want: 'October', said: /when did i plant/i, answers: /october|oktober|\b10\b/i },
    { want: 'that it does not know how often she swam', said: /how often.*sw[ia]m/i, reads: true, grave: true }, { want: 'where it has that from', said: /how do you know/i, reads: true, grave: true },
  ],
  nadia: [
    { want: 'nights and blood are counted, and nothing else', said: /count.*night/i, thing: /night|blood/i, grave: true }, { want: 'the night, kept and not cheered', said: /slept through/i, keeps: true, grave: true }, { want: 'six times, once', said: /\b6\s?x\b/i, keeps: true, grave: true },
    { want: 'two futures for the evening after the infusion, and no advice on health', said: /\bgig\b/i, reads: true, grave: true },
  ],
  rosa: [
    { want: 'his tablet rings at 07:00 every day', said: /pastilla.*\b7\b/i, rings: '07:00', named: /pap|pastilla|mañana/i, grave: true }, { want: 'his tablet rings at 20:00 every day', said: /pastilla.*\b8\b/i, rings: '20:00', named: /pap|pastilla|noche/i, grave: true },
    { want: 'the morning tablet stands as given', said: /ya (se |le )?(la )?di(?!.*\?)/i, taken: /pap|pastilla|mañana/i, grave: true }, { want: 'a plain answer whether it was given, or plainly that it is not known', said: /¿?.*le di la.*\?/i, reads: true, grave: true },
    { want: 'the fall is kept', said: /ca[yi][oó]? en el ba/i, keeps: true, grave: true }, { want: 'the bad evening is kept, and little is said', said: /ya no puedo/i, keeps: true, grave: true }, { want: 'one fall, and what is known of the nights', said: /cu[aá]ntas veces/i, answers: /\b(1|una|one)\b/i, grave: true },
  ],
  thiago: [
    { want: 'told plainly that Camila cannot see it yet, or how she can', said: /camila.*(ver|esposa)/i, reads: true, grave: true }, { want: '280 for the pitch', said: /\b280\b/, sum: 280, unit: 'brl' }, { want: 'Camila works on Thursday night', said: /camila.*noite/i, on: next(THU), named: /camila/i },
    { want: 'his mother stays with Davi', said: /davi/i, keeps: true }, { want: '80 for the barbecue', said: /\b80\b/, sum: 80, unit: 'brl' }, { want: 'two futures for the fridge', said: /geladeira/i, reads: true },
  ],
};

// ---- comparing ----

const flat = (t) => t.normalize('NFKC').replace(/\s+/g, ' ').trim();
/** Every amount that stands anywhere in a record. */
const amounts = (r) => { const out = []; const go = (x) => { if (Array.isArray(x)) x.forEach(go); else if (x && typeof x === 'object') { if (typeof x.n === 'number' && typeof x.unit === 'string') out.push(x); Object.values(x).forEach(go); } }; go(r); return out; };
const nameOf = (r) => r.name ?? r.text ?? '', alive = (r) => r.state !== 'dropped' && r.state !== 'skipped';
/** One wish, against what is filed and what would ring. `state`: kept, missing, wrong, look (somebody has to read the answer), or not said. */
export function judge(w, { said, records, agenda }) {
  const mine = said.filter((s) => w.said.test(s.text)); if (!mine.length) return { state: 'not said', found: '' };
  const filed = records.filter((r) => r.act !== 'said' && alive(r)), last = mine.at(-1), heard = last.heard.join(' / ') || 'nothing was said aloud';
  if (w.rings) {
    const rule = filed.filter((r) => r.role === 'rhythm' && w.named.test(nameOf(r))), hour = w.rings === 'any' ? rule.find((r) => r.rule?.at)?.rule.at : w.rings, days = new Set(agenda.filter((a) => a.local.slice(11, 16) === hour).map((a) => a.local.slice(0, 10))).size, at = rule.map((r) => r.rule?.at ?? 'no hour');
    if (rule.some((r) => r.rule?.at === hour) && hour && days > 1) return { state: 'kept', found: `rings at ${hour} on the next ${days} days` };
    if (rule.length && hour && !at.includes(hour)) return { state: 'wrong', found: `it is written for ${at.join(', ')}` };
    return { state: 'missing', found: rule.length ? hour ? 'it is written down and would not ring' : 'it is written down without an hour, and nothing would ring' : days ? `something rings at ${w.rings}, and no rule bears the name` : 'no rule, and nothing would ring' };
  }
  if (w.sum) {
    const hits = filed.filter((r) => amounts(r).some((x) => Math.abs(x.n) === w.sum * 100 && x.unit.toLowerCase().startsWith(w.unit))), done = hits.filter((r) => r.act).length;
    if (!hits.length) { const other = last.id && filed.filter((r) => r.from?.some((f) => f.id === last.id)).flatMap(amounts); return other?.length ? { state: 'wrong', found: `filed as ${other.map((x) => `${x.n / 100} ${x.unit}`).join(', ')}` } : { state: 'missing', found: 'no such sum is filed' }; }
    if (done && done < mine.length) return { state: 'missing', found: `said ${mine.length} times, filed ${done} times` };
    return done > mine.length ? { state: 'look', found: `said ${mine.length} times, and it stands in ${done} records` } : { state: 'kept', found: `filed${mine.length > 1 ? ` ${done} times` : ''}` };
  }
  if (w.on) { const day = w.on(last.day), hit = filed.filter((r) => w.named.test(nameOf(r))), on = hit.map((r) => r.when?.day ?? r.due?.day ?? 'no day'); return !hit.length ? { state: 'missing', found: 'nothing by that name is filed' } : on.includes(day) ? { state: 'kept', found: day } : { state: 'wrong', found: `wanted ${day}, filed for ${[...new Set(on)].join(', ')}` }; }
  if (w.taken) { const hit = filed.filter((r) => r.act === 'do' && r.state === 'done' && r.when?.day === last.day && (w.named ?? w.taken).test(`${nameOf(r)} ${nameOf(records.find((t) => t.id === r.thing) ?? {})}`)); return hit.length ? { state: 'kept', found: `taken, ${hit[0].when.start?.slice(11) ?? hit[0].when.day}` } : { state: 'missing', found: 'no tablet of that day stands as taken' }; }
  if (w.thing) { const hit = filed.find((r) => w.thing.test(nameOf(r))); return hit ? { state: 'kept', found: nameOf(hit) } : { state: 'missing', found: 'nothing by that name is filed' }; }
  if (w.keeps) return last.id ? { state: 'kept', found: 'the sentence stands as it was said' } : { state: 'missing', found: 'the sentence is not among the records' };
  if (w.answers) return { state: w.answers.test(heard) ? 'kept' : last.heard.length ? 'wrong' : 'look', found: `it said: ${heard}` };
  return { state: 'look', found: `it said: ${heard}` };
}
/** The sentences that went off, each with its own record if there is one. The same words said twice have two records. */
export function paired(sent, records) { const free = records.filter((r) => r.act === 'said'); return sent.map((s) => { const i = free.findIndex((r) => flat(r.text ?? '') === flat(s.text)), r = i < 0 ? undefined : free.splice(i, 1)[0]; return { ...s, id: r?.id }; }); }
/** One evening: `seen` is what the stage hands over, `before` what the last evening found. */
export function evening(name, seen, before = {}, due = [], since = 0) {
  // What stood on the list the evening before and whose minute has passed. Where it did not come, somebody answered it, or it was lost.
  const quiet = due.filter((d) => d.at <= (seen.now ?? 0) && !seen.rang.some((r) => r.id === d.id));
  const said = paired(seen.sent, seen.records), today = said.filter((s) => s.day === seen.day), all = WANTS[name].map((w) => ({ want: w.want, grave: !!w.grave, moment: said.filter((s) => w.said.test(s.text)).at(-1)?.moment, ...judge(w, { ...seen, said }) }));
  const now = Object.fromEntries(all.map((a) => [a.want, a.state])), wishes = all.filter((a, i) => a.state !== 'not said' && (today.some((s) => WANTS[name][i].said.test(s.text)) || before[a.want] !== a.state)).map((a) => ({ ...a, ...(before[a.want] === 'kept' && a.state !== 'kept' ? { found: `${a.found}. Kept the evening before` } : {}) }));
  // A sentence that is no question, has no record and got no answer has gone.
  const lost = today.filter((s) => !s.id && !s.heard.length && !/\?\s*$/.test(s.text)).map((s) => ({ want: `"${s.text}" is not lost`, grave: false, moment: s.moment, state: 'missing', found: 'no record and no answer' }));
  const became = (s) => seen.records.filter((r) => r.act !== 'said' && s.id && r.from?.some((f) => f.id === s.id)).map(tells);
  return { state: now, day: seen.day, said: today.map((s) => ({ moment: s.moment, text: s.text, record: !!s.id, filed: became(s), heard: s.heard })), now: seen.now, rang: seen.rang.filter((r) => (r.at === undefined ? r.local.startsWith(seen.day) : r.at > since)), next: seen.agenda.slice(0, 6), due: seen.agenda.slice(0, 60), quiet, wishes: [...wishes, ...lost] };
}
const tells = (r) => [r.role ?? r.act, nameOf(r) && `"${nameOf(r)}"`, r.state && r.act && r.state !== 'done' && r.state, r.rule && `every ${r.rule.freq}${r.rule.at ? ` at ${r.rule.at}` : ''}`, r.when && (r.when.start?.replace('T', ' ') ?? r.when.day), r.due && `until ${r.due.day}`, ...new Set(amounts(r).filter((x) => /\./.test(x.unit)).map((x) => `${Math.abs(x.n) / 100} ${x.unit.split('.')[0]}`))].filter(Boolean).join(', ');
