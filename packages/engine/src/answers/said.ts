// What was said, word for word, and what each sentence became.
import { opens } from '../files.ts';
import { knowsNothing, lookGone } from '../look-open.ts';
import { couldBeTask } from '@vidura/assistant/could-be';
import { addDays, type Change, type Day, dayNo, type Happening, type Id, isThing, type Rec, livedOn, isDose, type Thing } from '@vidura/core';
import { listed } from '../called.ts';
import { dressed } from '@vidura/assistant/abroad';
import { say, theirVoice, tongue, type Voice, voiceFor } from '@vidura/assistant/lines';
import { reminds, saysLength } from '@vidura/assistant/remind';
import type { Go, Row, Turn } from '../api.ts';
import { spoken, tonight, upper } from '../format.ts';
import { EXAMPLES, L } from '../lines.ts';
import { type Reply, replyOf, waitedOut, WENT } from '../reply.ts';
import { rings } from '../open-hour.ts';
import { askedHere, mute as muted, promises, reminderLine, remindsLine, silence, toRing } from '../ringing.ts';
import type { DayViews } from '../views/day.ts';
import { anySent, sentOf } from '../went.ts';
import type { Ctx, Impl } from '../views/types.ts';
import { copied, isFirst, placeRow, understood } from './first.ts';
import { shortDate } from './drawing.ts';
import { nextDay, dayRow, fromWhom, goTo, outsider, spent, suggest, taskRow, asHere } from './rows.ts';
import { aboutFile, joined } from '../beside.ts';
import { stillTested } from '../tested.ts';
import { causedBy } from '../twins.ts';
import { usedIn, whence } from './known.ts';
import { hushed } from '../hush.ts';

export const saidOn = (c: Ctx, d: Day): Happening[] => c.s.between(d, d).filter((h) => h.act === 'said' && !outsider(c, h));
/** The records a sentence made, and the changes it caused. */
const made = (c: Ctx, id: Id): Rec[] => c.s.witnessedBy(id).filter((r) => r.id !== id);
export const causes = (c: Ctx, id: Id): { made: Rec[]; changed: Change[] } => ({ made: made(c, id), changed: causedBy(c, id) });
const changedIds = (c: Ctx, id: Id, whose = false): Id[] => [...new Set(causedBy(c, id).flatMap((x) => x.ops.filter((o) => o.f === 'when' || o.f === 'lasts' || o.f === 'state' || o.f === 'ahead' || (whose && (o.f === 'about' || o.f === 'text'))).map((o) => o.id)))].filter((x) => x !== id);
/** Something was said back that is worth opening again. "Kept." is not, also where a model read the sentence and found nothing but words in it. */
const hasAnswer = (h: Happening): boolean => { const r = replyOf(h); return !!r?.lost || !!r?.line && r.state !== 'kept' && !(r.state === 'done' && !!r.deeds?.length && r.deeds.every((d) => d.do === 'words')); };
/** Kept as words and as nothing else: no record, no change, no answer. */
export const onlyWords = (c: Ctx, h: Happening): boolean => !hasAnswer(h) && !made(c, h.id).length && !changedIds(c, h.id).length;

function becameText(c: Ctx, h: Happening): string {
  const { made } = causes(c, h.id), moved = changedIds(c, h.id).filter((id) => !made.some((r) => r.id === id)), r = made.find((x) => !isThing(x) || x.role !== 'known') ?? made[0];
  if (moved.length) return L.became.moved(moved.length);
  if (made.length > 1 && !made.every((x) => !isThing(x))) return L.became.some(made.length);
  if (r && !isThing(r)) { const s = spent(r); return s ? L.became.entry(c.f.money(s.n, s.unit), c.s.find(s.into)?.name.toLowerCase()) : L.became.planned; }
  if (r && isThing(r)) return L.became.thing(r.role);
  return hasAnswer(h) ? L.became.answered : L.became.words;
}
/** One thing said is one row: a task and its hour, a goal and its fund, a tablet and the hours it is due are not listed twice. */
export function folded(rs: Rec[]): Rec[] {
  // The first reading of a line that it made itself: "Weight, 72 kg" is one thing.
  const read = new Set(rs.flatMap((r) => !isThing(r) && !r.gone && r.state === 'done' ? r.effects.filter((e) => e.kind === 'reads').map((e) => e.thing) : [])), begun = (r: Rec) => isThing(r) && r.role === 'line' && read.has(r.id);
  const there = new Set(rs.flatMap((r) => r.gone ? [] : [r.id])), dose = new Set(rs.flatMap((r) => isThing(r) && r.role === 'rhythm' && r.serves ? [r.serves] : [])), own = (r: Rec) => isThing(r) && (r.role === 'side' || r.role === 'place');
  return rs.filter((r) => !own(r) && !(isThing(r) ? dose.has(r.id) || begun(r) || (r.role === 'line' && !!r.parent && there.has(r.parent)) : !!r.thing && there.has(r.thing) && r.state === 'planned'));
}
const madeBy = (c: Ctx, id: Id): Rec[] => folded(made(c, id));
/** The rows of what a sentence made or changed. */
export const becameRows = (c: Ctx, id: Id): Row[] => {
  const made = madeBy(c, id), there = new Set(made.map((r) => r.id)), all = [...there, ...changedIds(c, id, true).filter((x) => { const h = c.s.get(x); return !(h && isThing(h) && h.line && isDose(c.s, h)) && !(h && !isThing(h) && h.state === 'planned' && h.thing && there.has(h.thing)); })];
  return [...new Set(all)].map((x) => c.s.get(x)).filter((r): r is Rec => !!r).map((r) => isThing(r) ? r.role === 'task' ? c.s.touching(r.id).some((h) => h.thing === r.id && h.state === 'planned' && !!h.byPlace) ? placeRow(c, r) : taskRow(c, r) : { id: r.id, name: r.name, note: L.kinds[r.role] ?? r.role, ...opens(c, r), ...(isDose(c.s, r) ? { dose: true as const } : {}), ...(goTo(c, r) ? { go: goTo(c, r)! } : {}) } : { ...dayRow(c, r), ...(r.when.day !== c.today ? { note: tonight(r.when.start, c.today) ? 'tonight' : c.f.day(r.when.day, { from: c.today }) } : {}) });
};
const NO_ENTRY = /^(?:never ?mind|nothing|yes|no(?:pe|thing)?|nah|nahi+n?|haa?n?|kuch nahi|rehne do|chhodo|leave it|forget it|cancel|ok(?:ay)?|thanks?(?: you)?|shukriya|nada|d[ée]ja(?:lo)?|deixa|gracias|obrigad[oa]|rien|merci|nichts|danke|niente|grazie)[.! ]*$/iu;
/** "Kept." and nothing else: what was kept, and where? The words themselves are the row then, as with every other entry, and lead to where they stand (#182 D).
 *  Not beside a heavy word, where less is said, and not for "never mind", which is no entry. */
function inNotes(c: Ctx, h: Happening, r: Reply, v: Voice): Row[] | undefined {
  if ((r.state !== 'done' && r.state !== 'kept') || r.near || r.waits || r.shows || !h.text || h.by !== c.w.me || !onlyWords(c, h)) return undefined;
  const bare = (x: string) => x.replace(/[^\p{L}\p{M}]+/gu, ' ').trim(), line = bare(r.line ?? ''); if (line !== bare(say('kept', {}, v)) && line !== bare(say('kept', {}, { ...v, address: '' }))) return undefined;
  return NO_ENTRY.test(h.text.trim()) ? undefined : [{ id: h.id, name: h.text, right: L.where.notes, go: { to: 'said', id: h.id } }];
}
/** When it was said, for the top of a page. With an hour it is the day of the calendar (`spokenAt` says why), and without one the day as lived. */
export const atText = (c: Ctx, h: { when: { day: Day; start?: string } }): string => { const { start } = h.when, d = start?.slice(0, 10) ?? h.when.day; return `${dayNo(c.today) - dayNo(d) < 7 ? c.f.day(d, { long: true }).split(/,? /)[0] : c.f.day(d, { from: c.today })}${start ? `, ${c.f.clock(start)}` : ''}`; };
/** What an answer took with it to the model, how many lines in all. Nothing was sent: nothing is said about it. */
export const usedCount = (c: Ctx, h: Happening): number => { const u = usedIn(c, h); return u.card.length + u.rows.length; };
/** Something with an hour ahead of it, which a phone would ring for. */
/** A sentence that waits for the answer to "Is there a secret in this?". Its words are drawn only while it is open. */
export function doubtOf(c: Ctx, id: Id): Turn | undefined {
  const d = c.doubts?.().find((x) => x.id === id); if (!d) return undefined; const v = d.voice, at = atText(c, { when: { day: d.day, start: d.now } }), asks = { id, at, state: 'stopped' as const, became: [], line: say('isSecret', {}, v) };
  if (!d.marks) return { ...asks, said: '', doubt: {}, question: { text: say('doubtWaits', {}, v), options: [{ key: 'show', label: say('showIt', {}, v) }] } };
  return { ...asks, said: d.marks.map((m) => m.text).join(''), doubt: { marks: d.marks }, question: { text: say('doubtWaits', {}, v), options: [{ key: 'go', label: say('noGoOn', {}, v) }, { key: 'seal', label: say(d.seals ? 'yesSeal' : 'yesLeaveOut', {}, v) }] } };
}
const hasHour = (r: Rec): boolean => isThing(r) ? !!r.rule?.at : r.state === 'planned' && !!r.when.start;
const MAY_GO = { ask: 'mayGo', what: 'mayGoWhat', gets: 'mayGoGets', who: 'mayGoWho', more: 'mayGoMore', without: 'mayGoWithout', yes: 'mayGoYes', no: 'mayGoNo' } as const, ALONE = { task: 'makeTask', works: 'thisWorks', try: 'worksHere', invite: 'needInvite', have: 'haveInvite' } as const;
/** All of it in the language the sentence was said in, or all of it in English: the same rule as for its line. */
const words = <K extends string>(h: Happening, keys: Record<K, string>): Record<K, string> => { const v = { ...voiceFor('', h.text ?? '') }; return Object.fromEntries(Object.entries(keys).map(([k, line]) => [k, say(line as 'mayGo', {}, v)])) as Record<K, string>; };
/** Did this answer set up the first medicine there is? One more hour of the same is none, and neither is one after another that was stopped since. */
const firstMedicine = (c: Ctx, made: Rec[]): boolean => { const own = made.filter((r): r is Thing => isThing(r) && !!r.rule && isDose(c.s, r)), ids = new Set(own.map((r) => r.id)); return own.length > 0 && !c.s.things('rhythm').some((t) => !ids.has(t.id) && isDose(c.s, t) && (t.made ?? '') <= (own[0].made ?? '')); };
/** An answer, drawn again. Its words and its figures are the ones it gave; the rows are read fresh, because a record may have moved since. */
/** "Another time" of something that is no medicine: its day and its hour in one step, with today chosen already. What comes again has its days, so only the hour is asked. */
export function pickIn(c: Ctx, r: Reply): { pick?: { key: string; day?: Day } } {
  const o = r.question?.options.find((x) => x.key === 'other' && x.pending?.need === 'time'), p = o?.pending; if (p?.need !== 'time' || p.deed.dose || p.times || p.step || (p.deed.do !== 'task' && p.deed.do !== 'event')) return {};
  return { pick: { key: 'other', ...(p.deed.repeat ? {} : { day: p.deed.when.day && p.deed.when.day >= c.now.slice(0, 10) ? p.deed.when.day : c.now.slice(0, 10) as Day }) } };
}
export const turnOf = (c: Ctx, h: Happening): Turn => dressed(drawn(c, h), (replyOf(h)?.state === 'care' ? theirVoice : voiceFor)('', h.text ?? '').other);
function drawn(c: Ctx, h: Happening): Turn {
  const r: Reply = replyOf(h) ?? { state: 'kept' }, back = !!r.change && c.s.undone(r.change!), quote = r.quote ? c.s.get(r.quote) : undefined, n = usedCount(c, h), first = r.state !== 'care' && isFirst(c, h, (id) => madeBy(c, id));
  const seen = r.show?.map((id) => c.s.get(id)).filter((x): x is Rec => !!x) ?? [], found = foundIn(c, seen), sums = (r.sums ?? []).map((x, i) => ({ id: `sum:${i}`, name: upper(x.covers), right: x.value }));
  const lists = [...(sums.length ? [{ title: L.theFigures, rows: sums }] : []), ...found], recalled = sentOf(h).some((x) => x.job === 'recall') ? n : 0, sent = r.leaving === 'forget' && (!!c.s.find(WENT) || anySent(c.s));
  // "No, 5 minutes": it rings at another time now, and the answer says so as it did the first time, in the language of the first sentence.
  const said = h.text ?? '', to = r.deeds?.length === 1 && r.deeds[0].do === 'move' && r.deeds[0].sure && r.deeds[0].id ? c.s.get(r.deeds[0].id) : undefined, moved = to && isThing(to) && to.role === 'task' ? [to] : undefined, source = moved && c.s.get(moved[0].from?.[0]?.id ?? ''), earlier = source && !isThing(source) ? source.text ?? '' : '', mine = voiceFor('', said), own = moved && mine.lang !== 'hi' ? voiceFor('', earlier) : mine;
  const ringing = !back && r.state === 'done' && !r.shows && (moved || reminds(said) || saysLength(said)) ? moved ?? madeBy(c, h.id) : undefined, one = ringing?.filter((x) => isThing(x) && x.role === 'task' && !isDose(c.s, x)).length === 1 && ringing.some((x) => toRing(c, x)) && promises(c), sure = !!r.deeds?.some((d) => d.sure);
  const told0 = (first || one) && r.state === 'done' && !r.beside && !r.whole && !madeBy(c, h.id).some((x) => isThing(x) ? x.decimals !== undefined : x.lab) && !r.deeds?.some((d) => !!d.dose && d.do !== 'task' && d.do !== 'event') && !made(c, h.id).some((x) => !isThing(x) && x.byPlace) && !/(?:^| )(?:I did not understand “|I left out “|I could not check whether|I changed nothing\.|Your words are kept\. I could not|\S+ is off now\.|You told me: “)/.test(r.line ?? '') && own.lang === 'en' && !own.other ? understood(c, moved ?? madeBy(c, h.id), /\b(at|by) (\d|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|noon|midnight|half|quarter)|\d ?[ap]\.?m\b|\d:\d\d/i.test(said), moved ? earlier : said, sure) : undefined, will = first || /^\S+ I will remind you /.test(told0 ?? '') ? told0 : undefined, abroad = one && sure && !r.beside && r.line && !/samajh nahi|“|«|„/.test(r.line) ? remindsLine(c, ringing!, own) : undefined;
  // Something here has an hour that a phone would ring at, and nothing can: the answer says so itself, in the language it was given in.
  const live = (r.state === 'done' || r.state === 'asking') && !back ? [...madeBy(c, h.id), ...changedIds(c, h.id).map((id) => c.s.get(id)).filter((x): x is Rec => !!x)] : [], mute = live.map((x) => muted(c, x)).find(Boolean), after = mute ? say(mute === 'no' ? 'ringsOff' : 'cannotRing', {}, own) : reminderLine(c, live, own);
  const file = aboutFile(c, h.id, h.text ?? '', r), beside = <T extends { line?: string }>(t: T): T => (file && !r.leaving ? { ...t, line: joined(t.line, file) } : t);
  const whole = (line: string): string => after && !line.endsWith('?') ? `${line.replace(/([^.!?…])$/, '$1.')} ${after}` : line;
  // Has the question said it already? Then no small line under it says it once more.
  const text = r.question && askedHere(c, h.text ?? '', r.question.text), told = text !== r.question?.text;
  return {
    id: h.id, said: h.text ?? '', at: atText(c, h), state: r.state, ...stillTested(!c.medicines && r.state !== 'reading' && r.state !== 'care' && (!!r.medicine || [...madeBy(c, h.id), ...changedIds(c, h.id).map((id) => c.s.get(id)), ...seen].some((x) => isDose(c.s, x))), own, r.state === 'done' && !back && firstMedicine(c, madeBy(c, h.id))), became: first ? madeBy(c, h.id).map((x) => placeRow(c, x)) : inNotes(c, h, r, own) ?? becameRows(c, h.id), ...(first ? { first: { title: L.first.now, foot: [c.place.kind === 'web' && !mute && madeBy(c, h.id).some(hasHour) ? L.first.noRing : '', (c.place.vault === undefined && !c.place.forgets) || copied(c) ? L.first.allSetup : ''].filter(Boolean).join(' ') } } : {}), ...beside(r.leaving === 'export' ? { line: L.noFile } : r.leaving ? { leaving: r.leaving, line: [L.forgetAll(c.place.kind, !!c.joined, sent), c.doubts?.().length ? L.waitsToo(c.doubts().length, 'goes') : ''].filter(Boolean).join(' ') } : waitedOut(h, c.today) ? { line: L.notRead } : will ? { line: whole(will) } : abroad ? { line: abroad } : r.line ? { line: whole(r.line) } : r.lost ? { line: L.answerGone } : {}), ...(r.change && !back ? { change: r.change } : {}),
    ...(r.state === 'choosing' && r.cards ? { futures: r.cards } : {}), ...(nowGives(c, r, back)), ...(r.state === 'choosing' && r.more ? { another: true as const } : {}), ...(r.question && !r.chosen && (r.state === 'asking' || r.state === 'stopped') ? { question: { text: whole(text!), options: r.question.options.map((o) => ({ key: o.key, label: o.label, ...((o as { drops?: true }).drops ? { quiet: true as const } : {}) })), ...pickIn(c, r) } } : {}),
    ...(r.medicines && r.state === 'asking' ? { medicines: { rows: r.medicines, today: c.today, people: [...c.s.things('person')].filter((p) => p.id !== c.w.me && !!p.name).map((p) => ({ id: p.id, name: p.name })) } } : {}),
    ...((p) => (p ? { where: { place: p, why: L.whyPlace } } : {}))(r.state === 'asking' && !r.chosen && c.place.kind === 'phone' && r.question?.options.some((o) => o.key === 'here') ? c.s.witnessedBy(h.id).flatMap((x) => (isThing(x) || !x.byPlace ? [] : [x.byPlace.place]))[0] : undefined),
    ...(lists.length ? { lists } : {}), ...(seen.length ? { foot: L.searchedHere(c.place.kind, recalled) } : {}), ...(r.could ? { could: could(c, h.text ?? '') } : {}), ...(n ? { used: { count: n, go: { to: 'used' as const, answer: h.id } } } : {}), ...(r.shows && (!back || r.look || r.shows.view === 'ahead') && !lookGone(c, r) ? { shows: r.shows } : {}), ...(r.fit && !r.look && !back && r.state === 'done' && madeBy(c, h.id).some((x) => isThing(x) && x.role === 'task' && x.state === 'open' && !!x.due && !!x.minutes && !c.s.touching(x.id).some((y) => y.thing === x.id && y.state === 'planned' && !!y.when.start)) ? { fits: say('seeFit', {}, own) } : {}),
    ...((x) => (x?.length ? { from: x } : {}))(r.from && c.groups?.from(r.from)), ...(quote && !isThing(quote) && quote.text ? { quote: { intro: L.lastLikeThis, words: quote.text, go: { to: 'said' as const, id: quote.id } } } : {}), ...(r.care ? { care: r.care } : {}), ...(hushed(h) ? { apart: true as const } : {}), ...(r.near && r.state === 'kept' ? { near: r.nearSays ?? say('careNear', {}, theirVoice('', h.text ?? '')) } : {}), ...(rings(c) && r.question?.rings && !told && !r.chosen && r.state === 'asking' ? { mayRing: true as const } : {}), ...(mute === 'no' || (told && silence(c) === 'no' && r.state === 'asking') ? { ringsOff: true as const } : {}), ...(r.provisional && r.waits !== 'held' ? { provisional: true as const } : {}), ...((r.waits === 'unasked' || r.waits === 'held') && !waitedOut(h, c.today) ? { unread: r.waits, ...(r.state === 'kept' ? r.waits === 'unasked' ? { mayGo: words(h, MAY_GO) } : { alone: spared(words(h, ALONE), h.text ?? ''), ...(r.asksDose ? { noTask: true as const } : {}) } : {}) } : {}), ...(r.sealedKind !== undefined && r.state === 'stopped' ? { sealedKind: r.sealedKind } : {}), ...(r.go ? { go: r.go } : {}),
  };
}
/** "Lunch 400" under "340 for lunch" is taken for a wrong answer. So no example stands under a sentence with a number in it. */
const spared = ({ try: example, task, ...rest }: Record<keyof typeof ALONE, string>, said: string) => ({ ...rest, ...(couldBeTask(said) ? { task } : {}), ...(/\p{N}/u.test(said) ? {} : { try: example }) });
/** What one could say, in the language it was asked in. Outside English only what this device reads by itself. */
function could(c: Ctx, said: string): { title: string; say: string[] }[] {
  const v = { ...voiceFor('', said) }; if (!v.other && v.lang !== 'hi') return EXAMPLES.can.map((g) => ({ ...g, say: suggest(c, g.say) })).filter((g) => g.say.length);
  return [{ title: say('canKeep', {}, v), say: [...(c.medicines ? [] : [say('sayDose', {}, v)]), asHere(c, say('sayMoney', {}, v))] }, { title: say('canDecide', {}, v), say: [say('worksHere', {}, v)] }];
}
/** The fund that was just put in the place of the one that gives way, while the choice that asked for it stands open. */
function nowGives(c: Ctx, r: Reply, back: boolean): { gives?: string } {
  const id = r.state === 'choosing' && r.change && !back ? c.s.history.get(r.change)?.ops.find((o) => o.f === 'takesSpare' && o.v)?.id : undefined, t = c.s.find(id); return t ? { gives: L.nowGives(t.name) } : {};
}
/** What was found, by what it is: the person's own words, notes, what is known, and the rest of the records. The oldest first, so that a change of mind reads in its order. */
function foundIn(c: Ctx, rs: Rec[]): { title: string; rows: Row[] }[] {
  const kind = (r: Rec) => outsider(c, r) ? 'shared' : !isThing(r) ? r.act === 'said' ? 'said' : 'record' : r.role === 'note' ? 'note' : r.role === 'known' ? 'known' : 'record', of = (k: string) => rs.filter((r) => kind(r) === k), others = rs.some((r) => kind(r) !== 'record');
  return ([['said', L.youSaid], ['note', of('note').length === 1 ? L.aNoteGroup : L.notesGroup], ['shared', L.sharedWithYou], ['known', L.iKnow], ['record', others ? L.inRecords : L.whatIFound]] as const).map(([k, title]) => ({ title, rows: of(k).map((r) => foundRow(c, r)) })).filter((g) => g.rows.length);
}
/** Two sentences beside each other need a stop between them. */
export const stopped = (s: string, i: number, all: string[]): string => i < all.length - 1 && !/[.!?…]$/.test(s) ? `${s}.` : s;
/** A record that was found, in a list of what was found: its words, and its day. */
export function foundRow(c: Ctx, r: Rec): Row {
  const go = goTo(c, r); if (isThing(r) && r.role === 'known') { const was = c.s.find(r.replaces), note = [whence(c, r), was ? L.beforeThat(was.name) : ''].filter(Boolean).map(stopped).join(' '); return { id: r.id, name: listed(c, r), ...(note ? { note } : {}), ...(go ? { go } : {}) }; }
  if (!isThing(r) ? r.act === 'said' : r.role === 'note') { const at = isThing(r) ? r.made && livedOn(c.w, r.made) : r.when.day; return { id: r.id, name: isThing(r) ? r.name : L.quote(r.text ?? ''), ...(at ? { lead: at === c.today ? 'today' : shortDate(c, at) } : {}), ...fromWhom(c, r), ...(go ? { go } : {}) }; }
  // Of a task that is open the day that matters is the one on which it is to be done, if there is one, and never the one on which it was told.
  const day = isThing(r) ? (r.role === 'task' && r.state !== 'done' ? nextDay(c, r)?.when.day ?? r.due?.day : r.made && livedOn(c.w, r.made)) : r.when.day, right = day ? { right: c.f.day(day, { from: c.today }) } : {};
  return { id: r.id, name: isThing(r) ? r.name : r.text ?? dayRow(c, r).name, ...(isThing(r) ? { note: L.kinds[r.role] ?? r.role } : {}), ...(isDose(c.s, r) ? { dose: true as const } : {}), ...right, ...(go ? { go } : {}) };
}

/** What a person could say now. In the first weeks only what can be answered: a choice needs a yes to the model and a week with something in it. */
function ours(c: Ctx, hour: string): string[] {
  const evening = hour >= '19:00', full = c.s.between(c.today, addDays(c.today, 6)).filter((h) => h.act === 'do' && h.state === 'planned').length >= 6;
  return suggest(c, evening ? EXAMPLES.evening : EXAMPLES.day, evening ? EXAMPLES.alone.evening : []).map((x) => /^Should/.test(x) && full && young(c) ? L.first.fridayOff : x);
}
const young = (c: Ctx): boolean => { for (const h of c.s.haps()) if (h.act === 'said' && h.when.day < addDays(c.today, -14)) return false; return true; };

export const saidViews: Pick<Impl<DayViews>, 'words' | 'said' | 'turn' | 'couldSay'> = {
  words: (c, { day }) => ({ title: c.f.day(day, { long: true }), rows: saidOn(c, day).map((h) => ({ id: h.id, name: h.text ?? '', note: becameText(c, h), ...(onlyWords(c, h) ? { strong: true as const } : { tone: 'plan' as const }), ...(h.when.start ? { time: { from: c.f.clock(h.when.start) } } : {}), go: hasAnswer(h) ? { to: 'turn' as const, id: h.id } : { to: 'said' as const, id: h.id } })) }),
  said(c, { id }) {
    const h = c.s.get(id); if (!h || isThing(h)) return { when: '', said: '', editable: false, became: [], onlyWords: true };
    return { when: atText(c, h), said: h.text ?? '', editable: h.by === c.w.me && onlyWords(c, h), became: becameRows(c, id), onlyWords: onlyWords(c, h) };
  },
  turn(c, { id }) { const h = c.s.get(id), d = h ? undefined : doubtOf(c, id); if (d) return d; return h && !isThing(h) ? turnOf(c, h) : { id, said: '', at: '', state: 'kept', became: [] }; },
  couldSay(c, { here }) {
    const hour = c.now.slice(11), notes = suggest(c, EXAMPLES.notes, EXAMPLES.alone.notes), first = !!c.s.haps().next().done, on = (go: Go | undefined): { hint: string; could: string[] } => {
      switch (go?.to) {
        case 'turn': { const r = replyOf(c.s.get(go.id) as Happening | undefined), of = r?.shows?.view === 'ahead' ? replyOf(c.s.get(r.shows.in.turn) as Happening | undefined) : undefined; return of?.look && !of.look.left && (!of.change || c.s.undone(of.change!)) ? { hint: L.hint[of.look.sure || of.look.way === 'no' ? 'look' : knowsNothing(c, of.look) ? 'promised' : of.look.told?.length ? 'moreTold' : 'look'], could: [] } : on(undefined); }
        case 'note': return { hint: L.hint.addNote, could: notes };
        case 'notes': return { hint: c.s.things().some((t) => t.role === 'note') ? L.hint.notes : L.hint.note, could: notes };
        case 'tasks': case 'task': return { hint: L.hint.any, could: suggest(c, EXAMPLES.tasks, EXAMPLES.alone.tasks) };
        case 'track': return { hint: go.add === 'new' || go.add === 'goal' || (!go.add && !(['line', 'goal'] as const).some((r) => c.s.things(r).some((t) => t.state !== 'dropped'))) ? L.hint.track : L.hint.any, could: suggest(c, EXAMPLES[go.page ?? 'goals'], EXAMPLES.alone[go.page ?? 'goals']) };
        case 'entries': case 'haveOwe': return { hint: asHere(c, EXAMPLES.money[0]), could: suggest(c, EXAMPLES.money, EXAMPLES.alone.money) };
        case 'health': return { hint: L.hint.any, could: suggest(c, EXAMPLES.body, EXAMPLES.alone.body) };
        case 'week': return { hint: c.model === 'yes' ? L.hint.week : EXAMPLES.alone.week[0], could: suggest(c, EXAMPLES.week, EXAMPLES.alone.week) };
        case 'known': case 'card': case 'fact': case 'you': return { hint: L.hint.any, could: suggest(c, EXAMPLES.you) };
        default: return first ? c.s.find('address') ? { hint: L.hint.begin, could: [] } : { hint: L.hint.any, could: [] } : { hint: L.hint.any, could: ours(c, hour) };
      }
    };
    return on(here);
  },
};
