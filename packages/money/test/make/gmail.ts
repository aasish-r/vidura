// Gmail, played for the tests: a mailbox in memory that answers the few questions Vidura asks, as Gmail's own pages describe the answers. It writes down what it was asked.
import type { Asked } from '../../src/gmail.ts';
import type { Mail } from '../../src/mail.ts';

export interface Box { me: string; mails: (Mail & { at?: number })[] }
const b64 = (s: string) => Buffer.from(s).toString('base64url');
export const idOf = (m: Mail) => m.id.replace(/^mail:/, '');
export const headerOf = (m: Mail, name: string) => m.headers.find(([k]) => k.toLowerCase() === name.toLowerCase())?.[1] ?? '';

export function playGmail(box: Box, o: { page?: number; trouble?: (path: string, nth: number) => Asked | undefined; /** The hour it is. Without it "the last 90 days" are all days. */ now?: number } = {}) {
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
        return { status: 200, body: { ...(all.length ? { messages: all.slice(from, from + size).map((m) => ({ id: idOf(m) })) } : {}), ...(from + size < all.length ? { nextPageToken: String(from + size) } : {}) } };
      }
      const m = box.mails.find((x) => idOf(x) === id); if (!m) return { status: 404 };
      const wanted = q.getAll('metadataHeaders').map((h) => h.toLowerCase()), headers = m.headers.filter(([k]) => q.get('format') !== 'metadata' || wanted.includes(k.toLowerCase())).map(([name, value]) => ({ name, value }));
      if (q.get('format') === 'metadata') return { status: 200, body: { id, payload: { headers } } };
      opened.add(id); return { status: 200, body: { id, payload: { headers, mimeType: 'multipart/alternative', parts: [...(m.text !== undefined ? [{ mimeType: 'text/plain', body: { data: b64(m.text) } }] : []), ...(m.html !== undefined ? [{ mimeType: 'text/html', body: { data: b64(m.html) } }] : [])] } } };
    },
  };
}
