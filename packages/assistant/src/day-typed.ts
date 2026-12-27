// "Which day?" "Friday 5 pm." "Christmas." "In 3 days." Fetched only while that is asked, or where something is moved without a model.
import { addDays, dow } from '@vidura/core';
import { type Act, act, type Deed } from './acts.ts';
import { resolveDay, resolveWhen } from './days.ts';
import { saysNo } from './dose-alone.ts';
import type { Hands } from './hands.ts';
import { lastDayFor, read as readHere } from './reader.ts';
import { withWhen } from './turn.ts';
import { hoursIn } from './which.ts';

/** The answer to "Which day?", read by the rules that read a day in a sentence: it is put behind a name that nobody has, and only where that name is all that is left was it a day and nothing else. An hour beside it takes the place of the one that was said, but for a medicine, whose hour is asked by itself. */
export async function dayTyped(text: string, d: Deed, h: Hands): Promise<Deed['when'] | 'over' | undefined> {
  const t = text.replace(/[.!]+$/, '').replace(/,? (?:please|thanks)$/i, '').replace(/^on (?=\S)/i, ''), iso = resolveDay(t, h.me.today)?.day === t, hour = !iso && !/^\d{1,2}[/.-]\d{1,2}(?:[/.-]\d{2,4})?$/.test(t) && hoursIn(t).length > 0, of = 'Zed'; if (saysNo(t)) return undefined;
  let a: Act | undefined;
  for (const on of iso ? [] : ['', 'on ']) { const s = `Remind me to call ${of} ${on}${t}${hour ? '' : ' at 5 pm'}`, r = await withWhen(readHere(s, { today: h.me.today, open: [], medicines: [], names: [of], ...await lastDayFor(s) }), s, h), figures = /^(?:on )?\d{1,2}[/-]\d{1,2}(?!\p{L})/iu.test(t) && !r?.both ? r?.could?.[0] : undefined, x = figures && r ? { ...r.acts[0], day: figures } : r?.acts[0];   // "5/1" as the answer: it was asked once, so the way of the country decides, and the line names the day (#130)
    if (r && (!r.lost || figures) && !r.dates && !r.over && r.acts.length === 1 && x?.day && !x.repeat && !x.until && x.what.toLowerCase() === `call ${of}`.toLowerCase()) { a = x; break; } }
  if (!iso && !a) return undefined; const got = resolveWhen({ ...act('task', { ...a, ...(iso ? { day: t } : {}) }), ...(hour ? {} : { time: '' }) } as Act, { today: h.me.today, now: h.me.now, said: t }).when; if (!got.day || got.day < h.me.today || (hour && d.dose)) return undefined;
  const { week, month: _, ...rest } = d.when, day = week && got.day < week && resolveDay(t.toLowerCase().split(' ')[0], h.me.today) ? addDays(week, (dow(got.day) + 6) % 7) : got.day, at = got.at ?? (got.part ? undefined : rest.at); if (at && `${day}T${at}` <= h.me.now) return 'over';
  return got.at || got.part ? { ...rest, at: undefined, part: undefined, ...got, day } : { ...rest, day };
}
