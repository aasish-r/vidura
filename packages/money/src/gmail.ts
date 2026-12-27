// What to ask Gmail, in which order, and how far. The one who asks is the page or Kotlin; this only says what comes next, so there is one copy of the rules.
// It asks for the first lines of a mail before the mail: who signed it, to whom, and the subject. Only a mail that a bank, a card or a payment app on our list signed is opened.
import { type Mail, type MailFact, fromGmail, readMail, senderOf, toMe } from './mail.ts';
import { DOMAINS } from './posts.ts';
import { header, signers, under } from './signed.ts';
import { clean } from './text.ts';

/** All of it is below this address, and nothing else is ever asked. */
export const GMAIL = 'https://gmail.googleapis.com/gmail/v1/users/me/';
/** The one leave we ask for. It opens the whole mailbox for reading: Google has none for bank mail alone. */
export const LEAVE = 'https://www.googleapis.com/auth/gmail.readonly';

export interface Asked { status: number; body?: unknown }
/** Without the text of an unread one: a mail is dropped when it has been read. */
export type Told = Exclude<MailFact, { is: 'unread' | 'nothing' }> | { is: 'unread'; id: string; issuer: string };
export interface ReadBox {
  facts: Told[];
  /** Ids that need not be asked for again, whatever became of them. */
  seen: string[];
  /** opened: mails that were read. others: a bank's mail that was written to another address. */
  opened: number; others: number;
  /** Who wrote to this address at all, and how many mails: a bank that never does has no address of this person, and that is said. */
  wrote?: Record<string, { name: string; n: number }>;
  /** ended: the leave has gone. later: Google had enough for now, or the line broke. What was read until then counts. */
  end: 'all' | 'later' | 'ended';
  /** There were more mails than one reading takes. The same question again goes on with them. */
  more?: true;
}
export type Step = { ask: string[]; wait?: number } | { done: ReadBox };

/** At most so many a time, because all of it is one change, and one change holds at most 1 MB (`LARGEST` in core): 1,500 payments were 0.83. One reading of 90 days is rarely above a few hundred. When there are more, the next reading goes on with them. */
export const MOST = 1000;
const AT_ONCE = 10, NAMES = 25, TRIES = 5;
/** Subjects that say themselves that the mail is a code or about getting in. Such a mail is left out of the search, and skipped again by its subject when it is there all the same. */
const SECRET = /\b(?:otp|one[- ]?time|passcode|password|passwort|contraseña|mot de passe|wachtwoord|verification code|security code|log[- ]?in|sign[- ]?in|anmeldung|tan)\b/iu;
const HEADERS = ['Authentication-Results', 'DKIM-Signature', 'From', 'To', 'Subject'];
const id = /^[\w-]{1,64}$/;

/** `after`: seconds, for what is new since. Left out: the last 90 days. `before`: seconds, for a stretch of the past. `have`: ids that were seen before. */
export function gmailReader(o: { after?: number; before?: number; have?: Iterable<string>; most?: number } = {}) {
  const most = o.most ?? MOST; let more = false;
  const have = new Set(o.have), since = o.after === undefined ? 'newer_than:90d' : `after:${Math.floor(o.after)}${o.before === undefined ? '' : ` before:${Math.ceil(o.before)}`}`;
  const wrote: NonNullable<ReadBox['wrote']> = {}, out: ReadBox = { facts: [], seen: [], opened: 0, others: 0, wrote, end: 'all' };
  const lists: string[] = []; for (let i = 0; i < DOMAINS.length; i += NAMES) lists.push(`messages?${query({ q: `from:(${DOMAINS.slice(i, i + NAMES).join(' OR ')}) ${since} -subject:(otp OR password OR "one time" OR "verification code")`, maxResults: '500', fields: 'messages/id,nextPageToken' })}`);
  type Job = { path: string; is: 'me' | 'list' | 'top' | 'mail'; id?: string; tries: number };
  let me = '', now: Job[] = [{ path: 'profile?fields=emailAddress', is: 'me', tries: 0 }]; const wait: Job[] = [], found = new Set<string>();
  const next = (pause?: number): Step => {
    if (out.end !== 'all') return { done: out };
    // Whole mails first: a stop then leaves the fewest that were looked at and not read.
    wait.sort((a, b) => ORDER[a.is] - ORDER[b.is]); now = wait.splice(0, AT_ONCE); return now.length ? { ask: now.map((j) => j.path), ...(pause ? { wait: pause } : {}) } : { done: more ? { ...out, end: 'later', more: true } : out };
  };
  const took = (j: Job, body: unknown): void => {
    const b = (body ?? {}) as Record<string, unknown>;
    if (j.is === 'me') { me = typeof b.emailAddress === 'string' ? b.emailAddress : ''; if (!me) { out.end = 'later'; return; } wait.push(...lists.map((path) => ({ path, is: 'list' as const, tries: 0 }))); return; }
    if (j.is === 'list') {
      const ids = (Array.isArray(b.messages) ? b.messages : []).map((m) => (m as { id?: unknown } | null)?.id).filter((x): x is string => typeof x === 'string' && id.test(x) && !have.has(x) && !found.has(x));
      if (ids.length > most - found.size || (typeof b.nextPageToken === 'string' && found.size + ids.length >= most)) more = true;
      for (const x of ids.slice(0, most - found.size)) { found.add(x); wait.push({ path: `messages/${x}?format=metadata&${HEADERS.map((h) => `metadataHeaders=${h}`).join('&')}&fields=id,payload/headers`, is: 'top', id: x, tries: 0 }); }
      if (typeof b.nextPageToken === 'string' && found.size < most) wait.push({ path: `${j.path.replace(/&pageToken=[^&]*/, '')}&pageToken=${encodeURIComponent(b.nextPageToken)}`, is: 'list', tries: 0 });
      return;
    }
    const m = fromGmail(b as unknown as Parameters<typeof fromGmail>[0]), done = () => { out.seen.push(j.id!); }; if (b.id !== j.id) { done(); return; }
    if (j.is === 'top') {
      const by = signers(m), from = toMe(m, me) ? senderOf(m)?.sender : undefined; if (from) wrote[from.id] = { name: from.name, n: (wrote[from.id]?.n ?? 0) + 1 };
      if (SECRET.test(clean(header(m, 'subject'), 300)) || !DOMAINS.some((s) => by.some((d) => under(d, s)))) { done(); return; }
      if (!toMe(m, me)) { out.others++; done(); return; }
      wait.push({ path: `messages/${j.id}?format=full&fields=id,payload`, is: 'mail', id: j.id, tries: 0 }); return;
    }
    out.opened++; done(); const f = read(m, me); if (f) out.facts.push(f);
  };
  const read = (m: Mail, me: string): Told | undefined => { const f = readMail(m, { me }); return f.is === 'nothing' ? undefined : f.is === 'unread' ? { is: 'unread', id: f.id, issuer: f.issuer } : f; };
  return {
    start: (): Step => ({ ask: now.map((j) => j.path) }),
    /** The answers to what was asked, in the same order. */
    next(answers: Asked[]): Step {
      let pause = 0; const jobs = now; now = [];
      jobs.forEach((j, i) => {
        const a = answers[i] ?? { status: 0 }; if (a.status === 200) { took(j, a.body); return; }
        if (a.status === 401) { out.end = 'ended'; return; }
        if (a.status === 404 && j.id) { out.seen.push(j.id); return; }                                                        // thrown away in the meantime
        if (a.status === 413 && j.is === 'mail') { out.seen.push(j.id!); out.opened++; out.facts.push({ is: 'unread', id: `mail:${j.id}`, issuer: '' }); return; }      // longer than a phone takes in one piece
        // 403 is also what Gmail says when too much was asked in a minute. If it goes on, it was no.
        if (j.tries >= TRIES) { if (out.end === 'all') out.end = a.status === 403 ? 'ended' : 'later'; return; }
        wait.push({ ...j, tries: j.tries + 1 }); pause = Math.max(pause, Math.min(30_000, 1000 * 2 ** j.tries));
      });
      return next(pause);
    },
  };
}
const ORDER = { me: 0, mail: 1, top: 2, list: 3 };
const query = (x: Record<string, string>): string => Object.entries(x).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');

/** Run it. `ask` fetches one path below `GMAIL` with the leave in its header, and gives 0 when the line broke. */
export async function readBox(r: ReturnType<typeof gmailReader>, ask: (path: string) => Promise<Asked>, rest: (ms: number) => Promise<void>, goes: () => boolean = () => true): Promise<ReadBox | undefined> {
  let s = r.start(); while (!('done' in s)) { if (!goes()) return undefined; if (s.wait) await rest(s.wait); s = r.next(await Promise.all(s.ask.map(ask))); } return s.done;
}
