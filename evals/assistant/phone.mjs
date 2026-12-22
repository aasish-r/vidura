// A phone with invented records in it, for the evaluation sets. It answers the assistant's questions from world.json and sends jobs wherever `send` says.
import fs from 'node:fs';
export const at = (f) => new URL(f, import.meta.url);
export const json = (f) => JSON.parse(fs.readFileSync(at(f), 'utf8'));
export const jsonl = (f) => fs.readFileSync(at(f), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
export const world = json('world.json');
/** The cases of `release/`, `used/` and `used2/`. Each names its person, and that person's world stands in for Meera's. */
export const kept = (set, f) => { const people = json(`${set}/people.json`); return jsonl(`${set}/${f}`).map((c) => ({ ...c, world: people[c.person] })); };
const money = (locale) => (n, c) => new Intl.NumberFormat(locale, { style: 'currency', currency: c, minimumFractionDigits: n % 100 ? 2 : 0 }).format(n / 100);
const day = (d, o) => (d === o?.from ? 'today' : new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${d}T00:00:00Z`)));
/** `locale`: figures are grouped as this person's country writes them. The older sets name none and keep the Indian way. */
export const formats = (locale = 'en-IN') => ({ money: money(locale), day, minutes: (n) => (n < 60 ? `${n} minutes` : `${Math.floor(n / 60)}h${n % 60 ? ` ${n % 60}m` : ''}`), amount: (n, u) => `${n} ${u}`, clock: (c) => c.slice(-5) });
export const f = formats();

export function phone(send, more = {}) {
  const own = more.world ?? world, now = (more.now ?? own.now).slice(0, 16), last = more.context ? Object.values(more.context).join('. ') : '';
  const me = {
    now, today: now.slice(0, 10), zone: own.zone ?? 'Asia/Kolkata', currency: own.currency, country: more.country ?? own.country ?? 'IN', address: own.address, hours: own.hours, rules: more.rules ?? [],
    people: [...own.people, ...(more.people ?? [])].map((p, i) => ({ id: `p${i}`, name: p.name, is: p.is })), places: own.places,
    open: own.open.map((name, i) => ({ id: `o${i}`, name })), ...(last ? { last: { id: 'last', name: '', text: last } } : {}),
  };
  return { me, f: formats(own.locale), send, find: async () => [], commit: async () => ({ change: 'c1' }), undo: async () => true, futures: async () => null, look: async () => ({ found: [], sums: [], missing: [] }), step() {} };
}
