// The engine itself, wherever it runs: in a worker, in a test, or in the page of a demo. It is given the clock, the chance and the database.
import { addDays, canon, type Day, type Id, instant, LARGEST, packChange, Store, today as dayToday, wallAt, type World, wrong } from '@vidura/core';
import { waiting } from './answers/bell.ts';
import { answers } from './answers/index.ts';
import type { Command, Done, Engine, Go, In, Out, Status, Turn, ViewName } from './api.ts';
import { book, data } from './book.ts';
import { run } from './commands.ts';
import { createFormat, type Format } from './format.ts';
import { L, SEALS } from './lines.ts';
import { filed } from './inbox.ts';
import { agendaOf } from './agenda.ts';
import { isPdf, papersOf, type Reader } from './papers.ts';
import type { Agenda, Bytes, Fact } from './phone.ts';
import { keep, kept, type Life, load, save, type Statement } from './saved.ts';
import type { Relay } from './relay.ts';
import { count, say, type Voice } from '@vidura/assistant';
import { addressIn, noted } from './answers/first.ts';
import { countryOf } from './place.ts';
import { CONSENT, covered, isHeld, waits } from './reply.ts';
import type { Sql } from './sql.ts';
import { sealedLine, turnsOf } from './turns.ts';
import type { Vault, VaultSetup } from './vault.ts';
import type { Ctx, Place } from './views/types.ts';

export interface Options {
  /** The life to start from. Left out: an empty one, or what `sql` holds. */
  records?: Store;
  sql?: Sql;
  clock(): number;                                              // milliseconds since 1970
  random(n: number): Uint8Array;
  zone: string; locale: string;
  me?: Id;
  /** What only the place it runs in can know: that this window keeps nothing, or that records were lost. */
  about?(): Partial<Status>;
  /** The kind of device, the others in the vault, and whether a paper key exists. Asked for each time something is drawn. */
  place?(): Place;
  /** After each write to disk. */
  saved?(): void;
  /** Remove everything on this device and start again. */
  wipe?(): void;
  /** The way to the model. Left out: everything is read on this device alone, and the rest waits. */
  relay?: Relay;
  /** Whether there is a way to a model at this moment, such as an account that may ask. Left out: there is one if there is a relay. */
  reach?(): boolean;
  /** Lock a value with the second key, the one no model and no list ever sees. Without keys nothing can be sealed. */
  seal?(kind: string, value: string): Promise<void>;
  /** What it takes to read a statement: another thread for each file, and the sealed facts that passwords are made of. Left out: a paper is kept and not read. */
  papers?: Pick<Reader, 'thread' | 'secrets'>;
}
/** What the worker and the tests may do beyond the contract. */
export interface Host extends Engine {
  readonly store: Store;
  ctx(): Ctx;
  /** One change to the records, written whole or not at all. `more` goes in the same transaction: what sync or the phone must remember with it. */
  change<T>(work: () => T, more?: (out: T) => Statement[]): T;
  /** The clock moved on: draw again what changed because of it. Called once a minute, and when the app comes back to the front. */
  tick(): void;
  /** Open this device's place in a vault. Sync begins when the account has one: it was begun with a code, or this device was let in. */
  vault(o: VaultSetup): Promise<Vault>;
  /** When nothing said is still being worked on. */
  idle(): Promise<void>;
}

const calm: Voice = { address: '', lang: 'en' };
/** More than one change can carry. */
class TooLong extends Error {}
interface Watch { make: (c: Ctx) => unknown; draw: (out: never) => void; last?: string }

export function createEngine(o: Options): Host {
  const me = o.me ?? 'me', f: Format = createFormat(o.locale);
  /** Six characters that no other device of this person is likely to have. Sync renumbers a device that turns out to be a copy. */
  const tag = () => Array.from(o.random(6), (x) => (x % 36).toString(36)).join('');
  let vault: Vault | undefined;
  /** The device's clock, put right by the server once it has been heard. A clock that is a day out would otherwise win over everybody. */
  const clock = () => vault?.now() ?? o.clock();
  let life: Life = o.sql ? load(o.sql, clock, tag) : { store: o.records ?? new Store(tag(), clock) }, trimmed = '';
  if (o.sql && o.records && !life.store.recs.size) { life.store.join(o.records.snapshot()); save(o.sql, life); }
  /** Every record written here is held to the core's rules, whoever proposes it: a tick, a sentence, a paper or the phone. */
  const ruled = () => { life.store.rule = (r, get) => wrong(r, get, addDays(ctx().today, 1)); };
  const land = (more: Statement[]) => { if (o.sql) { save(o.sql, life, more); o.saved?.(); } else life.store.drain(); }, reload = () => { if (o.sql) { life = load(o.sql, clock, tag); ruled(); vault?.reopened(); } };
  /**
   * Every change goes through here: the records in memory, then the disk, in one transaction. If the disk refuses, memory goes back to what the disk
   * holds, so a person is never shown something that will be gone after a restart.
   */
  const change = <T>(work: () => T, more?: (out: T) => Statement[]): T => {
    const had = life.store.seen.get(life.store.device) ?? '';
    try { const out = work(), mine = o.sql ? life.store.written(had) : []; if (mine.some((c) => packChange(c).length > LARGEST)) throw new TooLong(); const parcels = vault?.send(o.sql ? mine : life.store.written(had)) ?? []; land([...more?.(out) ?? [], ...parcels]); return out; } catch (e) { reload(); throw e; } finally { refresh(); }
  };
  /** Once a day, values older than thirty days leave the undo history. */
  const tidy = () => { const day = new Date(o.clock()).toISOString().slice(0, 10); if (day !== trimmed) { trimmed = day; life.store.trim(o.clock() - 30 * 86_400_000); if (o.sql) save(o.sql, life); } };
  const files = new Map<Id, Uint8Array>();                                      // only when there is no database
  const watches = new Set<Watch>();
  /** Facts from the phone that are filed already, the newest last. The phone may hand one over again after a crash, and a second "Taken" would mark a tablet that was unmarked since. */
  let taken = (o.sql && kept<string[]>(o.sql, 'taken')) ?? [];

  const stored = (id: Id, bytes: Uint8Array): Statement[] => { if (!o.sql) files.set(id, bytes); return [{ sql: 'INSERT INTO file VALUES (?, ?) ON CONFLICT(id) DO NOTHING', args: [id, bytes] }]; };
  const bytesOf = (id: Id): Uint8Array | undefined => (o.sql ? o.sql.all<{ bytes: Uint8Array }>('SELECT bytes FROM file WHERE id = ?', [id])[0]?.bytes : files.get(id));

  const newId = (): Id => Array.from(o.random(16), (x) => (x % 32).toString(32)).join('');
  /** `at`: as it was when a sentence was said, for one that is read later. */
  const ctx = (at?: { day: Day; now: string }): Ctx => {
    const asked = model(), store = life.store, w: World = { s: store, now: at ? instant(at.now, o.zone) : Math.floor(o.clock() / 60_000), zone: o.zone, me };
    return { s: store, w, f, place: o.place?.() ?? { kind: 'web' }, ...(o.sql ? { sql: o.sql } : {}), address: store.find('address')?.text ?? '', country: countryOf(o.locale, o.zone), today: at?.day ?? dayToday(w), now: wallAt(w.now, w.zone), id: newId, ...(vault?.account.vault ? { joined: true as const } : {}), ...(asked === 'alone' ? {} : { model: asked }) };
  };
  /** May words leave for a model? The person says so once, and nothing goes before that, whoever asks: every job passes here. */
  const model = (): 'alone' | 'ask' | 'yes' | 'no' => { if (!o.relay || o.reach?.() === false) return 'alone'; const t = life.store.find(CONSENT); return !t ? 'ask' : t.state === 'open' ? 'yes' : 'no'; };
  const relay: Relay = async (job, input) => { const m = model(); return m === 'yes' ? o.relay!(job, input) : { ok: false, why: m === 'ask' ? 'unasked' : m }; };
  const turns = turnsOf({ relay, may: () => model() === 'yes', ctx, change: (work) => change(() => work(ctx())), clock: o.clock, locale: o.locale, zone: o.zone, ...(o.seal ? { seal: o.seal } : {}) }), said = new Set<Promise<unknown>>();
  const papers = o.papers && papersOf({ ...o.papers, ctx: () => ctx(), locale: o.locale, zone: o.zone, change, stored, shapes: () => (o.sql && kept<string[]>(o.sql, 'shapes')) ?? [] });
  const answer = <K extends ViewName>(c: Ctx, view: K, input: In<K>): Out<K> => {
    const fn = answers[view] as ((c: Ctx, input: In<K>) => Out<K>) | undefined; if (!fn) throw new Error(`no such view: ${view}`);
    return fn(c, input);
  };
  /** Draw again only what really changed. Views are pure, so the same records and clock give the same text. */
  const refresh = () => {
    const c = ctx();
    // A page that cannot be drawn is a mistake of ours. It must not stop the other pages, or make a change look as if it had failed: it is thrown on its own, where it is seen.
    for (const w of watches) try { const out = w.make(c), key = canon(out); if (key !== w.last) { w.last = key; w.draw(out as never); } } catch (e) { queueMicrotask(() => { throw e; }); }
  };
  const status = (c: Ctx): Status => {
    const store = life.store, name = store.find(me)?.name || (/^(sir|madam|ma'am)$/i.test(c.address) ? '' : c.address), kept = store.between(addDays(c.today, -30), c.today).filter((h) => h.act === 'said'), m = model(), still = kept.filter(waits), older = still.filter((h) => isHeld(h) || !covered(store, h)).length;
    // Someone who spoke before answering has begun already, and is not asked again.
    const start = !store.haps().next().done ? undefined : store.find('address') ? 'say' as const : 'hello' as const;
    return { ready: true, first: !store.recs.size, ...(vault?.status(c) ?? { sync: 'none' as const }), waiting: still.length - older, ...(m === 'alone' ? {} : { model: m }), ...(m === 'yes' && older ? { older: older === 1 ? say('olderOne', {}, calm) : say('olderMany', { n: count(older) }, calm) } : {}), ...(start ? { start } : {}), moment: `${f.day(c.now.slice(0, 10), { long: true }).replace(/,? .*/, '')}, ${f.clock(c.now)}`, bell: waiting(c).questions.length + waiting(c).tasks.length, address: c.address, initial: name.charAt(0).toUpperCase(), locale: o.locale, dayAt: c.today, ...o.about?.() };
  };
  /** These need more than the records: a lock, a file's bytes, everything at once. */
  const perform = async (cmd: Command): Promise<Done> => {
    switch (cmd.do) {
      case 'seal': {
        const name = SEALS[cmd.kind]; if (!name || !cmd.value.trim()) return { ok: false }; if (!o.seal) return { ok: false, line: L.noLock };
        await o.seal(cmd.kind, cmd.value);
        return change(() => { const c = ctx(), ch = c.s.commit(me, [sealedLine(c, cmd.kind)]); return { ok: true, ...(ch.ops.length ? { change: ch.at } : {}) }; });
      }
      case 'file': {
        if (!cmd.bytes.length || cmd.bytes.length > 25_000_000) return { ok: false, line: L.fileSize }; if (papers) return papers.hand({ bytes: cmd.bytes, type: cmd.type, name: cmd.name }); const id = newId();
        return change(() => { const c = ctx(), ch = c.s.commit(me, [{ id, role: 'file', name: cmd.name, by: me, via: 'said', made: c.now, file: { type: cmd.type, size: cmd.bytes.length } }]); return { ok: true, change: ch.at }; }, () => stored(id, cmd.bytes));
      }
      case 'read': {
        const t = life.store.find(cmd.id), bytes = t?.role === 'file' && t.file ? bytesOf(cmd.id) : undefined; if (!papers || !bytes || !t?.file) return { ok: false, line: L.paper.noReader };
        return papers.hand({ bytes, type: t.file.type, name: t.name, from: t.id });
      }
      case 'paper': return papers?.answer(cmd.paper, cmd.key, cmd.option) ?? { ok: false, line: L.paper.noReader };
      case 'export': {
        const c = ctx(), text = (s: string) => new TextEncoder().encode(s); if (cmd.as === 'data') return { ok: true, file: { name: `vidura-${c.today}.json`, type: 'application/json', bytes: text(data(c, bytesOf)) } };
        return { ok: true, file: { name: `vidura-${c.today}.html`, type: 'text/html', bytes: text(book(c)) } };
      }
      case 'choose': return turns.choose(cmd.turn, cmd.key);
      case 'forgetEverything': {
        // The copy on the server goes first. Without a connection nothing is forgotten, here or there, and that is said.
        const line = L.allForgotten(o.place?.().kind ?? 'web', !!vault?.account.vault);
        if (vault) { try { await vault.account.erase(); } catch { return { ok: false, line: L.notReached }; } vault.stop(); vault = undefined; }
        files.clear(); papers?.clear(); taken = []; if (o.wipe) o.wipe(); else { life = { store: new Store(tag(), o.clock) }; ruled(); refresh(); } return { ok: true, line }; }
      case 'connect': { const done = change(() => run(ctx(), cmd)); if (cmd.source === 'model' && done.ok) { turns.answered(cmd.on); readWaiting(); } return done; }
      // The answer to the first question, in their own words. Anything else is a sentence, and the screen sends it as one.
      case 'greet': { const as = addressIn(cmd.said); return as === undefined ? { ok: false } : change(() => run(ctx(), { do: 'address', as })); }
      case 'offered': return change(() => { const c = ctx(), rs = noted(c, cmd.key, cmd.how); if (rs.length) c.s.commit(me, rs); return { ok: true }; });
      case 'readOlder': turns.release(); readWaiting(); return { ok: true };
      default: return change(() => run(ctx(), cmd));
    }
  };
  /** The first drawing is never made during the call, here or through a worker, so a screen meets one order of events. */
  const later = (x: () => void) => { queueMicrotask(x); };

  const watching = (make: (c: Ctx) => unknown, draw: (out: never) => void) => { const w: Watch = { make, draw }; watches.add(w); later(() => { if (watches.has(w) && w.last === undefined) { const out = make(ctx()); w.last = canon(out); draw(out as never); } }); return () => { watches.delete(w); }; };
  /** One fact, in one transaction with the note that it was seen. */
  const file = async (f: Fact, bytes: (id: string) => Promise<Bytes | null>): Promise<void> => {
    if (taken.includes(f.id)) return; const shared = f.source === 'share' && f.kind === 'file' ? await bytes(f.id) : undefined;
    const now = Math.floor(Math.min(f.at, o.clock()) / 60_000), then = ctx({ day: dayToday({ ...ctx().w, now }), now: wallAt(now, o.zone) }), next = [...taken, f.id].slice(-1000); let id: Id | undefined;
    change(() => { id = filed(then, f, shared); }, () => [keep('taken', next), ...(id && shared ? stored(id, shared) : [])]); taken = next;
    // A statement that was shared is read at once. If it needs an answer it stays a file, and is read again when she opens it.
    const t = life.store.find(id); if (papers && id && shared && t?.file && isPdf(shared)) { const p = papers.hand({ bytes: shared, type: t.file.type, name: t.name, from: id }).catch(() => {}); said.add(p); void p.finally(() => said.delete(p)); }
  };

  /** Sentences that wait are read at the start, when the app comes to the front, and once a minute while there is a way to the model. */
  const readWaiting = () => { const p = turns.again().catch(() => {}); said.add(p); void p.finally(() => said.delete(p)); };
  ruled(); tidy(); later(readWaiting);
  return {
    get store() { return life.store; }, ctx, change, tick() { tidy(); refresh(); readWaiting(); }, async idle() { while (said.size) await Promise.allSettled(said); },
    watch: (view, input, draw) => watching((c) => answer(c, view, input), draw as never),
    agenda: (draw: (a: Agenda) => void) => watching(agendaOf, draw as never),
    async take(facts, bytes) {
      const done: string[] = []; for (const f of facts) try { await file(f, bytes); done.push(f.id); } catch { /* it stays in the phone's inbox and is handed over again; the others go on */ } return done;
    },
    async once(view, input) { return answer(ctx(), view, input); },
    async vault(setup) {
      const { openVault } = await import('./vault.ts'); vault = await openVault({ ...setup, ...(o.sql ? { sql: o.sql } : {}), clock: o.clock, life: () => life, refresh, land(more) { try { land(more); } catch (e) { reload(); throw e; } } });
      return vault;
    },
    async run(cmd: Command): Promise<Done> { try { return await perform(cmd); } catch (e) { return { ok: false, line: e instanceof TooLong ? L.tooLong : L.notWritten }; } },
    async say(text: string, here?: Go, onStep?: (t: Turn) => void, id: Id = newId()): Promise<Turn> {
      const old = life.store.get(id); if (old && !('act' in old && old.act === 'said')) throw new Error('that id is taken');
      if (!text.trim()) return { id, said: '', at: '', state: 'kept', became: [] };
      const p = turns.say(text, here, onStep, id); said.add(p); try { return await p; } finally { said.delete(p); }
    },
    status: (draw) => watching(status, draw as never),
  };
}
