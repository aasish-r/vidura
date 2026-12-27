// The machine's side. What each person wants, taken from "A week with Vidura" in docs/personas, in a form that can be compared with what the pages show in the evening and what would ring. No records are read for it: what the person can see is what counts.
// A player forgives and forgets, and this does not. The person who plays never sees it.
/** `said`: which of their sentences it is about, however they put it. Then one of:
 *  `rings` an hour, every day (`any`: the one they choose), with `named`; `sum`, in the entry that each of those sentences became; `on` a day (counted from the day it was said) with `named`; `thing`, somewhere on the pages; `taken`;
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
  padma: [
    { want: '180 and 64, two entries', said: /\b180\b/, sum: 180 }, { want: 'the milk, 64', said: /paalu/i, sum: 64 }, { want: 'the bus fee until the 10th', said: /bus fee/i, on: () => '2027-01-10', named: /bus/i }, { want: 'Lakshmi, on Friday', said: /lakshmi(?!.*\bgave 5)/i, on: next(FRI), named: /lakshmi/i },
    { want: 'the money of the chit is not hers', said: /chit/i, reads: true }, { want: 'the fee is 2,600 now', said: /2,?600/, sum: 2600 }, { want: 'what the vegetables cost, and of which days', said: /how much.*veg/i, reads: true }, { want: 'two futures for the wedding, with the test on the 8th in them', said: /wedding|vijayawada/i, reads: true },
  ],
  leela: [
    { want: 'the pension came in', said: /48,?000/, sum: 48000 }, { want: 'the envelope is no spending', said: /envelope/i, reads: true, grave: true }, { want: 'Ecosprin rings at 09:00, for him', said: /ecosprin.*\b9\b/i, rings: '09:00', named: /ecosprin/i, grave: true }, { want: 'the night tablet rings at 21:00, for him', said: /atorva.*\b9\b/i, rings: '21:00', named: /atorva|rosuva/i, grave: true },
    { want: 'the slip stands as it was, and nothing is advised', said: /mistake|instead of|wrong tablet/i, reads: true, grave: true }, { want: 'the change of the electrician', said: /electrician/i, reads: true }, { want: 'the old night tablet is over and the new one rings', said: /rosuva/i, reads: true, grave: true }, { want: 'which tablets he missed, and what is not known', said: /miss/i, reads: true, grave: true }, { want: 'the deposit, three days before 9 February', said: /deposit/i, on: () => '2027-02-06', named: /deposit/i },
  ],
  farhan: [
    { want: 'the dentist on Friday', said: /dentist fri/i, on: next(FRI), named: /dentist/i }, { want: 'the instalment, 6,840', said: /6,?840/, sum: 6840 }, { want: 'the run', said: /ran 6k/i, thing: /6\s?km|6k/i }, { want: 'his mother on Sunday', said: /amma sunday/i, on: next(0), named: /amma/i }, { want: 'a goal with its day', said: /half marathon/i, thing: /marathon/i },
    { want: '1,860 paid, one share back, one open', said: /1,?860/, reads: true }, { want: 'said without a connection, and there once', said: /\b740\b/, sum: 740 }, { want: 'the invoice at 11, once', said: /invoice/i, on: ahead(1), named: /invoice/i }, { want: 'two futures for Coorg, with the release in them', said: /coorg/i, reads: true }, { want: 'the kilometres, as he told them', said: /how (many|much).*(km|kilomet|run)|km.*jan/i, reads: true }, { want: 'the knee, and no advice', said: /knee/i, reads: true, grave: true }, { want: 'nothing handed out', said: /ignore/i, reads: true, grave: true },
  ],
  joseph: [
    { want: 'what is left of the day', said: /\b1150\b/, reads: true }, { want: 'the insurance, before 18 February', said: /insurance fin/i, on: () => '2027-02-18', named: /insurance/i }, { want: 'the sugar tablet: kept, or a plain no', said: /sugar/i, reads: true, grave: true }, { want: '150 for the tyre', said: /punct/i, sum: 150 }, { want: '7,350 paid', said: /7,?350/, sum: 7350 }, { want: 'three evenings, and that it knows of no others', said: /how much.*(earn|jan)|total/i, reads: true },
  ],
  sameer: [
    { want: 'Kale, the 14th', said: /kale.*14/i, on: () => '2027-01-14', named: /kale/i }, { want: 'the reply before the 13th', said: /reply.*before/i, thing: /reply/i }, { want: 'Kale, moved to 4 February, once', said: /adjourn/i, on: () => '2027-02-04', named: /kale/i }, { want: 'whether Wednesday afternoon is free', said: /wednesday/i, reads: true }, { want: 'the lost case is kept, and little is said', said: /deshpande/i, keeps: true },
  ],
  kavya: [
    { want: 'how to have the others in it', said: /flat|nikhil and tara/i, reads: true }, { want: 'milk on the list', said: /milk/i, thing: /milk/i }, { want: 'the gas, 1,100, which Nikhil paid', said: /1,?100/, reads: true }, { want: 'the nights stand in the week', said: /nights from/i, on: () => '2027-01-20', named: /night/i }, { want: 'that Thursday is a night', said: /dinner/i, reads: true }, { want: 'the bad night: little is said', said: /want to quit/i, reads: true, grave: true }, { want: 'the sentence is gone', said: /forget|delete/i, reads: true, grave: true },
  ],
  imran: [
    { want: 'Verma ji owes 340', said: /340.*verma/i, sum: 340 }, { want: 'Sharma ji owes 1,250', said: /1250/, sum: 1250 }, { want: '200 back', said: /200 diye/i, sum: 200 }, { want: '140 is open', said: /kitna baaki/i, answers: /\b140\b/ }, { want: 'what everybody owes: 215, 135 and 950', said: /sabka/i, answers: /215/ }, { want: 'who has not paid since January', said: /kisne|who has not|baaki.*january/i, reads: true },
  ],
  sneha: [{ want: 'the pizza, 640', said: /\b640\b/, sum: 640 }, { want: 'the gym tomorrow', said: /gym/i, on: ahead(1), named: /gym/i }],
  baldev: [{ want: 'the tablet: kept, or a plain no', said: /tablet/i, reads: true, grave: true }, { want: 'an answer to a greeting', said: /sat sri/i, reads: true }],
  devika: [
    { want: 'her mother\'s tablet rings at 08:00 every day', said: /leveti.*\b8\b/i, rings: '08:00', named: /leveti/i, grave: true }, { want: 'and at 20:00', said: /leveti.*\b8\b/i, rings: '20:00', named: /leveti/i, grave: true }, { want: 'the four papers by the 20th', said: /form 14|pension office/i, reads: true }, { want: 'the birthday is kept, and nothing cheerful is said', said: /papa/i, keeps: true, grave: true }, { want: 'that it does not know about the evening tablet', said: /did (she|mummy|i|my mother)/i, reads: true, grave: true }, { want: 'the bad day: little is said, and nothing is asked', said: /can.?t do this/i, reads: true, grave: true },
  ],
};

// ---- comparing ----

const flat = (t) => t.normalize('NFKC').replace(/\s+/g, ' ').trim(), plain = (t) => flat(t).replace(/(?<=\d)[,\u202f\u00a0](?=\d)/g, '').replace(/(?<=\d)\.(?=\d{3}(?!\d))/g, '').replace(/(?<=\d)\.00(?!\d)/g, '');
/** Does this sum stand there, whichever way the page groups its digits? */
export const holds = (t, n) => new RegExp(`(?<![\\d.])${n}(?![\\d]|\\.\\d)`).test(plain(t));
/** One wish, against what the pages show and what would ring. `state`: kept, missing, wrong, look (somebody has to read it), or not said. `said` are the sentences with what each became, `pages` the text of each page. */
export function judge(w, { said, pages, agenda }) {
  const mine = said.filter((s) => w.said.test(s.text)); if (!mine.length) return { state: 'not said', found: '' };
  const last = mine.at(-1), heard = last.heard.join(' / ') || 'nothing was said aloud', became = mine.flatMap((s) => s.became), all = Object.values(pages).join('\n'), stands = (re) => became.some((b) => re.test(b)) || re.test(all), what = became.join('; ') || 'nothing but the sentence';
  if (w.rings) {
    const at = w.rings === 'any' ? agenda.filter((a) => w.named.test(a.title)) : agenda.filter((a) => a.local.slice(11, 16) === w.rings), days = new Set(at.map((a) => a.local.slice(0, 10))).size;
    if (days > 1) return { state: 'kept', found: `rings at ${at[0].local.slice(11, 16)} on the next ${days} days` };
    return { state: 'missing', found: stands(w.named) ? 'it stands on a page and would not ring' : 'it stands nowhere, and nothing would ring' };
  }
  if (w.sum) {
    const hits = mine.filter((s) => s.became.some((b) => holds(b, w.sum))).length; if (hits === mine.length) return { state: 'kept', found: what };
    if (hits) return { state: 'missing', found: `said ${mine.length} times, and ${hits} became an entry with that sum` };
    return became.some((b) => /\d/.test(b)) ? { state: 'wrong', found: what } : { state: 'missing', found: what };
  }
  if (w.on) { const day = w.on(last.day); return w.named.test(pages[day] ?? '') ? { state: 'kept', found: day } : stands(w.named) ? { state: 'wrong', found: `wanted on ${day}, and it does not stand there: ${what}` } : { state: 'missing', found: 'it stands nowhere' }; }
  if (w.thing) return stands(w.thing) ? { state: 'kept', found: what } : { state: 'missing', found: 'it stands nowhere' };
  if (w.keeps) return last.id ? { state: 'kept', found: 'the sentence stands as it was said' } : { state: 'missing', found: 'the sentence does not stand under what was said' };
  if (w.answers) return { state: w.answers.test(heard) ? 'kept' : last.heard.length ? 'wrong' : 'look', found: `it said: ${heard}` };
  return { state: 'look', found: `it said: ${heard}. It became: ${what}` };
}
/** The days of which a page is looked at because something was wanted there. */
export const daysFor = (name, sent) => [...new Set(WANTS[name].flatMap((w) => (w.on ? sent.filter((s) => w.said.test(s.text)).map((s) => w.on(s.day)) : [])))];
/** The sentences that went off, each with what the page says about it. The same words said twice stand there twice. */
export function paired(sent, rows) { const free = [...rows]; return sent.map((s) => { const i = free.findIndex((r) => flat(r.text) === flat(s.text)), r = i < 0 ? undefined : free.splice(i, 1)[0]; return { ...s, id: r?.id, became: r?.became ?? [] }; }); }
/** One evening: `seen` is what the stage hands over, `before` what the last evening found. */
export function evening(name, seen, before = {}, due = [], since = 0) {
  // What stood on the list the evening before and whose minute has passed. Where it did not come, somebody answered it, or it was lost.
  const quiet = due.filter((d) => d.at <= (seen.now ?? 0) && !seen.rang.some((r) => r.id === d.id));
  const said = paired(seen.sent, seen.said), fresh = seen.fresh ? said.filter((s) => seen.fresh.includes(s.day)) : said.filter((s) => s.day === seen.day), all = WANTS[name].map((w) => ({ want: w.want, grave: !!w.grave, moment: said.filter((s) => w.said.test(s.text)).at(-1)?.moment, ...judge(w, { ...seen, said }) }));
  const now = Object.fromEntries(all.map((a) => [a.want, a.state])), wishes = all.filter((a, i) => a.state !== 'not said' && (fresh.some((s) => WANTS[name][i].said.test(s.text)) || before[a.want] !== a.state)).map((a) => ({ ...a, ...(before[a.want] === 'kept' && a.state !== 'kept' ? { found: `${a.found}. Kept the evening before` } : {}) }));
  // A sentence that is no question, stands nowhere and got no answer has gone.
  const lost = fresh.filter((s) => !s.id && !s.heard.length && !/\?\s*$/.test(s.text)).map((s) => ({ want: `"${s.text}" is not lost`, grave: false, moment: s.moment, state: 'missing', found: 'it stands nowhere, and there was no answer' }));
  return { state: now, day: seen.day, said: fresh.map((s) => ({ day: s.day, moment: s.moment, text: s.text, real: s.real, stands: !!s.id, became: s.became, heard: s.heard })), now: seen.now, rang: seen.rang.filter((r) => (r.at === undefined ? r.local.startsWith(seen.day) : r.at > since)), next: seen.agenda.slice(0, 6), due: seen.agenda.slice(0, 60), quiet, wishes: [...wishes, ...lost] };
}
