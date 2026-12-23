// The answer to "remind me when I get home" (docs/decisions/171). Fetched only for a sentence that names a place.
import { addDays, type Day } from '@vidura/core';
import type { Deed } from './acts.ts';
import { keyOf, placeAt, placeIn, placeWhen, titleOf } from './by-place.ts';
import { doubtful } from './care.ts';
import { cap, plainVoice } from './confirm.ts';
import type { Answer, Hands, Pending } from './hands.ts';
import { advice } from './limits.ts';
import { say, type Voice } from './lines.ts';
import { namedIn, namesOne, saysMedicine } from './medicine.ts';
import { sayPlace } from './place-lines.ts';

/** What the turn lends: how something is filed, how a sentence is read, and how a missing word is asked for. */
export interface Ways { commit(deeds: Deed[], h: Hands, v: Voice, keep: string, sent: Answer['sent']): Promise<Answer>; turn(said: string, h: Hands): Promise<Answer>; ask(p: Pending, v: Voice, base: Answer): Answer }
const nothing = (keep: string): Answer => ({ state: 'kept', keep, deeds: [], sent: [], uses: [] });
/** "When I get home": the hour behind it is filed at once, and the place may only bring it forward. Danger, numbers under the lock and our limits were looked at before, in the whole sentence. */
export async function whenThere(text: string, h: Hands, v: Voice, keep: string, { commit, turn, ask }: Ways): Promise<Answer | undefined> {
  const me = h.me, quiet = plainVoice(v), x = placeIn(text, me.now, me.today, me.where?.all.map((p) => p.name), me.where?.end); if (!x || doubtful(text) || advice(text, me.medicines)) return undefined;
  if (x.is === 'other') return { ...nothing(keep), line: sayPlace('onlyYou', {}, quiet) }; const r = x.read, hi = v.lang === 'hi' && !v.other;
  // A dose never waits for a place. The sentence goes whole to the rules about medicines, which name what they do not understand. Nothing is cut out of it here: a condition would be gone without a word.
  if (saysMedicine(text) || namesOne(text) || namedIn(text, me.medicines ?? []).length) { const a = await turn(text, { ...h, me: { ...me, where: undefined } }), why = sayPlace('doseNoPlace', {}, quiet); return { ...a, keep, ...(a.question ? { question: { ...a.question, text: `${why} ${a.question.text}` } } : a.state === 'care' ? {} : { line: [a.line, why].filter(Boolean).join(' ') }) }; }
  const it = r.this ? [me.here, me.last].find((n) => n && me.open.some((o) => o.id === n.id)) : undefined, turns = it ? h.stands?.(it.id) : undefined; if (!it && !r.what) return ask({ need: 'what', said: text, when: true }, v, nothing(keep)); if (turns?.repeats) return undefined;
  // It has an hour that the person gave it already: that one stays behind it.
  const own = turns?.turns.find((t) => t.at && !t.over)?.at, hour = r.guessed && own ? own : r.hour, there = me.where?.all.filter((p) => (r.place.key ? keyOf(p.name) === r.place.key : p.name.toLowerCase() === r.place.name.toLowerCase())), place = there?.find((p) => p.known) ?? there?.[0], date = me.now.slice(0, 10);
  const when = { day: hour.slice(0, 10), at: hour.slice(11) }, guess = r.guessed && !own, deed: Deed = { ...(it ? { do: 'move' as const, id: it.id, what: it.name } : { do: 'task' as const, what: r.what }), when, byPlace: { name: place?.name ?? titleOf(r.place), ...(place ? { id: place.id } : {}), on: r.on, ...(r.from ? { from: r.from } : {}), ...(guess ? { guessed: true as const } : {}) } };
  const time = (w: { day: Day; at: string }): string => `${w.day === date ? '' : `${h.f.day(w.day, { from: date })}, `}${h.f.clock(`${w.day}T${w.at}`)}`, at = time(when), can = me.where?.can ?? 'cannot', said = placeWhen(r, hi, r.on === 'there' && r.from ? h.f.clock(r.from) : undefined), both = sayPlace('placeOr', { when: cap(said), time: '{time}' }, quiet); if (place?.known && can !== 'cannot' && can !== 'no') deed.byPlace!.says = both;
  const asks = !place?.known && (place?.asked ?? 0) < 2 && can !== 'cannot' && can !== 'no', mine = guess ? ` ${sayPlace('myHour', {}, quiet)}` : ''; if (asks) deed.byPlace!.asks = true;
  if (r.left) { const what = r.what.replace(r.left, '').trim(); return { ...nothing(keep), state: 'asking', question: { text: say('notUnderstood', { words: r.left }, quiet), options: [...(what ? [{ key: 'without', label: sayPlace('without', { time: at }, v), deeds: [{ ...deed, what }] }] : []), { key: 'none', label: say('leaveIt', {}, v), stands: true }] } }; }
  if (r.every) return { ...nothing(keep), state: 'asking', question: { text: sayPlace('placeOnce', {}, quiet), options: [{ key: 'once', label: sayPlace('thisOnce', {}, v), deeds: [deed] }, { key: 'daily', label: sayPlace('everyDayAt', { time: h.f.clock(when.at) }, v), deeds: [{ do: 'task', what: r.what || (it?.name ?? ''), when: { at: when.at }, repeat: 'daily' }] }] } };
  const a = await commit([deed], h, v, keep, []); if (a.state !== 'done' || !a.change) return a;
  if (can === 'cannot' || can === 'no') return { ...a, line: sayPlace('hourOnly', { thing: cap(deed.what), time: at }, quiet) };
  if (!place?.known && !asks) return { ...a, line: `${sayPlace('atHour', { time: at }, quiet)}${mine}` };
  if (!place?.known) return { ...a, state: 'asking', line: undefined, question: { text: sayPlace(r.on === 'go' ? 'whereGo' : 'whereIs', { time: at, mine, there: hi ? cap(placeAt(r.place, hi)) : placeAt(r.place, hi) }, quiet), pending: { deed, need: 'time', filed: true }, options: [{ key: 'here', label: sayPlace('thereNow', {}, v), deeds: [{ ...deed, byPlace: { ...deed.byPlace!, says: both } }], instead: true }, { key: 'later', label: sayPlace('notNow', {}, v), deeds: [{ ...deed, byPlace: { ...deed.byPlace!, says: sayPlace('thenHour', { time: '{time}' }, quiet) } }], instead: true }] } };
  // Both halves, and the hour is one tap. An hour that was Vidura's own is said to be.
  const others = [...['19:00', '21:00', '22:30', '23:30'].map((t) => ({ day: when.day, at: t })), { day: addDays(when.day, 1), at: '09:00' }].filter((w) => w.at !== when.at && `${w.day}T${w.at}` > (r.from && r.from > me.now ? r.from : me.now)).slice(-3).slice(0, 2), pending: Pending = { deed, need: 'time', filed: true };
  return { ...a, state: 'asking', line: undefined, question: { text: `${deed.byPlace!.says!.replaceAll('{time}', at)}${mine}`, pending, options: [...others.map((w) => ({ key: `h${w.at.slice(0, 2)}`, label: cap(time(w)), deeds: [{ ...deed, when: w, byPlace: (({ guessed: _, ...b }) => b)(deed.byPlace!) }], instead: true as const })), { key: 'other', label: say('anotherTime', {}, v), pending }] } };
}
