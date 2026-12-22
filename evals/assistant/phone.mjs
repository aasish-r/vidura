// A phone with invented records in it, for the evaluation sets. It answers the assistant's questions from world.json and sends jobs wherever `send` says.
import fs from 'node:fs';
export const at = (f) => new URL(f, import.meta.url);
export const json = (f) => JSON.parse(fs.readFileSync(at(f), 'utf8'));
export const jsonl = (f) => fs.readFileSync(at(f), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
export const world = json('world.json');
const money = (n, c) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: c, minimumFractionDigits: n % 100 ? 2 : 0 }).format(n / 100);
const day = (d, o) => (d === o?.from ? 'today' : new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${d}T00:00:00Z`)));
export const f = { money, day, minutes: (n) => (n < 60 ? `${n} minutes` : `${Math.floor(n / 60)}h${n % 60 ? ` ${n % 60}m` : ''}`), amount: (n, u) => `${n} ${u}`, clock: (c) => c.slice(-5) };

export function phone(send, more = {}) {
  const now = (more.now ?? world.now).slice(0, 16), last = more.context ? Object.values(more.context).join('. ') : '';
  const me = {
    now, today: now.slice(0, 10), zone: 'Asia/Kolkata', currency: world.currency, country: more.country ?? 'IN', address: world.address, hours: world.hours, rules: more.rules ?? [],
    people: [...world.people, ...(more.people ?? [])].map((p, i) => ({ id: `p${i}`, name: p.name, is: p.is })), places: world.places,
    open: world.open.map((name, i) => ({ id: `o${i}`, name })), ...(last ? { last: { id: 'last', name: '', text: last } } : {}),
  };
  return { me, f, send, find: async () => [], commit: async () => ({ change: 'c1' }), undo: async () => true, futures: async () => null, look: async () => ({ found: [], sums: [], missing: [] }), step() {} };
}
