// What is said about a lab's values and about how somebody has been: read on this device, from the records, and never by a model. It comes with the rules for a sentence.
import { addDays, type Day, type Happening, type Id, type LabValue, type Rec, type Thing } from '@vidura/core';
import { bodyTold } from '@vidura/assistant/felt';
import { fillLabs, sayLab } from '@vidura/assistant/lab-words';
import { MEASURED } from '@vidura/assistant/lab-names';
import { type Answer, BODY, type Deed, ownerOf, resolveDay, say, type Voice, voiceFor } from '@vidura/assistant';
import type { Lab } from './lab.ts';
import { figureOf, plainRange } from './answers/lab.ts';
import { hasLabs } from './answers/lab-here.ts';
import { isLabLine, isValue } from './answers/lab-records.ts';
import { spoken } from './format.ts';
import type { Ctx } from './views/types.ts';

/** A report that was handed over in the same breath. */
export interface Near { name: string; n: number; day: Day }
export type Said = Partial<Answer> & { sums?: { value: string; covers: string }[]; deeds?: Deed[]; recs?: Rec[] };
type Tests = typeof import('@vidura/money/lab');
const labs = (): Promise<Tests> => import('@vidura/money/lab');

/** Told about their own body, and every part of it understood. At most one question comes back. */
export async function toldOfBody(c: Ctx, text: string, report: () => Promise<Near | undefined>, reads = true): Promise<Said | undefined> {
  const t = bodyTold(text); if (!t) return undefined; const near = await report(), v: Voice = { ...voiceFor(c.address, text), address: '' }; await fillLabs(v.other); const day = (d: Day) => spoken(c.f, d, c.today);
  const line = near ? sayLab(near.n === 1 ? 'reportReadOne' : 'reportRead', { thing: near.name, n: String(near.n), day: day(near.day) }, v) : t.tested && reads ? sayLab('handReport', {}, v) : undefined, has = t.felt ? c.s.things('line').find((l) => l.name === t.felt && l.line?.shape === 'sum' && l.state !== 'dropped') : undefined;
  // A report speaks of the days before it, so the tiredness that led to it is counted on its day and not on the day it is told.
  const on = near?.day ?? c.today, when = { day: on }, log: Deed = { do: 'log', what: t.felt ?? '', when };
  const { wishAsks, wishElse } = t.health ? await import('@vidura/assistant/wish') : {}, more = wishAsks && (t.felt || t.tested) ? wishAsks({ need: 'wish', kind: 'health' }, v) : undefined;
  if (has) return { state: 'done', line: [line, sayLab('counted', { thing: t.felt!, day: day(on) }, v)].filter(Boolean).join(' '), deeds: [log], ...(more ? { question: more, state: 'asking' as const } : {}) };
  if (t.felt) return { state: 'asking', ...(line ? { line } : {}), question: { text: sayLab('countDays', { thing: t.felt.toLowerCase() }, v), options: [{ key: 'yes', label: sayLab('countThem', {}, v), deeds: [{ do: 'track', what: t.felt, when: {} }, log], ...(more ? { wished: { need: 'wish' as const, kind: 'health' as const, pick: 'feel' } } : {}) }, ...(more ? [wishElse!(v)] : []), { key: 'leave', label: say('leaveIt', {}, v), stands: true }] } };
  // "Let's track my health", and nothing else, begins something: that is a wish, and it has its own question (wish.ts in the assistant).
  return wishAsks && (more || near) ? { state: 'asking', ...(line ? { line } : {}), question: more ?? wishAsks({ need: 'wish', kind: 'health' }, v) } : line ? { state: 'done', line } : undefined;
}

/** How people call what a lab calls otherwise, in the letters they use. */
const CALLED: [RegExp, string[]][] = [
  [/\b(?:sugar|shugar|shuger|suger|glucose)\b|शुगर|ग्लूकोज|షుగర్|గ్లూకోజ్|చక్కెర/iu, ['glu.f', 'glu', 'glu.pp', 'glu.r', 'a1c']], [/\b(?:thyroid|thairoid)\b|थायरॉ?इड|థైరాయిడ్/iu, ['tsh', 't3', 't4', 'ft3', 'ft4']], [/\bcholes?t[ei]?rol\b|कोलेस्ट्रॉल|కొలెస్ట్రాల్/iu, ['chol', 'hdl', 'ldl', 'trig']],
  [/हीमोग्लोबिन|హి?ీ?మోగ్లోబిన్/u, ['hb']], [/विटामिन डी|విటమిన్ డి/u, ['vitd']], [/विटामिन बी ?(?:12|१२)|విటమిన్ బి ?12/u, ['b12']], [/प्लेटलेट|ప్లేట్‌?లెట్/u, ['plt']], [/क्रिएटिनिन|క్రియాటినిన్/u, ['creat']], [/यूरिक एसिड|యూరిక్ యాసిడ్/u, ['uric']],
];
const ASKS = /[?？]\s*$|^(?:what|which|show|tell|give|when|how (?:much|high|low|many)|do you (?:have|know)|open|and (?:my|the))\b|\b(?:kitn[aei]|kya (?:tha|thi|hai|hain|aaya|aayi)|dikha\w*|batao|bata do|kab|kyu?n|kyon|enduku|enta|entha|choopinch\w*|chupinch\w*|cheppu|cheppandi)\b|\bkya\s*$|कितन|क्या (?:था|थी|है)|दिखा|बता|कब|क्यों|ఎందుకు|ఎంత|చూపించ|చెప్ప|ఎప్పుడు/iu;
/** Sugar is bought as well, and iron is pressed with. */
const OTHERWISE = /\b(?:buy|bought|spen[dt]|paid|pay|cost|price|eat|ate|eating|kg|kilos?|khareed\w*|cup|tea|chai|coffee|spoons?|add|remind\w*|recipe|sip|should|shall|can i|if|will)\b|₹|\brs\b/i;
/** Whether something was taken is a question about a dose, and never about what a lab found: "Did I take my vitamin D?" */
const TAKEN = /\b(?:take|took|taken|taking|skip(?:ped)?|missed|kha(?:a)?y[aei]|khai|khaa? ?l[iy]\w*|le l[iy]\w*|l[iy] (?:kya|thi|hai)|vesuku\w*|teesuku\w*|tisuku\w*)\b|खाई|खाया|खा ली|ले ली|ली (?:क्या|थी|है)|(?:^|\s)ली\s*[?？]?$|వేసుకు|తీసుకు/iu;
const REPORT = /\b(?:(?:blood|lab|medical|health) (?:tests?|reports?|work|results?)|bloodwork|test results?|lab results?|check-?up|(?:meri|mera|my|last|latest|previous|pichhl[ia]|aakhri) (?:last |latest |recent |blood |lab |test )*(?:reports?|blood tests?|test results?))\b|(?:मेरी|पिछली|आख़िरी|आखिरी|ब्लड|लैब).{0,12}रिपोर्ट|ब्लड टेस्ट|(?:నా|చివరి|బ్లడ్|ల్యాబ్).{0,14}రిపోర్ట్|రక్త పరీక్ష/iu;
/** Only a sentence with one of these is worth the table of tests. */
const MAYBE = /\b(?:h[ae]{1,2}moglobin|hb|hgb|hba1c|a1c|tsh|t3|t4|ft3|ft4|vitamin|vit|b12|d3|platelets?|creatinine|urea|bun|uric|bilirubin|sgpt|sgot|alt|ast|ggt|alp|albumin|ferritin|iron|calcium|sodium|potassium|triglycerides?|hdl|ldl|vldl|esr|crp|wbc|rbc|tlc|pcv|hct|mcv|psa|cortisol|prolactin|folate|folic|insulin|egfr|inr|hbsag|hiv|globulin|magnesium|phosphorus|leu[ck]ocytes?|neutrophils?|lymphocytes?|eosinophils?)\b/i;

/** What to take or eat for it is somebody else's to say, and a value given as the answer would sound like a yes. */
const REMEDIES = /\b(?:supplements?|tablets?|pills?|medicines?|capsules?|syrup|dose|dawai?|goli|mandu|maatra)\b|दवा|गोली|మందు|మాత్ర/iu;
const JUDGES = /\b(?:kam|zyada|jyada|theek|thik|sahi|kharab|normal|high|low|good|bad|fine|okay|worse|better|worry|matlab|mean|means|ekkuva|takkuva|baagund\w*|why|cause\w*|because|kyu?n|kyon|enduku|improve|raise|increase|reduce|lower|bring (?:up|down)|badh\w*|ghat\w*|diet|foods?|fruits?|exercise|treat\w*|cure|risk|disease|danger\w*|serious|abnormal\w*|healthy|unhealthy|problem\w*|enough|ideal|deficien\w*|lacking|concern\w*|alarming|should be|supposed|safe|optimal|cancer|diabet\w*|anaemi\w*|anemi\w*)\b|क्यों|बढ़ा|घटा|ఎందుకు|పెంచ|కారణం|कारण|कम|ज़्यादा|ज्यादा|ठीक|खराब|सामान्य|मतलब|తక్కువ|ఎక్కువ|బాగు|అర్థం/iu;
/** Whoever a value is asked of, when it is somebody else: "Arjun's", "my mother's", "Amma ka". */
function theirs(text: string): string | undefined {
  const own = /(?<!\p{L})(\p{L}[\p{L}\p{M}]*)(?:['’]s| k[aie])(?!\p{L})/giu, not = /^(?:what|it|that|here|there|this|let|lab|labs|report|reports|test|tests|blood|today|yesterday|month|year|week|day|kal|aaj|pichhle|pichhli|mahine|saal|hafte|doctor|body|health|lets|mer[aie]|apn[aie]|us|is|sab|vitamin|sugar|khoon)$/i;
  for (const m of text.matchAll(own)) if (!not.test(m[1]) && !MAYBE.test(m[1]) && !CALLED.some(([re]) => re.test(m[1]))) return cap(m[1]); const kin = ownerOf(text); return kin && !not.test(kin) && !MAYBE.test(kin) ? cap(kin) : undefined;
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const MONTHS = 'january february march april may june july august september october november december'.split(' ');
/** "What was my haemoglobin?", "show my last blood test", "meri report mein sugar kitni thi": the value, its unit and its day, as they stand on record. */
export async function askedOfLab(c: Ctx, text: string, reads = true): Promise<Said | undefined> {
  if (!ASKS.test(text) || OTHERWISE.test(text) || TAKEN.test(text)) return undefined; const called = CALLED.filter(([re]) => re.test(text)).flatMap(([, ids]) => ids), report = REPORT.test(text); if (!called.length && !report && !MAYBE.test(text)) return undefined;
  const { TESTS, wordsOf } = await labs(), said = new Set(wordsOf(text.replace(/[?？]/g, ' '))), hits = TESTS.flatMap((t) => { const most = Math.max(0, ...t.as.filter((a) => a.every((w) => said.has(w)) && (a.length > 1 || a[0].length > 1)).map((a) => a.length)); return most ? [{ t, most }] : []; }), top = Math.max(0, ...hits.map((h) => h.most));
  const ids = [...new Set([...called, ...hits.filter((h) => h.most === top && !called.length).map((h) => h.t.id)])]; if (!ids.length && !report) return undefined;
  const who = c.s.things('person').find((p) => p.id !== c.w.me && p.name.length > 2 && text.toLowerCase().includes(p.name.toLowerCase().split(' ')[0])), v: Voice = { ...voiceFor(c.address, text), address: '' }, month = MONTHS.findIndex((m) => m !== 'may' && new RegExp(`\\b${m}\\b`, 'i').test(text)) + 1; await fillLabs(v.other);
  const year = /\b(20\d\d)\b/.exec(text)?.[1] ?? (/\blast year\b|\bpichhle saal\b/i.test(text) ? String(+c.today.slice(0, 4) - 1) : /\bthis year\b/i.test(text) ? c.today.slice(0, 4) : undefined), near = /\b(?:today|aaj)\b/i.test(text) ? 0 : /\byesterday\b/i.test(text) ? 1 : undefined, span: [Day, Day] | undefined = year ? [`${year}-01-01` as Day, `${year}-12-31` as Day] : near !== undefined ? [addDays(c.today, -near), addDays(c.today, -near)] : undefined;
  const all = ([...c.s.haps()].filter((h) => isValue(h) && h.state === 'done' && h.about === who?.id) as (Happening & { lab: LabValue })[]).filter((h) => (!ids.length || ids.includes(h.lab.test)) && (!month || +h.when.day.slice(5, 7) === month) && (!span || (h.when.day >= span[0] && h.when.day <= span[1]))).sort((a, b) => (a.when.day < b.when.day ? 1 : a.when.day > b.when.day ? -1 : 0));
  // "What was Arjun's haemoglobin?" is never answered with their own.
  const named = theirs(text); if (named && !who) return !reads ? undefined : { state: 'done', line: sayLab('labNone', { thing: `${named}: ${ids.length ? TESTS.find((t) => t.id === ids[0])!.name : sayLab('labValues', {}, v)}` }, v) };
  // "Mera hb kam hai kya": the figure is on record, and whether it is little is not for us to say.
  if (REMEDIES.test(text)) return { state: 'done', line: say('medicine', {}, v) }; if (JUDGES.test(text) || /^(?:is|are|isn'?t|does|do i|am i)\b/i.test(text.trim())) return { state: 'done', line: say('meaning', {}, v) };
  if (!all.length) {
    // A line of their own by that name, from before there were reports, is answered as ever.
    if (!hits.length && !report) return undefined; if (c.s.things('line').some((l) => !isLabLine(l) && l.state !== 'dropped' && ids.some((id) => TESTS.find((t) => t.id === id)?.as.some((a) => a.join(' ') === l.name.toLowerCase())))) return undefined;
    return !reads ? undefined : { state: 'done', line: sayLab('labNone', { thing: ids.length ? TESTS.find((t) => t.id === ids[0])!.name : sayLab('labValues', {}, v) }, v) };
  }
  const last = all[0].when.day, newest = ids.length ? [...new Map([...all].reverse().map((h) => [`${h.lab.test} ${h.effects[0]?.thing ?? ''}`, h])).values()].sort((a, b) => ids.indexOf(a.lab.test) - ids.indexOf(b.lab.test)) : all.filter((h) => h.when.day === last), day = (h: Happening) => spoken(c.f, h.when.day, c.today);
  if (newest.length === 1) { const h = newest[0]; return { state: 'done', line: sayLab(h.lab.range ? 'labIs' : 'labIsBare', { thing: h.lab.name, value: figureOf(c, h), day: day(h), range: plainRange(h.lab.range ?? '') }, v) }; }
  return { state: 'done', line: sayLab(new Set(newest.map((h) => h.when.day)).size === 1 ? 'labSome' : 'labNewest', { n: String(newest.length), day: day(newest[0]) }, v), sums: newest.slice(0, 40).map((h) => ({ value: figureOf(c, h), covers: `${h.lab.name}, ${day(h)}${h.lab.range ? `. ${plainRange(h.lab.range)}` : ''}` })) };
}

/** Told without a paper, or beside a scan: "haemoglobin 11.2". A name that is also a thing to buy needs its unit. */
const NEEDS_UNIT = new Set(['glu', 'glu.f', 'glu.r', 'glu.pp', 'iron', 'ca', 'mg', 'k', 'na', 'cl', 'prot', 'alb', 'pt', 'lh', 'mono', 'eos', 'fol', 'urea', 'lip', 'ck', 'rf', 'pct']), HOME: Record<string, string[]> = { cells: ['/µL', '10³/µL', 'lakh/µL', 'million/µL'] };
const VALUE = /^(?:my |meri |mera |the |new |latest )?([\p{L}][\p{L}\p{M}\d .,()-]*?)(?:[\s:=-]+(?:is|was|came(?: out)?(?: as| at)?|at|of|aaya|aayi|tha|thi|hai|level))*[\s:=-]+(\d[\d.,]*)\s*((?!(?:today|this morning|yesterday|aaj|on )\b)[^\s\d.,!?][^,!?]*?)?(?:[ ,]*(today|this morning|yesterday|aaj|on \d{1,2}(?:st|nd|rd|th)? \p{L}{3,9}(?: \d{4})?|on \p{L}{3,9} \d{1,2}))?[.!\s]*$/iu;
export async function toldOfLab(c: Ctx, text: string, id: () => Id): Promise<Said | undefined> {
  if (!MAYBE.test(text) && !CALLED.some(([re]) => re.test(text))) return undefined; const m = VALUE.exec(text.trim()); if (!m || OTHERWISE.test(text)) return undefined;
  const { named, num, unitOf, exact, STEP } = await labs(), t = named(m[1]), n = num(m[2].replace(/[.,]$/, ''), '.') ?? num(m[2], ','); if (!t || !n || !t.in.length) return undefined;
  const typed = m[3]?.trim().replace(/\s*(?:today|hai|tha|thi)$/i, ''), given = typed ? unitOf(/^lakhs?$/i.test(typed) ? 'lakh/µL' : typed, t.cells) : undefined, v: Voice = { ...voiceFor(c.address, text), address: '' }; if (typed && !given) return undefined; await fillLabs(v.other);
  if (!given && NEEDS_UNIT.has(t.id)) return undefined; const { TEXT } = await import('./lab-units.ts');
  const could = given ? [given] : t.in.flatMap((f) => (f.of === 'cells' ? HOME.cells : [TEXT(f.of, f.e)]).map((u) => unitOf(u, t.cells) ?? { of: 'none' as const, e: 0, text: '' }));
  const fits = could.filter((u) => { const f = t.in.find((x) => x.of === u.of), x = (Number(n.digits) / 10 ** n.decimals) * 10 ** (u.e - (f?.e ?? 0)); return !!f && x >= f.lo && x <= f.hi; }); if (!fits.length) return given ? { state: 'kept', line: sayLab('labNotPossible', { thing: t.name, value: `${m[2]} ${given.text}` }, v) } : undefined;
  if (fits.length > 1) return { state: 'kept', line: sayLab('labWhichUnit', { thing: t.name, value: m[2], units: fits.map((u) => u.text).join(', ') }, v) };
  const spokenDay = m[4] ? resolveDay(m[4].replace(/^on /i, '').replace(/^(?:this morning|aaj)$/i, 'today'), c.today) : c.today, day = typeof spokenDay === 'string' ? spokenDay : spokenDay?.day; if (!day || day > c.today) return undefined;
  const { lineFor } = await import('./lab.ts'), figure = exact(n.digits, n.decimals, 0, 0)!, unit = fits[0].text, { line, to, made } = lineFor(c, t.id, unit, undefined, [], [figure], 'said'), lab: LabValue = { test: t.id, name: t.name, decimals: STEP, ...(unit ? { unit } : {}) };
  const hap: Happening = { id: id(), act: 'reading', state: 'done', text: t.name, by: c.w.me, via: 'said', when: { day }, format: 2, lab, effects: [{ thing: line.id, kind: 'reads', n: to[0]!, unit: line.line!.unit }] };
  return { state: 'done', line: sayLab('labNoted', { thing: t.name, value: figureOf(c, hap as Happening & { lab: LabValue }), day: spoken(c.f, day, c.today) }, v), recs: [...(made ? [line] : []), hap] as (Thing | Happening)[] };
}
type Sums = NonNullable<Said['sums']>;
/** What a sentence tells of one's own body, asks of the values on record, or adds to them, and what is written down of it. `writes`: a value that is told is kept. `of`: the sentence. `here`: it was not forgotten meanwhile. */
export async function ofBody(c: Ctx, text: string, o: { writes: boolean; report(): Promise<Near | undefined>; id(): Id; of: Id; change: <T>(work: (c: Ctx) => T) => T; commit(deeds: Deed[]): Promise<{ change?: string }>; here(): boolean; sums(x: Sums): void }): Promise<Partial<Answer> | undefined> {
  if (!BODY.test(text) && !MEASURED.test(text)) return undefined;
  const got = await toldOfBody(c, text, o.report, o.writes) ?? (o.writes || hasLabs(c) ? await askedOfLab(c, text, o.writes) : undefined) ?? (o.writes ? await toldOfLab(c, text, o.id) : undefined); if (!got) return undefined;
  const { sums, recs, deeds, ...answer } = got; if (sums) o.sums(sums); if (!o.here()) throw new Error('forgotten');
  if (recs) { const ch = o.change((x) => x.s.commit(x.w.me, recs.map((r) => ({ ...r, from: [...r.from ?? [], { id: o.of, as: 'said' as const }] })), { from: o.of })); return { ...answer, ...(ch.ops.length ? { change: ch.at } : {}) }; }
  const change = deeds && (await o.commit(deeds)).change; return deeds ? { ...answer, deeds, ...(change ? { change } : {}) } : answer;
}
export type { Lab };
