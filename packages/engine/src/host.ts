// The engine itself, wherever it runs: in a worker, in a test, or in the page of a demo. It is given the clock, the chance and the database.
import { addDays, canon, History, type Day, deviceOf, EVENED, type Id, instant, isThing, type Rec, Store, type Thing, tooLarge, timeOf, today as dayToday, UNDO_DAYS, wallAt, type World, wrong, livedOn } from '@vidura/core';
import { settled, VERSIONS } from './apart.ts';
import { focusesOf, focusHere } from './focus-now.ts';
import { ASIDE, bellCount, bellKeys } from './answers/bell.ts';
import { isHere, noticeKey, type OffHere, overNotices, withOff } from './bell-off.ts';
import { besideOf } from './beside.ts';
import { allTags, tagsApart } from './both-tags.ts';
import { calmly } from './calm.ts';
import { comes, mustCome, viewOf } from './answers/index.ts';
import { labsCome, labsLack, onLabs } from './answers/lab-here.ts';
import type { Command, Done, Engine, Go, In, Out, Status, Turn, ViewName } from './api.ts';
import { goneForGood, run } from './commands.ts';
import { createFormat, type Format, spoken, spokenAt } from './format.ts';
import { L, SEALS } from './lines.ts';
import { COACH, endOf, type Ends, type Heard, isOpen, liveOnes, marksOne, type Medicines, medicinesAre, newMedicine, READ, readIt, type Word } from './opens.ts';
import { own as called } from './own-lock.ts';
import type { MailKept, mailOf, MailRead, Post } from './bank-mail.ts';
import { agendaOf, DAYS } from './agenda.ts';
import { doseKey } from './open-hour.ts';
import type { papersOf, Reader, Shared } from './papers.ts';
import type { Agenda, Bytes, Fact } from './phone.ts';
import { COUNTS, type Counting, countsFrom, nextWords, nothing } from './counting.ts';
import { plain, type Used, words as toldWords } from '@vidura/assistant/counting';
import { type Files, filesOf } from './files.ts';
import { TooLong, current, keep, kept, type Life, load, renewed, type Rows, save, type Statement, remaking } from './saved.ts';
import type { Eight, KeyBack, KeyStep, keysOf as KeysOf } from './keys.ts';
import { type Relay, relayOver, type Way } from './relay.ts';
import { count, say, type Voice } from '@vidura/assistant/lines';
import type { Typed } from '@vidura/assistant/typed';
import { type Doubts, doubtsOf } from './doubt.ts';
import { noted, wished } from './answers/first.ts';
import { NotRead } from './not-read.ts';
import { hushed, listed } from './hush.ts';
import { type Diary, diaryOf, type Here } from './diary.ts';
import { faultOf, isMistake, type Mistake, withMistake } from './fault.ts';
import { countryOf, currencyOf } from './place.ts';
import { agrees, CONSENT, covered, isHeld, replyOf, waits, WAITS_DAYS } from './reply.ts';
import { even, uneven } from './twins.ts';
import { bothParts, lostParts } from './both-parts.ts';
import { owners } from './owner.ts';
import { REPEATS, repeatWaits, toldByBank } from './bank.ts';
import { answerBoth, BOTH, bothSaid, gaveWay, saidOnBoth } from './both-said.ts';
import { inLine, keepInLine } from './in-line.ts';
import type { Sql } from './sql.ts';
import type * as Reading from './reading.ts';
import type { Telling } from './telling.ts';
import { sealedAt, sealedLine, sealedValues } from './sealed.ts';
import type { Told, Turns } from './turns.ts';
import type { Leaves, Rings } from './browser-rings.ts';
import type { Leaving } from './phone-rings.ts';
import { BEFORE, RINGS } from './ring-name.ts';
import type { Vault, VaultSetup } from './vault.ts';
import { deviceName, whoCame } from './told.ts';
import type { Secrets } from '@vidura/money';
import type { Open } from '@vidura/sync';
import type { Shelves } from './shelf.ts';
import type { Held } from './groups.ts';
import type { Watched } from './news.ts';
import type { GroupBack, GroupStep } from './views/groups.ts';
import { ON as SHELVES } from './shelves-on.ts';
import type { Ctx, Place } from './views/types.ts';

export interface Options {
  /** The life to start from. Left out: an empty one, or what `sql` holds. */
  records?: Store;
  sql?: Sql;
  /** The rows of `sql`, when they were read beforehand in pieces. Asked for once, and not kept. */
  rows?: () => Rows | undefined;
  clock(): number;                                              // milliseconds since 1970
  random(n: number): Uint8Array;
  zone: string; locale: string;
  /** The zone the phone is in now, when somebody travels while the app is open: whose emergency number counts. Left out: `zone`. */
  zoneNow?(): string;
  me?: Id;
  /** What only the place it runs in can know: that this window keeps nothing, or that records were lost. */
  about?(): Partial<Status>;
  /** The kind of device, the others in the vault, and whether a paper key exists. Asked for each time something is drawn. */
  place?(): Place;
  /** Which version of the app this is. It stands beside each mistake that is noted. */
  made?: string;
  /** The rules for reading a sentence, a file of its own. Left out: it is fetched here. A test hands over one that does not come. */
  reading?(): Promise<typeof Reading>;
  /** When the first day stands on the page. What waits to be read, and with it the rules, comes after that. A sentence, a choice and an answer fetch the rules at once. */
  shown?: Promise<unknown>;
  /** How long this has been running, in milliseconds, by something that nobody can set. Left out: the clock. */
  open?(): number;
  /** The disk could not even say what it holds, so what is in memory may be half of a change. This engine draws and writes nothing any more: let go of it, and open the records again.
   *  `old`: it was the old half of the history that did not come, three times. Whoever opens them next reads everything at once, or it would end here again. */
  lost?(why?: 'old'): void;
  /** After each write to disk. */
  saved?(): void;
  /** Remove everything on this device, in every window, and start again. `line`: what is said at the end. It answers when that is over. false: the records are still here. */
  wipe?(line: string): Promise<boolean | void>;
  /** The way to the model. Left out: everything is read on this device alone, and the rest waits. */
  relay?: Relay;
  /** Whether there is a way to a model at this moment, such as an account that may ask. Left out: there is one if there is a relay. */
  reach?(): boolean;
  /** Are medicines open here, whatever a server says? Left out: the server says it, and without a server they are (opens.ts). */
  medicines?: boolean;
  /** Whether the invite of this person opens help with choices. Left out: yes on a device that stays alone or in a test, and with `joins` no, until the vault has said yes. */
  weighs?(): boolean;
  /** The way for one answer about use, or a line to the makers. It carries nothing that says who. Left out: the one that comes with `joins`. */
  send?: Joins['send'];
  /** May this device open shelves that people share? Left out: what shelves-on.ts says. */
  shelves?: boolean;
  /** Lock a value with the second key, the one no model and no list ever sees. Without keys nothing can be sealed. */
  seal?(kind: string, value: string): Promise<void>;
  /** The way to a vault and to the relay behind it. Opened when this device has a place in one, or when `keys` first asks. Left out: this device stays alone. */
  joins?: Joins;
  /** What this device keeps of files that lie at the server as well, in bytes. For tests: files.ts says what it is. */
  room?: number;
  /** Files that are handed over go to the server, locked (files.ts). Left out: they stay where they are. */
  files?: boolean;
  /** Whether what a lab measured is written down, from a report or a sentence. Off, unless it is said: these records carry the later format, and a version from before that one could never read them again (docs/decisions/162). What another device wrote is read and shown either way. */
  labs?: true;
  /** Whether hours of work that are named for some days hold for those days only. Off, unless it is said: then they become the usual ones, and the answer says so. These records carry a later format, which the version before sets aside (docs/decisions/257). What another device wrote counts either way. */
  someDays?: true;
  /** What it takes to read a statement: another thread for each file, and the sealed facts that passwords are made of. Left out: a paper is kept and not read. */
  papers?: Pick<Reader, 'thread' | 'secrets' | 'rules'>;
  /** Whether bank mail can be read here at all, and how its rules are fetched. Left out: mail is not offered. */
  mail?: Pick<Post, 'rules'>;
}
/** `base`: the app's own address. `name`: what to call this device in the list of devices. `post`: one question to the relay, with nothing that says who asks. */
export interface Joins extends VaultSetup { base: string; name: string; post: Way['post']; reaches?: Way['reaches'];
  /** One message to a place that is no vault. Gives back the parsed answer, and throws when nothing got through. */
  send(to: 'count' | 'words', body: string): Promise<unknown> }
/** What the worker and the tests may do beyond the contract. */
export interface Host extends Engine {
  readonly store: Store;
  ctx(): Ctx;
  /** One change to the records, written whole or not at all. `more` goes in the same transaction: what sync or the phone must remember with it. */
  change<T>(work: () => T, more?: (out: T) => Statement[]): T;
  /** The first day stands there: fetch the rules, and let them read a few sentences that nobody said, bit by bit, so that the first real one does not pay for all of them. `breath`: lets everything else have its turn. */
  ready(breath: () => Promise<void>): Promise<void>;
  /** The clock moved on: draw again what changed because of it. Called once a minute, and when the app comes back to the front. */
  tick(): void;
  /** Open this device's place in a vault. Sync begins when the account has one: it was begun with a code, or this device was let in. */
  vault(o: VaultSetup): Promise<Vault>;
  /** The connection is back, or the app came to the front: send, take in, and read what waits. */
  wake(): Promise<void>;
  /** The records move to another window, or the app ends. */
  stop(): void;
  /** What this person shares with others (shelf.ts). undefined: groups are switched off, or there is no vault yet. Whatever changes who may open a shelf asks for the lock first. */
  shelves(): Promise<Shelves | undefined>;
  /** When nothing said is still being worked on. */
  idle(): Promise<void>;
}

const calm: Voice = { address: '', lang: 'en' };
/** How many old changes are tidied in one go. On a slow phone that is about a twentieth of a second. */
const TIDY = 250;
export { NotRead };
/** What this engine holds may be half of a change, and nobody gets it any more. */
class Adrift extends Error { override name = 'Adrift'; }
interface Watch { make: (c: Ctx) => unknown; draw: (out: never) => void; failed?: () => void; last?: string; /** What it draws waits for the rules (telling.ts). */ rules?: true }

/** Beside the name of a way in that is on one device and nowhere else. */
const STAYS = 'stays', TWICE = 'twice';
/** Beside the name of a device: it closed itself, and holds nothing any more. */
const CLOSED = 'closed';

export function createEngine(given: Options): Host {
  /** Which seeds lie here, as the disk said it last. Every page that is drawn asks, and every way to change it is in `o` below. */
  const slots = new Map<string, boolean>();
  let adrift = false; const fast = () => { if (adrift) throw new Adrift(); }, { sql: disk } = given;
  /** Every way to the disk is this one, sync's too. From wrong memory nothing is written, whoever tries. */
  const o: Options = !disk ? given : { ...given, sql: { all: (q, a) => { fast(); return disk.all(q, a); }, run: (q, a) => { fast(); slots.clear(); disk.run(q, a); }, transaction: (x) => { fast(); if (x.some((s) => s.sql.includes('sync_slot'))) slots.clear(); disk.transaction(x); } } };
  const drift = (why?: 'old') => { if (adrift || over) return; adrift = true; given.lost?.(why); };
  const me = o.me ?? 'me', country = countryOf(o.locale, o.zone), f: Format = createFormat(country ? `en-${country}` : o.locale);      // the country they are in, not the English their phone was sold with
  /** Six characters that no other device of this person is likely to have. Sync renumbers a device that turns out to be a copy. */
  const tag = () => Array.from(o.random(6), (x) => (x % 36).toString(36)).join('');
  let vault: Vault | undefined;
  /** The device's clock, put right by the server once it has been heard. A clock that is a day out would otherwise win over everybody. */
  const clock = () => vault?.now() ?? o.clock();
  let life: Life = o.sql ? load(o.sql, clock, tag, o.rows?.()) : { store: o.records ?? new Store(tag(), clock) }, trimmed = '', over = false;
  if (o.sql && o.records && !life.store.recs.size) { life.store.join(o.records.snapshot()); save(o.sql, life); }
  /** Every record written here is held to the core's rules, whoever proposes it: a tick, a sentence, a paper or the phone. */
  /**
   * What leaves the disk never comes back, so whose clock says that it is old matters. With a vault it is the server's: what it says now, or what it said when this device was last in step.
   * A device alone has only its own. What is shown goes by the best clock there is at the moment, and shows again when that one is put right.
   */
  const sure = (): number => !hasVault() ? o.clock() : vault?.heard() ? clock() : Math.min(vault?.copied() ?? (o.sql ? kept<number>(o.sql, 'copied') : undefined) ?? 0, o.clock());
  /** What the server opened for this person's vault, and when it said so. It is kept, so that a lost connection silences nobody (opens.ts). */
  let heard = o.sql ? kept<Heard>(o.sql, 'opens') : undefined; const said0 = () => ({ server: !!o.joins, get now() { return clock(); }, ...(heard ? { heard } : {}) }), medicines = (today: Day): { is: Medicines; ends?: Ends } => medicinesAre(Object.assign(said0(), o.medicines === undefined ? {} : { fixed: o.medicines }), () => endOf(life.store, today), today);
  const ruled = () => { life.store.history.open = o.open ?? o.clock; life.store.rule = (r, get) => { const { today, medicines: shut } = ctx(), out = wrong(r, get, addDays(today, 1)), no = !shut ? undefined : newMedicine(r, life.store); return no ? [...out, no] : out; }; };
  /** Asked with a code: whoever has a vault already was given one that opens something. Asked without: what is open now. Nothing that it could not find out changes anything. */
  const heardOpens = (words: readonly string[], decided: boolean): void => {
    const next: Heard = { words: [...words], at: clock(), decided }, same = !!heard && canon([heard.words, heard.decided]) === canon([next.words, decided]); if (same && Math.abs(next.at - heard!.at) < 864e5) return;
    heard = next; try { o.sql?.transaction([keep('opens', next)]); } catch { /* it is asked again */ }
    // Open again, so what they had read is over. If it ever ends once more they are told once more.
    if (words.includes('medicines') && life.store.find(READ)) try { change(() => { life.store.commit(me, [{ id: READ, gone: true }]); }); } catch { /* the disk is full: then the old tap stands */ } refresh();
  };
  let askedOpens = -Infinity; const askOpens = async (): Promise<void> => { const now = o.clock(); if (!vault?.account.vault || over || now - askedOpens < 60_000) return; askedOpens = now; try { const r = await vault.account.call('opens', { code: '' }); if (!('no' in r)) heardOpens(r.opens, r.decided); else askedOpens = -Infinity; } catch { askedOpens = -Infinity; /* offline, or a server from before this */ } };
  /** Brought back here while another device forgot it. It is written under its next id as soon as what came in is on the disk, and waits there, or a stop in between would lose it. A file takes its bytes along. */
  let comesBack = (o.sql && kept<Rec[]>(o.sql, 'back')) ?? [];
  const sparedNow = (): Statement[] => {
    if (!life.store.spared.size) return []; const { recs, to } = life.store.anew(); comesBack = [...comesBack, ...recs.map((r) => (isThing(r) && r.role === 'file' ? { ...r, cloud: undefined } as Rec : r))]; const out: Statement[] = [keep('back', comesBack)];
    for (const [was, id] of to) { const b = depot.bytes(was); if (b) out.push(...stored(id, b)); } return out;
  };
  const land = (more: Statement[]) => { more = [...more, ...sparedNow()]; const gone = life.store.forgotten.size ? depot.forgotten(life.store.forgotten) : []; if (o.sql) { save(o.sql, life, [...more, ...gone]); if (life.store.recs.size) o.saved?.(); } else life.store.drain(); }, reload = () => { if (o.sql) try { life = load(o.sql, clock, tag); ruled(); depot.changed(true); vault?.reopened(); } catch { drift(); } };
  /**
   * Every change goes through here: the records in memory, then the disk, in one transaction. If the disk refuses, memory goes back to what the disk
   * holds, so a person is never shown something that will be gone after a restart. If it cannot be read either, this engine is over (`drift`).
   */
  const change = <T>(work: () => T, more?: (out: T) => Statement[]): T => {
    fast(); const had = life.store.seen.get(life.store.device) ?? '';
    try { const out = work(), mine = o.sql ? life.store.written(had) : []; if (mine.some(tooLarge)) throw new TooLong(); const parcels = vault?.send(o.sql ? mine : life.store.written(had)) ?? []; land([...more?.(out) ?? [], ...parcels]); return out; } catch (e) { reload(); throw e; } finally { refresh(); later(filesGo); }
  };
  /**
   * Once a day, values older than thirty days leave the undo history: some dozens on an ordinary day. After a long absence, or in records that come from
   * elsewhere, there may be fifty thousand, and writing those at once held up the first day for seconds; a stop meanwhile threw all of it away, so the next
   * opening began again. So they go in pieces, each written by itself, and between two of them everything else has its turn. The first one goes
   * in the first quiet moment after the first day, and a minute after the opening at the latest, whoever is speaking. Until then nobody gets at those values either: the history gives
   * none that is older than thirty days, wherever a person asks (`History` in the core). What this does is take them off the disk.
   */
  const LATEST = 60_000, tidy = () => { const day = new Date(sure()).toISOString().slice(0, 10); if (day !== trimmed) { trimmed = day; if (!tidying) tidyOne(); } };
  let tidying = false, leaving = false, talking = 0, late = false; const lateAt = setTimeout(() => { late = true; if (!over) tidy(); }, LATEST); (lateAt as { unref?(): void }).unref?.();
  const tidyPiece = () => {
    tidying = false; if (over || adrift) return; if (talking && !late) { again(); return; }
    const out = life.store.trim(sure() - UNDO_DAYS * 86_400_000, TIDY); if (o.sql) save(o.sql, life); if (out.length === TIDY) { again(); return; }
    // What was taken back that long ago cannot come back any more. It leaves its id alone, on every device. So does what an older version left behind when its sentence was forgotten.
    // While old changes are still on their way from the disk it waits for them: the opening is not held up for it.
    leaving = life.store.log.waits; if (leaving) return;
    const whose = owners(ctx()); if (whose.length) change(() => life.store.commit('vidura', whose, { say: EVENED }));
    const led = gaveWay(ctx()), ids = life.store.leavings({ before: History.before(sure()), now: sure() }).filter((id) => !led.has(id.split('@')[0])).slice(0, TIDY); if (ids.length) { change(() => { goneForGood(ctx(), ids); }); if (ids.length === TIDY) { again(); return; } }
    renew();
  };
  /**
   * What was forgotten is in no table any more, but now and then pieces of it stay between the rows, where the database has moved something. So the file is written anew once a day if
   * something was forgotten since the last time. The thread can answer nothing meanwhile, so it waits until nobody has asked for anything for some seconds. It is one transaction: whoever
   * is stopped in the middle of it has the file as it was, and so has a disk without room. Then it is tried at the next tidying.
   */
  const QUIET = 5000; let used = 0, soonAnew = false;
  const renew = () => {
    const { sql } = o; if (!sql || over || adrift || soonAnew || (kept<number>(sql, 'renewed') ?? 0) === life.store.forgotten.size) return;
    const was = used; soonAnew = true; const at = setTimeout(() => {
      soonAnew = false; if (over || adrift) return; if (used !== was || said.size || talking || tidying || !indexed) { renew(); return; }
      try { renewed(sql, life.store.forgotten.size); } catch { /* the next tidying tries again */ }
    }, QUIET); (at as { unref?(): void }).unref?.();
  };
  // If the disk refuses, what it holds is still whole, and the next start tries again.
  const tidyOne = () => { try { tidyPiece(); } catch { reload(); } }, again = () => { tidying = true; setTimeout(tidyOne, 50); };
  /** The search index is as this version makes it. While it is made again after an update no search asks it: each one reads the records themselves, so that it
   *  finds everything, and a sum over a shop's name is the whole sum. */
  let indexed = !o.sql || current(o.sql), remaker: Generator<void> | undefined;
  /** After the first page is drawn, and in pieces: an update must not hold up the day. A stop, or a disk that refuses, leaves the rest for the next start. */
  const remake = () => {
    if (indexed || remaker || !o.sql) return; remaker = remaking(o.sql, () => life.store); const g = remaker;
    const piece = () => { if (over) return; try { indexed = !!g.next().done; } catch { return; } if (!indexed) setTimeout(piece, 20); }; setTimeout(piece, 500);
  };
  const files = new Map<Id, Uint8Array>();                                      // only when there is no database
  const watches = new Set<Watch>();
  /** Facts from the phone that are filed already, the newest last. The phone may hand one over again after a crash, and a second "Taken" would mark a tablet that was unmarked since. */
  let taken = (o.sql && kept<string[]>(o.sql, 'taken')) ?? [];
  /** The apps of a day that is not over (docs/decisions/236). Held here and written nowhere: the phone says it anew whenever the app is opened. */
  let soFar: Ctx['soFar'];

  const stored = (id: Id, bytes: Uint8Array): Statement[] => { if (!o.sql) files.set(id, bytes); depot.changed(); return [{ sql: 'INSERT INTO file VALUES (?, ?) ON CONFLICT(id) DO NOTHING', args: [id, bytes] }]; };

  /** Where the bytes of files lie: here, at the server, or both (files.ts). */
  const depot: Files = filesOf({ ...(o.sql ? { sql: o.sql } : {}), ctx: () => bare(), clock: o.clock, vault: () => vault, hasVault: () => hasVault(), over: () => over || !!adrift, mem: files, go: !!o.files, ...(o.room === undefined ? {} : { room: o.room }), change: (work, more) => change(work, more), mistake: (e) => { mistake(e); }, refresh: () => { refresh(); } });
  /** Files go after the records and beside them, and nobody waits for one. */
  const filesGo = (): void => { if (over || adrift || !vault) return; try { depot.known(); } catch (e) { mistake(e); return; } void depot.work(); };
  const newId = (): Id => Array.from(o.random(16), (x) => (x % 32).toString(32)).join('');
  /** `at`: as it was when a sentence was said, for one that is read later. */
  const bare = (): Ctx => { const store = life.store, w: World = { s: store, now: Math.floor(o.clock() / 60_000), zone: o.zone, me }; return { s: store, w, f, place: { kind: 'web' }, address: '', country: countryOf(o.locale, o.zone), today: dayToday(w), now: wallAt(w.now, w.zone), id: newId }; };
  /** Our own mistakes on this device: ten at most, beside the records and under their lock, and never among them, so they are not copied anywhere. */
  let mistakes: Mistake[] = (o.sql && kept<Mistake[]>(o.sql, 'mistakes')) ?? [];
  const note = (m: Mistake) => { const next = withMistake(mistakes, m); if (next === mistakes) return; mistakes = next; try { o.sql?.transaction([keep('mistakes', mistakes)]); } catch { /* a disk that takes nothing takes this neither */ } };
  /** Why a reading of mail stopped stands there too, three of them at most, so that they push out no mistake of ours for long. */
  const noteMail = (what: string) => { const old = mistakes.filter((m) => m.what.startsWith('Mail ')); if (old.length > 2) mistakes = mistakes.filter((m) => m !== old[0]); note({ at: wallAt(Math.floor(o.clock() / 60_000), o.zone).slice(0, 13), made: o.made ?? '', what }); };
  const mistake = (e: unknown) => { if (!(e instanceof TooLong)) note({ at: wallAt(Math.floor(o.clock() / 60_000), o.zone).slice(0, 13), made: o.made ?? '', what: faultOf(e) }); };
  /** What the app itself did here, for whoever asks what went wrong. It is read when the first line is written, and it goes with everything else. */
  const diary: Diary = diaryOf({ read: () => o.sql && kept(o.sql, 'diary'), write(all) { if (!over && !adrift) o.sql?.transaction([keep('diary', all)]); }, clock: () => Math.floor(o.clock() / 60_000), known: (id) => !!life.store.get(id) });
  let ringing: Agenda | undefined;
  /** For the view that explains, and for no other. It works out the rest itself (answers/wrong.ts), so that no opening pays for it. */
  const hereNow = (): Here => ({ marks: diary.all(), seen: life.store.seen, ...(vault ? { vault, status: vault.status(bare()) } : {}), ...(o.sql ? { sql: o.sql } : {}), ...(o.mail ? { reads: true as const } : {}) });
  const steady = calmly(() => life.store, mistake);
  /** Still thrown where it is seen, on its own. */
  const cannotDraw = (w: Watch, e: unknown) => { delete w.last; mistake(e); w.failed?.(); queueMicrotask(() => { throw e; }); };
  const ctx = (at?: { day: Day; now: string }): Ctx => { fast(); return steady(() => ctxNow(at)); };
  /** Whether this phone may ring, once the page has said it. */
  let leave: Place['ring'], where: Place['where'];
  /** What rings in browsers, for this one and the others of the person. Fetched once one of them may ring, and there is a vault. */
  let leaves: Leaves | undefined, fetching: Promise<Leaves> | undefined, stopped = (o.sql && kept<boolean>(o.sql, 'ringStopped')) ?? false;
  const theLeaves = (): Promise<Leaves> => fetching ??= import('./browser-rings.ts').then(({ leaving }) => leaves = leaving({ vault: () => (over ? undefined : vault), ctx, ready: () => !over && !adrift && vault?.heard() === true, left: (holder, entries) => { if (!vault?.account.holders.some((h) => h.me && h.id === holder)) return; if (entries) diary.given(entries); else diary.left(); } }));
  const ringBrowsers = (): void => { if (over || !vault) return; if (leaves) leaves.look(); else if (life.store.things('service').some((t) => t.id.startsWith(RINGS))) void theLeaves().then((x) => { x.look(); }).catch(() => { /* with the next change */ }); };
  /** What rings on the person's phones while their app is closed (248). Fetched once there is such a phone beside this device, or this one says that it is one. */
  let lists: Leaving | undefined, asksLists: Promise<typeof import('./phone-rings.ts')> | undefined;
  const wakes = () => asksLists ??= import('./phone-rings.ts'), mine = () => vault?.account.holders.find((h) => h.me)?.id;
  const ringPhones = (): void => { if (over || !vault) return; if (lists) lists.look(); else if (life.store.things('service').some((t) => t.id.startsWith('wakes:') && t.id !== `wakes:${mine()}`)) void wakes().then((x) => { lists ??= x.listing({ vault: () => (over ? undefined : vault), ctx, ready: () => !over && !adrift && vault?.heard() === true, me: mine, rings: x.held(() => (over || adrift ? undefined : life.store), change, me, () => bare().today) }); lists.look(); }).catch(() => { /* with the next change */ }); };
  const ringHere = async (cmd: Extract<Command, { do: 'ringHere' }>): Promise<Done> => {
    if (!o.joins || !(vault || hasPlace())) return { ok: false }; const v = vault ?? await joined(), mine = v.account.vault ? v.account.holders.find((h) => h.me)?.id : undefined; if (!mine) return { ok: false };
    if (o.place?.().kind === 'phone') return (await wakes()).wakeHere(cmd.at ?? null, { v, mine, store: () => life.store, change, me, now: ctx().now, zone: o.zone, locale: o.locale });
    const { ringsId, newRings } = await import('./browser-rings.ts'), id = ringsId(mine), old = life.store.find(id) as (Thing & { rings?: Rings }) | undefined, before = BEFORE.map((x) => `${x}${mine}`).filter((x) => life.store.find(x)).map((x) => ({ id: x, gone: true as const }));
    if (cmd.at === undefined) { const key = await v.pushKey(); return key ? { ok: true, key } : { ok: false }; }
    const said = (yes: boolean): Statement[] => { stopped = yes; return [keep('ringStopped', yes)]; };
    if (cmd.at === null) { if (old || before.length) { change(() => { life.store.commit(me, [...(old ? [{ id, gone: true as const }] : []), ...before]); }, () => said(true)); await v.reach(null); } return { ok: true }; }
    if (!await v.reach(cmd.at.url)) return { ok: false }; const { b64 } = await import('@vidura/crypto'), key = b64(cmd.at.key), auth = b64(cmd.at.auth), at = cmd.page ?? o.joins.base;
    if (old?.rings?.key === key && old.rings.auth === auth && old.rings.zone === o.zone && old.rings.locale === o.locale && old.rings.at === at) { if (stopped) change(() => {}, () => said(false)); return { ok: true }; }
    const rings = newRings({ key, auth, at, zone: o.zone, locale: o.locale });
    change(() => { life.store.commit(me, [{ id, role: 'service', name: RINGS.slice(0, -1), by: me, via: 'said', made: ctx().now, rings } as Thing & { rings: Rings }, ...before]); }, () => said(false));
    // One ring at once: whoever does not see it knows that today, and not on the day it matters.
    const l = await theLeaves(); if (old?.rings?.key !== key) await l.once(mine, rings); l.look(); return { ok: true };
  };
  /**
   * The coach and the sealed guess (coaching.ts, #128): which line gets a step, and which renewal is asked about. Looked at in the quiet, once a minute and after an answer, and only when a record or
   * the day has changed. They are open for whoever has help with choices open: one word of the vault, and no setting (`COACH` in opens.ts closes them for all).
   */
  /** For whoever has payments that the bank told of: fetched in the quiet, or with a paper. */
  let bank: Ctx['bank']; const bankTold = async () => bank ??= await import('./bank-told.ts');
  let coach: Ctx['coach'], coached = ''; const alive = (): boolean => !over && !adrift, mayCoach = (): boolean => o.weighs?.() ?? (!o.joins || (COACH && isOpen('choices', said0())));
  const pace = async (): Promise<void> => {
    if (!alive() || life.store.log.waits) return; if (!mayCoach()) { coached = ''; if (coach) { coach = undefined; refresh(); } return; } const at = `${dayToday(ctx().w)} ${life.store.log.size}`; if (at === coached) return;
    // Without an aim and without a payment that comes again there is nothing for either of them, and nothing is fetched.
    const s = life.store; if (!coach?.line && !s.things('line').some((t) => t.target) && !s.things('rhythm').some((t) => t.rule?.freq === 'month' || t.by === 'vidura')) { coached = at; return; }
    const m = await import('./coaching.ts').catch(() => undefined); if (!m || !alive()) return; coached = at;
    // A disk that refuses costs nobody anything here: it is looked at again with the next change.
    try { if (m.renewing(ctx())) change(() => { m.askRenewals(ctx()); }); const line = m.offered(ctx()), had = coach?.line; if (!coach || canon(line ?? null) !== canon(had ?? null)) { const seen = !!had || !!line || life.store.things('question').some((q) => q.state === 'open' || q.question?.auto) || life.store.things('rhythm').some((t) => t.by === 'vidura' && t.state === 'open'); coach = { ...m.pages, ...(line ? { line } : {}) }; if (seen) refresh(); } } catch (e) { mistake(e); }
  };
  /** Not at the opening: whoever has just opened it may be speaking already, and with years of records this look costs a moment. It waits some seconds, and then until nobody is speaking. A clock that ticks before that does not bring it forward in the app; in a test, where nobody calls `ready`, it does. */
  const PACE = 8000; let paced = true;
  const paceLater = (): void => { paced = false; const t = setTimeout(() => { void calmed().then(() => { paced = true; busy(pace()); }); }, PACE); (t as { unref?(): void }).unref?.(); };
  const ctxNow = (at?: { day: Day; now: string }): Ctx => {
    const asked = model(), store = life.store, w: World = { s: store, now: at ? instant(at.now, o.zone) : Math.floor(o.clock() / 60_000), zone: o.zone, me };
    const c: Ctx = { s: store, w, f, offHere: isOffHere, place: { ...(o.place?.() ?? { kind: 'web' }), ...around(store), ...(leave ? { ring: leave } : {}), ...(where ? { where } : {}) }, ...(o.sql && indexed ? { sql: o.sql } : {}), address: store.find('address')?.text ?? '', country: countryOf(o.locale, o.zone), unit: currencyOf(store, o.locale, o.zone), today: at?.day ?? dayToday(w), now: wallAt(w.now, w.zone), id: newId, ...(hasVault() || o.place?.().vault ? { joined: true as const } : {}), ...(asked === 'alone' ? {} : { model: asked }) };
    if (o.joins || vault) c.fileAt = (t) => depot.state(t);
    const { is, ends } = medicines(c.today); if (is !== 'open') { c.medicines = is; if (ends) c.ends = ends; }
    if (o.shelves ?? SHELVES) c.groups = { all: () => groups?.now()?.all() ?? [], coming: () => !groups?.now() && shares(), from: (refs) => groups?.from(c, refs) ?? [] };
    if (coach) c.coach = coach; if (bank) c.bank = bank; if (soFar) c.soFar = soFar;
    const now = countsNow(); if (now) c.counts = now; if (telling) c.telling = telling;
    c.wrote = (at) => {
      const w = wallAt(Math.floor(timeOf(at) / 60_000_000), o.zone), id = deviceOf(at) === store.device ? 'me' : vault?.account.holderOf(deviceOf(at)), where = id === 'me' ? L.thisDevice.toLowerCase() : id && store.find(`holder:${id}`)?.name;
      return { where: where ?? L.keys.aDevice, when: `${spokenAt(f, w, c.now)} at ${f.clock(w)}` };
    };
    c.doubts = () => doubts.all().filter((d) => !store.recs.has(d.id)); if (o.papers || o.mail) c.papers = () => [...papers?.open(c) ?? [], ...mail?.open(c) ?? []]; if (o.mail) c.mail = (on) => mail?.row(c, on) ?? { note: L.mailNote }; return c;
  };
  const doubts: Doubts = doubtsOf({ read: (k) => o.sql && kept(o.sql, k), keep(k, v) { o.sql?.transaction([keep(k, v)]); }, clock: o.clock, unlock: (open) => unlock(open), changed: () => refresh() });
  // ---- the vault: opened when there is one, or when the page first asks for something about keys
  let joining: Promise<Vault> | undefined, keys: ReturnType<typeof KeysOf> | undefined, keyless = false, wantsFinger = false, inviteHeld: string | undefined;
  const hasSlot = (name: string): boolean => { if (!o.sql || !o.joins) return false; let has = slots.get(name); if (has === undefined) { has = o.sql.all<{ n: number }>("SELECT count(*) AS n FROM sqlite_master WHERE name = 'sync_slot'")[0].n > 0 && o.sql.all<{ n: number }>('SELECT count(*) AS n FROM sync_slot WHERE name = ?', [name])[0].n > 0; slots.set(name, has); } return has; };
  const joined = (): Promise<Vault> => { if (!o.joins) throw new Error('no way to a vault'); joining ??= host.vault(o.joins).catch((e: unknown) => { joining = undefined; keyless = (e as Error).message === 'no key'; refresh(); throw e; }); return joining; };
  const lockHere = (): NonNullable<Status['lock']> => vault?.status(bare()).lock ?? (o.joins && !o.joins.seeds.drop ? 'here' : 'none');
  /** When this device closed itself, by its own word. It holds only as long as nothing came from that device afterwards: whoever still writes is not closed. It is used to count fewer devices and never more. */
  const closedAt = (s: Store, id: Id): number | undefined => {
    const t = s.find(`holder:${id}`), at = t?.text === CLOSED ? s.wrote(t.id, 'text') : undefined, tag = at && deviceOf(at);
    return at && tag && vault?.account.holderOf(tag) === id && !vault.account.holders.some((h) => h.me && h.id === id) && (s.seen.get(tag) ?? '') <= at ? timeOf(at) / 1000 : undefined;
  };
  /** Is there a lock, and did it open? For what ends everything. Without any lock, on this device or in the vault, nobody is held back. */
  const assured = async (open?: Open): Promise<boolean> => {
    if (!o.joins && !vault) return true;
    if (joining || vault || hasPlace()) try { await (vault ?? await joined()).account.assure('forget', open); return true; } catch (e) { if (e instanceof (await import('@vidura/sync')).Shut) return false; if (!OUTSIDE.has((e as Error).message)) throw e; }
    // No place in a vault, or its key has gone: then the phone's own lock is all there is to ask.
    return (await o.joins?.seeds.prove?.('forget').catch(() => 'no' as const) ?? 'none') !== 'no';
  };
  /** For which medicines the app on that phone rings, by its own word. Not at all: it may not ring, it is closed, or nothing has come from it for as long as a phone rings by itself. */
  const appRings = (s: Store, id: Id): true | string[] | undefined => {
    const said = (s.find(`holder:${id}`) as (Thing & { rings?: 'no' | string[] }) | undefined)?.rings, rang = (s.find(`holder:${id}`) as { rang?: string } | undefined)?.rang, last = Math.max(rang ? instant(`${rang}T00:00`, o.zone) * 60_000 : 0, ...[...s.seen].filter(([tag]) => vault?.account.holderOf(tag) === id).map(([, at]) => timeOf(at) / 1000));
    return said === 'no' || (last > 0 && (vault?.account.now() ?? o.clock()) - last > DAYS * 864e5) ? undefined : said ?? true;
  };
  /** The keys are for a closed phone. A page in a browser looks at nothing by itself, so it gets none. */
  const toPage = (all: Watched[]): Watched[] => (o.place?.().kind === 'phone' ? all : all.map((g) => ({ ...g, space: '', token: '', key: '' })));
  /** This phone says for which medicines it rings, so that no browser rings for the same tablet. Said again when they change, which is seldom.
   *  It writes, so it comes after whatever is being written now: the pages are drawn in the middle of that, and a second change inside the first took the first one's place on the disk. A medicine was not kept, and its card said that nothing was changed. */
  const saysRings = (): void => { queueMicrotask(() => { try { sayRings(); } catch { /* the disk is full: with the next change */ } }); };
  const sayRings = (): void => {
    if (over || adrift || !leave || !vault?.heard() || o.place?.().kind !== 'phone') return; const mine = vault.account.holders.find((h) => h.me && h.app); if (!mine) return; const id = `holder:${mine.id}`; if (!life.store.find(id)) nameThem();
    const t = life.store.find(id) as (Thing & { rings?: 'no' | string[] }) | undefined; if (!t) return; const c = bare(), rings = leave === 'yes' ? liveOnes(life.store, c.today).map(doseKey).sort() : 'no' as const; if (canon(rings) !== canon(t.rings ?? null)) change(() => life.store.commit(me, [{ ...t, rings } as Thing]));
  };
  /** What was taken off the bell on this device alone. It lies beside the records and never goes to another device, and nothing from another one comes into it. */
  let offHere: OffHere = (o.sql && kept<OffHere>(o.sql, 'bellOff')) ?? []; const isOffHere = (key: string): boolean => offHere.some(([k]) => k === key);
  const setOff = (next: OffHere): Statement[] => { offHere = next; return [keep('bellOff', next)]; }, offTogether = <T>(work: () => T, next: (had: OffHere) => OffHere): T => { const had = offHere; try { return change(work, () => setOff(next(had))); } catch (e) { offHere = had; throw e; } };
  /** What the page showed goes off together, and comes back together. The records' half is a change like any other, in the same transaction. */
  const dismiss = (cmd: Extract<Command, { do: 'dismiss' }>): Done => {
    const there = bellKeys(ctx()), all = [...new Set(cmd.keys)].filter((k) => there.has(k)), here = all.filter(isHere), press = newId(); if (!here.length) return change(() => run(ctx(), { do: 'dismiss', keys: all }));
    const d = offTogether(() => (here.length < all.length ? run(ctx(), { do: 'dismiss', keys: all }) : { ok: true }), (had) => withOff(had, here, press)); return { ...d, change: `bell:${press}:${d.change ?? ''}` };
  };
  const backOnBell = (at: string): Done => { const [, press, real] = /^bell:([^:]*):(.*)$/.exec(at) ?? []; if (!offHere.some(([, p]) => p === press)) return { ok: false, line: L.tooOld }; const d = offTogether((): Done => (real ? run(ctx(), { do: 'undo', change: real }) : { ok: true }), (had) => had.filter(([, p]) => p !== press)); return d.ok ? { ok: true } : d; };
  /** A notice that is over is forgotten here, so that the next one of its kind is said again. Before the server has answered nobody knows that it is over. */
  const noticesOver = (c: Ctx): void => {
    if (over || adrift || !offHere.length) return; const known = !(o.joins || vault) || !hasPlace() || !!vault?.heard(), next = (had: OffHere) => overNotices(had, c.place.notice, known, !!c.ends); if (next(offHere).length === offHere.length) return;
    later(() => { if (!over && !adrift) try { offTogether(() => {}, next); } catch { /* at the next look */ } });
  };
  /** Who else holds the records, as the ring says it, with the names this person's own records give them. */
  const around = (s: Store): Partial<Place> => {
    const every = vault?.account.holders ?? [], all = every.filter((h) => !h.unsure), named = (id: Id) => { const t = s.find(`holder:${id}`); return t && { ...t, name: deviceName(t.name) }; }, at = (ms: number) => wallAt(Math.floor(ms / 60_000), o.zone), now = vault?.account.now() ?? o.clock(), here: World = { s, now: Math.floor(now / 60_000), zone: o.zone, me }, today = dayToday(here), day = (ms: number) => ms > now ? at(ms).slice(0, 10) : livedOn(here, at(ms)), told = whoCame(vault, (id) => (every.some((h) => h.me && h.id === id) ? o.joins?.name ?? L.keys.aDevice : named(id)?.name ?? L.keys.aDevice), f, day, today, o.clock(), o.place?.().own === 'google', isOffHere);
    if (!o.joins) return told; const since = (h: { since: number }) => L.keys.since(f.day(day(h.since), { from: today }));
    const stays = (id: Id) => named(id)?.text === STAYS, ds = all.filter((h) => h.kind === 'device'), open = ds.filter((h) => closedAt(s, h.id) === undefined), ways = every.filter((h) => h.kind !== 'device');
    const v = vault?.status(bare());
    const last = vault?.copied(), old = v && (v.stopped ? v.copy : v.sync !== 'synced' && last !== undefined && o.clock() - last > 3 * 864e5 ? L.noCopySince(v.lastSynced ?? '') : vault?.account.hollow ? L.copy.hollow(every.find((h) => h.id === vault?.account.hollow)?.kind === 'paper') : vault?.account.early ? vault.guests.early : undefined);
    return { ...(vault ? { guests: vault.guests } : {}), ...(vault?.account.early ? { early: true as const } : {}), ...(old ? { notice: old } : keyless ? { notice: L.copy.stopped.fault } : stopped ? { notice: L.ringStopped } : {}), ...(v?.alone || (vault?.account.vault && open.length <= 1 && all.length > 1 && all.every((h) => h.kind === 'device' || stays(h.id))) ? { alone: true } : {}), ...(vault?.account.vault && all.length > 1 && !vault.account.onlyHere ? last === undefined ? { coming: true as const } : !vault.heard() ? { behind: true as const } : {} : {}), copy: keyless ? L.copy.stopped.fault : v?.copy ?? L.copy.none, lock: lockHere(), vault: !!vault?.account.vault, ...(!stopped && every.some((h) => h.me && s.find(`${RINGS}${h.id}`)) ? { rings: true as const } : {}), ...(vault?.account.sealedGone ? { sealedGone: true as const } : {}), paper: ways.some((h) => h.kind === 'paper' && !h.unsure), ...(ds.length ? { devices: ds.map((h) => ({ id: h.id, name: named(h.id)?.name ?? (h.me ? o.joins!.name : L.keys.aDevice), note: h.me ? L.keys.thisOne : closedAt(s, h.id) !== undefined ? L.keys.closedOn(f.day(day(closedAt(s, h.id)!), { from: today })) : since(h), thisOne: h.me, ...(closedAt(s, h.id) !== undefined ? { closed: true as const } : {}), number: `${h.number.slice(0, 3)} ${h.number.slice(3)}`, ...(h.app && closedAt(s, h.id) === undefined ? ((x) => (x ? { phone: x } : {}))(appRings(s, h.id)) : {}), ...(h.guest ? { guest: true as const } : {}), ...(vault!.account.keyBehind(h.id) ? { key: true as const } : {}) })) } : {}), ways: ways.map((h) => ({ id: h.id, name: h.kind === 'paper' ? L.keys.paper : h.google ? L.keys.google : L.keys.passkey, note: h.unsure ? L.keys.unsure(since(h), h.until === undefined ? undefined : `${spoken(f, day(h.until), today, at(h.until))} at ${f.clock(at(h.until))}`) : stays(h.id) ? `${L.keys.staysHere}. ${since(h)}` : since(h), ...(h.unsure ? { unsure: true as const } : {}), ...(stays(h.id) ? { stays: true as const } : {}), ...(h.kind === 'paper' || named(h.id)?.text === TWICE || h.google ? { lasts: true as const } : {}) })), ...(vault?.account.guest && !all.some((h) => h.kind !== 'device') ? { guest: true as const } : {}), ...(asksEight() ? { eight: true as const } : {}), ...(vault?.account.unanswered.length ? { came: { id: vault.account.unanswered[0], line: L.keys.cameWith(named(vault.account.unanswered[0])?.name ?? L.keys.aDevice) } } : {}), ...told };
  };
  /** In the week after a key on paper was made here and never confirmed: is it at hand? Not on the first day, and after two noes not again. */
  const asksEight = (): boolean => { const e = vault && o.sql && kept<Eight>(o.sql, 'eight'), now = vault?.account.now() ?? 0; return !!e && now >= e.after && now < e.at + 7 * 864e5 && vault!.account.holders.some((h) => h.id === e.id && h.unsure); };
  /** This device, and every new way in, gets a name and a day in the person's own records. The ring itself knows neither. */
  /** This device says that it is closed, or that it is not. */
  const says = (closed: boolean) => { const mine = vault?.account.holders.find((h) => h.me), t = mine && life.store.find(`holder:${mine.id}`); if (t && (t.text === CLOSED) !== closed) change(() => life.store.commit(me, [{ ...t, text: closed ? CLOSED : undefined } as Thing])); };
  const nameThem = () => { const s = life.store, fresh = (vault?.account.holders ?? []).filter((h) => (h.me || h.kind !== 'device') && !s.find(`holder:${h.id}`)); if (fresh.length) change(() => s.commit(me, fresh.map((h) => ({ id: `holder:${h.id}`, role: 'service' as const, name: h.me ? o.joins!.name : h.kind === 'paper' ? L.keys.paper : h.google ? L.keys.google : L.keys.passkey, by: me, via: 'said' as const, made: ctx().now })))); };
  /** What this thread holds beside the records goes with them. */
  /** Goes up when everything is forgotten: what was still being fetched then writes nothing any more. */
  let forgets = 0;
  const nothingHeld = () => { forgets++; soFar = undefined; heard = undefined; askedOpens = -Infinity; doubts.empty(); depot.clear(); papers?.clear(); mail?.clear(); beside.clear(); taken = []; mistakes = []; diary.clear(); counting = nothing(); offHere = []; };
  const theKeys = async () => {
    // Fetched first, and only then looked: two steps at once would each make their own, and a link begun in one is not known to the other.
    const { keysOf } = await import('./keys.ts');
    keys ??= keysOf({
      vault: joined, lost: () => (keyless ? o.sql?.all<{ body: Uint8Array<ArrayBuffer> }>("SELECT body FROM sync_slot WHERE name = 'vault'").map((r) => new Uint8Array(r.body))[0] : undefined),
      mend: (back) => (joining ??= host.vault({ ...o.joins!, back }).then((v) => { keyless = false; return v; }, (e: unknown) => { joining = undefined; throw e; })), own: o.place?.().own, base: o.joins!.base, app: o.place?.().kind === 'phone', nameOf: (id) => deviceName(life.store.find(`holder:${id}`)?.name),
      eight: { get: () => o.sql && kept<Eight>(o.sql, 'eight'), set(e) { if (o.sql) o.sql.transaction([e ? keep('eight', e) : { sql: "DELETE FROM kept WHERE k = 'eight'" }]); } },
      invite: { get: () => inviteHeld, set(code) { inviteHeld = code; if (o.sql) o.sql.transaction([code ? keep('invite', code) : { sql: "DELETE FROM kept WHERE k = 'invite'" }]); } },
      kept(id, only) { const s = life.store, t = s.find(`holder:${id}`); if (t) try { change(() => s.commit(me, [{ ...t, text: only ? STAYS : TWICE }])); } catch { /* then it is not said in the list. The person has been told just now */ } },
      opens(words) { const now = said0(), more = words.filter((w) => !isOpen(w as Word, now)); heardOpens(words, true); return more; },
      changed(what) { if (what === 'joined') void askOpens(); try { nameThem(); } catch { /* a name is not worth a failure */ } refresh(); if (what === 'joined') readWaiting(true); },
      async reveal(kind) {
        const all = sealedValues(life.store, kind); if (!all.length) return undefined; const got = await opened(all, all.length > 1); if (all.length === 1) return { value: got[0] };
        // The lock is open, so this is the moment to see that nobody has to choose: twice the same number.
        if (got[0] && got.every((v) => v === got[0])) { settle(kind, all[0].at); return { value: got[0], line: L.keys.same }; }
        return { values: all.map(({ at }, i) => ({ key: at, ...(got[i] ? { value: got[i] } : {}) })) };
      },
      async settle(kind, key) { 
        const all = sealedValues(life.store, kind), i = all.findIndex((x) => x.at === key); if (i < 0) return false; const got = await opened(all, true);
        // One that nothing opens is not chosen over one that opens. Where none does, either may stay, so that there is room again for a new one.
        if (!got[i] && got.some(Boolean)) return false; settle(kind, key); return true;
      },
      upTo() { const at = Math.max(0, ...[...life.store.seen].filter(([d]) => d !== life.store.device).map(([, s]) => timeOf(s))); if (!at) return ''; const w = wallAt(Math.floor(at / 60_000_000), o.zone), c = bare(); return `${spokenAt(f, w, c.now)} at ${f.clock(w)}`; },
    });
    return keys;
  };
  const opened = async (some: { id: Id; locked: string }[], all: boolean): Promise<string[]> => { const got = await (await joined()).reveal(some, all); if (got === 'finger') { refresh(); throw new (await import('@vidura/sync')).Shut(); } return got; };
  /** One of those that were sealed apart stands, and the others are knowingly replaced. Nothing, if it was settled elsewhere meanwhile. */
  const settle = (kind: string, at: string): void => { change(() => { const one = sealedValues(life.store, kind).find((x) => x.at === at); if (one) life.store.settle(me, one.id, 'locked', one.locked); }); };
  const lockIt = async (kind: string, value: string, anew?: boolean, open?: Open): Promise<{ locked?: string } | 'finger' | 'lost' | 'none' | 'offline'> => {
    if (o.seal) { await o.seal(kind, value); return {}; } if (!o.joins || lockHere() === 'none') return 'none'; return (await joined()).conceal(sealedAt(life.store, kind).id, value, anew, open);
  };
  /** Everything sealed, for one file. Used and dropped. */
  const secrets = async (): Promise<Secrets | undefined> => {
    wantsFinger = false; const all = Object.keys(SEALS).flatMap((k) => sealedValues(life.store, k).map((t) => ({ k, t }))); if (!o.joins || !all.length) return undefined;
    const got = await (await joined()).reveal(all.map(({ t }) => t), true); if (got === 'finger') { wantsFinger = true; return undefined; } return Object.fromEntries(Object.keys(SEALS).flatMap((k) => { const mine = got.filter((v, i) => all[i].k === k && v); return mine.length ? [[k, mine]] : []; })) as Secrets;
  };
  const own = o.joins && relayOver({ post: o.joins.post, ...(o.joins.reaches ? { reaches: o.joins.reaches } : {}), async tickets(kind) { const { account } = await joined(); if (!account.vault) throw new Error('no vault'); const r = await account.call('tickets', { kind }); return 'no' in r ? 'full' : r.tickets; } }), way: Relay | undefined = o.relay ?? own;
  /** An account may ask. Before the vault is open, whether this device has one is read from the disk. */
  const reached = (): boolean => !!o.relay || hasVault();
  /** Is there a locked copy on the server? An invite that still waits for a connection has made none. */
  const hasVault = (): boolean => (vault ? !!vault.account.vault : hasSlot('vault'));
  /** May words leave for a model? The person says so once, and nothing goes before that, whoever asks: every job passes here. */
  const model = (): 'alone' | 'ask' | 'yes' | 'no' => { if (!way || (o.reach ?? reached)() === false) return 'alone'; const t = life.store.find(CONSENT); return !t ? 'ask' : t.state !== 'open' ? 'no' : agrees(t) ? 'yes' : 'ask'; };
  const gated: Relay = async (job, input, leaves) => { const m = model(); return m === 'yes' ? way!(job, input, leaves) : { ok: false, why: m === 'ask' ? 'unasked' : m }; };
  /** While a model reads, a sentence waits for something itself, and the pages are drawn. */
  const relay: Relay = async (job, input, leaves) => { if (model() !== 'yes') return gated(job, input, leaves); asking++; if (soon !== undefined) { clearTimeout(soon); soon = setTimeout(drawAll, 0); } try { return await gated(job, input, leaves); } finally { asking--; } };
  // ---- how Vidura is used: one answer a week, after a yes that was said on this device
  let counting: Counting | undefined;
  const send = o.send ?? o.joins?.send, readCounting = (): Counting => counting ??= (o.sql && kept<Counting>(o.sql, 'counting')) ?? nothing(), writeCounting = (k: Counting) => { o.sql?.transaction([keep('counting', k)]); counting = k; refresh(); };
  const on = (): Used => (o.place?.().kind === 'phone' ? 'android' : /\b(iPhone|iPad)\b/.test(o.joins?.name ?? '') ? 'iphone' : 'web');
  /** Asked again right before anything leaves. A no, an Undo or a yes on another device is a newer write, and then this one is silent. */
  const mayCount = (): 'ask' | 'yes' | 'elsewhere' | 'no' | undefined => { if (!send || (!o.send && !hasVault())) return undefined; const t = life.store.find(COUNTS); return !t ? 'ask' : t.state !== 'open' ? 'no' : readCounting().yes && readCounting().yes === life.store.writes(COUNTS).at(-1) ? 'yes' : 'elsewhere'; };
  const counts = countsFrom({ ctx: () => ctx(), clock: o.clock, random: o.random, on: () => on(), read: readCounting, write: writeCounting, may: () => !over && mayCount() === 'yes', post: (m) => send!('count', m) });
  const countNow = () => { busy(counts.go().catch(() => { /* the next look tries again */ })); };
  /** Everything the page may show about it. */
  const countsNow = (): NonNullable<Ctx['counts']> | undefined => { const state = mayCount(); if (!state) return undefined; const { next, went } = readCounting(), day = (ms: number) => wallAt(Math.floor(ms / 60_000), o.zone).slice(0, 10); return { state, ...(state === 'yes' && next ? { next: { m: next.m, ...(next.truth === undefined ? {} : { truth: next.truth }), day: day(next.due) } } : {}), went }; };
  /**
   * The rules come after the first day, in a file of their own. Whatever a person says, picks or answers goes through `read`, and `read` gives it to nobody
   * before they are there. So a sentence that is said early waits, and one that cannot be read is not written down, not answered and not sent.
   * What waited from before is taken up first, or the look for it would find the early sentence too and read it a second time.
   */
  let rules: Promise<{ turns: Turns; addressIn: typeof Reading.addressIn; telling: Telling }> | undefined, reads: Turns | undefined, telling: Telling | undefined;
  const read = () => rules ??= (o.reading ?? (() => import('./reading.ts')))().then((m) => { reads = m.turnsOf(told); if (!over) busy(takeUp().catch(() => {})); telling = m.telling; if ([...watches].some((w) => w.rules)) refresh(); return { turns: reads, addressIn: m.addressIn, telling: m.telling }; }).catch(() => { rules = undefined; throw new NotRead('the rules did not come'); });
  /** The lock that opens what is sealed: a phone asks for its own, and in a browser the passkey or the key on paper was touched or typed a moment ago. Where there is none, the page is shown. */
  const unlock = async (open?: Open): Promise<boolean> => {
    if (!o.joins) return true; if (!o.joins.seeds.drop) return ['yes', 'none'].includes(await o.joins.seeds.prove?.().catch(() => 'no' as const) ?? 'no');
    if (!hasVault()) return true; const { account } = await joined(); return lockHere() === 'none' || account.sealedGone || !!(open?.proof ?? open?.opener);
  };
  // ---- what is shared: opened after the first day stands there, and only where there is something
  /** What people share (groups.ts). Nothing of it is fetched for somebody who shares nothing. */
  let groups: Held | undefined; const canShare = (): boolean => (o.shelves ?? SHELVES) && !!o.sql && !!o.joins && hasVault() && !over && !adrift, shares = (): boolean => canShare() && (!!(kept<unknown[]>(o.sql!, 'shelves') ?? []).length || life.store.things('service').some((t) => t.id.startsWith('shelf:')));
  const theGroups = async (): Promise<Held> => { const { hold } = await import('./groups.ts'); groups ??= hold({ o, can: canShare, vault: () => vault, joined, unlock, ctx: () => ctx(), own: () => life.store, change, refresh: () => { refresh(); }, mistake }); return groups; };
  const sharedToo = async (): Promise<Shelves | undefined> => (await theGroups()).open(), openShelves = (): void => { if (groups?.now()) groups.wake(); else if (shares()) void sharedToo().catch(() => { /* with the next look */ }); };
  /** Whoever has just been answered may well say the next thing. What is only made ready for later waits a second after an answer, or it stood in the way of that next sentence. Where nobody spoke it waits for nothing. */
  let resting: Promise<void> | undefined; const REST = 1000, rested = () => { const mine: Promise<void> = new Promise<void>((yes) => { const t = setTimeout(yes, REST); (t as { unref?(): void }).unref?.(); }).then(() => { if (resting === mine) resting = undefined; }); resting = mine; };
  const calmed = async (): Promise<void> => { while (said.size || resting) { await Promise.allSettled(said); await resting; } };
  const told = { doubts, ctx, change: <T>(work: (c: Ctx) => T) => change(() => work(ctx())), clock: o.clock, locale: o.locale, zone: o.zone, ...(o.zoneNow ? { zoneNow: () => o.zoneNow!() } : {}), relay, may: () => model() === 'yes', weighs: () => o.weighs?.() ?? isOpen('choices', said0()), seal: lockIt, canSeal: () => !!o.seal || (!!o.joins && lockHere() !== 'none'), ...(o.labs ? { labs: o.labs } : {}), ...(o.someDays ? { someDays: o.someDays } : {}), met: () => { met(); }, shelves: () => groups?.now(), sharing: (at: () => Ctx) => groups?.sharing(at) } satisfies Told, said = new Set<Promise<unknown>>();
  /** The same sum as in `change`, on a store that is thrown away. */
  const tooLong = (rs: Rec[]): boolean => {
    const t = new Store(life.store.device, clock); t.restore({ recs: rs.flatMap((r) => life.store.recs.get(r.id) ?? []), regs: [], forgotten: [], seen: [] }); return tooLarge(t.commit(me, rs));
  };
  /** What takes a paper apart asks and files. Fetched when one is handed over, or when one still waits: no other opening pays for it. */
  let papers: ReturnType<typeof papersOf> | undefined; const paperwork = async () => { if (!o.papers) return undefined; const [{ papersOf }] = await Promise.all([import('./papers.ts'), bankTold()]); papers ??= papersOf({ ...(o.labs ? { labs: o.labs } : {}), secrets, over: () => over, shut: () => wantsFinger, ...o.papers, ctx: () => ctx(), locale: o.locale, zone: o.zone, change, stored, bytes: depot.bytes, tooLong, shared: () => (o.sql && kept<Shared[]>(o.sql, 'shared')) ?? [], shapes: () => (o.sql && kept<string[]>(o.sql, 'shapes')) ?? [] }); return papers; };
  /** What was read in bank mail. Fetched when a mailbox is read, stopped or asks something: no other opening pays for it. */
  let mail: ReturnType<typeof mailOf> | undefined; const theMail = async () => { const { mailOf } = await import('./bank-mail.ts'); mail ??= mailOf({ ...o.mail, ctx: () => ctx(), locale: o.locale, zone: o.zone, clock: o.clock, change, note: noteMail, kept: () => (o.sql ? kept<MailKept>(o.sql, 'mail') : undefined) }); return mail; };
  const beside = besideOf({ clock: o.clock, ctx: () => ctx(), change: (work) => change(work) });
  const onShow = new Set<Id>();
  const answer = <K extends ViewName>(c: Ctx, view: K, input: In<K>): Out<K> => {
    const fn = viewOf(view) as ((c: Ctx, input: In<K>) => Out<K>) | undefined; if (!fn) throw new Error(`no such view: ${view}`);
    // The one page that shows such a sentence is its own, while it is open.
    if (view === 'wrong') return fn({ ...listed(c), here: hereNow() }, input);
    return fn(view === 'turn' && onShow.has((input as In<'turn'>).id) ? c : listed(c), input);
  };
  /** Draw again only what really changed. Views are pure, so the same records and clock give the same text. */
  const refresh = () => {
    // One sentence changes the records up to three times. Whoever said it waits for the answer, so the pages are drawn once, when it is there or as soon as the sentence waits for something itself.
    if (talking) { soon ??= setTimeout(drawAll, asking ? 0 : AWHILE); return; }
    drawAll();
  };
  /** How many questions to a model are out. Fetching a file of our own is no such wait: it is over in a moment, and drawing in it made every first answer later. After `AWHILE` the pages are drawn whatever it waits for. */
  let asking = 0; const AWHILE = 2500;
  let soon: ReturnType<typeof setTimeout> | undefined; const drawn = () => { if (soon !== undefined) drawAll(); };
  const drawAll = () => {
    clearTimeout(soon); soon = undefined; if (adrift) return; if (!indexed) remake();
    const before = life.store.aside().length;
    // A page that cannot be drawn is a mistake of ours. It must not stop the other pages, or make a change look as if it had failed: it is thrown on its own, where it is seen.
    const all = () => { for (const w of watches) try { const out = steady(() => w.make(ctx())), key = canon(out); if (key !== w.last) { w.last = key; w.draw(out as never); } } catch (e) { cannotDraw(w, e); } };
    all(); if (life.store.aside().length > before) all();                         // what was drawn before one was left out knows it now
    readShared(); ringBrowsers(); ringPhones(); saysRings();
  };
  /** Another device forgot a sentence, and what this one had made of it was off the records already: that goes with it. And: words of something forgotten came in late, or had gone out from here before this device heard of it. They are gone from here by now. The forget is said once more, so that the locked copy is cleaned of them too. */
  const sayAgain = () => { const ids = [...new Set([...life.store.owes(), ...(life.store.log.waits ? [] : life.store.leavings())])]; if (ids.length && !over && !adrift) try { change(() => life.store.forget(ids, me)); } catch { /* the disk is full: gone from the records all the same */ } };
  const status = (c: Ctx): Status => {
    noticesOver(c);
    const store = life.store, name = store.find(me)?.name || (/^(sir|madam|ma'am)$/i.test(c.address) ? '' : c.address), kept = listed(c).s.between(addDays(c.today, -30), c.today).filter((h) => h.act === 'said'), m = model(), still = kept.filter(waits), older = still.filter((h) => isHeld(h) || !covered(store, h)).length;
    // Someone who spoke before answering has begun already, and is not asked again.
    const start = c.place.coming || !store.haps().next().done ? undefined : store.find('address') ? 'say' as const : 'hello' as const;
    // In an account that did not open here, for want of a file or an answer: that is no reason to say that there is none.
    const closed = !!o.joins && looked && !keyless && hasSlot('vault');
    return { ready: true, first: !c.place.coming && nothingSaid(store), ...(c.counts ? { tells: true as const } : {}), ...(vault?.status(c) ?? { sync: closed ? 'offline' as const : 'none' as const, ...(o.joins && !looked && hasSlot('vault') ? { opening: true as const } : {}), ...(o.joins ? { copy: closed ? L.copy.closed : L.copy.none, lock: lockHere() } : {}) }), ...(keyless ? { stopped: 'fault' as const, copy: L.copy.stopped.fault } : {}), waiting: still.length - older, ...(vault && !vault.stopped() && vault.account.holders.some((h) => h.me) && vault.account.holders.every((h) => h.kind !== 'device' || h.me || closedAt(store, h.id) !== undefined) ? { only: true as const } : {}), ...(m === 'alone' ? {} : { model: m }), ...(m === 'yes' && older ? { older: older === 1 ? say('olderOne', {}, calm) : say('olderMany', { n: count(older) }, calm) } : {}), ...(start ? { start } : {}), moment: `${f.day(c.now.slice(0, 10), { long: true }).replace(/,? .*/, '')}, ${f.clock(c.now)}`, bell: bellCount(listed(c)), ...(c.place.asked ? { asked: c.place.asked.line } : {}), address: c.address, initial: name.charAt(0).toUpperCase(), locale: o.locale, dayAt: c.today, ...o.about?.() };
  };
  let lastAsked = -Infinity; const AGAIN = 5 * 60_000;
  /** These need more than the records: a lock, a file's bytes, everything at once. */
  /** `open`: what one touch opened. It is taken out before anything is waited for, so it is good for this and for nothing that begins beside it. */
  const perform = async (cmd: Command, open?: Open): Promise<Done> => {
    switch (cmd.do) {
      case 'seal': {
        const name = SEALS[cmd.kind]; if (!name || !cmd.value.trim()) return { ok: false }; const value = tidied(cmd.kind, cmd.value); if (!value) return { ok: false, line: L.keys.notThisKind[cmd.kind] ?? L.notWritten };
        const there = () => sealedValues(life.store, cmd.kind).map((x) => x.at).join(), was = there(); if (was.includes(',')) return { ok: false, line: L.keys.twoFirst(name) };
        if (sealedAt(life.store, cmd.kind).thing?.sealed && !cmd.over) return { ok: false, taken: true, line: L.sealedAlready(name) };
        const got = await lockIt(cmd.kind, value, cmd.over, open); if (got === 'finger') { refresh(); return { ok: false, need: 'finger' }; } if (got === 'lost') return { ok: false, taken: true, line: L.keys.sealAnew }; if (got === 'none') return { ok: false, line: L.noLock }; if (got === 'offline') return { ok: false, line: L.keys.offline };
        // Another device's came in while the lock was being opened. The yes was not for that one.
        if (there() !== was) return { ok: false, taken: true, line: L.sealedAlready(name) };
        return change(() => { const c = ctx(), ch = c.s.commit(me, [sealedLine(c, cmd.kind, got.locked)]); return { ok: true, ...(ch.ops.length ? { change: ch.at } : {}) }; });
      }
      case 'file': {
        if (!cmd.bytes.length || cmd.bytes.length > 25_000_000) return { ok: false, line: L.fileSize };
        const at = cmd.here?.to === 'note' && life.store.find(cmd.here.id)?.role === 'note' ? cmd.here.id : undefined;
        if (at || (cmd.here?.to === 'notes' && cmd.type.startsWith('image/'))) {
          const id = newId(), note = at ?? newId();
          return change(() => {
            const c = ctx(), base = { by: me, via: 'said' as const, made: c.now }, ch = c.s.commit(me, [...(at ? [] : [{ ...base, id: note, role: 'note' as const, name: cmd.name.replace(/\.[^.]+$/, '') || L.aPicture }]), { ...base, id, role: 'file', name: cmd.name, parent: note, file: { type: cmd.type, size: cmd.bytes.length } }]);
            return { ok: true, change: ch.at, line: at ? L.keptWithNote : L.keptAsNote, go: { to: 'note', id: note } };
          }, () => stored(id, cmd.bytes));
        }
        const was = forgets, id = newId();
        // Asked for as a whole: what is said while the reader is fetched belongs to this file too.
        return beside.file(paperwork().catch(() => undefined).then((paper) => was !== forgets ? { ok: false } : paper ? paper.hand({ bytes: cmd.bytes, type: cmd.type, name: cmd.name }) : change(() => { const c = ctx(), ch = c.s.commit(me, [{ id, role: 'file', name: cmd.name, by: me, via: 'said', made: c.now, file: { type: cmd.type, size: cmd.bytes.length } }]); return { ok: true, change: ch.at, line: L.paper.keptUnread(cmd.name), kept: id }; }, () => stored(id, cmd.bytes))));
      }
      case 'open': { const t = life.store.find(cmd.id), bytes = await depot.open(cmd.id); if (typeof bytes === 'string') return { ok: false, line: bytes }; return t ? { ok: true, file: { name: /\.\w{2,4}$/.test(t.name) ? t.name : `${t.name}${t.file?.type === 'application/pdf' ? '.pdf' : ''}`, type: t.file?.type ?? '', bytes } } : { ok: false, line: L.noBytes }; }
      case 'read': {
        const t = life.store.find(cmd.id), was = forgets, bytes = t?.role === 'file' && t.file ? await depot.open(cmd.id) : undefined; if (typeof bytes === 'string') return { ok: false, line: bytes }; const paper = await paperwork().catch(() => undefined); if (was !== forgets) return { ok: false }; if (!paper || !bytes || !t?.file) return { ok: false, line: L.paper.noReader };
        return paper.hand({ bytes, type: t.file.type, name: t.name, from: [t.id] });
      }
      case 'mail': { if (!o.mail) return { ok: false }; const m = await theMail(); if (cmd.read) { const d = await m.take(cmd.read as MailRead); readMail(cmd.read as MailRead); return d; } if (m.on() && !cmd.look) diary.mail('begun', Math.floor(o.clock() / 60_000)); const since = cmd.older ? m.older() : m.since(); return { ok: m.on(), ...(since ? { since } : {}) }; }
      case 'dismiss': return dismiss(cmd);
      case 'paper': if (cmd.key === ASIDE && life.store.newer(cmd.paper)) return { ok: false, line: L.asideNewer() };
        if (cmd.key === BOTH) return change(() => answerBoth(ctx(), cmd.paper, cmd.option));
        if (cmd.key === REPEATS) { const { answerRepeat } = await bankTold(); return change(() => answerRepeat(ctx(), cmd.paper, cmd.option)); }
        if (cmd.key === ASIDE) return cmd.option === 'forget' && life.store.aside().some((r) => r.id === cmd.paper) ? change(() => { life.store.forget(cmd.paper, me); return { ok: true }; }) : { ok: false };
        if (cmd.paper === 'mail') return (await theMail()).answer(cmd.key, cmd.option);
        if (cmd.key === VERSIONS) return change(() => { const c = ctx(), rs = settled(c, cmd.paper, cmd.option); if (!rs.length) return { ok: false }; const ch = c.s.commit(me, rs); return { ok: true, change: ch.at }; });
        return papers?.answer(cmd.paper, cmd.key, cmd.option) ?? { ok: false, line: L.paper.noReader };
      // The answer may be the care page. It is shown where it was asked for, and nobody comes back to it.
      // A step of the coach: its own words are looked at first, and that is fetched with it. The evening's question has no sentence behind it.
      case 'answer': if (!cmd.id.startsWith('step:') && !/^(?:smaller|kept|missed)$/.test(cmd.key)) { const done = change(() => run(ctx(), cmd)); busy(pace()); return done; }
      { if (!mayCoach()) return { ok: false }; const m = await import('./coaching.ts').catch(() => { throw new NotRead('the coach did not come'); }), step = life.store.find(cmd.id), done = change(() => (step && (cmd.key === 'kept' || cmd.key === 'missed') ? m.stepDay(ctx(), step, cmd.key === 'kept') : cmd.key === 'smaller' ? step?.by === 'vidura' && step.state === 'open' ? m.smaller(ctx(), step) : { ok: false } : m.answerOffer(ctx(), cmd.id, cmd.key))); busy(pace()); return done; }
      case 'choose': if ((cmd.key === 'kept' || cmd.key === 'missed') && life.store.find(cmd.turn)?.by === 'vidura') return perform({ do: 'answer', id: cmd.turn, key: cmd.key });
        if (cmd.turn === READ) return change(() => { const c = ctx(); if (!c.ends || c.ends.read) return { ok: false }; const ch = life.store.commit(me, [readIt(life.store, c.today, me, c.now)]), { ends } = ctx(); return { ok: true, change: ch.at, line: L.medicines.ended(f.day(ends!.day, { long: true })) }; });
      { onShow.add(cmd.turn); const done = await (await read()).turns.choose(cmd.turn, cmd.key, undefined, open); if (!hushed(life.store.get(cmd.turn))) onShow.delete(cmd.turn);   // an ordinary answer
        return done; }
      case 'forgetEverything': {
        // Asked once more in a place of its own, and only then for the lock. A yes that nobody was asked for, or an old one, does not count.
        if (!cmd.again || o.clock() - lastAsked > AGAIN) { lastAsked = o.clock(); return { ok: false, again: [doubts.all().length ? L.waitsToo(doubts.all().length, 'goes') : '', L.forgetAgain(o.place?.().kind ?? 'web', !!ctx().joined, ctx().place.guest)].filter(Boolean).join(' ') }; }
        const may = await assured(open).catch(() => undefined); if (may === undefined) return { ok: false, line: L.notReached }; if (!may) { refresh(); return { ok: false, need: 'finger' }; } lastAsked = -Infinity;
        // The copy on the server goes first. Without a connection nothing is forgotten, here or there, and that is said.
        let all = !!ctx().joined;
        // A device that was shut out, or whose vault has gone already, has no say over that copy and may still empty itself.
        if (joining || vault || hasPlace()) { try { all = await (vault ?? await joined()).account.erase(open) && all; } catch (e) { if (e instanceof (await import('@vidura/sync')).Shut) { refresh(); return { ok: false, need: 'finger' }; } if (!OUTSIDE.has((e as Error).message)) return { ok: false, line: L.notReached }; } keys?.end(); vault?.end(); vault = undefined; joining = undefined; inviteHeld = undefined; }
        await groups?.out();
        const line = L.allForgotten(o.place?.().kind ?? 'web', all); nothingHeld(); if (o.wipe) { if (await o.wipe(line) === false) return { ok: false, line: L.notEmptied }; } else { life = { store: new Store(tag(), o.clock) }; ruled(); refresh(); } return { ok: true, line }; }
      // This device alone empties itself. Nothing is asked of the server but a last round, and the records live on wherever else they are.
      case 'leaveHere': {
        const v = vault ?? (hasPlace() ? await joined() : undefined); if (!o.wipe || !v?.account.vault) return { ok: false };
        await v.go().catch(() => {}); refresh(); const { account } = v, { own } = ctx().place;
        /** What opens the records elsewhere: devices of hers that are in use, by all we know, and ways in that outlive a device. */
        const elsewhere = () => { const { devices = [], ways = [] } = ctx().place, on = devices.filter((d) => !d.thisOne && !d.guest && !d.closed), lasting = ways.filter((w) => !w.unsure && w.lasts); return { on, lasting, none: !on.length && !lasting.length, all: on.map((d) => d.id).sort().join(' ') }; };
        const { on, lasting, none, all } = elsewhere(); if (none) return { ok: false, line: called(L.keys.leaveLone, own) };
        // One that was lost and never taken out looks like one in use. Only she knows, so what is relied on is named.
        if (!lasting.length && cmd.still !== all) return { ok: false, line: L.keys.leaveOn(on.map((d) => d.name)), still: all };
        // What lies on this device alone would go with it: a file that did not go out yet, and what is sealed needs somebody else who opens it.
        if (!cmd.without && doubts.all().length) return { ok: false, line: L.waitsToo(doubts.all().length, 'goes'), files: true };
        if (!cmd.without && depot.loose()) return { ok: false, line: L.keys.leaveFiles, files: true, ...(cmd.still ? { still: cmd.still } : {}) };
        // A lock that stays on one device is on the one that wrote its name down, as far as anybody knows.
        const at = (id: Id) => { const s = life.store, t = s.find(`holder:${id}`), w = t && s.wrote(t.id, t.text ? 'text' : 'name'); return w && account.holderOf(deviceOf(w)); }, inside = account.holders.filter((h) => h.sealed), lies = (h: { id: Id; kind: string }) => (h.kind === 'passkey' ? at(h.id) : h.id);
        if (life.store.things().some((t) => t.sealed) && inside.some((h) => h.me || (h.kind === 'passkey' && account.holders.some((x) => x.me && x.id === lies(h)))) && !inside.some((h) => lasting.some((w) => w.id === h.id) || on.some((d) => d.id === lies(h)))) return { ok: false, line: called(L.keys.leaveSealed, own) };
        const waits = () => v.status(bare()).sync !== 'synced' || !!v.stopped(); if (waits()) return { ok: false, line: L.keys.leaveWaits };
        // Its last word, so that no other device counts on this one. Another one may be doing the same just now, so it is looked at once more.
        says(true); await v.go().catch(() => {}); refresh(); const late = waits(), now = elsewhere();
        if (late || now.none || (!now.lasting.length && now.all !== all)) { says(false); void v.go().catch(() => {}); return { ok: false, line: late ? L.keys.leaveWaits : called(L.keys.leaveLone, own) }; }
        keys?.end(); v.end(); vault = undefined; joining = undefined; inviteHeld = undefined; nothingHeld();
        return await o.wipe(L.keys.leftHere) === false ? { ok: false, line: L.notEmptied } : { ok: true, line: L.keys.leftHere };
      }
      case 'shared': case 'groupName': case 'personName': case 'letGo': return (await theGroups()).run(cmd);
      case 'holdBack': { counts.stop(); return { ok: true, line: L.counts.held }; }
      case 'tell': {
        const { never, shown } = (await read()).telling, text = plain(cmd.words), no = never(text); if (!send || !mayCount()) return { ok: false }; if (!text) return { ok: false, line: L.tell.empty }; if (no === 'care') return { ok: false, care: true }; if (no) return { ok: false, line: L.tell[no] };
        if (!cmd.sure) return { ok: true, shown: shown(ctx(), text) };
        const k = readCounting(), month = new Date(o.clock()).toISOString().slice(0, 7), next = nextWords(k, month), m = next && toldWords({ kind: cmd.kind, words: text, on: on() }); if (!next) return { ok: false, line: L.tell.many }; if (!m) return { ok: false, line: L.notWritten };
        try {
          // A ticket can be yesterday's. Then one more, and no third.
          type Got = { ok?: boolean; no?: string } | null; let got = null as Got;
          for (const afresh of [false, true]) { const ticket = own ? await own.ticket('read', afresh) : ''; if (ticket === undefined) break; got = await send('words', JSON.stringify({ ...m, ticket })) as Got; if (!['stale', 'spent', 'ticket'].includes(got?.no ?? '')) break; }
          if (!got?.ok) return { ok: false, line: L.tell.full };
        } catch { return { ok: false, line: L.tell.offline }; }
        // It has gone, whatever the disk says of the count.
        try { writeCounting(next); } catch { /* then one more may go this month */ } return { ok: true, line: L.tell.sent };
      }
      case 'connect': {
        // For this device a yes to counting is the record and its own mark together, so they are written together.
        let mine: Counting | undefined; const done = change(() => run(ctx(), cmd), () => { if (cmd.source !== 'counts') return []; const { yes: _, next: __, ...rest } = readCounting(), at = life.store.writes(COUNTS).at(-1); mine = cmd.on && at ? { ...rest, yes: at } : rest; return [keep('counting', mine)]; });
        if (cmd.source === 'mail') { if (cmd.on || done.ok) { const m = await theMail(), more = cmd.on ? m.began() : m.stopped(); refresh(); return { ...done, ok: true, ...more }; } return done; }
        if (cmd.source === 'model' && done.ok) { await read().then(({ turns }) => turns.answered(cmd.on), () => { /* the yes or the no stands, and whatever waits is looked at with it before it is read */ }); readWaiting(); }
        if (mine) { counting = mine; refresh(); if (cmd.on) countNow(); return { ...done, ok: true, line: cmd.on ? L.counts.said : L.counts.saidNo }; } return done; }
      // The answer to the first question, in their own words. Anything else is a sentence, and the screen sends it as one.
      // Fetched with the hours of work: nobody needs them for the first day.
      case 'limits': { const m = await import('./hours-record.ts'), { do: _, ...most } = cmd, wrong = m.limitWrong(ctx(), most); return wrong ? { ok: false, line: wrong === 'no' ? L.dayHas24 : L.usualIsLonger(m.usualDay(ctx())) } : change(() => { const c = ctx(), recs = m.limitRecs(c, most); if (!recs.length) return { ok: true }; return { ok: true, change: c.s.commit(c.w.me, recs).at }; }); }
      case 'takeOut': { const { of } = cmd; if (of === 'mail') { const d = (await theMail()).takeOut(); return d.change ? d : { ok: false }; } const m: { takenOut(c: Ctx, of: string): Parameters<Store['commit']>[1]; OUT?: string } = await (of === 'statement' ? import('./paper-out.ts') : import('./past.ts')).catch(() => { throw new NotRead('what was brought in could not be looked up'); }); return change(() => { const c = ctx(), ch = c.s.commit(me, m.takenOut(c, of)); return ch.ops.length ? { ok: true, change: ch.at, line: m.OUT ?? L.takenOut } : { ok: false }; }); }
      case 'gap': case 'appWord': case 'appsRight': { const { timeTold } = await import('./answers/time-page.ts').catch(() => { throw new NotRead('the page of time did not come'); }); return change(() => timeTold(ctx(), cmd)); }
      case 'takes': { const { takesTold } = await import('./takes-told.ts').catch(() => { throw new NotRead('the question did not come'); }); return change(() => takesTold(ctx(), cmd)); }
      case 'took': { const { tookTold } = await import('./took-told.ts').catch(() => { throw new NotRead('the question did not come'); }); return change(() => tookTold(ctx(), cmd)); }
      case 'focus': { const { focusTapped } = await import('./focus-record.ts').catch(() => { throw new NotRead('the focus did not come'); }); return change(() => focusTapped(ctx(), cmd)); }
      case 'greet': { const as = (await read()).addressIn(cmd.said); return as === undefined ? { ok: false } : change(() => run(ctx(), { do: 'address', as })); }
      case 'mistake': { const { at, made, what } = cmd, m = { at, made, what }; if (!isMistake(m)) return { ok: false }; note(m); return { ok: true }; }
      case 'ringHere': return ringHere(cmd);
      case 'handed': if (ringing) diary.given(ringing.entries); return { ok: true };
      case 'mailFailed': diary.mail('failed'); return { ok: true };
      case 'lookNow': await wake(); if (!over) readWaiting(true); return { ok: true };
      case 'ringing': diary.may(cmd.ring); if (leave !== cmd.ring) { leave = cmd.ring; refresh(); } return { ok: true };
      case 'placing': if (where !== cmd.where) { where = cmd.where; refresh(); } return { ok: true };
      case 'offered': return change(() => { const c = ctx(), rs = cmd.key === 'wish' ? wished(c, cmd.turn, cmd.how) : noted(c, cmd.key, cmd.how); if (rs.length) c.s.commit(me, rs); return { ok: true }; });
      case 'putAway': onShow.delete(cmd.turn); refresh(); return { ok: true };
      case 'readOlder': (await read()).turns.release(); readWaiting(); return { ok: true };
      default: if (ctx().medicines === 'still' && marksOne(life.store, cmd)) return { ok: false, line: L.medicines.still };
        // A bill that is ticked may be a payment that the bank told of before. A tick is never lost over that, and a tablet does not wait for it.
        if (cmd.do === 'tick' && !bank && !marksOne(life.store, cmd) && toldByBank(ctx(), true)) await bankTold().catch(() => undefined);
        return change(() => { const c = ctx(); if (cmd.do === 'undo' && o.mail && o.sql) { const all = kept<MailKept>(o.sql, 'mail')?.reading; if (all) c.along = all; } return run(c, cmd); });
    }
  };
  /** The first drawing is never made during the call, here or through a worker, so a screen meets one order of events. */
  const later = (x: () => void) => { queueMicrotask(x); };

  const watching = (make: (c: Ctx) => unknown, draw: (out: never) => void, failed?: () => void, rules = false) => { const w: Watch = { make, draw, ...(failed ? { failed } : {}), ...(rules ? { rules } : {}) }; watches.add(w); if (talking && make !== status) { soon ??= setTimeout(drawAll, AWHILE); return () => { watches.delete(w); }; } later(() => { if (watches.has(w) && w.last === undefined && !adrift) try { const n = life.store.aside().length, out = steady(() => make(ctx())); w.last = canon(out); draw(out as never); remake(); if (life.store.aside().length > n) refresh(); } catch (e) { cannotDraw(w, e); } }); return () => { watches.delete(w); }; };
  /** What the phone and the extension get of a focus. Fetched when one runs, and the list goes out once more with it. */
  let handing: typeof import('./focus-handed.ts') | undefined; const focusWords = async () => (handing ??= await import('./focus-handed.ts'));
  const withFocus = (c: Ctx, a: Agenda): Agenda => { if (!focusHere(c)) return a; if (!handing) { busy(focusWords().then(() => { if (!over) refresh(); }).catch(() => { /* the next look asks again. Without it nothing is asked over an app */ })); return a; } const f = handing.focusing(c); return f ? { ...a, focus: f } : a; };
  const readMail = (r: MailRead): void => { if (r.skipped) return; diary.mail(r.end === 'all' ? (r.left ? 'search' : 'all') : r.more ? 'more' : r.why ?? r.end, Math.floor(r.from / 60_000), r.read, r.of); };
  /** One fact, in one transaction with the note that it was seen. */
  const file = async (f: Fact, bytes: (id: string) => Promise<Bytes | null>): Promise<void> => {
    if (taken.includes(f.id)) return; const hour = f.source === 'reminder' ? /^hour@(.+)$/.exec(f.body.about ?? '')?.[1] : undefined;
    // Which hour a medicine has was answered on the reminder. It is the button of that sentence, pressed at that minute.
    if (hour && f.source === 'reminder') { const m = Math.floor(Math.min(f.at, o.clock()) / 60_000); await (await read()).turns.choose(hour, f.body.button, { day: dayToday({ ...ctx().w, now: m }), now: wallAt(m, o.zone) }); }
    // What a mailbox said has its own way: its rules are fetched first, and one reading is one change.
    if (f.source === 'mail') { const next = [...taken, f.id].slice(-1000); await (await theMail()).take(f.body as MailRead, () => [keep('taken', next)]); readMail(f.body as MailRead); taken = [...taken, f.id].slice(-1000); return; }
    const shared = f.source === 'share' && f.kind === 'file' ? await bytes(f.id) : undefined;
    // Fetched with the first fact. When it does not come the fact stays in the phone's inbox, and is handed over again.
    const { filed } = await import('./inbox.ts'), paper = shared && String.fromCharCode(...shared.subarray(0, 5)) === '%PDF-' ? await paperwork() : undefined;
    if (f.source === 'reminder' && f.body.button === 'done' && !bank && toldByBank(ctx(), true)) await bankTold();
    const focus = f.source === 'focus' ? await focusWords() : undefined, now = Math.floor(Math.min(f.at, o.clock()) / 60_000), then = ctx({ day: dayToday({ ...ctx().w, now }), now: wallAt(now, o.zone) }), next = [...taken, f.id].slice(-1000); let id: Id | undefined;
    change(() => { if (focus && f.source === 'focus') { const recs = focus.handed(then, f); if (recs.length) then.s.commit(me, recs); } else id = filed(then, f, shared); }, () => [keep('taken', next), ...(id && shared ? stored(id, shared) : []), ...(paper && id ? [paper.toRead(id)] : [])]); taken = next;
    if (f.source === 'screen' && f.kind === 'day' && !f.body.whole && f.body.day === wallAt(now, o.zone).slice(0, 10)) { soFar = { day: f.body.day, apps: f.body.apps.filter((a) => a.id && a.at) }; refresh(); }
    // Somebody may have written there what nobody should be left alone with. It is read as anything they say is, and the page with the numbers stands in their day.
    if (f.source === 'focus' && f.kind === 'pulled' && f.body.own && (await read()).telling.never(f.body.own) === 'care') await (await read()).turns.say(f.body.own, undefined, undefined, newId());
  };

  /** Sentences that wait are read at the start, when the app comes to the front, and once a minute while there is a way to the model. */
  const busy = (p: Promise<unknown>) => { said.add(p); void p.finally(() => said.delete(p)); };
  /**
   * What another device has made of a sentence comes in before this one reads it: so it is read once, and asked about once. For three seconds at the most, because
   * whoever has no connection must not wait for it. Two that read at the same moment all the same are made one afterwards (twins.ts).
   */
  const CATCH_UP = 3000; let catching: Promise<unknown> | undefined;
  const caughtUp = (): Promise<unknown> | undefined => {
    const c = bare(), some = (vault || joining || hasPlace()) && c.s.between(addDays(c.today, -WAITS_DAYS), c.today).some((h) => (waits(h) && !isHeld(h)) || replyOf(h)?.state === 'reading'), last = vault?.heard() ? vault.copied() : undefined;
    if (!some || (last !== undefined && Math.abs(o.clock() - last) < 20_000)) return undefined;
    catching ??= Promise.race([(async () => { await (vault ?? await joined()).go(); })().catch(() => { /* said in Status */ }), new Promise((go) => { setTimeout(go, CATCH_UP); })]).finally(() => { catching = undefined; }); return catching;
  };
  const takeUp = (now?: true): Promise<void> => { const first = caughtUp(), go = () => (over ? Promise.resolve() : reads!.again(now)); return first ? first.then(go) : go(); };
  /** Something came in from another device, or the work on a sentence has ended: every sentence has one answer again. */
  const met = () => {
    if (over || adrift) return; const busyHere = (id: Id) => reads?.busy(id) ?? false;
    for (let i = 0; i < 3 && uneven(ctx(), busyHere).length; i++) { const n = life.store.log.size; try { change(() => { even(ctx(), busyHere); }); } catch (e) { mistake(e); return; } if (life.store.log.size === n) break; }
    if (comesBack.length) try { const all = comesBack; change(() => { life.store.commit(me, all); }, () => [{ sql: "DELETE FROM kept WHERE k = 'back'" }]); comesBack = []; } catch (e) { mistake(e); }
    if (life.store.upAgain().length) try { change(() => { life.store.takeOffAgain(me); }); } catch (e) { mistake(e); }
    if (lostParts(ctx()).length) try { change(() => { bothParts(ctx()); }); } catch (e) { mistake(e); }
    if (tagsApart(ctx()).length) try { change(() => { allTags(ctx()); }); } catch (e) { mistake(e); }
    const c = bare(); 
    // What was said on both, last: the parts of each are put together before two are compared. `bare`: this looks after every sentence, and needs nothing that only a page needs.
    if (saidOnBoth(c)) try { change(() => { bothSaid(bare()); }); } catch (e) { mistake(e); }
    if (inLine(bare()).length) try { change(() => { keepInLine(bare()); }); } catch (e) { mistake(e); }
  };
  /** A focus whose end has come is written down as what it was. Whoever looks first does it, and every device would write the same. */
  const settleFocus = () => { if (!over && !adrift && focusesOf(ctx()).some((r) => r.is === 'ended')) busy(import('./focus-record.ts').then((m) => { if (!over && !adrift) change(() => { const c = ctx(), recs = m.settleRecs(c); if (recs.length) c.s.commit(me, recs); }); }).catch(() => { /* the next look settles it */ })); };
  const readWaiting = (now?: true) => {
    const inAMinute = () => { /* it waits, and is tried again then */ }; if (reads) { busy(takeUp(now).catch(inAMinute)); return; }
    // With the rules comes the first look at what waits. Nobody who asks whether all is done waits for a day that is not shown yet.
    const fetch = () => { if (!over) busy(read().catch(inAMinute)); }; if (o.shown) void o.shown.then(fetch); else fetch();
  };
  /** So is a paper that was shared and not filed. */
  /** Mail may have a question in the bell, or a line about its last reading. Where it was never read, nothing is fetched. */
  const wakeMail = () => { if (o.mail && o.sql && kept(o.sql, 'mail')) busy(theMail().then(() => { if (!over) refresh(); }, () => { /* it is asked for again at the next opening */ })); };
  const wakeAll = () => { for (const p of papers?.wake() ?? []) busy(p); }, readShared = () => { if (papers) wakeAll(); else if (o.papers && o.sql && kept<Shared[]>(o.sql, 'shared')?.length) busy(paperwork().then(() => { if (!over) { wakeAll(); refresh(); } }, () => { /* it is asked for again at the next opening */ })); };
  ruled(); if (o.shown) void o.shown.then(() => { if (!over) { tidy(); openShelves(); } }); else { tidy(); later(openShelves); } busy(new Promise<void>((yes) => { later(() => { readWaiting(); yes(); }); })); later(readShared); later(wakeMail); later(() => { if (!over && !bank && repeatWaits(ctx())) busy(bankTold().then(() => { if (!over) refresh(); }).catch(() => { /* the next opening asks again */ })); }); later(met); later(settleFocus);
  const hasPlace = (): boolean => hasSlot('me');
  /** The place of this device was looked at, whatever came of it. A vault that does not open is no reason to wait for ever. */
  let looked = false;
  /** The keys are fetched after the first page is drawn, and nothing waits for them. */
  const wake = async (): Promise<void> => {
    if (!o.joins) return; inviteHeld ??= o.sql && kept<string>(o.sql, 'invite'); const code = inviteHeld;
    if (code) await (await theKeys()).step({ step: 'invite', code });
    if (vault || joining || hasPlace()) await joined().finally(() => { if (!looked) { looked = true; refresh(); } }).then((v) => v.go()).then(askOpens).catch(() => { /* said in Status */ });
  };
  /** The other pages, and what looks things up, come in the quiet after the first day, so that whoever loses the connection a minute later can open them all the same. What did not come is asked for again when the app wakes, or when a page needs it. */
  const ahead = async (): Promise<void> => { if (over) return; await Promise.allSettled([mustCome('week') ? comes() : undefined, labsLack('track', ctx()) ? labsCome() : undefined, import('./look-up.ts')]); };
  /** The files that a page needs and that are not here: its own, those for the values of a lab where there are any, and for every entry the question about one that the bank told of. Without that last one it is drawn and asks nothing. */
  const lacks = (view: Parameters<typeof mustCome>[0]): Promise<unknown> | undefined => { const all = [...(mustCome(view) ? [comes(view)] : []), ...(labsLack(view, ctx()) ? [labsCome()] : []), ...(view === 'entries' && !bank && toldByBank(ctx()) ? [bankTold().catch(() => undefined)] : [])]; return all.length ? Promise.all(all) : undefined; }; const labsIn = () => { if (!over) later(refresh); }; onLabs.add(labsIn);
  const host: Host = {
    async ready(breath) {
      // A sentence that is being read needs the thread more than this does.
      const quiet = async () => { await breath(); await calmed(); };
      if (over) return;                                                                  // a window that is closing fetches nothing, and nobody would hear that it did not come
      const rules = read(); rules.catch(() => { /* said below, once there is quiet */ }); await quiet(); void ahead(); if (!over) await rules;
      // Three times, with a pause for a disk that is only busy. After that no undo and no forgetting would work here, and nobody would know why.
      for (let failed = 0; !over && !adrift;) try { if (life.store.log.step()) { if (leaving && !tidying) again(); paceLater(); return; } await quiet(); } catch { if (++failed === 3) { drift('old'); return; } await new Promise((r) => { setTimeout(r, 250); }); }
    },
    async wake() { void ahead(); const was = forgets; await wake(); if (!over) { readWaiting(true); countNow(); if (was === forgets) openShelves(); } }, shelves: sharedToo, stop() { diary.flush(); over = true; onLabs.delete(labsIn); groups?.stop(); lists?.stop(); clearTimeout(lateAt); clearTimeout(soon); soon = undefined; keys?.end(); vault?.stop(); },
    async keys(s: KeyStep): Promise<KeyBack> {
      if (!o.joins) return { ok: false, line: o.about?.().forgets ? L.keys.privateWindow : L.keys.noVault };
      const p = theKeys().then((k) => k.step(s)).catch((): KeyBack => ({ ok: false, line: L.keys.failed })); said.add(p); try { return await p; } finally { said.delete(p); }
    },
    async groups(s: GroupStep): Promise<GroupBack> { try { return await (await theGroups()).step(s); } catch { return { ok: false, line: L.keys.failed }; } },
    get store() { return life.store; }, ctx, change, tick() { if (adrift) return; tidy(); settleFocus(); refresh(); filesGo(); readWaiting(); countNow(); if (paced) busy(pace()); if (inviteHeld) void wake(); }, async idle() { while (said.size) await Promise.allSettled(said); },
    watch(view, input, draw, failed) {
      used++;
      const begin = () => watching((c) => answer(c, view, input), draw as never, failed, view === 'offer' || view === 'different'); const wants = lacks(view); if (!wants) return begin();
      // Its page is fetched first. Whoever has left it by then gets nothing drawn.
      let stop: (() => void) | undefined, left = false; wants.then(() => { if (!left && !over) stop = begin(); }, (e) => { if (left || over) return; mistake(e); failed?.(); }); return () => { left = true; stop?.(); };
    },
    // A phone is told what this list knows of: by that it sees which of two is the newer one, its own or one that another device left (248).
    agenda: (draw: (a: Agenda) => void) => watching((c) => { const a = withFocus(c, agendaOf(listed(c))); return o.joins && c.place.kind === 'phone' && vault?.account.holders.some((h) => h.me && c.s.find(`wakes:${h.id}`)) ? { ...a, seen: Object.fromEntries(c.s.seen) } : a; }, ((a: Agenda) => { ringing = a; draw(a); }) as never),
    // For the phone alone, and only once the groups are open: until then nobody knows which there are, and nothing is said.
    news: (draw) => watching(() => (over || adrift ? null : groups?.now() ? toPage(groups.news()) : !(o.shelves ?? SHELVES) || !shares() ? [] : null), ((all: Watched[] | null) => { if (all) draw(all); }) as never),
    async take(facts, bytes) {
      const done: string[] = []; for (const f of facts) try { await file(f, bytes); done.push(f.id); } catch (e) { mistake(e); /* it stays in the phone's inbox and is handed over again; the others go on */ } return done;
    },
    async once(view, input) { used++; const wants = lacks(view); if (wants) await wants; const n = life.store.aside().length, out = steady(() => answer(ctx(), view, input)); if (life.store.aside().length > n) later(refresh); return out; },
    async vault(setup) {
      const { openVault } = await import('./vault.ts'); const opened = await openVault({ ...setup, ...(o.sql ? { sql: o.sql } : {}), clock: o.clock, life: () => life, refresh() { refresh(); later(() => { met(); sayAgain(); filesGo(); }); }, stood: (how, n) => { if (!over) diary.sync(how, n); }, up: () => { readWaiting(true); void askOpens(); }, land(more) { try { land(more); } catch (e) { reload(); throw e; } } });
      // The records went to another window while this opened: the copy here must not go on.
      if (over) { opened.stop(); throw new Error('the records are elsewhere now'); } vault = opened;
      // It said that it was closed, and here it is: it was not emptied.
      try { says(false); } catch { /* whatever it writes next says so too */ }
      return vault;
    },
    async run(cmd: Command): Promise<Done> { used++; const open = cmd.do === 'seal' || (cmd.do === 'forgetEverything' && cmd.again) || (cmd.do === 'choose' && cmd.key === 'show') ? vault?.account.take() : undefined; try { if (cmd.do === 'undo' && cmd.change.startsWith('bell:')) return backOnBell(cmd.change); if (cmd.do === 'undo' && cmd.change.startsWith('shelf:')) return (await theGroups()).run(cmd); return await perform(cmd, open); } catch (e) { if (e instanceof NotRead) return { ok: false, line: L.notReadYet }; mistake(e); return { ok: false, line: e instanceof TooLong ? L.tooLong : L.notWritten }; } finally { drawn(); } },        // one touch is for one thing, also when that came to nothing
    async say(text: string, here?: Go, onStep?: (t: Turn) => void, id: Id = newId(), typed?: Typed): Promise<Turn> {
      const old = life.store.get(id); if (old && !('act' in old && old.act === 'said')) throw new Error('that id is taken');
      if (!text.trim()) return { id, said: '', at: '', state: 'kept', became: [] };
      // A page of a bad moment that was left is shown to nobody, so nothing is said on it any more, although its address may stand there for a moment (#122).
      const left = here?.to === 'turn' && !onShow.has(here.id) && hushed(life.store.get(here.id));
      // Said before the groups are open: it waits for them, or "our list" would be nobody's.
      const p = read().then(async (r) => { if (!groups?.now() && shares()) await sharedToo().catch(() => {}); return r; }).then(({ turns }) => turns.say(text, left ? undefined : here, onStep, id, typed)).then(async (t) => { if (t.apart) onShow.add(t.id); return await beside.said(t) ? answer(ctx(), 'turn', { id }) as Turn : t; }); said.add(p); talking++; used++; try { return await p; } finally { said.delete(p); talking--; drawn(); rested(); }
    },
    status: (draw, failed) => watching(status, draw as never, failed),
  };
  later(() => { void wake(); }); return host;
}

/** Why the server has nothing left to do for this device. The messages are ours, from packages/sync. */
const OUTSIDE = new Set(['the vault has gone', 'not in the ring', 'taken out of the ring', 'no key']);
/** Only what Vidura wrote down about devices and sources, and no word of the person yet. */
function nothingSaid(s: Store): boolean { for (const r of s.recs.values()) if (!(isThing(r) && r.role === 'service' && /^(holder|reads|offer|took|rings|wakes|app):/.test(r.id))) return false; return true; }
/** A fact as banks use it. Empty: it cannot be one. */
function tidied(kind: string, typed: string): string {
  const v = typed.trim(), digits = v.replace(/\D/g, '');
  switch (kind) {
    case 'card': return digits.length >= 4 && digits.length <= 19 ? digits.slice(-4) : '';
    case 'pan': { const p = v.replace(/\s/g, '').toUpperCase(); return /^[A-Z]{5}\d{4}[A-Z]$/.test(p) ? p : ''; }
    case 'born': return /^(19|20)\d\d-\d\d-\d\d$/.test(v) ? v : '';
    case 'mobile': return digits.length >= 10 && digits.length <= 15 ? v : '';
    default: return v.length <= 80 ? v : '';
  }
}
