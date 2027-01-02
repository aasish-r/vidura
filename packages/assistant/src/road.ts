// What the one reader is given beside the sentence (#192): the day written out, and what is on record, each with an id. Only lists from the person's own records, and no reading of what they said.
import { addDays, type Clock, type Day } from '@vidura/core';
import type { Id } from '@vidura/core';
import { type Input, SCREEN } from './jobs.ts';
import { contacts, nobodys } from './mask.ts';
import { type Memory, written } from './memories.ts';
import { plainForm } from './plain.ts';

export interface OnRecord {
  now: string; currency: string; hours?: string; people: { name: string; is?: string; also?: string[] }[]; medicines: { name: string; whose?: string; times: Clock[]; days?: string; until?: Day; /** For that one day. Said in an answer, and not to the AI, which has read "until" since the beginning. */ once?: true; next?: string; today?: string }[]; open: { name: string; note?: string }[]; goals: { name: string; note?: string }[]; before?: string[]; /** Only so that they can be hidden: they stand on no list. */ places?: string[]; /** What goes along of what Vidura knows. */ memories?: readonly Memory[]; /** What they are looking at. */ screen?: OnScreen; /** Which sign on the list of people is this person's. */ signOf?: (who: string) => string | undefined; /** Their own name, for the same reason. */ name?: string;
}
/** One line of a page, in the order in which it is seen. `sign`: what it goes by, where it stands for a record or a button. `name` is left out where a list names it already. `of`: the records it was drawn from. */
export interface SeenRow { /** In front of a question, in our words alone: "Q1 asks, about S1". */ head?: string; sign?: string; name: string; more?: string; of: Id[] }
/** `hide`: names that a bank wrote, the person's own among them, and the numbers of accounts. They go under signs, and so they do in the sentence. */
export interface OnScreen { page: string; rows: SeenRow[]; hide: string[] }
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], line = (s: string): string => s.replace(/\s+/g, ' ').trim(), weekday = (d: Day): string => WD[new Date(`${d}T00:00:00Z`).getUTCDay()];
/** Of a long page only the beginning goes, so no more of it is looked through. It ends between two words, or half a number would be none. */
const beginning = (words: string): string => { const s = line(words); return s.length > 4000 ? s.slice(0, s.lastIndexOf(' ', 4000) + 1 || 4000) : s; };
/** The ids stand for the place in each list, so that the app can find the record again. */
export function given(open: OnRecord, words: string, hide = false): { input: Input<'act'>; ids: Set<string>; shown<T>(x: T): T; /** The last words that go along, where the rest found no room. */ cut?: string; /** The memories that went, a line each. */ along: Memory[]; /** The records behind each line of the page that went. */ seen: Id[][] } {
  const { r, said, shown, sign } = hide ? hidden(open, beginning(words)) : { r: open, said: words, shown: <T>(x: T): T => x, sign: (s: string): string => s };
  const today = r.now.slice(0, 10) as Day, ids = new Set<string>(), list = <T>(all: T[], mark: string, most: number, say: (x: T) => string, max: number): string => { let out = ''; for (const [i, x] of all.slice(0, most).entries()) { const row = `${mark}${i + 1} ${line(say(x)).slice(0, 160)}`; if (out.length + row.length + 1 > max) break; out += `${out ? '\n' : ''}${row}`; ids.add(`${mark}${i + 1}`); } return out; };
  const days = Array.from({ length: 24 }, (_, i) => addDays(today, i - 9)).map((d) => `${weekday(d)} ${d}${d === today ? ' (today)' : ''}`).join(', ');
  const people = list(r.people, 'P', LISTED, (p) => `${p.name}${p.is ? `, ${p.is}` : ''}${p.also?.length ? `, also called ${p.also.join(' or ')}` : ''}`, 1150).replaceAll('\n', '; ');
  const whole = line(said), room = 1200, goes = whole.length > room ? whole.slice(0, whole.lastIndexOf(' ', room) + 1 || room).trim() : whole;
  const along = r.memories ? written(r.memories, sign, (who) => { const p = open.signOf?.(who); return p && ids.has(p) ? p : undefined; }) : [];
  const rest = { medicines: list(r.medicines, 'M', 20, (m) => `${m.name}, ${m.whose ? `for ${m.whose}` : 'their own'}, ${m.times.length ? `${m.times.join(' and ')}, ` : ''}${m.days ?? 'every day'}${m.until ? ` until ${m.until}` : ''}${m.next ? `, then ${m.next}` : ''}${m.today ? `; today: ${m.today}` : ''}`, 1600) || 'none',
    open: list(r.open, 'T', 40, (t) => `${t.name}${t.note ? `, ${t.note}` : ''}`, 2400), goals: list(r.goals, 'G', 20, (g) => `${g.name}${g.note ? `, ${g.note}` : ''}`, 800) };
  // The page comes after the lists: what one of them names already stands here by its sign alone.
  const seen: Id[][] = []; let screen = ''; if (r.screen?.rows.length) { const had = new Set(ids); screen = `page: ${line(r.screen.page).slice(0, 100)}`; seen.push([]); for (const x of r.screen.rows) { const row = [x.head ? `${x.head}:` : x.sign ?? '-', [x.sign && had.has(x.sign) ? '' : x.name, x.more ?? ''].filter(Boolean).join(', ')].filter(Boolean).join(' '), one = line(row).slice(0, 280); if (screen.length + one.length + 1 > SCREEN) break; screen += `\n${one}`; seen.push(x.of); if (x.sign) ids.add(x.sign); } }
  return { ids, shown, seen, along: along.map((x) => x.of), ...(goes.length < whole.length ? { cut: shown(goes.split(' ').slice(-4).join(' ')) } : {}), input: {
    now: `${weekday(today)} ${today}, ${r.now.slice(11, 16)}`, days, currency: r.currency, ...(r.hours ? { hours: line(r.hours).slice(0, 80) } : {}), ...(people ? { people } : {}),
    ...rest, ...(screen ? { screen } : {}), ...(along.length ? { memories: along.map((x) => x.row).join('\n') } : {}), before: (r.before ?? []).map((x) => line(x).slice(0, 260)).slice(-3).join('\n'), said: goes,
  } };
}
/** So many people stand on the list. Whoever comes after them has a sign as a place has one. */
const LISTED = 40;
/** What somebody typed that looks like one of our signs: "park at P2", "the BMW X1". It goes under a sign of its own, or it would come back as a person. */
const SIGN = /(?<![\p{L}\p{N}])(?:[PLXS]\d+|Q\d+[a-z]?)(?![\p{L}\p{N}])/gu;
/** The people on record under their signs, wherever they are named. Letter for letter, as they stand on the list, and nothing is understood by it: a slip in a name is not found, and goes as it was typed. */
function hidden(r: OnRecord, said: string): { r: OnRecord; said: string; shown<T>(x: T): T; sign(s: string): string } {
  const places = [...r.places ?? [], ...r.name ? [r.name] : [], ...r.screen?.hide.filter((x) => !nobodys(x)) ?? [], ...r.people.slice(LISTED).flatMap((p) => [p.name, ...p.also ?? []])], held: string[] = [], names = r.people.slice(0, LISTED).flatMap((p, i) => [p.name, ...p.also ?? []].map((n) => ({ n: n.trim(), sign: `P${i + 1}` }))).concat(places.map((n, i) => ({ n: n.trim(), sign: `L${i + 1}` }))).filter((x) => x.n.length > 1).sort((a, b) => b.n.length - a.n.length), of = new Map(names.map((x) => [x.n.toLowerCase(), x.sign]));
  const any = names.length ? new RegExp(`(?<![\\p{L}\\p{N}])(?:${names.map((x) => x.n.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&')).join('|')})(?![\\p{L}\\p{N}])`, 'giu') : undefined, hold = (x: string): string => { let i = held.indexOf(x); if (i < 0) i = held.push(x) - 1; return `X${i + 1}`; };
  const sign = (raw: string): string => { const s = contacts(plainForm(raw).text.replace(SIGN, hold), (m) => { if (/^\d{4}-\d\d-\d\d(?: \d\d:\d\d)?$/.test(m)) return m; const whole = m.replace(/(?<![\p{L}\p{N}])X(\d+)(?![\p{L}\p{N}])/gu, (x, n) => held[+n - 1] ?? x); /* the number in an address had its sign already */ return hold(whole); }); return any ? s.replace(any, (m) => of.get(m.toLowerCase()) ?? m) : s; }, named = <T extends { name: string; note?: string }>(x: T): T => ({ ...x, name: sign(x.name), ...(x.note ? { note: sign(x.note) } : {}) });
  const back = (s: string): string => (/^P\d+$/.test(s) ? s : s.replace(/(?<![\p{L}\p{N}])([PLX])(\d+)(?![\p{L}\p{N}])/gu, (m, k, n) => (k === 'P' ? r.people[+n - 1]?.name : (k === 'L' ? places : held)[+n - 1]) ?? m)), shown = <T>(x: T): T => (typeof x === 'string' ? back(x) : Array.isArray(x) ? x.map(shown) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, shown(v)])) : x) as T;
  return { said: sign(said), shown, sign, r: { ...r, places: [], people: r.people.map((p) => ({ name: 'somebody on record', ...(p.is ? { is: sign(p.is) } : {}) })), medicines: r.medicines.map((m) => ({ ...m, name: any ? m.name.replace(any, (x) => of.get(x.toLowerCase()) ?? x) : m.name, ...(m.whose ? { whose: sign(m.whose) } : {}) })), open: r.open.map(named), goals: r.goals.map(named), ...(r.screen ? { screen: { ...r.screen, page: sign(r.screen.page), rows: r.screen.rows.map((x) => ({ ...x, name: sign(x.name), ...(x.more ? { more: sign(x.more) } : {}) })) } } : {}), ...(r.before ? { before: r.before.map(sign) } : {}) } };
}
