// Who a mail is from. The name it shows and everything written in it can be made up by anybody, so one thing counts: the domain whose signature Google checked itself.
// No screen and no network, like the rest of the mail reader: it also runs in Android's background engine.
import type { Mail } from './mail.ts';

const all = (m: Mail, name: string): string[] => m.headers.filter(([k]) => k.toLowerCase() === name).map(([, v]) => v.slice(0, MOST).replace(/\s+/g, ' ').trim());
/** One that is longer than what is looked through is judged by nobody: a part of it could say something else than the whole. */
const MOST = 20_000, long = (m: Mail, name: string): boolean => m.headers.some(([k, v]) => k.toLowerCase() === name && v.length > MOST);
/** One result as Google writes it for a signature: what came of it, the domain, the selector and the start of the signature. Nothing in it can be a sentence of the sender's, so a result with a remark in brackets ends the reading. */
const RESULT = /^dkim=([a-z]+) header\.(?:i=@|d=)([a-z0-9][a-z0-9.-]*)(?: header\.[sb]=(?:[\w.+/=-]+|"[\w.+/=-]*"))*$/i;

/** The domains whose signature passed. Only the first such header is Google's. It is read as Google writes it, from its beginning up to the first word that is not a plain result for a signature. */
export function signers(m: Mail): string[] {
  if (long(m, 'authentication-results')) return [];
  const [who, ...results] = (all(m, 'authentication-results')[0] ?? '').split(';'), out: string[] = []; if (!/^mx\.google\.com(?: 1)?$/i.test(who.trim())) return [];
  for (const r of results) { const g = RESULT.exec(r.trim()); if (!g) break; if (g[1].toLowerCase() === 'pass') out.push(g[2].toLowerCase()); }
  return out;
}
export const under = (domain: string, of: string) => domain === of || domain.endsWith(`.${of}`);

/** A signature that leaves out part of the mail or whom it was written to proves less than it seems: the same mail could have been longer, or somebody else's. */
export function whole(m: Mail, domain: string): boolean {
  if (long(m, 'dkim-signature')) return false;
  const tags = (s: string) => new Map(s.split(';').map((t) => { const at = t.indexOf('='); return [t.slice(0, at).trim().toLowerCase(), t.slice(at + 1).trim()] as const; }));
  const mine = all(m, 'dkim-signature').map(tags).filter((t) => { const d = t.get('d')?.toLowerCase(); return !!d && (under(domain, d) || under(d, domain)); });
  return mine.length > 0 && mine.every((t) => !t.has('l') && (t.get('h') ?? '').toLowerCase().split(':').some((h) => h.trim() === 'to'));
}

/** Gmail takes a.b+c@gmail.com for ab@gmail.com. Anywhere else every letter counts. */
const plainAddress = (a: string): string => { const at = a.lastIndexOf('@'), host = a.slice(at + 1).toLowerCase(), name = a.slice(0, at).toLowerCase(); return at < 1 ? '' : /^(gmail|googlemail)\.com$/.test(host) ? `${name.replace(/\+.*$/, '').replaceAll('.', '')}@gmail.com` : `${name}@${host}`; };
/** Was it written to this person? A real mail of the bank's to somebody else, sent on, still carries the bank's signature. */
export function writtenTo(m: Mail, me: string): boolean {
  const to = all(m, 'to'), mine = plainAddress(me); if (!mine || long(m, 'to') || to.length !== 1 || /* a quoted name with a sign that hides its end */ to[0].includes('\\') || all(m, 'from').length > 1) return false;
  const named = [...to[0].replace(/"[^"]*"/g, ' ').matchAll(/[^\s<>,;:"()]+@[^\s<>,;:"()]+/g)].map((x) => plainAddress(x[0])); return named.length === 1 && named[0] === mine;
}
/** The name that stands beside the person's own address in a mail the bank signed: how their bank writes them. Nothing where it greets "Customer". Only for a mail that was written to them (`writtenTo`). */
export function toName(m: Mail): string | undefined { const s = (all(m, 'to')[0] ?? '').replace(/<[^>]*>/g, ' ').replace(/"/g, ' ').replace(/\s+/g, ' ').trim(); return s.length <= 60 && /^\p{L}[\p{L}\p{M}.'’ -]+$/u.test(s) && !/(?<!\p{L})(?:customer|client|member|user|sir|madam|card ?holder)(?!\p{L})/iu.test(s) ? s : undefined; }
export const header = (m: Mail, name: string): string => all(m, name)[0] ?? '';
