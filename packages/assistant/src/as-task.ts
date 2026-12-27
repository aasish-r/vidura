// "Make it a task": a sentence that nobody understood becomes one, with the day and the hour that are in it. Fetched when somebody asks for it. turn.ts looks for danger first.
import { act } from './acts.ts';
import { cap } from './confirm.ts';
import { type Answer, type Hands } from './hands.ts';
import { type Voice } from './lines.ts';
import { Mask } from './mask.ts';
import { clocked } from './clock.ts';
import { doseIn, saysMedicine } from './medicine.ts';
import { saysNo } from './dose-alone.ts';
import { lastDayFor, type Read, read as readHere, hangs } from './reader.ts';
import { saysLength } from './remind.ts';
import { FRAMED, whenLeft } from './says-when.ts';
import { ending } from './shapes.ts';
import { CLOCK, carryOut, commit, doseSaid, gate, heardTaken, medicineAlone, namesOf, nearRules, several, silent, withWhen } from './turn.ts';

/** "On March 14" as "on 14 March", which is what reads the end of a sentence. */
const dayFirst = (s: string): string => s.replace(/\bon (jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?) (\d{1,2})(?=$|,? at \d)/i, 'on $2 $1');

/** Words about a medicine that is not to be taken, or was: no dose is made of those. */
const NOT_TAKEN = /\b(?:not|no|never|don'?t|stop\w*|skip\w*|took|taken|missed|forgot|had|doctor|ask\w*|side effects?|nahi+n?|mat|band|sin|sem|sans|ohne|senza|kein\w*|nicht|pas)\b/i;
const SOME_DAY = /\b(?:today|tomorrow|(?:mon|tues|wednes|thurs|fri|satur|sun)day|kal|parso)\b/i;
export async function made(text: string, h: Hands, v: Voice, keep: string): Promise<Answer> {
  if (saysLength(text) && !h.me.near) { const a = await (await nearRules())?.fromNowOn(text, undefined, h, v, keep); if (a && 'state' in a) return a; if (a) h = a; }   // "in 10 minutes", counted from now
  const words = text.replace(/[.!]+$/, ''), mask = new Mask(h.me);
  const here = await heardTaken(text, h.me) ?? readHere(text, { open: h.me.open.map((o) => o.name), today: h.me.today, medicines: h.me.medicines, names: namesOf(h.me), ...await lastDayFor(text) }), dose = here && (here.took || await several(here, text, h.me)) ? undefined : await medicineAlone(text, h); if (dose) return dose; const timely = here?.took ? null : await withWhen(here, text, h); if (timely && timely !== here) return carryOut({ ...timely, wide: true } as Read, text, h, mask, v, keep, []); if (here?.tier === 'pattern') return carryOut({ ...here, wide: true } as Read, text, h, mask, v, keep, []);
  const { takenApart, withoutAsking } = await gate(), bare = withoutAsking(words) || words, refused = saysMedicine(words) && (saysNo(words) || NOT_TAKEN.test(words)), e0 = refused ? null : ending(dayFirst(clocked(bare)), h.me.today), e = e0 && ((e0.time && hangs(e0.what)) || CLOCK.test(e0.what)) ? null : e0;   // "Buy milk at 5 pm, and call Asha at 8 pm": two hours in one line, and neither is the hour of the whole (#130)
  // "Buy milk on January 9 at 5 pm, and call Asha on Monday at 8 pm": two things, each with its own day and hour. Only where both halves are whole (#130).
  const halves = refused || saysMedicine(words) ? [] : bare.split(/,? and /i), two = halves.length === 2 ? halves.map((x) => ending(dayFirst(clocked(x.trim())), h.me.today)) : [];
  if (two.length && two.every((x) => x?.what && x.day && x.time && /\s/.test(x.what) && !hangs(x.what) && !whenLeft(x))) return carryOut({ acts: two.map((x) => act('task', { ...x!, what: cap(x!.what) })), unsure: 'none', tier: 'pattern', wide: true } as Read, text, h, mask, v, keep, []);
  // A medicine with no hour and no part of the day: only when.
  const drug = refused || NOT_TAKEN.test(words) || SOME_DAY.test(words) ? undefined : doseIn(act('task', { what: bare, repeat: 'daily' }), h.me.medicines, namesOf(h.me)); if (drug?.sure) return (await doseSaid()).aboutDose(text, h, takenApart(text, h.me.today, h.me.medicines, namesOf(h.me)), drug.name);
  // Words about a medicine that is not to be taken: they are kept as they stand, and no dose is made of them on any way.
  if (e?.time && (whenLeft(e) || FRAMED.test(text))) { const g = await withWhen(null, text, h, (s) => { const x = ending(clocked(withoutAsking(s) || s), h.me.today); return x?.what ? act('task', { ...x }) : null; }); if (g) return carryOut({ ...g, wide: true } as Read, text, h, mask, v, keep, []); }
  if (e?.what && (e.day || e.time || e.until || e.repeat)) return carryOut({ acts: [act('task', { ...e })], unsure: 'none', tier: 'pattern', wide: true } as Read, text, h, mask, v, keep, []);
  const a = await commit([{ do: 'task', what: refused ? words : cap(bare), when: {} }], h, v, keep, []);
  return silent(a, a.deeds, text, h, v, !refused && CLOCK.test(words));
}
