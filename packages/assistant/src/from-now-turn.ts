// A time counted from now, and what is said right after a reminder: "in 3 minutes" in any place of the sentence, "remind me to call Asha" with near hours to tap, "cancel that", "no, 5 minutes" (decision 182).
// Whatever may be about danger never comes here: turn.ts looks at that first (`weighs`).
// A file of its own, fetched only for a sentence that speaks of minutes or hours, asks to be reminded, or follows a reminder. When it does not come, the hours are asked for as before. It uses what stands in turn.ts.
import { addDays } from '@vidura/core';
import type { Act, Deed, Reading } from './acts.ts';
import { cap, plainVoice } from './confirm.ts';
import { daySaid } from './daywords.ts';
import { hoursSaid } from './dose-alone.ts';
import type { Answer, Asks, Hands, Me, Option, Pending } from './hands.ts';
import { LONGEST } from './door.ts';
import { readyFor, say, type Voice, voiceFor } from './lines.ts';
import { mealPart } from './meals.ts';
import { namedIn, namesOne, saysMedicine, timesADay } from './medicine.ts';
import { DOING } from './phrase.ts';
import type { Read } from './reader.ts';
import { saysLength } from './remind.ts';
import { saysWhen } from './says-when.ts';
import * as soon from './soon.ts';
import { maybeSpent } from './spent.ts';
import { nothing } from './shared.ts';
import { ask, commit, filed, none, turn, wants } from './turn.ts';

/** What somebody wants to be told of, and no sentence of its own: "Paid 500 for petrol" and "slept at 11" are filed as what they are, and the question stays. */
const TELLS = /^(?:i|i'm|i've|we|had|took|taken|slept|ate|drank|went|came|paid|spent|got|gave|bought|sold|lost|felt|woke|ran|walked|did|done|finished|met|saw|weight|bp|sugar|mood)(?!\p{L})|(?<!\p{L})(?:khaya|khayi|khaye|piya|liya|li|soya|soyi|gaya|gayi|kiya|kiye|diya|diye|kharch|hua|hui|tha|thi|tinnanu|taganu|vesukunna\p{L}*)[.! ]*$/iu;
export const isNamed = (text: string, here: Read | null, me: Me): boolean => (here ? here.acts.every((a) => a.do === 'task' && !a.day && !a.time && !a.repeat && !a.until) : !TELLS.test(text) && !(maybeSpent(text, me.currency) && !DOING.test(text)));
/** "What shall I remind you of then?" "Water the plants." The minutes run from the first sentence. When they are over, a new time is asked for. */
export async function joined(text: string, asked: Extract<Pending, { need: 'what' }>, h: Hands, v: Voice, keep: string): Promise<Answer> {
  const what = text.replace(/[.!]+$/, '').replace(/^(?:to|for|about) /iu, ''), me: Me = { ...h.me, asked: undefined }, minutes = asked.since && soon.soonIn(asked.said)?.minutes, at = minutes ? inTime(minutes, { ...me, since: asked.since }) : undefined;
  if (at && `${at.day}T${at.at}` <= me.now.slice(0, 16)) { const a = await turn(`${v.lang === 'hi' ? `${what} yaad dilana` : `Remind me to ${what}`}`, { ...h, me }); return { ...a, keep, answers: true, ...(a.question && a.deeds.length && !a.deeds[0].dose ? { question: { ...a.question, text: `${say(at.day === me.now.slice(0, 10) ? 'hourGone' : 'dayGone', { time: h.f.clock(`${at.day}T${at.at}`) }, plainVoice(v))} ${a.question.text}` } } : {}) }; }
  return { ...await turn(`${what} ${asked.said}`.slice(0, LONGEST), { ...h, me: { ...me, ...(asked.since ? { since: asked.since } : {}) } }), keep, answers: true };
}
/** "Cancel that" and "no, 5 minutes", right after something was made to ring. It stops or moves, or the answer says that it still rings: nobody may believe otherwise. */
export async function changedMind(text: string, all: NonNullable<Me['reminds']>, h: Hands, v: Voice, keep: string): Promise<Answer | undefined> {
  const { cancels, corrects, namesDay } = soon;
  // "No, 5 Minuten" is too short to tell a language by. The sentence that made the reminder says it.
  await readyFor(all[0].said); v = voiceFor(h.me.address, text).lang === 'hi' ? v : voiceFor(h.me.address, all[0].said); const quiet = plainVoice(v); if (all.some((r) => r.is === 'dose')) { const [r] = all;
    // "Stop reminding me" ends no medicine. It is said that it rings on, and not that nothing rings.
    return all.length === 1 && r.rings && cancels(text) && !soon.takesOff(text) && /remind|yaad|याद|gurth?u|గుర్తు/iu.test(text) ? { ...nothing(keep), state: 'done', line: say('ringsOn', { thing: cap(r.name), times: h.f.clock(r.at) }, quiet) } : undefined;
  }
  // An appointment does not ring. Only words that take it off itself do so; "stop reminding me" and "never mind" leave it where it is, and the answer says that.
  if (cancels(text) && all.some((r) => r.is === 'event') && !soon.takesOff(text)) return { ...nothing(keep), state: 'done', line: all.map((r) => say('staysAt', { thing: cap(r.name), when: `${h.f.day(r.at.slice(0, 10) as Parameters<Hands['f']['day']>[0], { from: h.me.today })}, ${h.f.clock(r.at)}` }, quiet)).join(' ') };
  if (cancels(text)) { const deeds = all.map((r): Deed => ({ do: 'drop', what: r.name, id: r.id, when: {} })), { change } = await h.commit(deeds); return { ...nothing(keep), state: 'done', line: say(all.some((r) => r.is === 'event') ? 'dropped' : 'ringOff', { thing: all.map((r) => cap(r.name)).join(', ') }, quiet), deeds, change }; }
  const rest = corrects(text), [r] = all; if (!rest || all.length > 1 || r.is === 'again') return undefined;
  // The same sentence once more with the other time, read by the same rules. Nothing is filed by it: only the hour is taken from it.
  let got: Deed[] | undefined; const { since: _, last: __, asked: ___, asks: ____, reminds: _____, here: ______, ...me } = h.me, name = r.name.charAt(0).toLowerCase() + r.name.slice(1), other = REMINDS[v.other ?? ''] ?? (v.lang === 'hi' ? (n: string, t: string) => `${n} ${t} yaad dilana` : (n: string, t: string) => `Remind me to ${n} ${t}`);
  const a = await turn(r.is === 'event' ? `${r.name} ${rest}` : other(name, rest), { ...h, me, step: () => {}, send: async () => ({ ok: false, why: 'no' }), commit: async (deeds) => { got ??= deeds; return { change: '-' }; } }), d = got?.[0];
  if (a.state !== 'done' || got?.length !== 1 || !d || d.do !== (r.is === 'event' ? 'event' : 'task') || d.dose || d.repeat || !d.when.at || d.what.toLowerCase() !== r.name.toLowerCase()) return undefined;
  const now = h.me.now, ahead = r.at.slice(0, 10) > now.slice(0, 10) && !namesDay(rest) ? r.at.slice(0, 10) as NonNullable<Deed['when']['day']> : undefined, day = ahead ?? d.when.day ?? (`${now.slice(0, 10)}T${d.when.at}` > now ? now.slice(0, 10) as NonNullable<Deed['when']['day']> : addDays(now.slice(0, 10), 1)); if (`${day}T${d.when.at}` <= now.slice(0, 16)) return undefined;
  // The line comes from what was changed, and not from the reading above: that one knew no day and would say "today".
  return commit([{ do: 'move', what: r.name, id: r.id, when: { ...d.when, day }, sure: true }], h, v, keep, []);
}
const REMINDS: Record<string, (name: string, time: string) => string> = { es: (n, t) => `Recuérdame ${n} ${t}`, pt: (n, t) => `Me lembre de ${n} ${t}`, fr: (n, t) => `Rappelle-moi de ${n} ${t}`, de: (n, t) => `Erinnere mich ${t} an ${n}`, it: (n, t) => `Ricordami di ${n} ${t}` };
export async function fromNowOn(text: string, asked: Pending | undefined, h: Hands, v: Voice, keep: string): Promise<Answer | Hands> {
  const x = soon.soonIn(text), me = h.me; if (!x || wants(text, me)) return h;
  if (asked?.need === 'time' && !x.what && !asked.times && !(asked.deed.repeat && !asked.deed.dose)) { const { repeat: _, days: __, ...deed } = asked.deed; return { ...await filed([...(asked.beside ?? []), { ...deed, when: inTime(x.minutes, me), sure: true }], asked, h, plainVoice(v), keep, asked.filed ? me.askedChange : undefined), answers: true }; }
  const drug = saysMedicine(text) || namesOne(text) || namedIn(text, me.medicines ?? []).length > 0 || TAKEN_IN.test(text), next: Hands = { ...h, me: { ...me, near: { minutes: x.minutes, what: x.what, now: x.now, marked: x.marked, asked: x.asked } } };
  if (drug || mealPart(text)) return drug ? next : h; if (x.now && !x.what) { const a = ask({ need: 'what', said: text, when: true, since: me.now }, v, nothing(keep)); return { ...a, question: { ...a.question!, rings: [inTime(x.minutes, me).at] } }; } if (!x.sure) return next;
  return commit([{ do: 'task', what: x.what, when: inTime(x.minutes, me), sure: true }], h, v, keep, []);
}
/** What is swallowed goes the way of every medicine, also where no list knows its name: "take Pan 40". "Take out the bin" is no such thing. */
const TAKEN_IN = /(?<!\p{L})(?:take|taking) (?!out|off|down|away|care|the|a|an|my (?!tab|pill|med)|\p{L}+ (?:out|to|from))\p{L}|(?<!\p{L})(?:kadha|kaadha|kashayam|kashaya|ors)(?!\p{L})|काढ़ा|కషాయం/iu;
export const inTime = (minutes: number, me: Me): { day: NonNullable<Deed['when']['day']>; at: NonNullable<Deed['when']['at']> } => { const from = me.since ?? me.now, all = +from.slice(11, 13) * 60 + +from.slice(14, 16) + minutes, two = (n: number) => String(n).padStart(2, '0'); return { day: addDays(from.slice(0, 10), Math.floor(all / 1440)), at: `${two(Math.floor(all / 60) % 24)}:${two(all % 60)}` as NonNullable<Deed['when']['at']> }; };
/** What somebody wants in three minutes has to ring. An appointment does not, so "stretch in 20 minutes" is something to do. The dentist in two hours stays an appointment. */
const MEETING = /(?<!\p{L})(?:dentist|doctor|dr|meeting|call with|appointment|exam|interview|train|flight|bus|cab|taxi|match|film|movie|class|lesson|party|wedding|lunch|dinner|breakfast)(?!\p{L})/iu;
/** "Water comes in 1 hour" and "home in 10 minutes" tell something, and ask for no ring. */
const TO_DO_NOW = { test: (s: string): boolean => (DOING.test(s) || /^(?:stretch|rest|sleep|walk|breathe|switch|turn|stir|flip|unload|charge|iron|start|stop|lock|open|close|shut|go|leave|have|take|drink|eat|call|check|move|get)(?!\p{L})/iu.test(s)) && !/^\S+ (?:comes?|is|was|are|will|closes|opens|starts|arrives|reaches|ends)(?!\p{L})/iu.test(s) };
export function ringing<T extends Reading | null>(r: T, me: Me): T { const [a] = r?.acts ?? []; return r && me.near?.now && r.acts.length === 1 && a.do === 'event' && a.time && !a.repeat && !MEETING.test(a.what) && TO_DO_NOW.test(a.what) ? { ...r, acts: [{ ...a, do: 'task' as const }] } : r; }
/** The hour that was filed is the one that the phone worked out itself. */
export const certain = (a: Answer, me: Me): Answer => { const [d] = a.deeds, at = me.near?.now ? inTime(me.near.minutes, me) : undefined; return at && a.deeds.length === 1 && d.do === 'task' && !d.dose && !d.repeat && d.when.day === at.day && d.when.at === at.at ? { ...a, deeds: [{ ...d, sure: true }] } : a; };
const TOO_OFTEN = /(?<!\p{L})(?:every|each|daily|roz|rozana|har|again|then|हर|रोज़?|starting|start)(?!\p{L})/iu;
/** "In about 20 minutes to take my tablet": that time comes first among the hours, for one dose. */
export function heardDose(a: Answer | undefined, h: Hands): Answer | undefined {
  const near = h.me.near, q = a?.question, d = q?.options.flatMap((o) => (o.deeds?.length === 1 && o.deeds[0].dose ? o.deeds : []))[0] ?? (q?.pending?.need === 'time' && q.pending.deed.dose && !q.pending.times ? q.pending.deed : undefined); if (!a || !near || near.now || !near.marked || !q || !d) return a; const { repeat: _, days: __, ...once } = d, at = inTime(near.minutes, h.me), v = voiceFor(h.me.address, a.keep);
  return { ...a, question: { ...q, options: [{ key: 'said', label: `${inWords(near.minutes, v)}, ${h.f.clock(`${at.day}T${at.at}`)}`, deeds: [{ ...once, when: at }], soon: { minutes: near.minutes, at: true } }, ...q.options] } };
}
/** "Take my BP tablet in 20 minutes": once, at an hour that the clock gives. Counted from a meal, or with how often it comes, it is not from now. */
export async function soonDose(text: string, me: Me): Promise<string> {
  if (!(saysWhen(text) || saysLength(text)) || TOO_OFTEN.test(text) || mealPart(text) || timesADay(text)) return text; // What was heard and is not certain is taken out, so that no rule makes an hour of its figures: it is offered instead (`heardDose`).
  const x = soon.soonIn(text); if (!x) return text; if (!x.now || !x.alone) return x.alone && x.marked ? x.rest : text; const at = inTime(x.minutes, me);
  return `${x.rest.replace(/[ ,.!]+$/, '')}${at.day === me.today ? (/\p{Script=Devanagari}|(?:baad|mein|me)(?!\p{L})/iu.test(text) ? ' aaj' : ' today') : at.day === addDays(me.today, 1) ? ' tomorrow' : ` ${at.day}`} at ${at.at}`;
}
/** No hour was said, or none that is certain. What was heard comes first, then what is near, and no hour is proposed that is far away as if there were no other. */
export function nearFirst(p: Extract<Pending, { need: 'time' }>, h: Hands, v: Voice, gone?: string): Asks {
  const me = h.me, { since: _, ...fresh } = me, heard = me.near, now = me.now.slice(11, 16), today = me.now.slice(0, 10), put = (key: string, label: string, when: Deed['when'], soon?: Option['soon'], what?: string): Option => ({ key, label, deeds: [...(p.beside ?? []), { ...p.deed, ...(what ? { what } : {}), when, sure: true }], instead: true, ...(soon ? { soon } : {}) });
  if (heard?.marked && heard.what && !p.beside) p = { ...p, deed: { ...p.deed, what: heard.what } }; else { const what = p.deed.what.replace(/,? (?:in|after) (?:a few|some|a couple of|a little|[\d:.]+) ?(?:seconds?|secs?|minutes?|mins?|hours?|hrs?|while|bit)$/iu, ''); if (what && what !== p.deed.what) p = { ...p, deed: { ...p.deed, what } }; }
  const own = heard && inTime(heard.minutes, me), evening = now < '17:30' ? '18:00' : now < '20:30' ? '21:00' : undefined, early = now < '05:00', clock = (at: string) => h.f.clock(`${today}T${at}`);
  const options = [...(own && heard ? [put('said', `${inWords(heard.minutes, v)}, ${clock(own.at)}`, own, { minutes: heard.minutes, at: true }, heard.what)] : [put('n10', inWords(10, v), inTime(10, fresh), { minutes: 10 })]), ...(heard?.minutes === 60 ? [] : [put('n60', inWords(60, v), inTime(60, fresh), { minutes: 60 })]),
    ...(evening && !early ? [put(`h${evening.slice(0, 2)}`, say('thisEvening', { time: clock(evening) }, v), { day: today, at: evening })] : []), put('h09', say(early ? 'thisMorning' : 'tomorrowMorning', { time: clock('09:00') }, v), { day: early ? today : addDays(today, 1), at: '09:00' })];
  // An hour that was heard rings the question itself, if nobody has answered by then. Hours that nobody said do not.
  const pending = { ...p, rings: own ? [own.at] : [] } as Pending; return { text: [gone, say('ringsNot', {}, plainVoice(v))].filter(Boolean).join(' '), options: [...options, { key: 'other', label: say('anotherTime', {}, v), pending }, ...none(p, v)], pending, rings: own ? [own.at] : [] };
}
const inWords = (m: number, v: Voice): string => m === 1 ? say('inOneMinute', {}, v) : m < 60 ? say('inMinutes', { n: `${m}` }, v) : m === 60 ? say('inOneHour', {}, v) : m % 60 === 0 ? say('inHours', { n: `${m / 60}` }, v) : say('inHoursMinutes', { h: `${Math.floor(m / 60)}`, n: `${m % 60}` }, v);
export const changes = soon.changes;
/** What a tap on such a button means now: the minutes run from the tap, and an hour that has passed since is said, and asked for once more. */
export function tapped(o: Option, h: Hands, v: Voice): Option | { question: Asks } {
  const deeds = o.deeds!, i = deeds.length - 1, d = deeds[i], now = h.me.now.slice(0, 16), again = (): { question: Asks } => ({ question: nearFirst({ deed: { ...d, when: {}, sure: undefined }, need: 'time', filed: true, ...(i ? { beside: deeds.slice(0, i) } : {}) }, h, v, say(d.when.day === now.slice(0, 10) ? 'hourGone' : 'dayGone', { time: h.f.clock(`${d.when.day}T${d.when.at}`) }, plainVoice(v))) });
  if (o.soon && !o.soon.at) return { ...o, deeds: deeds.with(i, { ...d, when: inTime(o.soon.minutes, h.me) }) };
  return (o.soon || (d.sure && !d.dose && !d.repeat)) && d.when.day && d.when.at && `${d.when.day}T${d.when.at}` <= now ? again() : o;
}
