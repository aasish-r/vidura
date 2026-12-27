// "Switch from Zorvex to Xyzol at 8 pm": one tablet in the place of another (#159). Which of the two rings is asked, with both names on buttons, and neither rings before the answer. Where a no parts them ("Not Zorvex but Xyzol") the refused one is silent and on no button.
// Only the narrow form, by the lead's word: the WHOLE sentence is one change, in English or Hinglish, of one tablet for one other, and nothing else stands in it but who said so, "every day" and one hour.
// Somebody else, a third tablet, a first or a last day, a part of the day, a not in front, a question: none of it is known here, so all of it ends as if this file were not there.
// The wide form looked for a change anywhere in a sentence. A reader who knew none of our tests found six ways in which it was worse than nothing, and one of them stopped the wrong person's tablet.
import { fold } from '@vidura/core';
import type { Act, Deed } from './acts.ts';
import type { Asks, Hands, Option } from './hands.ts';
import { say, voiceFor } from './lines.ts';
import { cap, plainVoice } from './confirm.ts';
import { doseIn, endsIt, namedIn, namesOne, saysMedicine, strange, unnamed } from './medicine.ts';
import { hoursSaid } from './dose-alone.ts';
import { KIN, ownerOf } from './alike.ts';
import { DOES } from './one-take.ts';
import { doseSaid, gate, namesOf, none, stops } from './turn.ts';

/** What may stand around the change. Every word of the sentence is one of these, one of the change's own, a name or the hour. */
const HOUR = String.raw`(?:at \d{1,2}(?::\d\d)?(?: ?[ap]\.?m\.?)?|\d{1,2}(?::\d\d)? ?(?:[ap]\.?m\.?|baje)|\d{1,2}:\d\d)(?![\p{L}\p{N}])`;
const ROUND = String.raw`(?:(?:please|pls|now|ok|okay|i|i'm|i've|am|have|has|had|need|want|to|the|my|doctor|dr|says|said|told|asked|me|daily|everyday|every day|each day|roz|rozana|har roz|har din|tablet|medicine|dawai|goli|ab|ne|mujhe|meri|mera|maine|karo|kar|do|karna|karni|lena|leni|lo|lunga|lungi|hai|di|diya|likhi|likha|kaha|shuru|start|${HOUR})(?![\p{L}\p{N}'])[\s,;.:–-]*)*`;
const name = (as: string): string => String.raw`(?:(?:my|the|taking|on|old|new) )*(?<${as}>(?:§\d+§|\p{L}[\p{L}\p{N}-]{2,})(?: \d{2,4}(?: ?(?:mg|mcg|iu))?(?! ?(?:[ap]\.?m|baje|o'clock|:|\d))(?![\p{L}]))?)(?: tablets?)?`, o = name('old'), n = name('new'), AT = `(?: ${HOUR})?`, AND = String.raw`(?:,| -| –|;|\.|:)? (?:(?:and|then|now|so|only|just|take|taking|start|use|i|i'm|am|on|it's|ab|aur|sirf|bas|phir) )*`;
const KEEPS = String.raw`(?:nahi|nahin|nahii|mat)(?: (?:lena|leni|lunga|lungi|lo))?(?: hai)?`, ENDS = String.raw`(?:band|bandh|khatam|khatm|chhod|chod|chhor|hata)(?: ?(?:kar|karke|karo|kiya|ke|kar ke|do|di|diya|de|ho|gayi|gaya|gai|hai))*`;
/** So many of them say it themselves, and stand first. */
const TOLD = 9;
const FORMS = [
  `(?:(?:switch|chang|mov|shift|go|swap)(?:e|ed|ing|ped|ping)? (?:over )?)?from ${o}${AT} (?:over )?to ${n}`,
  `(?:switch|chang|replac|swap|exchang)(?:e|ed|ing|ped|ping)? ${o}${AT} (?:to|with|by|for|into) ${n}`,
  `${o} (?:is|was|has been|is being|got) (?:replaced|switched|changed|swapped) (?:to|by|with|for) ${n}`,
  `(?:(?:take|taking|use|start) )?${n}${AT},? (?:instead of|in place of|in lieu of|rather than|replaces|replaced|has replaced|is replacing|replacing) ${o}`,
  `(?:instead of|in place of|in lieu of|rather than) ${o}${AND}${n}`,
  `${o} (?:ki|ke|k) (?:jagah|jagha|badle|badley|bajaye|bajay)(?: (?:pe|par|mein|me))?${AND}${n}`, `${n}(?: (?:lo|lena|leni))?(?: hai)?,? ${o} (?:ki|ke) (?:jagah|jagha|badle|badley|bajaye)`, `${o} se ${n} (?:par|pe)(?: (?:switch|shift|change))?`, `${o} ko ${n} se (?:badal|replace)`,
  // From here on a no parts the two.
  `not ${o}${AT},? but ${n}`, `(?:no|no more) ${o}(?: any ?more)?,${AND.replace('(?:,| -| –|;|\\.|:)?', '')}${n}`, `no longer (?:take |need |on )?${o}${AND}${n}`, `(?:(?:take|use) )?${n}(?: now)?,? not ${o}`,
  `${o}(?: (?:is|was|has been))? (?:stopped|over|finished|done|discontinued|cancelled|out)(?=,|;|\\.|:| -| –| and | so | now )${AND}${n}(?: in)?`,
  `(?:stop|stopped|quit|drop|dropped|discontinued) ${o}(?:,|;| and| then|,? and then) (?:(?:now|only|and|then) )*(?:start|started|take|taking|use|switch to) ${n}`, `(?:stop|quit|drop) ${o}(?:,|;|\\.) ${n}${AT} instead`,
  `${o} ${KEEPS}${AND}${n}`, `${o}(?: ko)? ${ENDS}${AND}${n}`,
].map((x) => new RegExp(`^${ROUND}${x}[\\s,;.:–-]*${ROUND}$`, 'iu'));
/** Words of the two languages that nobody calls a tablet and that no list of everyday things holds. */
const WORD = /^(?:kuch|nothing|none|refund|money|mujhe|mujhko|meri|mera|mere|maine|apni|apna|isko|usko|iski|uski|yeh|woh|kal|abhi|phir|baad|pehle|bhoolna|bhulna|bhool|dilana|dilao|yaad|lena|leni|lunga|lungi|dena|khana|khani|karo|karna|nahi|nahin|subah|shaam|raat|dopahar|instead|place|lieu|rather|only|just|then|start|take|taking|give|giving|doctor|please|every|daily|morning|evening|night|noon|today|tonight|tomorrow|shall|should|would|could|will|skip|miss|forget|remind|reminder)$/iu, KINSHIP = new RegExp(`^(?:${KIN})$`, 'iu');
const bare = (x: string): string => x.trim().replace(/^(?:take|taking|swallow|have) (?:(?:my|the) )?/iu, ''), quoted = (x: string): string => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), small = (x: string): string[] => fold(x).match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
export interface Changed { of: Act[]; deeds: Deed[]; questions: Asks[] }

/** `acts`: what a reader made of it; none where the phone reads it alone. Nothing where the sentence is not that and no more, or where the reader has left the old one out by itself and it rings nowhere. */
export async function changed(words: string, acts: Act[], h: Hands): Promise<Changed | undefined> {
  const me = h.me, meds = me.medicines ?? [], people = namesOf(me), drug = (x: string): boolean => namesOne(x) || saysMedicine(x) || namedIn(x, meds).length > 0;
  // One or two were read, and nothing of anybody else, no day and no sum: what a reader heard besides is not lost here.
  if (acts.length > 2 || acts.some((a) => (a.do !== 'task' && a.do !== 'event') || a.who || a.day || a.until || a.amount || (a.repeat && a.repeat !== 'daily') || ownerOf(a.what) !== undefined)) return undefined;
  const known = [...new Set([...acts.map((a) => bare(a.what)), ...meds.filter((m) => ownerOf(m.name) === undefined).map((m) => m.name)])].filter((x) => x.length > 2).sort((a, b) => b.length - a.length), sign: string[] = [];
  let said = words.normalize('NFC').replace(/’/g, "'").trim().replace(/[.!\s]+$/, '').replace(/\s+/g, ' ');
  if (known.length) said = said.replace(new RegExp(String.raw`(?<![\p{L}\p{M}\p{N}])(?:${known.map(quoted).join('|')})(?![\p{L}\p{N}'])`, 'giu'), (x) => { sign.push(x); return `§${sign.length - 1}§`; });
  const plain = (x: string): string => x.replace(/§(\d+)§/g, (_, i: string) => sign[+i]).trim(), about = (a: Act, x: string): boolean => { const w = small(bare(a.what)), y = small(x); return w.length > 0 && (w.every((z) => y.includes(z)) || y.every((z) => w.includes(z))); };
  // A medicine, or a word that looks like a name: a reader took it for a tablet, or it is written as a name inside a sentence that says itself that one is put in the place of the other (`told`). Behind a mere no or "over" any word may stand: "Metformin is over, Pharmacy at 9".
  const fits = (x: string, told: boolean): boolean => { const w = x.replace(/ \d.*$/, ''); return !unnamed(w) && !DOES.test(w) && !small(w).some((y) => WORD.test(y)) && !KINSHIP.test(w) && !people.some((p) => fold(p) === fold(w)) && ownerOf(x) === undefined && (drug(w) || (strange(w.toLowerCase(), people) && (acts.some((a) => about(a, w)) || (told && /^\p{Lu}/u.test(w) && !words.trim().startsWith(w))))); };
  let old = '', next = '', sure = false; for (const [i, re] of FORMS.entries()) { const told = i < TOLD, g = re.exec(said)?.groups; if (!g) continue; const [x, y] = [plain(g.old), plain(g.new)]; if (fits(x, told) && fits(y, told) && fold(x) !== fold(y)) { old = cap(x); next = cap(y); sure = !told; break; } } if (!old) return undefined;
  // Where no list knows either of them, the reader took both for tablets of every day: "Replace bulb with LED" is none.
  const its = acts.filter((a) => about(a, old)), hers = acts.filter((a) => about(a, next)); if (acts.length ? acts.some((a) => !its.includes(a) && !hers.includes(a)) || !(drug(old) || drug(next) || (its.length === 1 && hers.length === 1 && its[0] !== hers[0] && acts.every((a) => a.repeat && doseIn({ ...a, what: `Take ${bare(a.what)}` }, meds, people)))) : !drug(old) && !drug(next)) return undefined;
  // "Zorvex ke badle paise lena 5 baje": something to do once is no tablet, unless a list knows it.
  if (acts.some((a) => !a.repeat && !drug(bare(a.what)))) return undefined;
  const when = said.match(new RegExp(HOUR, 'giu')) ?? []; if (when.length > 1) return undefined;
  // What is on record under one of these names has to be exactly this one, and one's own. Amma's is never offered here, neither to ring nor to stop.
  const live = meds.filter((m) => m.at), like = (x: string) => live.filter((m) => { const own = small(m.name); return namedIn(x, [m]).length > 0 || small(x).some((w) => /\p{L}{3}/u.test(w) && own.includes(w)); }), same = (x: string) => live.find((m) => fold(m.name) === fold(x)); for (const x of [old, next]) if (like(x).some((m) => fold(m.name) !== fold(x) || ownerOf(m.name) !== undefined)) return undefined;
  const rings = same(old), v = voiceFor(me.address, words), quiet = plainVoice(v); if (rings && endsIt(words, rings.name) && (its.length || !acts.length)) return undefined;   // that asks already
  if (same(next) || (acts.length && !its.length && !rings)) return undefined;   // what rings already is no new one
  const { aboutDose } = await doseSaid(), { takenApart } = await gate(), dry: Hands = { ...h, async commit() { return { change: '' }; } };
  /** Each of them as if it had been said alone, with the hour of the sentence, or with the one that the reader heard. */
  const alone = async (x: string, a?: Act): Promise<{ sure: Option[]; ask?: Asks }> => {
    const text = `Take ${x} ${when[0] ? when[0].replace(/^(?=\d)/, 'at ') : a?.time ? `at ${a.time}` : ''}`.trim(), q = (await aboutDose(text, dry, { ...takenApart(text, me.today, meds, people), over: '' }, x, x)).question, timed = !!(when[0] || a?.time);
    return { sure: timed ? (q?.options ?? []).filter((y) => y.deeds).slice(0, 2) : [], ...(q ? { ask: q } : {}) };
  };
  const mine = [...new Set([...its, ...hers])];
  const other = (x: string, of: Option[]): boolean => of.some((y) => y.deeds!.some((d) => fold(d.dose || d.what) !== fold(x)));   // "Is this your Zorvex, or a new one?" is another question
  // The old one rings already, and rings on until somebody says that it ends. That is asked only when the new one has its hour from this sentence and rings, or has been asked about first: or one tap would leave neither.
  // A no and no question: of one that a list knows the gate hears it already, and the new one ends as it does without this file.
  if (sure && !rings && drug(old)) return undefined;
  if (rings) {
    const [a] = hers, x = when[0] ? await alone(next, a) : undefined; if (!x?.sure.length || !x.ask || other(next, x.sure)) return undefined;
    const g = await stops(), deed: Deed = { do: 'drop', what: rings.name, dose: rings.name, when: {}, id: rings.id }, end = g.stopSure(g.firstHeard([deed], words, h, v).deeds, words, h, v);
    const stop: Asks = 'question' in end ? { text: end.question.text, options: end.question.options } : { text: say('endReminder', { thing: rings.name }, quiet), options: [{ key: 'end', label: say('endIt', {}, v), deeds: [deed] }, { key: 'leave', label: say('leaveIt', {}, v) }] };
    return a?.time && x.sure.length === 1 ? { of: mine, deeds: x.sure[0].deeds!, questions: [stop] } : { of: mine, deeds: [], questions: [x.ask, stop] };
  }
  // "Not Zorvex but Xyzol": what was refused is certain, so it stands on no button. The new one rings where it was read with the hour of the sentence, and is asked about otherwise.
  if (sure) { const [a] = hers, x = await alone(next, a); return !x.ask || other(next, x.sure) ? undefined : a?.time && when[0] && x.sure.length === 1 ? { of: mine, deeds: x.sure[0].deeds!, questions: [] } : { of: mine, deeds: [], questions: [x.ask] }; }
  const all: Option[] = []; for (const [x, a] of [[next, hers[0] ?? its[0]], [old, its[0] ?? hers[0]]] as const) {
    const one = await alone(x, a); if (other(x, one.sure)) return undefined; if (one.sure.length) { all.push(...one.sure.map((y) => ({ ...y, label: `${x}, ${y.label}` }))); continue; }
    all.push({ key: '', label: x, pending: { deed: { do: 'task', what: x, dose: x, when: {} }, need: 'time', every: true } });
  }
  // Nobody answers: then the question itself rings at the hour of the tablet, and at the first usual one where none was said (open-hour.ts). A doubt never ends in silence.
  const hours = [...new Set(all.flatMap((y) => (y.deeds ?? []).flatMap((d) => (d.when.at ? [d.when.at] : []))))].sort();
  return { of: mine, deeds: [], questions: [{ text: say('ringsWhich', {}, quiet), rings: hours, aside: words, options: [...all.map((y, i) => ({ ...y, key: `w${i}` })), ...none({ deed: { do: 'task', what: words, dose: words, when: {} }, need: 'time', rings: [] }, v)] }] };
}
