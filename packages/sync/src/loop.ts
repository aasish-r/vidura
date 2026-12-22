// When to sync. Take in on opening, send about two seconds after a change, and when the server does not answer,
// wait longer each time. The app never waits for any of this.
import { TooNew } from '@vidura/crypto';
import { Copied, Forgotten, Refused, Removed } from './account.ts';
import { Offline, Outdated, Resting, SignedOut } from './protocol.ts';
import { Fault, Full, type Sync } from './sync.ts';

export type State =
  | 'none'        // no vault on a server yet: everything lives on this device only
  | 'working' | 'synced' | 'waiting'
  | 'offline' | 'resting'
  | 'full'        // the vault is full. Reading works
  | 'lone'        // a second copy of the only device. It can join once a paper key has been made here
  | 'copy'        // a copy of another device. It goes on as one of its own once somebody opens its lock
  | 'update'      // this Vidura is too old: for the server, or for what another device wrote
  | 'removed'     // this device was taken out
  | 'forgotten'   // everything was forgotten, from another device
  | 'fault';      // something does not add up. See Sync.fault
/** `last` is when this device last had everything, in its own milliseconds. */
export interface Status { state: State; waiting: number; last?: number; /** For the log on this device: which fault, or what kind of error. Never its message, which could hold content. */ what?: string }

export const GATHER = 2_000, GAP = { first: 2_000, most: 15 * 60_000 } as const;
/** States that waiting a little does not cure. But a server can be put right, a copy of it put back, or a key of its own: so each of them is looked at again every quarter
 *  of an hour, and none needs the page to be loaded again. Only a newer Vidura has to be loaded, because it is another program. */
const STOPPED = new Set<State>(['copy', 'update', 'removed', 'forgotten', 'fault']);

export interface Clockwork { now(): number; random(): number; after(ms: number, f: () => void): unknown; cancel(timer: unknown): void }
const REAL: Clockwork = {
  now: Date.now, random: Math.random,
  after: (ms, f) => setTimeout(f, ms), cancel: (t) => clearTimeout(t as ReturnType<typeof setTimeout>),
};

export class Loop {
  readonly #sync: Sync; readonly #tell: (s: Status) => void; readonly #clock: Clockwork; readonly #hasVault: () => boolean;
  #timer: { at: number; id: unknown } | null = null; #running: Promise<void> | null = null; #again = false; #misses = 0; #look: number | null = null; #stopped = false; #status: Status = { state: 'none', waiting: 0 };
  constructor(sync: Sync, hasVault: () => boolean, tell: (s: Status) => void, clock: Clockwork = REAL) { this.#sync = sync; this.#hasVault = hasVault; this.#tell = tell; this.#clock = clock; }
  get status(): Status { return this.#status; }

  /** The app was opened, came back to the front, or found the network again. Also before closing: it sends without the two seconds. */
  now(): Promise<void> { this.#misses = 0; return this.#go(); }
  /** Something was written here. More of it may follow, so gather for two seconds, counted from the first. */
  work(): void {
    if (this.#status.state === 'synced' || this.#status.state === 'waiting') this.#say('waiting');
    if (this.#misses === 0 && !STOPPED.has(this.#status.state)) this.#in(GATHER);       // when the server is resting, the next try is already planned
  }
  /** The server says there is a newer box. `ring`: who can open the records has changed. */
  heard(head: number, ring = false): void { if ((ring || head > this.#sync.cursor) && this.#misses === 0) void this.#go(); }
  stop(): void { this.#stopped = true; if (this.#timer) this.#clock.cancel(this.#timer.id); this.#timer = null; }

  #in(ms: number): void {
    const at = this.#clock.now() + ms;
    if (this.#stopped || (this.#timer && this.#timer.at <= at)) return;
    if (this.#timer) this.#clock.cancel(this.#timer.id);
    this.#timer = { at, id: this.#clock.after(ms, () => { this.#timer = null; void this.#go(); }) };
  }
  #say(state: State, what?: string): void {
    this.#status = { state, waiting: this.#sync.waiting, ...(state === 'synced' ? { last: this.#clock.now() } : this.#status.last === undefined ? {} : { last: this.#status.last }), ...(what ? { what } : {}) };
    this.#tell(this.#status);
  }
  /** One at a time. A second call while one runs makes it run once more. */
  #go(): Promise<void> {
    if (this.#running) { this.#again = true; return this.#running; }
    this.#running = this.#run().finally(() => { this.#running = null; });
    return this.#running;
  }
  async #run(): Promise<void> {
    do {
      this.#again = false;
      if (this.#stopped) return;
      if (!this.#hasVault()) { this.#say('none'); return; }
      if (this.#timer) { this.#clock.cancel(this.#timer.id); this.#timer = null; }
      if (!STOPPED.has(this.#status.state)) this.#say('working');       // what stands there stays until this look is over
      if (this.#look !== null && this.#clock.now() >= this.#look) { this.#look = null; this.#sync.retry(); }
      try {
        await this.#sync.round();
        if (this.#stopped) return;                                    // the store may be closed by now
        this.#misses = 0; this.#look = null;
        this.#say(this.#sync.waiting ? 'waiting' : 'synced');
        if (this.#sync.waiting) this.#in(GATHER);
      } catch (e) { if (!this.#stopped) this.#failed(e); return; }
    } while (this.#again);
  }
  #failed(e: unknown): void {
    const state: State = e instanceof Resting ? 'resting' : e instanceof Full ? 'full' : e instanceof TooNew || e instanceof Outdated ? 'update' : e instanceof Removed ? 'removed' : e instanceof Copied ? 'copy'
      : e instanceof Refused && e.why === 'lone' ? 'lone' : e instanceof Forgotten ? 'forgotten' : e instanceof Fault ? 'fault' : e instanceof Refused ? 'waiting' : e instanceof Offline || e instanceof SignedOut ? 'offline' : 'fault';      // refused: the server was there, and may be the older one for a few minutes
    this.#say(state, state !== 'fault' ? undefined : e instanceof Fault ? e.what : (e as Error).name);
    // Not from the last try but from the last look: whoever opens the app every ten minutes would otherwise put it off for ever.
    if (STOPPED.has(state)) { this.#look ??= this.#clock.now() + GAP.most; this.#in(Math.max(0, this.#look - this.#clock.now())); return; }
    this.#look = null;
    // Doubling, and never the same for everyone, so that a server coming back is not met by all of them at once.
    const gap = Math.min(GAP.most, GAP.first * 2 ** Math.min(this.#misses++, 20)) * (0.5 + this.#clock.random() / 2);
    this.#in(Math.max(gap, e instanceof Resting ? e.after ?? 0 : 0));
  }
}
