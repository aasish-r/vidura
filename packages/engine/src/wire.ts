// The same Engine over messages. A page holds a `connect`ed engine; the worker holds the real one behind `serve`.
import type { OwnLock } from './own-lock.ts';
import { canon, type Id } from '@vidura/core';
import type { Command, Engine, Go, Status, Turn, ViewName } from './api.ts';
import type { Typed } from '@vidura/assistant/typed';
import type { KeyStep } from './keys.ts';
import type { GroupStep } from './views/groups.ts';
import type { Bytes, Fact } from './phone.ts';

/**
 * What the page must tell the worker once: how this person reads, and on the phone the database key, which the shell unlocked.
 * `papers`: the address of the thread that reads papers, from `import papers from '@vidura/money/pdf-thread?worker&url'`. Without it a statement is kept and not read.
 */
export interface Start { locale: string; zone: string; key?: Uint8Array; papers?: string; /** Bank mail can be read here. */ mail?: true;
  /** The way to a vault. `base`: the app's address, to which its passkeys belong, with `https://`. `name`: this device in the list of devices. `keeps`: the page keeps the seeds, because only the phone's shell can. Left out: this window stays alone, as the demo does. */
  joins?: { base: string; host: string; name: string; keeps?: true };
  /** This window's own name among the others, and the life it held before. The client sets both. */
  id?: string; life?: string;
  /** So many milliseconds the browser has for an answer about its own store. The client sets it, twice as long after each silence. */
  patience?: number;
  /** A thread before this one got no such answer. */
  again?: true;
  /** When somebody last looked at this window (`Ask`, 'front'). 0: it was opened behind the others. */
  looked?: number;
  /** What somebody's own lock is on this device. */
  own?: OwnLock;
  /** Groups are on in this window, whatever shelves-on.ts says. */
  shelves?: true;
  /** Which version of the app this is. */
  made?: string;
  /** Files that are handed over go to the server, locked. */
  files?: true;
  /** What a lab measured is written down: see `Options` in host.ts. */
  labs?: true;
  /** Hours of work for some days only: see `Options` in host.ts. */
  someDays?: true;
  /** One question at a time about names that nobody sorted: see `Options` in host.ts. */
  names?: true;
  /** SQLite comes in a message of its own (`Ask`, 'sqlite'), made ready by whoever started the thread. Left out: the thread fetches it. */
  sqlite?: true }
export type Ask =
  | { k: 'watch'; n: number; view: ViewName; input: unknown } | { k: 'status'; n: number } | { k: 'agenda'; n: number } | { k: 'news'; n: number } | { k: 'stop'; n: number }
  | { k: 'once'; n: number; view: ViewName; input: unknown } | { k: 'run'; n: number; c: Command } | { k: 'say'; n: number; text: string; here?: Go; id?: Id; typed?: Typed }
  | { k: 'take'; n: number; facts: Fact[]; files: [string, Bytes | null][] }
  | { k: 'groups'; n: number; s: GroupStep } | { k: 'keys'; n: number; s: KeyStep } | { k: 'seed'; n: number; seed: Uint8Array | null; failed?: true | 'cancelled'; lock?: 'yes' | 'no' | 'none' }
  | { k: 'sqlite'; module?: WebAssembly.Module } | { k: 'open'; with: Start } | { k: 'front'; at: number } | { k: 'away' };
export type Tell = { k: 'draw'; n: number; out: unknown } | { k: 'step'; n: number; turn: Turn } | { k: 'back'; n: number; out: unknown } | { k: 'fault'; n: number; what: string }
  /** Only in the phone's shell: load a seed from its hardware, or keep one there. */
  | { k: 'seed'; n: number; which: 'vault' | 'sealed'; keep?: Uint8Array }
  /** And there: ask the phone's own lock. */
  | { k: 'lock'; n: number; why?: 'ways' | 'forget' }
  /** For the client and not for the engine's page: which records these are, or that they were forgotten. */
  | { k: 'life'; life: string } | { k: 'gone'; line: string } | { k: 'mistake'; what: string }
  /** The browser gives no answer about its own store. The client begins again with a new thread. `untouched`: this one never had the records, so nothing that was asked of it is done. */
  | { k: 'silent'; untouched: boolean }
  /** Today, sent along with the first look: the page is about to ask for it. */
  | { k: 'ahead'; day: string; out: unknown }
  /** What is watched cannot be drawn, by a mistake of ours. */
  | { k: 'failed'; n: number };
/** The windows of one browser talk to each other on this channel. `please` and `have` are about whose turn it is to hold the records, the rest is about forgetting. */
export const CHANNEL = 'vidura-db';
/** Every window holds a share of this lock for as long as it shows or keeps anything. Whoever gets it whole knows that no window does. */
export const WINDOWS = 'vidura-windows';
/** `looked` goes before 'please' and 'have', in a word of its own: a window of an older version knows those two as they are. */
export type Word = 'please' | 'have' | { is: 'looked'; at: number } | { is: 'forget'; by: string; life: string; line: string } | { is: 'held' } | { is: 'gone'; line: string };
/** Where the phone's shell keeps seeds. The same shape as in packages/phone. */
export interface Shell { load(which: 'vault' | 'sealed'): Promise<Uint8Array | null>; save(which: 'vault' | 'sealed', seed: Bytes): Promise<void>; prove?(why?: 'ways' | 'forget'): Promise<'yes' | 'no' | 'none'> }

/** What a Worker, a MessagePort and a test have in common. */
export interface Port { postMessage(m: unknown): void; addEventListener(t: 'message', f: (e: { data: unknown }) => void): void; start?(): void }

/** The state of an engine that is not there: nothing in it is known, except why. */
export const nothingYet = (start: Start, more: Partial<Status>): Status => ({ ready: false, first: false, sync: 'none', waiting: 0, moment: '', bell: 0, address: '', initial: '', locale: start.locale, dayAt: '', ...more });

/**
 * `move`: go on with another worker, or with none for now. Watches are set again; what cannot be repeated safely fails with `Stopped`. `untouched`: the one before never had the records, so all that was asked of it is asked again.
 * `end`: everything was forgotten, or is about to be. Nothing is sent any more, and what waits is refused, so that it cannot reach what comes afterwards.
 * `broken`: the worker reported an error. If it never said a word it did not load, and the page is told so. Without this it would wait for ever and say nothing.
 */
export function connect(first: Port, shell?: Shell): Engine & { move(to: Port | undefined, untouched?: boolean): void; broken(s: Status): void; end(s: Status): void } {
  interface Wait { ask: Ask; sent: boolean; done: (out: never) => void; fail: (e: Error) => void; step?: (t: Turn) => void }
  let n = 0, port: Port | undefined, heard = false, dead: Status | undefined, ahead: { day: string; out: unknown } | undefined; const draws = new Map<number, { ask: Ask; draw: (out: never) => void; failed?: (() => void) | undefined }>(), waits = new Map<number, Wait>();
  const asks = (a: Ask, day: string) => a.k === 'watch' && a.view === 'day' && (a.input as { day: string }).day === day;
  const hear = (from: Port) => (e: { data: unknown }) => {
    if (from !== port) return; heard = true;
    const m = e.data as Tell; if (m.k === 'life' || m.k === 'gone' || m.k === 'mistake' || m.k === 'silent') return; if (m.k === 'failed') { draws.get(m.n)?.failed?.(); return; }
    if (m.k === 'lock') { const said: Promise<'yes' | 'no' | 'none'> = shell?.prove?.(m.why) ?? Promise.resolve('no'); void said.catch(() => 'no' as const).then((lock) => { from.postMessage({ k: 'seed', n: m.n, seed: null, lock } satisfies Ask); }); return; }
    if (m.k === 'seed') {
      const back = (seed: Uint8Array | null, failed?: true | 'cancelled') => from.postMessage({ k: 'seed', n: m.n, seed, ...(failed ? { failed } : {}) } satisfies Ask);
      if (!shell) back(null, true); else (m.keep ? shell.save(m.which, m.keep as Bytes).then(() => null) : shell.load(m.which)).then((s) => { back(s); }, (e: unknown) => { back(null, (e as Error)?.message === 'cancelled' ? 'cancelled' : true); });
      return;
    }
    if (m.k === 'ahead') { ahead = m; for (const { ask, draw } of draws.values()) if (asks(ask, m.day)) draw(m.out as never); return; }
    const wait = waits.get(m.n);
    if (m.k === 'draw') { const w = draws.get(m.n); if (w?.ask.k === 'status' && (m.out as Status).ready) ahead = undefined; w?.draw(m.out as never); }      // the engine itself is there: it says the day from now on
    else if (m.k === 'step') wait?.step?.(m.turn);
    else { waits.delete(m.n); if (m.k === 'back') wait?.done(m.out as never); else wait?.fail(new Error(m.what)); }
  };
  const move = (to: Port | undefined, untouched = false) => {
    port = to; heard = false; dead = undefined; ahead = undefined;
    // A command that was under way may have been written or not, so it is not sent twice. A sentence has an id, and the same id is one sentence.
    for (const [k, w] of waits) if (!untouched && w.sent && (w.ask.k === 'run' || w.ask.k === 'keys' || w.ask.k === 'groups' || (w.ask.k === 'say' && !w.ask.id))) { waits.delete(k); w.fail(new Error('Stopped')); } else w.sent = false;
    if (!to) return;
    to.addEventListener('message', hear(to)); to.start?.();
    for (const { ask } of draws.values()) to.postMessage(ask);
    for (const w of waits.values()) { w.sent = true; to.postMessage(w.ask); }
  };
  const ask = <T>(make: (n: number) => Ask, step?: (t: Turn) => void) => new Promise<T>((done, fail) => { if (dead) { fail(new Error('NotOpen')); return; } const k = ++n, m = make(k); waits.set(k, { ask: m, sent: !!port, done, fail, ...(step ? { step } : {}) }); port?.postMessage(m); });
  const watching = (make: (n: number) => Ask, draw: (out: never) => void, failed?: () => void) => { const k = ++n, m = make(k); draws.set(k, { ask: m, draw, failed }); const had = ahead; if (had && asks(m, had.day)) queueMicrotask(() => { if (ahead === had && draws.has(k)) draw(had.out as never); }); if (dead && m.k === 'status') draw(dead as never); else port?.postMessage(m); return () => { if (draws.delete(k)) port?.postMessage({ k: 'stop', n: k } satisfies Ask); }; };
  move(first);
  const broken = (s: Status) => {
    if (heard) return; dead = s; for (const { ask, draw } of draws.values()) if (ask.k === 'status') draw(s as never);
    for (const [k, w] of waits) { waits.delete(k); w.fail(new Error('NotOpen')); }
  };
  const end = (s: Status) => {
    port = undefined; dead = s; ahead = undefined; for (const { ask, draw } of draws.values()) if (ask.k === 'status') draw(s as never);
    for (const [k, w] of waits) { waits.delete(k); w.fail(new Error('Stopped')); }
  };
  return {
    move, broken, end,
    watch: (view, input, draw, failed) => watching((k) => ({ k: 'watch', n: k, view, input }), draw as never, failed),
    status: (draw, failed) => watching((k) => ({ k: 'status', n: k }), draw as never, failed),
    agenda: (draw) => watching((k) => ({ k: 'agenda', n: k }), draw as never),
    news: (draw) => watching((k) => ({ k: 'news', n: k }), draw as never),
    // The files go along, because a function cannot cross to a worker. Handing facts over twice is harmless, so this is sent again to a new worker.
    take: async (facts, bytes) => { const files: [string, Bytes | null][] = []; for (const f of facts) if (f.source === 'share' && f.kind === 'file') files.push([f.id, await bytes(f.id)]); return ask((k) => ({ k: 'take', n: k, facts, files })); },
    once: (view, input) => ask((k) => ({ k: 'once', n: k, view, input })),
    run: (c) => ask((k) => ({ k: 'run', n: k, c })),
    keys: (s) => ask((k) => ({ k: 'keys', n: k, s })),
    groups: (s) => ask((k) => ({ k: 'groups', n: k, s })),
    say: (text, here, onStep, id, typed) => ask((k) => ({ k: 'say', n: k, text, ...(here ? { here } : {}), ...(id ? { id } : {}), ...(typed ? { typed } : {}) }), onStep),
  };
}

/**
 * The worker's end. It listens at once and keeps what it hears until an engine is attached, so nothing said while the database opens is lost.
 * An engine can be taken away and another attached (the database moved to another tab and came back): every watch goes on by itself.
 */
export function serve(port: Port): { attach(e: Engine): void; detach(): void; say(s: Status): void; look(s: Status, day: (d: string) => Promise<unknown> | undefined): void; drop(last?: boolean): void; readonly shell: Shell } {
  interface Held { ask: Extract<Ask, { k: 'watch' | 'status' | 'agenda' | 'news' }>; last?: string; stop?: () => void }
  let engine: Engine | undefined, sent: { day: string; key: string } | undefined, glimpsed: ((d: string) => Promise<unknown> | undefined) | undefined; const held = new Map<number, Held>(), waiting: Ask[] = [];
  const seeds = new Map<number, { yes(s: Uint8Array | null): void; no(e: Error): void }>(); let asked = 0, closed = false;
  const locks = new Map<number, (s: 'yes' | 'no' | 'none') => void>();
  const seed = (which: 'vault' | 'sealed', keep?: Uint8Array) => new Promise<Uint8Array | null>((yes, no) => { const n = ++asked; seeds.set(n, { yes, no }); tell({ k: 'seed', n, which, ...(keep ? { keep } : {}) }); });
  const tell = (m: Tell) => port.postMessage(m); let shown: Status | undefined;
  const refuse = (m: Ask) => { if (m.k === 'once' || m.k === 'run' || m.k === 'keys' || m.k === 'groups' || m.k === 'say' || m.k === 'take') tell({ k: 'fault', n: m.n, what: 'NotOpen' }); };
  const begin = (h: Held) => {
    const draw = (out: unknown) => { const key = canon(out); if (key !== h.last) { h.last = key; tell({ k: 'draw', n: h.ask.n, out }); } }, failed = () => { delete h.last; tell({ k: 'failed', n: h.ask.n }); };
    h.stop = h.ask.k === 'status' ? engine!.status(draw, failed) : h.ask.k === 'agenda' ? engine!.agenda(draw) : h.ask.k === 'news' ? engine!.news!(draw) : engine!.watch(h.ask.view, h.ask.input as never, draw, failed);
  };
  /** A day, from what could be read quickly. The same words are not sent twice when the engine says them too. */
  const glance = (h: Held) => { if (h.ask.k !== 'watch' || h.ask.view !== 'day') return; const { day } = h.ask.input as { day: string }; if (sent?.day === day) { h.last = sent.key; return; } void glimpsed?.(day)?.then((out) => { if (!engine && held.get(h.ask.n) === h) { h.last = canon(out); tell({ k: 'draw', n: h.ask.n, out }); } }, () => {}); };
  /** Only the kind of a fault crosses over. Its message could carry a record's words. */
  const answer = (m: number, work: Promise<unknown>) => { work.then((out) => tell({ k: 'back', n: m, out }), (e: unknown) => tell({ k: 'fault', n: m, what: e instanceof Error ? e.name : 'Error' })); };
  const hear = (m: Ask) => {
    if (m.k === 'seed' && locks.has(m.n)) { locks.get(m.n)!(m.lock ?? 'no'); locks.delete(m.n); return; }
    if (m.k === 'seed') { const w = seeds.get(m.n); seeds.delete(m.n); if (m.failed) w?.no(new Error(m.failed === 'cancelled' ? 'cancelled' : 'the phone could not open its lock')); else w?.yes(m.seed); return; }
    if (m.k === 'open' || m.k === 'sqlite' || m.k === 'front' || m.k === 'away') return;                               // for the worker itself
    if (m.k === 'watch' || m.k === 'status' || m.k === 'agenda' || m.k === 'news') { const h: Held = { ask: m }; held.set(m.n, h); if (engine) begin(h); else if (shown && m.k === 'status') tell({ k: 'draw', n: m.n, out: shown }); else glance(h); return; }
    if (m.k === 'stop') { held.get(m.n)?.stop?.(); held.delete(m.n); return; }
    if (!engine) { if (closed || shut(shown)) refuse(m); else waiting.push(m); return; }
    if (m.k === 'once') answer(m.n, engine.once(m.view, m.input as never));
    else if (m.k === 'run') answer(m.n, engine.run(m.c));
    else if (m.k === 'keys') answer(m.n, engine.keys(m.s));
    else if (m.k === 'groups') answer(m.n, engine.groups(m.s));
    else if (m.k === 'take') { const files = new Map(m.files); answer(m.n, engine.take(m.facts, async (id) => files.get(id) ?? null)); }
    else answer(m.n, engine.say(m.text, m.here, (turn) => tell({ k: 'step', n: m.n, turn }), m.id, m.typed));
  };
  port.addEventListener('message', (e) => { hear(e.data as Ask); }); port.start?.();
  return {
    shell: { load: (which) => seed(which), async save(which, s) { await seed(which, s); }, prove: (why) => new Promise((said) => { const n = ++asked; locks.set(n, said); tell({ k: 'lock', n, ...(why ? { why } : {}) }); }) },
    /** What was said while there was no engine goes first: somebody waits for it, and the pages stand there as they were first drawn. */
    attach(e) { engine = e; shown = undefined; glimpsed = undefined; sent = undefined; const all = waiting.splice(0), said = all.filter((m) => m.k === 'say'); for (const m of said) hear(m); for (const h of held.values()) begin(h); for (const m of all) if (m.k !== 'say') hear(m); },
    /** What to show while there is no engine. Open elsewhere: questions wait. Will not open at all: they are refused, so that no screen waits for ever. */
    say(s) { shown = s; if (shut(s)) for (const m of waiting.splice(0)) refuse(m); for (const h of held.values()) if (h.ask.k === 'status') { h.last = canon(s); tell({ k: 'draw', n: h.ask.n, out: s }); } },
    /** While the records are read: the state as far as it is known, and the days around today. Whatever is asked or said meanwhile waits for the engine. Today goes along before anybody asks. */
    look(s, day) {
      this.say(s); glimpsed = day; for (const h of held.values()) if (h.ask.k === 'watch' && (h.ask.input as { day?: string }).day !== s.dayAt) glance(h);
      void day(s.dayAt)?.then((out) => { if (engine) return; sent = { day: s.dayAt, key: canon(out) }; for (const h of held.values()) glance(h); tell({ k: 'ahead', day: s.dayAt, out }); }, () => {});
    },
    /** What was asked before everything was forgotten is not answered from what comes after. `last`: nothing comes after, so what is asked from now on is refused as well. */
    drop(last = false) { closed ||= last; for (const m of waiting.splice(0)) refuse(m); },
    detach() { for (const h of held.values()) { h.stop?.(); delete h.stop; } engine = undefined; },
  };
}
const shut = (s: Status | undefined): boolean => s?.trouble === 'unreadable' || s?.trouble === 'newer';
