// Banks build a statement's password from a few facts about the person. Which bank uses which is poorly published and changes, so every shape is tried
// and the file says which one is right. A wrong try costs about a millisecond.
import type { Secret } from './pack.ts';

/** What the lock hands over for one file. Used in memory and dropped: never stored, logged, returned or put in an error. */
export type Secrets = Partial<Record<Secret, string[]>>;

const PIECE = /N4|n4|YYYY|YY|DD|MM|M4|M5|MOBILE|CUST|CARD|PAN|pan|ACC|@/g;
const NEEDS: Record<string, Secret> = { N4: 'name', n4: 'name', YYYY: 'born', YY: 'born', DD: 'born', MM: 'born', M4: 'mobile', M5: 'mobile', MOBILE: 'mobile', CUST: 'customer', CARD: 'card', PAN: 'pan', pan: 'pan', ACC: 'account' };
const pieces = (shape: string) => shape.match(PIECE) ?? [];

function values(piece: string, s: Secrets, born: string): string[] {
  const letters = (n: string) => n.normalize('NFD').replace(/[^A-Za-z]/g, '');
  const names = () => [...new Set((s.name ?? []).flatMap((n) => [letters(n), letters(n.trim().split(/\s+/)[0] ?? '')]).map((n) => n.slice(0, 4)).filter(Boolean))];
  const digits = (k: Secret) => (s[k] ?? []).map((x) => x.replace(/\D/g, '')).filter(Boolean);
  switch (piece) {
    case 'N4': return names().map((n) => n.toUpperCase());
    case 'n4': return names().map((n) => n.toLowerCase());
    case 'YYYY': return [born.slice(0, 4)]; case 'YY': return [born.slice(2, 4)]; case 'MM': return [born.slice(5, 7)]; case 'DD': return [born.slice(8, 10)];
    case 'PAN': return (s.pan ?? []).map((x) => x.trim().toUpperCase()); case 'pan': return (s.pan ?? []).map((x) => x.trim().toLowerCase());
    case 'M4': return digits('mobile').map((x) => x.slice(-4)); case 'M5': return digits('mobile').map((x) => x.slice(-5)); case 'MOBILE': return digits('mobile').map((x) => x.slice(-10));
    case 'CARD': return digits('card').map((x) => x.slice(-4));
    case 'CUST': return (s.customer ?? []).map((x) => x.trim()); case 'ACC': return (s.account ?? []).map((x) => x.trim());
    default: return [piece];
  }
}

/** Every password these facts can make, likeliest shape first. `first`: shapes that opened a file before. A password the person chose herself comes before all. */
export function* candidates(s: Secrets, shapes: string[], first: string[] = []): Generator<{ shape: string; password: string }> {
  const tried = new Set<string>();
  for (const password of s.code ?? []) if (password && !tried.has(password)) { tried.add(password); yield { shape: 'code', password }; }
  for (const shape of new Set([...first.filter((x) => shapes.includes(x)), ...shapes])) {
    const parts = pieces(shape), usesBorn = parts.some((p) => NEEDS[p] === 'born');
    for (const born of usesBorn ? (s.born ?? []).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)) : ['']) {   // one birth date at a time: two people's days and years never mix
      let made = ['']; for (const p of parts) { const v = values(p, s, born); made = made.flatMap((a) => v.map((x) => a + x)); }
      for (const password of made) if (password && !tried.has(password)) { tried.add(password); yield { shape, password }; }
    }
  }
}

/** Which facts would let more shapes be tried, the most useful first. For "This one may need your registered mobile number." */
export function missing(s: Secrets, shapes: string[]): Secret[] {
  const count = new Map<Secret, number>();
  shapes.forEach((shape, i) => { for (const k of new Set(pieces(shape).map((p) => NEEDS[p]).filter(Boolean))) if (!s[k]?.length) count.set(k, (count.get(k) ?? 0) + 1 / (i + 1)); });
  return [...count].sort((a, b) => b[1] - a[1]).map(([k]) => k);
}
