// What the one reader is given beside the sentence (#192): the day written out, and what is on record, each with an id. Only lists from the person's own records, and no reading of what they said.
import { addDays, type Clock, type Day } from '@vidura/core';
import type { Input } from './jobs.ts';

export interface OnRecord {
  now: string; currency: string; hours?: string; people: { name: string; is?: string; also?: string[] }[]; medicines: { name: string; whose?: string; times: Clock[]; days?: string; until?: Day; today?: string }[]; open: { name: string; note?: string }[]; goals: { name: string; note?: string }[]; before?: string[];
}
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], line = (s: string): string => s.replace(/\s+/g, ' ').trim(), weekday = (d: Day): string => WD[new Date(`${d}T00:00:00Z`).getUTCDay()];
/** The ids stand for the place in each list, so that the app can find the record again. */
export function given(r: OnRecord, said: string): { input: Input<'act'>; ids: Set<string> } {
  const today = r.now.slice(0, 10) as Day, ids = new Set<string>(), list = <T>(all: T[], mark: string, most: number, say: (x: T) => string, max: number): string => { let out = ''; for (const [i, x] of all.slice(0, most).entries()) { const row = `${mark}${i + 1} ${line(say(x)).slice(0, 160)}`; if (out.length + row.length + 1 > max) break; out += `${out ? '\n' : ''}${row}`; ids.add(`${mark}${i + 1}`); } return out; };
  const days = Array.from({ length: 24 }, (_, i) => addDays(today, i - 9)).map((d) => `${weekday(d)} ${d}${d === today ? ' (today)' : ''}`).join(', ');
  const people = list(r.people, 'P', 40, (p) => `${p.name}${p.is ? `, ${p.is}` : ''}${p.also?.length ? `, also called ${p.also.join(' or ')}` : ''}`, 1150).replaceAll('\n', '; ');
  return { ids, input: {
    now: `${weekday(today)} ${today}, ${r.now.slice(11, 16)}`, days, currency: r.currency, ...(r.hours ? { hours: line(r.hours).slice(0, 80) } : {}), ...(people ? { people } : {}),
    medicines: list(r.medicines, 'M', 20, (m) => `${m.name}, ${m.whose ? `for ${m.whose}` : 'their own'}, ${m.times.join(' and ')}, ${m.days ?? 'every day'}${m.until ? ` until ${m.until}` : ''}${m.today ? `; today: ${m.today}` : ''}`, 1600) || 'none',
    open: list(r.open, 'T', 40, (t) => `${t.name}${t.note ? `, ${t.note}` : ''}`, 2400), goals: list(r.goals, 'G', 10, (g) => `${g.name}${g.note ? `, ${g.note}` : ''}`, 800),
    before: (r.before ?? []).map((x) => line(x).slice(0, 260)).slice(-3).join('\n'), said: line(said).slice(0, 1200),
  } };
}
