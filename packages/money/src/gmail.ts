// What to ask Gmail, in which order, how fast and how far. The one who asks is the page or Kotlin; this only says what comes next and when, so there is one copy of the rules.
// It asks for the first lines of a mail before the mail: who signed it, to whom, and the subject. Only a mail that a bank, a card or a payment app on our list signed is opened.
import type { Gave } from './alert.ts';
import { COST, type Pace, pace, reasonOf, refusal, type Why } from './gmail-pace.ts';
import { type Mail, type MailFact, fromGmail, readMail, senderOf, toMe } from './mail.ts';
import { DOMAINS } from './posts.ts';
import { header, signers, under, toName } from './signed.ts';
import { clean } from './text.ts';
export { type Pace, pace } from './gmail-pace.ts';
export { IS_ID, type OneMail, oneMail, pathOf } from './one-mail.ts';

/** All of it is below this address, and nothing else is ever asked. */
export const GMAIL = 'https://gmail.googleapis.com/gmail/v1/users/me/';
/** The one leave we ask for. It opens the whole mailbox for reading: Google has none for bank mail alone. */
export const LEAVE = 'https://www.googleapis.com/auth/gmail.readonly';

/** `body` of a refusal: what Google says of it, of which only one word is looked at. */
export interface Asked { status: number; body?: unknown }
/** Without the text of an unread one: a mail is dropped when it has been read. */
export type Told = Exclude<MailFact, { is: 'unread' | 'nothing' }> | { is: 'unread'; id: string; issuer: string; /** Which step gave up. */ why?: Gave };
export interface ReadBox {
  facts: Told[];
  /** Ids that need not be asked for again, whatever became of them. */
  seen: string[];
  /** opened: mails that were read. others: a bank's mail that was written to another address. */
  opened: number; others: number;
  /** How their bank writes the person's own name, beside their address. */ name?: string;
  /** The address of this mailbox, as Google gave it. For the link to one mail, and for this device alone. */ me?: string;
  /** Who wrote to this address at all, and how many mails: a bank that never does has no address of this person, and that is said. */
  wrote?: Record<string, { name: string; n: number }>;
  /** ended: the leave has gone. later: it stopped before the end, and `why` says what stopped it. What was read until then counts. */
  end: 'all' | 'later' | 'ended'; why?: Why;
  /** There is more, and the same reading goes on with it: a piece of it, or as much as one reading takes. */
  more?: true;
  /** Ids that Google did not hand over although all others came. They are asked for once more the next time (`hard`), and count as unread after that. */
  failed?: string[];
  /** Whose mail Google would not search for, each from when on, in seconds (0: the last 90 days). All others were looked for. Whoever keeps this hands it to the next reading, so nothing of theirs is lost. */
  left?: Record<string, number>;
  /** How many mails were looked at so far, and how many there are, once that is known. */
  read: number; of?: number;
  /** What Google said instead of an answer, and how often: "403.rateLimitExceeded". For the log on this device. */
  said?: Record<string, number>;
}
/** `piece`: what was read since the last one, to be filed before anything more is asked. `wait`: so long before asking, in milliseconds. */
export type Step = { ask: string[]; wait?: number; piece?: ReadBox; read: number; of?: number } | { done: ReadBox };

/** At most so many a time where a reading is not handed over in pieces, because all of it is one change, and one change holds at most 1 MB (`LARGEST` in core): 1,500 payments were 0.83. When there are more, the next reading goes on with them. */
export const MOST = 1000;
/** Mails in one piece: about a minute of reading, so that is the most that a closed page has to read again. */
export const PIECE = 50;
/** Longer than this in one piece is more than a phone takes, and no alert of a bank. */
export const LARGEST = 600_000;
const AT_ONCE = 5, NAMES = 25, TRIES = 6, MINUTE = 60_000, PATIENCE = 4, DEAD = 8, UNSAID = 2, LISTED = 20_000;
/** Subjects that say themselves that the mail is a code or about getting in. Such a mail is left out of the search, and skipped again by its subject when it is there all the same. */
const SECRET = /\b(?:otp|one[- ]?time|passcode|password|passwort|contraseña|mot de passe|wachtwoord|verification code|security code|log[- ]?in|sign[- ]?in|anmeldung|tan)\b/iu;
const HEADERS = ['Authentication-Results', 'DKIM-Signature', 'From', 'To', 'Subject'];
const id = /^[\w-]{1,64}$/;
/** Google counts its ids upwards, so the newest come first, and what a bank and a payment app say of one payment comes together. */
const newest = (a: string, b: string): number => b.length - a.length || (a < b ? 1 : a > b ? -1 : 0);

type Kind = keyof typeof COST;
interface Seek { names: string[]; since: number; bare?: true }
/** after: not before this moment. wins: how many answers had come when it first failed. */
interface Job { path: string; is: Kind; /** A search: for whose mail, from when on, and whether it is the shortest there is. */ seek?: Seek; id?: string; tries: number; after?: number; wins?: number; begun?: true }
export interface Reading {
  /** Seconds, for what is new since. Left out: the last 90 days. */
  after?: number;
  /** Seconds, for a stretch of the past. */
  before?: number;
  /** Ids that were seen before. */
  have?: Iterable<string>;
  /** Ids that Google did not hand over the last time. */
  hard?: Iterable<string>;
  /** Whose mail Google would not search for the last time, each from when on. Each of these is asked for by itself. */
  left?: Record<string, number>;
  /** The time in seconds, so that what is left out keeps its first day. */
  now?: number;
  most?: number;
  /** Hand over so many at a time. Left out: all of it at the end. */
  piece?: number;
  /** Of an earlier stretch of the same reading. */
  pace?: Pace;
}
export function gmailReader(o: Reading = {}) {
  const most = o.most ?? MOST, speed = o.pace ?? pace(), have = new Set(o.have), hard = new Set(o.hard), since = Math.floor(o.after ?? 0), owed = Object.fromEntries(Object.entries(o.left ?? {}).filter(([d, n]) => DOMAINS.includes(d) && Number.isFinite(n) && n >= 0));
  const wrote: NonNullable<ReadBox['wrote']> = {}, said: Record<string, number> = {}, failed: string[] = [], found = new Set<string>();
  let out = { facts: [] as Told[], seen: [] as string[], opened: 0, others: 0 } as { facts: Told[]; seen: string[]; opened: number; others: number; name?: string }, read = 0, begun = 0, cut = false, over: Pick<ReadBox, 'end' | 'why'> | undefined;
  let me = '', now: Job[] = [], clock = -Infinity, hold = -Infinity, lanes = AT_ONCE, refused = 0, unsaid = 0, dead = 0, wins = 0;
  const wait: Record<Kind, Job[]> = { me: [{ path: 'profile?fields=emailAddress', is: 'me', tries: 0 }], probe: [], list: [], mail: [], top: [] };
  /** What Google would not search for in this reading. `answered`: it has answered a search at all. */
  const first90 = o.now === undefined ? 0 : Math.floor(o.now) - 90 * 86_400, left: Record<string, number> = {}; let answered = false;
  /** With a list of wanted fields Google answers a search that finds nothing with 204 and no body, where none of them has anything in it (googleapis/google-api-ruby-client#864). The estimate is always there, and a 204 is an empty answer all the same: never a no. */
  const none = (j: Job, status: number): boolean => j.is === 'list' && status === 204;
  /** One search. The codes are left out of it already, but for the shortest form: there their subject keeps them closed (`SECRET`). */
  const search = (seek: Seek, more: Partial<Job> = {}): Job => ({ is: 'list', tries: 0, seek, ...more, path: `messages?${query({ q: `from:(${seek.names.join(' OR ')}) ${seek.since ? `after:${seek.since}` : 'newer_than:90d'}${o.before === undefined ? '' : ` before:${Math.ceil(o.before)}`}${seek.bare ? '' : ' -subject:(otp OR password OR "one time" OR "verification code")'}`, maxResults: '500', fields: 'messages/id,nextPageToken,resultSizeEstimate' })}` });
  const lists: Job[] = [], all = DOMAINS.filter((d) => !Object.hasOwn(owed, d)); for (let i = 0; i < all.length; i += NAMES) lists.push(search({ names: all.slice(i, i + NAMES), since })); for (const [d, n] of Object.entries(owed)) lists.push(search({ names: [d], since: n }));
  /** Google answers this search with a no. What it does not like in it nobody knows, so it is asked again in halves, from the first page on, until only the part that it refuses is left out. What both halves find counts once. */
  const halve = (j: Job, more: Partial<Job> = {}): void => {
    const { names, since, bare } = j.seek!, mid = Math.ceil(names.length / 2); if (names.length > 1) wait.list.push(search({ names: names.slice(0, mid), since }, more), search({ names: names.slice(mid), since }, more)); else if (!bare) wait.list.push(search({ names, since, bare: true }, more)); else leave(j);
  };
  const leave = (j: Job): void => { for (const d of j.seek!.names) left[d] = j.seek!.since || first90; };
  /** How many there are is known when every list was read. */
  const of = (): { of?: number } => (me && !wait.list.length && !now.some((j) => j.is === 'list') && !cut ? { of: found.size } : {});
  const take = (end: Pick<ReadBox, 'end' | 'why' | 'more'>): ReadBox => { const got: ReadBox = { ...out, ...(me ? { me } : {}), wrote: { ...wrote }, ...end, read, ...of(), ...(Object.keys(said).length ? { said: { ...said } } : {}), ...(failed.length && !end.more ? { failed: [...failed] } : {}), ...owes(end) }; out = { facts: [], seen: [], opened: 0, others: 0 }; return got; };
  /** Until all of it was read, what was owed before stays owed, because its mails may be older than where the next reading begins. Where no search was answered nothing moves on, so nothing new has to be remembered. */
  const owes = (end: Pick<ReadBox, 'end'>): { left?: Record<string, number> } => { const x = end.end === 'all' ? left : answered ? { ...left, ...owed } : owed; return Object.keys(x).length ? { left: { ...x } } : {}; };
  const finish = (): Step => ({ done: take(over ?? (cut || wait.top.length ? { end: 'later', more: true } : !answered ? { end: 'later', why: 'search' } : failed.length ? { end: 'later', why: 'some' } : { end: 'all' })) });
  const next = (): Step => {
    if (over) return finish();
    // The lists first, so that it is known how many there are. Then whole mails: a stop leaves the fewest that were looked at and not read.
    const all = (['me', 'probe', 'list', 'mail', 'top'] as const).flatMap((k) => { const jobs = wait[k]; return k === 'top' ? jobs.filter((j) => j.begun).concat(jobs.filter((j) => !j.begun).slice(0, Math.min(lanes, most - begun))) : jobs; }); if (!all.length) return finish();
    let ready = all.filter((j) => (j.after ?? -Infinity) <= clock); if (!ready.length) { const soonest = Math.min(...all.map((j) => j.after!)); hold = Math.max(hold, soonest); ready = all.filter((j) => j.after! <= soonest); }
    now = ready.slice(0, lanes); const chosen = new Set(now); for (const k of new Set(now.map((j) => j.is))) wait[k] = wait[k].filter((j) => !chosen.has(j)); for (const j of now) if (j.is === 'top' && !j.begun) { j.begun = true; begun++; }
    const at = speed.at(now.reduce((n, j) => n + COST[j.is], 0), clock, hold), pause = Math.ceil(at - clock); clock = Math.max(clock, at);
    const piece = o.piece && out.seen.length >= o.piece ? take({ end: 'later', more: true }) : undefined; return { ask: now.map((j) => j.path), ...(pause > 0 ? { wait: pause } : {}), ...(piece ? { piece } : {}), read, ...of() };
  };
  const done = (j: Job): void => { out.seen.push(j.id!); read++; };
  const unread = (j: Job): void => { done(j); out.opened++; out.facts.push({ is: 'unread', id: `mail:${j.id}`, issuer: '' }); };
  const took = (j: Job, body: unknown): void => {
    const b = (body ?? {}) as Record<string, unknown>; if (j.is === 'probe') return;
    if (j.is === 'me') { me = typeof b.emailAddress === 'string' ? b.emailAddress : ''; if (!me) { over = { end: 'later', why: 'line' }; return; } wait.list.push(...lists); return; }
    if (j.is === 'list') {
      answered = true;
      const ids = (Array.isArray(b.messages) ? b.messages : []).map((m) => (m as { id?: unknown } | null)?.id).filter((x): x is string => typeof x === 'string' && id.test(x) && !have.has(x) && !found.has(x)), on = typeof b.nextPageToken === 'string' && !!b.nextPageToken;
      for (const x of new Set(ids)) { found.add(x); wait.top.push({ path: `messages/${x}?format=metadata&${HEADERS.map((h) => `metadataHeaders=${h}`).join('&')}&fields=id,payload/headers`, is: 'top', id: x, tries: 0 }); } wait.top.sort((x, y) => newest(x.id!, y.id!));
      if (on && found.size >= LISTED) cut = true; else if (on) wait.list.push({ path: `${j.path.replace(/&pageToken=[^&]*/, '')}&pageToken=${encodeURIComponent(b.nextPageToken as string)}`, is: 'list', tries: 0, seek: j.seek! });
      return;
    }
    const m = fromGmail(b as unknown as Parameters<typeof fromGmail>[0]); if (b.id !== j.id) { done(j); return; }
    if (j.is === 'top') {
      const by = signers(m), from = toMe(m, me) ? senderOf(m)?.sender : undefined; if (from) wrote[from.id] = { name: from.name, n: (wrote[from.id]?.n ?? 0) + 1 };
      if (SECRET.test(clean(header(m, 'subject'), 300)) || !DOMAINS.some((s) => by.some((d) => under(d, s)))) { done(j); return; }
      if (!toMe(m, me)) { out.others++; done(j); return; }
      wait.mail.push({ path: `messages/${j.id}?format=full&fields=id,payload`, is: 'mail', id: j.id, tries: 0 }); return;
    }
    const f = reading(m, me), name = toName(m); if (name) out.name = name; out.opened++; done(j); if (f) out.facts.push(f);
  };
  const reading = (m: Mail, me: string): Told | undefined => { const f = readMail(m, { me }); return f.is === 'nothing' ? undefined : f.is === 'unread' ? { is: 'unread', id: f.id, issuer: f.issuer, ...(f.why ? { why: f.why } : {}) } : f; };
  /** This one does not come, and the others do. */
  const giveUp = (j: Job): void => { if (j.is === 'me' || j.is === 'probe') over = { end: 'later', why: 'line' }; else if (j.is === 'list') leave(j); else if (hard.has(j.id!)) unread(j); else failed.push(j.id!); };
  const again = (j: Job): void => { wait[j.is].push(j); };
  return {
    /** `at`: the time now, in milliseconds. Without a clock the waits themselves are the time. */
    start: (at = 0): Step => { clock = at; return next(); },
    /** The answers to what was asked, in the same order. */
    next(answers: Asked[], at = 0): Step {
      clock = Math.max(clock, at); const jobs = now, before = wins; now = []; speed.asked(clock); let fast = false, broke = false, mute = false;
      jobs.forEach((j, i) => {
        const a = answers[i] ?? { status: 0 }; if (a.status === 200 || none(j, a.status)) { wins++; try { took(j, a.body); } catch { if (j.id && !out.seen.includes(j.id)) unread(j); else if (j.is === 'list') leave(j); } return; }                           // one mail that breaks a rule is unread, and stops no other
        const reason = reasonOf(a.body), key = reason ? `${a.status}.${reason}` : `${a.status}`, is = refusal(a.status, reason); if (a.status !== 404 || !j.id) said[key] = (said[key] ?? 0) + 1;
        if (is === 'no') { over = { end: 'ended', why: a.status === 401 ? 'leave' : 'no' }; return; }
        if (is === 'today') { over ??= { end: 'later', why: 'limit' }; return; }
        if (is === 'fast') { fast = true; again(j); return; }                                                                 // it says nothing about this mail, so it is no try of its own
        // A no without a word may be too much in a minute. If it is still no after the waits, it was no: to all of it when nothing else came meanwhile, or to this mail.
        if (is === 'unsaid') { fast = mute = true; if (j.tries >= UNSAID && wins > (j.wins ?? wins)) giveUp(j); else again({ ...j, tries: j.tries + 1, wins: j.wins ?? wins }); return; }
        if (is === 'lost') { if (a.status === 404 && j.id) done(j); else if (j.id) unread(j); else if (j.is === 'list') halve(j); else giveUp(j); return; }              // 404: thrown away in the meantime. 413: longer than a phone takes in one piece
        broke = true; const tries = j.tries + 1, first = j.wins ?? before;
        if (tries >= TRIES && wins > first) { if (j.is === 'list') halve(j, { tries: j.tries, wins: first }); else giveUp(j); return; }
        // Is it this mail, or the line? One small question tells.
        if (tries >= TRIES && !wait.probe.length) wait.probe.push({ path: 'profile?fields=emailAddress', is: 'probe', tries: 0 });
        again({ ...j, tries, wins: first, after: clock + Math.min(MINUTE, 1000 * 2 ** tries) + Math.random() * 1000 });
      });
      if (wins > before) dead = unsaid = 0; else if (mute && ++unsaid > UNSAID) over ??= { end: 'ended', why: 'no' };
      if (fast) {
        refused = wins > before ? 1 : refused + 1; if (refused > PATIENCE) over ??= { end: 'later', why: 'limit' };
        speed.slower(); lanes = Math.max(2, Math.floor(lanes / 2)); hold = clock + MINUTE * Math.min(refused, 2) + Math.random() * 10_000;
      } else if (wins > before) refused = 0;
      if (broke && wins === before && !fast) { if (++dead > DEAD) over ??= { end: 'later', why: 'line' }; hold = Math.max(hold, clock + Math.min(MINUTE, 1000 * 2 ** dead) + Math.random() * 1000); }
      return next();
    },
    /** It has to stop here. What was read is handed over, and what was asked and not answered is asked again the next time. */
    stop(why: Why): ReadBox { return take({ end: 'later', why }); },
  };
}
const query = (x: Record<string, string>): string => Object.entries(x).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');

export interface Run {
  /** The time, in milliseconds. */
  now?: () => number;
  /** It ends by itself at this moment, before a wait that would go beyond it. */
  until?: number;
  /** Files a piece. False: it is not wanted any more, and nothing more is asked. */
  piece?: (got: ReadBox) => Promise<boolean>;
  /** How far it is. `of` only when it is known. */
  far?: (read: number, of?: number) => void;
}
/** Run it. `ask` fetches one path below `GMAIL` with the leave in its header, and gives 0 when the line broke. */
export async function readBox(r: ReturnType<typeof gmailReader>, ask: (path: string) => Promise<Asked>, rest: (ms: number) => Promise<void>, goes: () => boolean = () => true, o: Run = {}): Promise<ReadBox | undefined> {
  const now = o.now ?? (() => 0), until = o.until ?? Infinity; let s = r.start(now());
  while (!('done' in s)) {
    if (!goes()) return undefined; o.far?.(s.read, s.of); if (s.piece && o.piece && !await o.piece(s.piece)) return undefined;
    if (now() + (s.wait ?? 0) > until) return r.stop('time'); if (s.wait) { await rest(s.wait); if (!goes()) return undefined; }
    s = r.next(await Promise.all(s.ask.map(ask)), now());
  }
  return s.done;
}
