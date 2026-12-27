// What is done with a model's reading before anything is made of it: the names are put back, and what the sentence says plainly wins over what was written.
// Every opening did without it until a model had answered, so it is fetched while one reads (turn.ts, `understand`).
export { takings } from './dose-mark.ts';
import { pillsApart } from './pills-apart.ts';
import { figuresSaid } from './amounts.ts';
import { act, type Act, isWrite, type Reading } from './acts.ts';
import { claims, dated, fever, forgets, halfDone, happened, howMuch, lastDay, leftOver, mends, mishap, notLent, onTheList, partly, shareOnly, stillToCome, theSame } from './told.ts';
import { bodily } from './felt.ts';
import { heard, owed, pushed, settle as settleAmount, sold, ticked, toReading, unasked } from './read-rules.ts';
import { own, ownWords } from './guard.ts';
import type { Me } from './hands.ts';
import { loosened } from './loose.ts';
import type { Mask } from './mask.ts';
import { doseIn, namedIn, saysMedicine } from './medicine.ts';
import { shares } from './shares.ts';
import { firstNames, owned } from './whose.ts';
import { DOES, oneTake } from './one-take.ts';
import { aboutIt } from './which.ts';
import { limited, namesOf, offered, open, unmarked } from './turn.ts';

/** "Co-op ki kisht NUMBER1", ticked off with the sum left in its name. The model cannot see that it is money; the phone can, by its thousands mark. Then it was paid. */
function priced(a: Act, mask: Mask): Act {
  const mark = !a.amount && /^(?:done|task|event)$/.test(a.do) ? /\s*\bNUMBER\d{1,2}\b/.exec(a.what) : null, typed = mark && mask.show(mark[0].trim()).text; if (!mark || !/^\d{1,3}(?:,\d{2,3})*,\d{3}$/.test(typed ?? '')) return a;
  const what = a.what.replace(mark[0], '').trim(); return what ? { ...a, do: a.do === 'done' ? 'spend' : a.do, what, amount: mark[0].trim() } : a;
}
const LOOSE_ID = /(?<![\p{L}\p{N}])(?:p|n|place|amount|number)\d{1,2}(?![\p{L}\p{N}])/gu;                             // a stand-in in small letters would be shown as it is
/** "Take Xyzol every day", and the reader wrote only "Xyzol": that somebody takes it is all that tells a medicine nobody here knows from a thing to do. Without the word it was filed with no hour, said nothing and never rang (#121). A word that is taken and swallowed by nobody ("take notes every day") is left as it is. Beside a medicine of one day, or of somebody else, too: there one question is asked for both, and the unknown one would be on no record at all. */
const TAKES = /(?<!\p{L})(take|taking|swallow|pop|tomar|tomarme|tomo|toma)(?!\p{L})/giu, JOINED = /[,&+]|(?<!\p{L})(?:and|plus|y|e)(?!\p{L})/iu;
/** What may stand in "I need to take Metformin and also my Xyzol every day" beside the names: nothing that says how much, until when, on which days or at what hour. With any of these the sentence has to be asked about as a whole, and a second name would be lost there. */
const BESIDE = /[\s,&+.!]+|(?<!\p{L})(?:i|please|remind me|need|have|want|to|and|plus|also|then|y|e|my|the|mi|el|la|daily|everyday|(?:every|each) (?:day|morning|evening|night)|todos los días|cada día|todos os dias)(?!\p{L})/giu;
/** The words without the names of these acts. */
const nameless = (words: string, of: Act[]): string => of.reduce((t, b) => { const n = b.what.trim().toLowerCase(), i = n ? t.toLowerCase().indexOf(n) : -1; return i < 0 ? t : `${t.slice(0, i)} ${t.slice(i + n.length)}`; }, words);
/** The hour and the days that a reader wrote, where all who wrote any wrote the same. */
const said = (of: Act[]): Partial<Act> => { const wrote = of.filter((x) => x.time || x.day || x.repeat || x.until).map(({ time, day, repeat, until }) => ({ time, day, repeat, until })); return wrote.length && wrote.every((x) => JSON.stringify(x) === JSON.stringify(wrote[0])) ? wrote[0] : {}; };
const taken = (r: Reading, text: string, me: Me): Reading => { const one = r.acts.length > 1 ? oneTake(owned(text, firstNames(me)), r.acts, me) : undefined, shared = one?.shared; return { ...r, acts: r.acts.map((a0, i) => {
  // "At 8 am" said once of two, and a reader wrote it with the first alone: the second would need a day, and never ring (#152).
  const a = one?.run?.includes(i) && !a0.time && !a0.day && !a0.repeat && !a0.until ? { ...a0, ...said(one.run.map((k) => r.acts[k])) } : a0;
  // One "take" for several names and a condition that is meant for each: every one of them is a medicine (#151).
  if (shared?.includes(i) && !doseIn(a, me.medicines, namesOf(me))) return { ...a, what: `Take ${a.what.trim().replace(/^take /i, '')}` };
  const name = a.what.trim(), names = namesOf(me); if (a.do !== 'task' || !a.repeat || a.time || a.amount || !name || doseIn(a, me.medicines, names) || r.acts.some((b) => b !== a && ((b.day && !b.repeat) || b.who) && doseIn(b, me.medicines, names))) return a;
  const at = new RegExp(String.raw`(?<!\p{L})${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\p{L}\p{N}])`, 'iu').exec(text), verb = at && [...text.slice(0, at.index).matchAll(TAKES)].at(-1); if (!verb) return a;
  // "Take Metformin and Xyzol every day": the word stands once, before the first. Only where the whole sentence is these names and how often; "and pray" is something to do.
  const between = text.slice(verb.index + verb[0].length, at.index), next = /^\s+(?:my )?$/i.test(between); if (!next && (nameless(text, r.acts).replace(TAKES, ' ').replace(BESIDE, ' ').trim() || nameless(between, r.acts.filter((b) => b !== a && doseIn({ ...b, what: `Take ${b.what.trim()}` }, me.medicines, names))).replace(BESIDE, ' ').trim() || (JOINED.test(between) && DOES.test(name)))) return a;
  const whole = { ...a, what: `${verb[1][0].toUpperCase()}${verb[1].slice(1).toLowerCase()} ${name}` };
  return whole && doseIn(whole, me.medicines, names) ? whole : a;
}) }; };
/** The names put back, each rule in its order, and our limits last. */
export function understood(out: unknown, text: string, me: Me, mask: Mask): { reading: Reading } | { why: 'doubt' } {
  const raw = toReading(out); if (!raw) return { why: 'doubt' };
  const bad: string[] = [], acts: Act[] = [], shown = { ...raw, acts: raw.acts.map((a) => priced(a, mask)).map((a) => { const o = { ...a }; for (const f of ['what', 'gloss', 'who', 'amount'] as const) { const s = mask.show(unmarked(o[f], text)); if (s.bad.length || (s.text.match(LOOSE_ID) ?? []).some((x) => !text.toLowerCase().includes(x))) bad.push('a stand-in nobody made'); o[f] = f === 'amount' && /^\d{1,3}(?:[ \u00a0\u202f]\d{3})+$/.test(s.text.trim()) ? s.text.replace(/\s/g, '') : s.text; } for (const f of ['time', 'until'] as const) if (/^[A-Z]+\d+$/.test(o[f])) { const t = /^(\d{1,2})[.:h](\d\d)$/.exec(mask.show(o[f]).text); o[f] = t && +t[1] < 24 && +t[2] < 60 ? `${t[1].padStart(2, '0')}:${t[2]}` : ''; } return o; }) };        // "7 240", with its "kr" left out
  const money = shares(unasked(pushed(sold(owed(settleAmount(shown, text, me.currency), text), text, me.currency), text), text, me.currency), text, me.currency);
  const filed = ticked(lastDay(fever(leftOver(money, text, me.currency), text), text, me.today), text, me.open.map((o) => o.name), me.currency), reading = dated(happened(howMuch(mends(shareOnly(notLent(stillToCome(halfDone(partly(forgets(filed, text), text), text, me.open.map((o) => o.name)), text), text, me.currency), text), text, me.last?.outside ? undefined : me.last?.text), text)), text, me.today);
  for (const a of reading.acts) {
    // An amount that was not said now is taken out: copied from the last sentence, or worked out in a model's head. A row that needs one then asks for it.
    const o = heard(a, text, me.currency) ? a : { ...a, amount: '', ...offered(text, a.amount, me.currency) };
    // One appointment read twice, once for each half of a name, is one appointment.
    if (o.amount && reading.unsure === 'amount') reading.unsure = 'none';                                    // it was said, and code could read it
    if (!acts.some((b) => ['event', 'task'].includes(o.do) && b.do === o.do && b.what === o.what && b.day === o.day && b.time === o.time)) acts.push(o);
  }
  // "Skip my tablet tonight", read by its name on record: nobody has to say the name of the only tablet there is.
  const again = theSame({ acts, unsure: reading.unsure }, text, me.last?.outside ? undefined : me.last?.text, me.currency); acts.splice(0, acts.length, ...again.acts); reading.unsure = again.unsure;
  // "She had it", after her ring: it is a tablet that is spoken of and no figure of anybody's. A name or a medicine that only the reader brought is no reason to throw the sentence away (guard.ts): which one is asked.
  if (me.medicines?.some((m) => m.at) && !/\d/.test(text) && aboutIt(text) && !namedIn(text, me.medicines).length) for (const [i, a] of acts.entries()) if (a.do === 'log' && !a.amount && a.who && !own(a.who, text)) acts[i] = { ...a, who: '', what: own(a.what, text) ? a.what : 'it' };
  const byName = (a: Act) => /^(?:move|done|drop|log)$/.test(a.do) && (saysMedicine(text) || namedIn(text, me.medicines ?? []).length > 0) && !!me.medicines?.some((m) => m.name.toLowerCase() === a.what.trim().toLowerCase());
  const words = (r: Reading): Reading => { const named = r.acts.filter(byName), rest = r.acts.filter((a) => !byName(a)); if (!named.length) return ownWords(r, text, me.people, me.last?.outside ? '' : me.last?.text); return { ...r, acts: [...named.map((a) => (figuresSaid(a.gloss, text) ? a : { ...a, gloss: '' })), ...(rest.length ? ownWords({ ...r, acts: rest }, text, me.people, me.last?.outside ? '' : me.last?.text).acts : [])] }; };
  if (acts.some((a) => ['task', 'track'].includes(a.do))) acts.splice(0, acts.length, ...pillsApart(acts, text, me.medicines ?? [], [...me.people.map((x) => x.name), ...me.places ?? [], ...me.open.map((o) => o.name)]));
  if (bad.length) return { why: 'doubt' };
  const listed = (r: Reading): Reading => (me.rest ? r : onTheList(r, text, me.today));
  const held = limited({ acts: acts.length ? acts : [act('words', { what: text })], unsure: !acts.some(open) || acts.some((a) => a.do === 'cannot') || !acts.some((a) => isWrite(a.do)) ? 'none' : reading.unsure }, text, me), read = taken(words(listed(mishap(claims(held, text), text))), text, me), { acts: filing, loose } = loosened(read.acts, text, mask.marks);
  // How they have been, as they told it, is nothing to do (felt.ts).
  return { reading: { ...bodily({ ...read, acts: filing }, text), ...(held.unclear && filing.some((a) => a.do === 'cannot' && a.what === 'medical') ? { unclear: true as const } : {}), ...(loose ? { loose } : {}) } };
}
