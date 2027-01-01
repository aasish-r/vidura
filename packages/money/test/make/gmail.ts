// Gmail, played for the tests: a mailbox in memory that answers the few questions Vidura asks, as Gmail's own pages describe the answers. It writes down what it was asked.
import type { Asked } from '../../src/gmail.ts';
import type { Mail } from '../../src/mail.ts';

export interface Box { me: string; mails: (Mail & { at?: number })[] }
const b64 = (s: string) => Buffer.from(s).toString('base64url');
export const idOf = (m: Mail) => m.id.replace(/^mail:/, '');
export const headerOf = (m: Mail, name: string) => m.headers.find(([k]) => k.toLowerCase() === name.toLowerCase())?.[1] ?? '';

export function playGmail(box: Box, o: { page?: number; trouble?: (path: string, nth: number) => Asked | undefined; /** The hour it is. Without it "the last 90 days" are all days. */ now?: number; /** A search without a hit is answered with 204 and nothing else, whatever was asked for. */ bare?: true } = {}) {
  const asked: string[] = [], opened = new Set<string>(); let gone = false;
  return {
    asked, opened, revoke() { gone = true; },
    async ask(path: string): Promise<Asked> {
      asked.push(path); if (gone) return { status: 401 }; const bad = o.trouble?.(path, asked.length); if (bad) return bad;
      const u = new URL(path, 'https://gmail.example/'), q = u.searchParams, [, what, id] = u.pathname.split('/');
      if (what === 'profile') return { status: 200, body: { emailAddress: box.me } };
      if (what !== 'messages') return { status: 404 };
      if (!id) {
        const query = q.get('q') ?? '', names = /from:\(([^)]*)\)/.exec(query)![1].split(' OR '), after = o.now !== undefined && query.includes('newer_than:90d') ? o.now - 90 * 86_400_000 : Number(/after:(\d+)/.exec(query)?.[1] ?? 0) * 1000, before = Number(/before:(\d+)/.exec(query)?.[1] ?? Infinity) * 1000, size = o.page ?? Number(q.get('maxResults')), from = Number(q.get('pageToken') ?? 0);
        // Gmail looks for these names in the From that a mail shows, which anybody can write.
        const all = box.mails.filter((m) => names.some((n) => headerOf(m, 'From').toLowerCase().includes(n)) && (m.at ?? Number.MAX_SAFE_INTEGER) > after && (before === Infinity || (m.at ?? Number.MAX_SAFE_INTEGER) < before) && !/\b(?:otp|password)\b/i.test(headerOf(m, 'Subject')));
        // Nothing found, and nothing asked for that is always there: Google sends 204 and no body.
        if (!all.length && (o.bare || !(q.get('fields') ?? '').includes('resultSizeEstimate'))) return { status: 204 };
        return { status: 200, body: { resultSizeEstimate: all.length, ...(all.length ? { messages: all.slice(from, from + size).map((m) => ({ id: idOf(m) })) } : {}), ...(from + size < all.length ? { nextPageToken: String(from + size) } : {}) } };
      }
      const m = box.mails.find((x) => idOf(x) === id); if (!m) return { status: 404 };
      const wanted = q.getAll('metadataHeaders').map((h) => h.toLowerCase()), headers = m.headers.filter(([k]) => q.get('format') !== 'metadata' || wanted.includes(k.toLowerCase())).map(([name, value]) => ({ name, value }));
      if (q.get('format') === 'metadata') return { status: 200, body: { id, payload: { headers } } };
      opened.add(id); return { status: 200, body: { id, payload: { headers, mimeType: 'multipart/alternative', parts: [...(m.text !== undefined ? [{ mimeType: 'text/plain', body: { data: b64(m.text) } }] : []), ...(m.html !== undefined ? [{ mimeType: 'text/html', body: { data: b64(m.html) } }] : [])] } } };
    },
  };
}

// ---- Google's limit, played on a clock of its own, so that ten minutes of reading take a moment.
/** What Google's page says one question costs: https://developers.google.com/workspace/gmail/api/reference/quota (looked at on 31 December 2026). */
export const unitsOf = (path: string): number => (path.startsWith('profile') ? 1 : path.startsWith('messages?') ? 5 : path.includes('format=full') ? 60 : 20);
export const REFUSED: Asked = { status: 403, body: { error: { code: 403, message: 'Quota exceeded for the mailbox of meera@mail.example', errors: [{ domain: 'usageLimits', reason: 'rateLimitExceeded' }], status: 'PERMISSION_DENIED' } } };
/** Google's page does not say how it counts a minute, so it is counted in every way it could be. */
export const COUNTS = ['any 60 seconds', 'minutes of the clock', 'refilled steadily'] as const;
export function playLimit(how: (typeof COUNTS)[number], o: { units?: number; /** A refused question costs as much as one that is answered. */ refusals?: boolean } = {}) {
  const units = o.units ?? 6000, spent: [at: number, n: number][] = []; let level = units, last = 0, refused = 0;
  return {
    get refused() { return refused; }, spent,
    /** Is this question let through at this moment? */
    lets(at: number, path: string): boolean {
      const n = unitsOf(path), sum = (from: number) => spent.reduce((s, [t, x]) => (t > from ? s + x : s), 0); level = Math.min(units, level + ((at - last) * units) / 60_000); last = at;
      const ok = how === 'refilled steadily' ? level >= n : sum(how === 'any 60 seconds' ? at - 60_000 : Math.floor(at / 60_000) * 60_000 - 1) + n <= units;
      if (ok || o.refusals) { spent.push([at, n]); level = Math.max(0, level - n); } if (!ok) refused++; return ok;
    },
  };
}
/** A clock that several readers share: when nothing else runs, the earliest wait is over. Nothing waits in truth. */
export function playClock(from = 1_790_000_000_000) {
  let now = from, set = false; const waits: { at: number; go: () => void }[] = [];
  const turn = () => { set = false; const w = waits.sort((a, b) => a.at - b.at).shift(); if (!w) return; now = Math.max(now, w.at); w.go(); next(); }, next = () => { if (!set && waits.length) { set = true; setImmediate(turn); } };
  return { now: () => now, rest: (ms: number): Promise<void> => new Promise((go) => { waits.push({ at: now + ms, go }); next(); }) };
}
