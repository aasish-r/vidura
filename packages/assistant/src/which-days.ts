// Which of its days somebody means who moves, ends or marks a thing that comes again (#75, 11 to 13). It was a part of turn.ts, and uses what stands there.
// A file of its own, fetched with right-one.ts, which it asks. When it does not come nothing is changed.
import { addDays, type Day, dow, fold } from '@vidura/core';
import { type Deed } from './acts.ts';
import { cap, plainVoice, whenText } from './confirm.ts';
import { type Hands, type Named, type Option, type Pending } from './hands.ts';
import { say, type Voice } from './lines.ts';
import { rhythmText } from './rhythm.ts';
import { type Beside, type Standing } from './right-one.ts';
import { daysSaid, type Plan, rightOne, whichDay } from './turn.ts';

/** Which days of a thing are cancelled or moved, once it is known which thing. A sentence that names it comes here, and so does a tap on "Yoga, Friday" when two fitted: the days are decided the same way, and said the same way. True: it is settled, asked or said. Otherwise `d` goes on as it is. */
export async function whichDays(d: Deed, when: Deed['when'], one: Named, how: Standing | undefined, said: string, h: Hands, v: Voice, p: Pick<Plan, 'deeds' | 'also' | 'line' | 'lost'>, wonder: (text: string, options: Option[], pending?: Pending) => void, called: Beside, bad = false): Promise<boolean> {
  const { exceptIn, fromThen, leftOutOf, movedFrom, spanOf, takenOff } = await rightOne();
  const date = (x: string) => whenText({ day: x as Day }, h, v), spell = (w: Deed['when']) => (w.untilDay ? rhythmText({ ...(w.day ? { from: w.day } : {}), until: w.untilDay }, v.other ?? v.lang ?? 'en', date) : whenText(w, h, v) || date(h.me.today));
  const absent = (w: Deed['when']) => { p.also = [...p.also ?? [], { thing: cap(one.name), day: spell(w) }]; }, leaveIt = { key: 'leave', label: say('leaveIt', {}, v) }, mine = { ...d, id: one.id, what: one.name };
  // "Move yoga to 8 pm except on 6 January", "Cancel yoga except on 8 January": the day that is left out is never the one that goes. What cannot be filed is said back.
  const places = d.do === 'move' || d.do === 'drop' ? (await daysSaid()).placesIn(said, h.me.today).places : [], out = leftOutOf(said, places, called), kept = out === 'unread' ? out : out.filter((x) => (d.do !== 'drop' || !x.no || when.day !== x.from || !!when.untilDay) && (!x.shared || how?.turns.some((t) => t.day >= x.from && t.day <= x.to)));   // "Yoga not on Wednesday" is the cancelling itself
  // What was not done is said, also beside what was.
  const unread = () => { p.line = say('couldNotFile', {}, plainVoice(v)); p.lost ??= (kept.length ? exceptIn(said, true) : undefined) ?? said.split(/[,;!?।]|\.\s/).find((x) => fold(x).includes(fold(called.as)))?.trim() ?? said; return true; };
  // "But" alone leaves nothing out of a move: "Move yoga to Thursday, but on Friday I travel".
  if (how?.turns.length && kept.length && (d.do === 'move' ? kept === 'unread' || !when.day || !!exceptIn(said) : !how.repeats)) return unread();
  if (how && d.do === 'drop' && !how.repeats) { const span = spanOf(when, h.me.today); if (span && how.turns.length && !how.turns.some((t) => t.day >= span[0] && t.day <= span[1])) { absent(when); return true; } }
  else if (how && d.do === 'drop' && !bad) {
    const off = takenOff(when, said, one.name, how, places, h.me.today, kept), stays = 'span' in off ? off.but ?? [] : [], within = ([a, b]: [Day, Day]) => how.turns.filter((t) => t.day >= a && t.day <= b && !stays.some(([x, y]) => t.day >= x && t.day <= y));
    // The time as it is said back: a week or a month by its name when it is a whole one, and one day by its date.
    const g = spanOf(when, h.me.today), month = (a: Day, b: Day) => a.endsWith('-01') && a.slice(0, 7) === b.slice(0, 7) && (b.endsWith('-31') || addDays(b, 1).slice(0, 7) !== a.slice(0, 7)), then = (a: Day, b: Day): Deed['when'] => (g && g[0] === a && g[1] === b ? when : month(a, b) ? { month: a.slice(0, 7) } : b === addDays(a, 6) && dow(a) === 1 && a <= addDays(h.me.today, 7) && !/\d/.test(said) ? { week: a } : b !== a ? { ...(a === h.me.today ? {} : { day: a }), untilDay: b } : { day: a });
    const few = (ts: typeof how.turns): Pick<Deed, 'off'> => (ts.length > 1 ? { off: { first: ts[0].day, last: ts.at(-1)!.day } } : {}), all = (ts: typeof how.turns): Pick<Deed, 'off'> => (how.last ? few(ts) : ts[0] ? { off: { first: ts[0].day } } : {});
    const only = (x: [Day, Day]): Deed => ({ ...mine, when: then(...x), turns: within(x).map((t) => t.id), ...(stays.length ? { but: stays } : {}), ...few(within(x)) }), onward = (a: Day): Deed => ({ ...mine, when: g?.[0] === a ? when : a.endsWith('-01') ? { month: a.slice(0, 7) } : { day: a }, from: a, ...all(how.turns.filter((t) => t.day >= a)) }), over = (a: Day) => !how.turns.some((t) => t.day >= a) && !!how.last;
    if ('unread' in off) return unread();
    if ('ask' in off) {
      // A button for more than one day names the first and the last of them, before anything is taken away.
      const day = (x: Deed) => (x.off?.last ? spell({ day: x.off.first, untilDay: x.off.last }) : spell(x.when)), start = (x: Deed) => date(x.off?.first ?? how.turns.find((t) => t.day >= x.from!)?.day ?? x.from!), options = off.ask.flatMap((x, i): Option[] => x.span ? (within(x.span).length ? [{ key: `only${i}`, label: say('onlyThen', { day: day(only(x.span)) }, v), deeds: [only(x.span)] }] : []) : over(x.on!) ? [] : [{ key: `on${i}`, label: say('fromThen', { day: start(onward(x.on!)) }, v), deeds: [onward(x.on!)] }]);
      if (options.length) wonder(off.ask.some((x) => x.on) ? say('onlyOrOn', {}, v) : say('whichOne', {}, v), [...options, leaveIt]); else absent(when); return true;
    }
    if ('on' in off) { if (over(off.on)) { absent(onward(off.on).when); return true; } p.deeds.push(onward(off.on)); return true; }
    if ('all' in off) Object.assign(d, all(how.turns));
    if ('span' in off) { if (stays.length && !within(off.span).length && how.turns.some((t) => t.day >= off.span[0] && t.day <= off.span[1])) { p.line = say('kept', {}, plainVoice(v)); return true; } if (!within(off.span).length) { absent(only(off.span).when); return true; } p.deeds.push(only(off.span)); return true; }
  }
  if (how?.turns.length && d.do === 'move') {
    const read = (await daysSaid()).placesIn(said, h.me.today, when.day);
    // Nothing is moved into the past: "to last Friday" leaves the day to be asked.
    if (when.day && when.day < h.me.today) { const { day: _, ...open } = when, q = await whichDay({ ...mine, when: open }, said, h, v); wonder(q.text, q.options, q.pending); return true; }
    // "Yoga on 6 January to 8 pm", and the reader gave the hour alone: that day's, and not every one of them.
    const { week, month, ...hour } = when, whole = week || month ? read.places.find((y) => y.whole && (y.from === week || y.from.slice(0, 7) === month)) : undefined, its = !!whole && /^(?:s|to|a|al|auf|ka|ki|ke|ko)$/.test(whole.ahead[0] ?? '');
    // "To next week at 8 pm": no day is said yet, and an hour alone would move every one of them.
    if (!when.day && (week || month) && (when.at || when.part) && !its) { const q = await whichDay({ ...mine, when }, said, h, v); wonder(q.text, q.options, q.pending); return true; }
    if (how.repeats && !when.day && (when.at || when.part) && read.places.length) {
      const ts = [...new Map(read.places.flatMap((y) => how.turns.filter((t) => t.day >= y.from && t.day <= y.to)).map((t) => [t.id, t])).values()], to = (t: (typeof ts)[number]): Deed => ({ ...mine, turns: [t.id], when: { ...hour, day: t.day } });
      if (read.places.some(fromThen)) return unread();
      if (!ts.length) { absent({ day: read.places[0].from }); return true; } if (ts.length > 1) { wonder(say('whichOne', {}, v), [...ts.slice(0, 5).map((t, i) => ({ key: `o${i + 1}`, label: `${one.name}, ${h.f.day(t.day, { from: h.me.today })}`, deeds: [to(t)] })), leaveIt]); return true; }
      p.deeds.push(to(ts[0])); return true;
    }
    const m = movedFrom(when, how, how.repeats && when.day ? read : { places: [], loose: [] }, h.me.today); if (m.none) { absent({ day: m.none }); return true; } if (m.turn) d.turns = [m.turn.id];
    if (m.days) { wonder(say('whichDay', { thing: one.name }, v), [...m.days.map((day, i) => { const w = { ...when, day }, from = movedFrom(w, how, { ...read, places: read.places.map((x) => (x.from === when.day && x.twice ? { ...x, from: day, to: day, twice: undefined } : x)) }, h.me.today).turn; return { key: `o${i + 1}`, label: h.f.day(day, { from: h.me.today }), deeds: [{ ...mine, when: w, ...(from ? { turns: [from.id] } : {}) }] }; }), leaveIt]); return true; }
    if (m.ask) { wonder(say('whichOne', {}, v), [...m.ask.map((t, i) => ({ key: `o${i + 1}`, label: `${one.name}, ${h.f.day(t.day, { from: h.me.today })}`, deeds: [{ ...mine, turns: [t.id] }] })), leaveIt]); return true; }
  }
  return false;
}
