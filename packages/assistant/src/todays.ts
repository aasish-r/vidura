// "Today's", after "All of today's tablets, or more than that?". Fetched with that answer. If it does not come, the words are kept and nothing is marked.
import { type Deed } from './acts.ts';
import { plainVoice } from './confirm.ts';
import { type Answer, type Hands } from './hands.ts';
import { say, type Voice } from './lines.ts';
import { blank } from './mask.ts';
import { plain as plainWords } from './meals.ts';
import { namedIn } from './medicine.ts';
import { doseTurn } from './dose-turn.ts';
import { ownerOf } from './alike.ts';
import { countOf, whoTook } from './taken.ts';
import { otherName } from './which.ts';
import { nothing } from './shared.ts';
import { commit } from './turn.ts';

/** "Today's": every dose of it whose hour has come and that is not marked yet. One that is still to come is asked about, as always. Somebody else's, or one that no record knows, is kept as it was said. */
export async function todays(said: string, h: Hands, v: Voice): Promise<Answer> {
  const keep = blank(said), meds = h.me.medicines ?? [], kept: Answer = { ...nothing(keep), line: say('kept', {}, plainVoice(v)) }, named = [...new Map(namedIn(said, meds).map((m) => [plainWords(m.name), m])).values()];
  // "I took 5 tablets", and all of them were today's: which ones, of one's own that are due. Never all of them unasked.
  if (!named.length && !otherName(said) && countOf(said) && whoTook(said) !== 'other') {
    const due = meds.filter((m) => ownerOf(m.name) === undefined).flatMap((m) => (m.doses ?? []).filter((x) => x.at <= h.me.now && !x.took).map((x): Deed => ({ do: 'log', what: m.name, id: m.id, dose: m.name, when: { day: h.me.today }, turn: { id: x.id, at: x.at }, picked: true }))).sort((a, b) => (a.turn!.at < b.turn!.at ? -1 : 1));
    if (due.length) return { ...nothing(keep), state: 'asking', question: { text: say('whichOne', {}, plainVoice(v)), options: [...due.slice(0, 5).map((d, i) => ({ key: `o${i + 1}`, label: `${d.dose}, ${h.f.clock(d.turn!.at)}`, deeds: [d] })), ...(due.length > 1 && due.length <= 5 ? [{ key: 'all', label: say('allOfThem', {}, v), deeds: due }] : []), { key: 'leave', label: say('leaveIt', {}, v) }] } };
  }
  if (!named.length || ownerOf(said) || h.me.people.some((p) => new RegExp(`(?<!\\p{L})${p.name.replace(/[^\p{L}\p{M}\p{N} ]/gu, '.')}(?!\\p{L})`, 'iu').test(said))) return kept;
  const all = named.map((m) => ({ m, of: meds.filter((x) => plainWords(x.name) === plainWords(m.name)).flatMap((x) => (x.doses ?? []).map((dose) => ({ dose, id: x.id }))) })), deed = (m: { name: string }, id: string): Deed => ({ do: 'log', what: m.name, id, dose: m.name, when: { day: h.me.today } });
  const deeds = all.flatMap(({ m, of }) => of.filter(({ dose }) => dose.at <= h.me.now && !dose.took).map(({ dose, id }): Deed => ({ ...deed(m, id), turn: { id: dose.id, at: dose.at } }))); if (deeds.length) return commit(deeds, h, v, keep, []);
  const [first] = all.filter(({ of }) => of.some(({ dose }) => !dose.took)); if (!first) return all.some(({ of }) => of.length) ? { ...kept, state: 'done', line: say('noted', {}, plainVoice(v)) } : kept;
  const got = doseTurn(deed(first.m, first.of.find(({ dose }) => !dose.took)!.id), said, h, v); return 'question' in got ? { ...nothing(keep), state: 'asking', question: got.question } : commit([got.deed], h, v, keep, []);
}
/** No day was said, so it is every day's. The line says so, and one tap makes it only today's. No question more: it is filed, and it rings. */
export function onlyToday(a: Answer, dose: Deed, h: Hands, v: Voice): Answer {
  const at = dose.when.at, today = h.me.today; if (!at || !a.line || a.change === undefined || a.state !== 'done' || `${today}T${at}` <= h.me.now) return a; const { repeat: _, ...once } = dose;   // at one at night, ten in the evening of the day that is still called today is over (#86, row 47)
  return { ...a, state: 'asking', line: undefined, question: { text: a.line, options: [{ key: 'once', label: say('onlyToday', {}, v), deeds: [{ ...once, when: { day: today, at } }], instead: true }] } };
}
