// One person's vault: numbered boxes that only their devices can open. This object orders them, counts them and hands them
// back. It never holds a key, and it never learns how many records there are or which one changed.
import { DurableObject } from 'cloudflare:workers';
import { type Member, type Ring, type Signed, b64, epochOf, equal, hasSpare, inviteCodeHash, newInviteCode, packRing, requestOk, sessionOf, signInOk, unb64, unpackRing } from '@vidura/crypto/server';
import { encode } from '@vidura/sync/cbor';
import { BY_DEVICE, type Call, FOR_OLDER, type In, LIMITS, LIVE, OPEN, SHELF, type Out, READS, type Ringed, TIMES, type TicketKind, isCall } from '@vidura/sync/protocol';
import { dollars, log, makeTicket, monthOf, stepOf, stepsFrom, today, where } from '@vidura/server';
import { Refused, Status, answer, body, parse, told } from './answer.ts';
import { type Allowance, type Spent, boxSum, goodEndpoint, hourOf, isFresh, isRepeat, type Made, makesShelf, mayAsk as mayCall, over, ringsFit, roomFor, spendOf, takeFold, takePush, takeRings, usedLately, type Note, isLeft, mayErase, mayHold, mayLeave } from '@vidura/sync/server';
import { type Env, doorOf, forAll, hosts, idKey } from './env.ts';
import { Files } from './files.ts';
import { giveBack, lockedWay, take, type Taken } from './share.ts';
import { PART, REMIND, RING, STEPS } from './tables.ts';
import { sendPush, type Sent, wakePhone } from './webpush.ts';

type Bytes = Uint8Array;
type Signedin = Exclude<Call, 'begin' | 'challenge' | 'session' | 'find' | 'linkPut' | 'linkGet' | 'pushKey'>;
/** Who is asking. `dev` is the number of the ring change that let them in: devices write their boxes under it. */
interface Who { member: Member; dev: number }
/** An open socket: whose it is, once it has shown its token. */
type Line = { member: string } | { waiting: number };

const buf = (b: Bytes): ArrayBuffer => (b.byteLength === b.buffer.byteLength ? b.buffer : b.slice().buffer) as ArrayBuffer;
/** Open screens at one time, and as many lines that have not shown a token yet. */
const LINES = 20;
/** After how many seconds each a place is asked again that its maker calls gone. */
const NOT_YET = [1, 4, 10, 15];
/** And so many seconds after its hour a reminder is still tried at such a place. What cannot be sent is tried again after `RETRY`. */
const NEW = 600, RETRY = 60;
const which = (r: Ringed): 0 | 1 => (r === 'vault' ? 0 : 1);

export class Vault extends DurableObject<Env> {
  sql = this.ctx.storage.sql;
  private files = new Files(this.env, () => this.sql, this.ctx.id.toString(), () => this.made);
  /** False until someone has made this vault, and again after it is forgotten. Nothing is written before. */
  private made = false;
  /** How many lines were opened, so that the oldest silent one is known. */
  private came = 0;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    const at = ctx.storage.kv.get<number>('step') ?? 0;
    if (at) this.upgrade(at);
  }
  private upgrade(from: number): void {
    if (from < STEPS.length) this.ctx.storage.transactionSync(() => {
      for (const s of STEPS.slice(from)) this.sql.exec(s);
      this.ctx.storage.kv.put('step', STEPS.length);
    });
    this.made = true;
  }
  private rows<T extends Record<string, SqlStorageValue>>(q: string, ...args: SqlStorageValue[]): T[] { return this.sql.exec<T>(q, ...args).toArray(); }

  // --- Coming in: called by the Worker, which has checked the vault's id -----------------------------------------------

  there(): boolean { return this.made; }
  /** The invite is spent, or there is room for one more without (`free`), and the changes are checked. A second call with the same ring is a lost answer, and changes nothing. */
  async begin(vault: { changes: Signed[]; ring: Bytes }, sealed: { changes: Signed[]; ring: Bytes | null }, opens: string[] = [], free = false): Promise<boolean> {
    if (this.made) return false;
    this.upgrade(0); this.ctx.storage.kv.put('opens', opens);      // also an empty list: decided, and nothing is open
    if (free) { this.ctx.storage.kv.put('born', hourOf(Date.now())); this.ctx.storage.kv.put('unused', Date.now() + TIMES.unused); }
    this.ctx.storage.transactionSync(() => {
      [vault, sealed].forEach((r, w) => {
        r.changes.forEach((c, n) => { this.sql.exec('INSERT INTO ring(id, body, sig) VALUES(?, ?, ?)', w * RING + n, buf(c.body), buf(c.sig)); });
        if (r.ring) this.sql.exec('INSERT INTO holders(which, state) VALUES(?, ?)', w, buf(r.ring));
      });
    });
    if (free) await this.wake();
    return true;
  }
  /** A check of ours, and no person: it is left out of every sum. */
  uncounted(): void { this.sql.exec('DELETE FROM month'); }
  /**
   * Somebody was here this month, and `given` tickets went to them. The door is told when that moves them to another step of use, and when it was the last of a day's tickets: which step or kind, and not who.
   * Nobody waits for this, and nothing fails because of it.
   */
  private counted(given = 0, kind: TicketKind = 'read', last?: TicketKind): void {
    try {
      const steps = stepsFrom(this.env.USE_STEPS), more = given * steps[kind], month = monthOf(Date.now()), door = doorOf(this.env), row = this.rows<{ month: string; weight: number; step: number | null }>('SELECT month, weight, step FROM month')[0]; if (!row) return;
      const here = row.month === month, weight = (here ? row.weight : 0) + more, step = stepOf(steps.at, weight); if (here && !more) return;
      this.sql.exec('UPDATE month SET month = ?, weight = ?, step = ?', month, weight, step);
      const tell = (p: Promise<void>) => this.ctx.waitUntil(p.catch((e: unknown) => { log({ event: 'error', route: 'counted', code: where(e), ms: 0, version: 1 }); }));
      if (!here || step !== row.step) tell(door.step(month, here ? row.step : null, step)); if (last) tell(door.last(last));
    } catch (e) { log({ event: 'error', route: 'counted', code: where(e), ms: 0, version: 1 }); }
  }

  /** The Worker has checked that the challenge is ours, for this vault, and fresh. `used` is its random part. */
  async signIn(vault: Bytes, key: Bytes, challenge: Bytes, sig: Bytes, used: Bytes, keep: Bytes): Promise<'ok' | 'unknown' | 'proof' | 'gone'> {
    const ring = this.ring(0), sign = b64(key);
    if (!ring) return 'gone';                                         // forgotten: the other devices may say so
    if (![...ring.members.values()].some((m) => m.sign === sign)) return 'unknown';
    let member = '';
    for (const host of hosts(this.env)) member ||= (await signInOk(ring, host, vault, key, challenge, sig))?.id ?? '';
    if (!member) return 'proof';
    return this.ctx.storage.transactionSync(() => {
      const now = Date.now();
      const ring = this.ring(0), m = ring?.members.get(member); if (!ring || !m || !mayHold(this.opened(), m) || over(ring, member, now)) return 'unknown';       // taken out while the signature was being checked, or not confirmed in time
      if (this.rows('SELECT 1 FROM session WHERE used = ?', buf(used)).length) return 'proof';
      // One holder may have a few sessions, for two tabs. Never drop one whose challenge could still be tried again.
      this.sql.exec(`DELETE FROM session WHERE since < ? OR (since < ? AND member = ? AND keep NOT IN
        (SELECT keep FROM session WHERE member = ? ORDER BY since DESC LIMIT 2))`, now - TIMES.session, now - TIMES.challenge, member, member);
      this.sql.exec('INSERT INTO session(keep, used, member, since) VALUES(?, ?, ?, ?)', buf(keep), buf(used), member, now);
      this.counted();
      return 'ok';
    });
  }

  private who(keep: ArrayBuffer): Who {
    const s = this.made ? this.rows<{ member: string; since: number }>('SELECT member, since FROM session WHERE keep = ?', keep)[0] : undefined;
    const ring = s && s.since + TIMES.session > Date.now() ? this.ring(0) : null, member = ring?.members.get(s!.member);
    if (!s || !ring || !member || !mayHold(this.opened(), member) || over(ring, member.id, Date.now())) throw new Status(401);
    return { member, dev: ring.joined.get(member.id)! };
  }

  // --- What this person takes of the AI in a day (share.ts). Asked by the relay, over a locked address, and never by a device ---

  /** When it began, for a vault without an invite that is still new. */
  private born(): number | undefined { const { kv } = this.ctx.storage, born = kv.get<number>('born'); if (born !== undefined && !isFresh(born, Date.now())) { kv.delete('born'); return undefined; } return born; }
  /** `worst`: the most this one call can cost. `new`: it also counts towards what all new ones take together. */
  mayAsk(worst: number): 'no' | 'yes' | 'new' {
    if (!this.made) return 'no'; const { kv } = this.ctx.storage, now = Date.now(), born = this.born();
    const next = take(kv.get<Taken>('taken'), worst, dollars(born !== undefined && now - born < 86_400_000 ? this.env.FIRST_DOLLARS : this.env.PERSON_DOLLARS), now);
    if (next) kv.put('taken', next); return !next ? 'no' : born === undefined ? 'yes' : 'new';
  }
  /** What the call did not cost. true: it counted among all new ones too. */
  back(day: number, units: number): boolean { if (!this.made) return false; const { kv } = this.ctx.storage, next = giveBack(kv.get<Taken>('taken'), day, units); if (next) kv.put('taken', next); return this.born() !== undefined; }

  // --- Answering ----------------------------------------------------------------------------------------------------

  override async fetch(req: Request): Promise<Response> {
    const name = new URL(req.url).pathname.slice('/v1/'.length);
    try {
      if (name === 'live') return this.live(req);
      if (!isCall(name) || OPEN.has(name)) throw new Status(404);
      const token = /^Bearer (\S+)$/.exec(req.headers.get('authorization') ?? '')?.[1], s = token ? sessionOf(idKey(this.env), token) : null;
      if (!s) throw new Status(401);
      const keep = buf(s.keep), asks = this.who(keep);
      if ((BY_DEVICE.has(name) && asks.member.kind !== 'device') || !mayCall(this.opened(), asks.member, name)) throw new Refused('bad');
      const bytes = await body(req, LIMITS.body), m = parse(bytes, name);
      // A token alone reads. For the rest the holder signs the request itself, so whoever stole one can change nothing.
      if (!READS.has(name) && !await requestOk(asks.member, s.vault, name, s.keep, new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), req.headers.get('x-proof') ?? '')) throw new Refused('proof');
      return answer(await this.run(name as Signedin, this.who(keep), m as never));     // asked again: a large body takes a while to arrive
    } catch (e) { return this.told(e, name); }
  }
  /** What went wrong, fit to be sent. Anything we did not mean to throw is logged by class and place only. */
  private told(e: unknown, name: string): Response {
    const out = told(e);
    if (out) return out;
    log({ event: 'error', route: isCall(name) ? name : 'live', code: where(e), ms: 0, version: 1 });
    return new Response(null, { status: 500 });
  }
  private run<K extends Signedin>(name: K, who: Who, m: In<K>): Out<K> | Promise<Out<K>> { return this.calls[name](m, who); }

  private calls: { [K in Signedin]: (m: In<K>, who: Who) => Out<K> | Promise<Out<K>> } = {
    push: (m, who) => this.push(m.items, who),
    pull: (m) => this.pull(m.after, Math.min(m.max || LIMITS.pull, LIMITS.pull)),
    part: ({ snap, i }) => {
      const p = i < PART ? this.rows<{ box: ArrayBuffer }>('SELECT part.box FROM snap JOIN part ON part.id = snap.id * ? + ? WHERE snap.id = ? AND snap.live = 1', PART, i, snap)[0] : undefined;
      if (!p) throw new Refused('gone');
      return { box: new Uint8Array(p.box) };
    },
    foldStart: (m) => this.foldStart(m.upto, m.parts),
    foldPart: (m) => this.foldPart(m.snap, m.i, m.box),
    foldEnd: ({ snap }) => this.foldEnd(snap),
    ring: (m) => ({ changes: this.rows<{ body: ArrayBuffer; sig: ArrayBuffer }>('SELECT body, sig FROM ring WHERE id > ? AND id < ? ORDER BY id', which(m.which) * RING + m.after, (which(m.which) + 1) * RING)
      .map((c) => ({ body: new Uint8Array(c.body), sig: new Uint8Array(c.sig) })) }),
    ringAdd: (m, who) => this.ringAdd(m, who),
    linkOpen: async ({ name, ...more }) => { if (!hasSpare(this.ring(0)!)) throw new Refused('lone'); const day = 'day' in more; if (day && !this.opened().includes(SHELF)) throw new Refused('bad'); this.spend('links', day ? LIMITS.dayLink : 1); await doorOf(this.env).open(name, day); return {}; },
    // Whoever is in the group may end its link. The server does not keep whose link it is, and whoever knows the name of a mailbox holds the link, and could have used it up as well.
    linkDrop: async ({ name }) => { if (!this.opened().includes(SHELF)) throw new Refused('bad'); this.spend('writes', 1); await doorOf(this.env).close(name); return {}; },
    paperPut: async ({ id, name, note }, who) => {
      const door = doorOf(this.env), me = who.member.id, was = this.papers(), mine = was.some((p) => equal(p.name, name));
      if (!mayLeave(this.ring(0)!, was, { id, name, who: me })) throw new Refused('taken');
      // The row is written before the note is left. Stopped between the two, there is a row without a note, which harms nothing.
      this.spend('writes', 1); this.sql.exec('INSERT OR IGNORE INTO paper(id, name, who) VALUES(?, ?, ?)', id, buf(name), me);
      if (!await door.keep(name, note, mine)) { if (this.made && !mine) this.sql.exec('DELETE FROM paper WHERE id = ? AND name = ?', id, buf(name)); throw new Refused('taken'); }
      if (!this.made) { await door.drop([name]); throw new Status(401); }                 // everything was forgotten while the note was on its way
      const now = this.ring(0)!; await this.tidy((p) => !equal(p.name, name) && isLeft(now, p, me));       // the ring as it is by now
      this.sql.exec('INSERT OR REPLACE INTO paper(id, name, who) VALUES(?, ?, ?)', id, buf(name), me);
      return {};
    },
    filePut: async (m) => {
      const file = buf(m.file), parts = this.files.parts(file);
      if (m.parts < 1 || m.parts > LIMITS.fileParts || m.i >= m.parts || (parts !== undefined && parts !== m.parts)) throw new Refused('bad');
      await this.files.put(file, m.i, m.parts, buf(m.box), () => {
        if (this.files.has(file, m.i)) return false;
        if ((this.files.parts(file) ?? m.parts) !== m.parts) throw new Refused('bad');
        this.newestKey(m.box); this.room(m.box.length); this.spend('writes', 1); return true;
      }, () => this.wake());
      return {};
    },
    fileGet: async (m) => {
      const p = await this.files.get(buf(m.file), m.i);
      if (!p) throw new Refused('unknown');
      return { parts: p.parts, box: new Uint8Array(p.box) };
    },
    fileDrop: async ({ files }) => {
      const here = files.map(buf).filter((f) => this.files.parts(f) !== undefined);
      if (here.length) this.spend('writes', here.length);
      for (const f of here) await this.files.drop(f);
      return {};
    },
    tickets: async ({ kind }) => {
      if (this.opened().includes(SHELF)) throw new Refused('full');
      const most = Number({ read: this.env.LIMIT_READ, words: this.env.LIMIT_WORDS, paper: this.env.LIMIT_PAPER }[kind]);
      const got = this.spend(kind, 0, most), day = today(Date.now());
      this.counted(got, kind, this.rows<Record<string, number>>('SELECT read, words, paper FROM allow')[0][kind] >= most ? kind : undefined);
      return { day, tickets: await Promise.all(Array.from({ length: got }, async () => makeTicket(this.env.TICKET_KEY, day, kind, await lockedWay(this.env, this.ctx.id.toString())))) };
    },
    endpoint: async ({ url }, who) => {
      if (url !== null && !goodEndpoint(url)) throw new Refused('bad');
      if ((this.rows<{ push: string | null }>('SELECT push FROM device WHERE dev = ?', who.dev)[0]?.push ?? null) !== url) {
        if (url !== null) this.spend('writes', 1);                          // switching off always works
        this.sql.exec('INSERT INTO device(dev, last_n, last_sum, day, boxes, push) VALUES(?, 0, NULL, 0, 0, ?) ON CONFLICT(dev) DO UPDATE SET push = excluded.push', who.dev, url);
      }
      if (url === null) { this.silence(who.dev); await this.wake(); }
      return {};
    },
    remind: async (m, who) => {
      if (m.set.some((r) => r.at % TIMES.reminderStep !== 0)) throw new Refused('bad');
      const to = m.dev ?? who.dev; if (!this.rows('SELECT 1 FROM device WHERE dev = ? AND push IS NOT NULL', to).length) throw new Refused('unknown');
      const from = to * REMIND;
      // The devices leave the same again and again. What is here already is not written again: every row written is one of the day's.
      const here = (id: number) => this.rows<{ at: number; body: ArrayBuffer }>('SELECT at, body FROM remind WHERE id = ?', from + id)[0];
      this.ctx.storage.transactionSync(() => {
        const drop = m.drop.filter(here), set = m.set.filter((r) => { const old = m.drop.includes(r.id) ? undefined : here(r.id); return !old || old.at !== r.at || !equal(new Uint8Array(old.body), r.body); });
        if (drop.length + set.length) this.spend('writes', drop.length + set.length);
        for (const id of drop) this.sql.exec('DELETE FROM remind WHERE id = ?', from + id);
        for (const r of set) this.sql.exec('INSERT OR REPLACE INTO remind(id, at, body) VALUES(?, ?, ?)', from + r.id, r.at, buf(r.body));
        if (this.rows<{ c: number }>('SELECT count(*) AS c FROM remind WHERE id >= ? AND id < ?', from, from + REMIND)[0].c > LIMITS.reminders) throw new Refused('full');
      });
      if (m.set.length + m.drop.length) await this.wake();
      return { waits: this.rows<{ id: number }>('SELECT id FROM remind WHERE id >= ? AND id < ? ORDER BY id', from, from + REMIND).map((r) => r.id - from) };
    },
    silence: async ({ dev }) => { this.silence(dev); await this.wake(); return {}; },
    leave: (m) => {
      if (![...this.ring(0)!.joined].some(([id, dev]) => dev === m.dev && this.ring(0)!.members.get(id)?.kind === 'device')) throw new Refused('unknown');
      if ('body' in m) {
        this.spend('writes', 1);
        this.sql.exec("INSERT INTO list(dev, n, mark, body, got) VALUES(?, 1, ?, ?, x'') ON CONFLICT(dev) DO UPDATE SET n = n + 1, mark = excluded.mark, body = excluded.body", m.dev, buf(m.mark), buf(m.body));
        this.ctx.waitUntil(this.nudge(m.dev, m.soon));
      }
      const l = this.rows<{ mark: ArrayBuffer; got: ArrayBuffer }>('SELECT mark, got FROM list WHERE dev = ?', m.dev)[0];
      return { mark: new Uint8Array(l?.mark ?? 0), got: new Uint8Array(l?.got ?? 0) };
    },
    left: ({ after, got }, { dev }) => {
      const l = this.rows<{ n: number; got: ArrayBuffer }>('SELECT n, got FROM list WHERE dev = ?', dev)[0]; if (!l) return { n: 0 };
      if (got.length && !equal(new Uint8Array(l.got), got)) { this.spend('writes', 1); this.sql.exec('UPDATE list SET got = ? WHERE dev = ?', buf(got), dev); }
      return l.n === after ? { n: l.n } : { n: l.n, body: new Uint8Array(this.rows<{ body: ArrayBuffer }>('SELECT body FROM list WHERE dev = ?', dev)[0].body) };
    },
    opens: async ({ code }) => {
      const kept = this.ctx.storage.kv.get<string[]>('opens'), had = kept ?? [], open = (own: string[]): string[] => [...new Set([...own, ...forAll(this.env), ...FOR_OLDER])]; if (!code) return { opens: open(had), decided: !!kept };
      this.spend('writes', 1); const more = await doorOf(this.env).openFor(inviteCodeHash(code), unb64(this.ring(0)!.ring)); if (!more) throw new Refused('code');
      const all = [...new Set([...had, ...more])]; if (this.made) this.ctx.storage.kv.put('opens', all); return { opens: open(all), decided: true };
    },
    shelf: async () => {
      const { kv } = this.ctx.storage, was = kv.get<Made>('shelves'), now = makesShelf(was, this.opened(), Date.now(), this.born() !== undefined); if (!now) throw new Refused(this.opened().includes(SHELF) ? 'bad' : 'full');
      this.spend('writes', 1); kv.put('shelves', now); const code = newInviteCode();      // counted first: two that ask at once are two
      await doorOf(this.env).invite([inviteCodeHash(code)], Date.now() + 86_400_000, SHELF, [SHELF]); return { code };
    },
    erase: (_, { member }) => { if (!mayErase(this.ring(0)!, member.id)) throw new Refused('bad'); return this.erase(); },
  };

  // --- Rules that several calls share --------------------------------------------------------------------------------

  /** A locked box says in the open which key locked it. Work locked with a key someone removed still holds is refused. */
  private newestKey(box: Bytes): void {
    let epoch: number;
    try { epoch = epochOf(box); } catch { throw new Refused('bad'); }
    const now = this.ring(0)!.epoch;
    if (epoch !== now) throw epoch < now ? new Refused('old-key', { epoch: now }) : new Refused('bad');
  }
  private papers(): Note[] { return this.rows<{ id: string; name: ArrayBuffer; who: string | null }>('SELECT id, name, who FROM paper').map((r) => ({ ...r, name: new Uint8Array(r.name) })); }
  /** Take notes back from the door. The rows go last: stopped before that, the next one who tidies does it again. */
  private async tidy(which: (p: Note) => boolean): Promise<void> {
    const old = this.papers().filter(which); if (!old.length) return;
    await doorOf(this.env).drop(old.map((p) => p.name));
    if (this.made) for (const p of old) this.sql.exec('DELETE FROM paper WHERE id = ? AND name = ?', p.id, buf(p.name));
  }
  /** `spare`: a snapshot is written beside what it replaces, so folding must still work in a vault that is full. */
  private room(more: number, spare = 1): void {
    if (this.sql.databaseSize + this.files.away() + more > roomFor(this.ring(0)!, this.opened(), this.born() !== undefined) * spare) throw new Refused('full');
  }
  /** Takes from today's allowance and says how much it got. One row for every person, whatever they do. */
  private allowed(): Allowance | undefined { return this.rows<Allowance>('SELECT day, read, words, paper, holders, links, writes FROM allow')[0]; }
  private has(what: Spent, n: number): boolean { return !!spendOf(this.allowed(), today(Date.now()), what, n, undefined, this.opened()); }
  /** What the owner opened for this vault, or that several people share it. */
  private opened(): string[] { return this.ctx.storage.kv.get<string[]>('opens') ?? []; }
  private spend(what: Spent, n: number, tickets?: number): number {
    const took = spendOf(this.allowed(), today(Date.now()), what, n, tickets, this.opened());
    if (!took) throw new Refused('full');
    const a = took.next;
    this.sql.exec('INSERT OR REPLACE INTO allow(one, day, read, words, paper, holders, links, writes) VALUES(1, ?, ?, ?, ?, ?, ?, ?)', a.day, a.read, a.words, a.paper, a.holders, a.links, a.writes);
    return took.got;
  }

  // --- The ring ------------------------------------------------------------------------------------------------------

  private ring(w: 0 | 1): Ring | null {
    const r = this.made ? this.rows<{ state: ArrayBuffer }>('SELECT state FROM holders WHERE which = ?', w)[0] : undefined;
    return r ? unpackRing(new Uint8Array(r.state)) : null;
  }
  private async ringAdd(m: In<'ringAdd'>, who: Who): Promise<Out<'ringAdd'>> {
    const kept = { vault: this.ring(0)!, sealed: this.ring(1) };
    const last = (w: 0 | 1) => { const r = this.rows<{ sig: ArrayBuffer }>('SELECT sig FROM ring WHERE id >= ? AND id < ? ORDER BY id DESC LIMIT 1', w * RING, (w + 1) * RING)[0]; return r && new Uint8Array(r.sig); };
    if (isRepeat({ vault: last(0), sealed: last(1) }, m)) return {};
    const took = await takeRings(kept, m, Date.now(), who.member.id, usedLately(Date.now(), this.rows<{ member: string; since: number }>('SELECT member, since FROM session'), this.rows<{ dev: number; day: number }>('SELECT dev, day FROM device'), kept.vault), this.opened());
    if ('no' in took) throw new Refused(took.no, took);
    this.ctx.storage.transactionSync(() => {
      // The check waited for the runtime, so look again: another device may have changed a ring meanwhile, or taken this one out.
      const now = this.ring(0), sealed = this.ring(1);
      if (now?.n !== kept.vault.n || sealed?.ring !== kept.sealed?.ring || sealed?.n !== kept.sealed?.n) throw new Refused('behind');
      // Taking a holder out is never put off, neither to tomorrow nor until there is room. `counted` (takeRings) is everything else.
      if (took.counted.changes) {
        const rings = this.rows<{ s: number | null }>('SELECT sum(length(body) + length(sig)) AS s FROM ring')[0].s ?? 0;
        if (!ringsFit(this.sql.databaseSize + this.files.away(), rings, took.counted.bytes)) throw new Refused('full');
        this.spend('writes', took.counted.changes);
      }
      if (took.strange && !this.has('holders', took.came.length + LIMITS.keptForHer)) throw new Refused('full');
      if (took.came.length) this.spend('holders', took.came.length);
      if (took.anew) this.sql.exec('DELETE FROM ring WHERE id >= ? AND id < ?', RING, 2 * RING);
      for (const [w, changes, ring] of [[0, m.vault, took.vault], [1, m.sealed, took.sealed]] as const) if (ring && changes.length) {
        changes.forEach((c, i) => { this.sql.exec('INSERT INTO ring(id, body, sig) VALUES(?, ?, ?)', w * RING + ring.n - changes.length + 1 + i, buf(c.body), buf(c.sig)); });
        this.sql.exec('INSERT OR REPLACE INTO holders(which, state) VALUES(?, ?)', w, buf(packRing(slim(ring))));
      }
      // A holder taken out of the vault's ring is signed out in the same step.
      for (const id of took.went) {
        const dev = kept.vault.joined.get(id)!;
        this.sql.exec('DELETE FROM session WHERE member = ?', id); this.silence(dev);
        this.sql.exec('UPDATE device SET push = NULL WHERE dev = ? AND push IS NOT NULL', dev); this.sql.exec('DELETE FROM list WHERE dev = ?', dev);
      }
    });
    for (const [ws, member] of this.lines()) if (took.went.includes(member)) ws.close(4001, 'signed out');
    // Who can open the records is told at once, and not with the next thing somebody writes.
    const news = encode({ head: this.head(), ring: took.vault.n });
    for (const [ws, member] of this.lines()) if (member !== who.member.id && !took.went.includes(member)) ws.send(news);
    // A key on paper that was taken out finds nothing any more. If the door does not answer now, the next paperPut does this.
    if (took.went.length) try { await this.tidy((p) => took.went.includes(p.id) || (took.went.includes(p.who ?? '') && !took.vault.members.has(p.id))); } catch { log({ event: 'later', route: 'ringAdd', code: 0, ms: 0, version: 1 }); }
    return {};
  }

  // --- Boxes ---------------------------------------------------------------------------------------------------------

  private head(): number {
    return this.rows<{ s: number | null }>('SELECT max(seq) AS s FROM log')[0].s ?? this.rows<{ upto: number }>('SELECT upto FROM snap WHERE live = 1')[0]?.upto ?? 0;
  }
  private async push(items: In<'push'>['items'], who: Who): Promise<Out<'push'>> {
    const all = await Promise.all(items.map(async (i) => ({ ...i, sum: await boxSum(i.box) }))), top = all.at(-1)!;
    const { head, ring } = this.ctx.storage.transactionSync(() => {
      const ring = this.ring(0);
      if (!ring?.members.has(who.member.id)) throw new Status(401);     // taken out while we were counting
      const d = this.rows<{ last_n: number; last_sum: ArrayBuffer | null; day: number; boxes: number }>('SELECT last_n, last_sum, day, boxes FROM device WHERE dev = ?', who.dev)[0] ?? { last_n: 0, last_sum: null, day: 0, boxes: 0 };
      let seq = this.head();
      const take = takePush({ lastN: d.last_n, lastSum: d.last_sum && new Uint8Array(d.last_sum) }, ring.epoch, all);
      if ('no' in take) throw new Refused(take.no, take);
      const fresh = all.slice(take.from);
      if (!fresh.length) return { head: seq, ring };
      const day = today(Date.now()), sent = this.rows<{ s: number | null }>('SELECT sum(boxes) AS s FROM device WHERE day = ?', day)[0].s ?? 0;
      if (sent + fresh.length > LIMITS.boxesADay) throw new Refused('full', { lastN: d.last_n });
      this.room(fresh.reduce((n, i) => n + i.box.length, 0));
      for (const i of fresh) this.sql.exec('INSERT INTO log(seq, dev, n, box) VALUES(?, ?, ?, ?)', ++seq, who.dev, i.n, buf(i.box));
      this.sql.exec('INSERT INTO device(dev, last_n, last_sum, day, boxes, push) VALUES(?, ?, ?, ?, ?, NULL) ON CONFLICT(dev) DO UPDATE SET last_n = excluded.last_n, last_sum = excluded.last_sum, day = excluded.day, boxes = excluded.boxes',
        who.dev, top.n, buf(top.sum), day, (d.day === day ? d.boxes : 0) + fresh.length);
      return { head: seq, ring };
    });
    const news = encode({ head });
    for (const [ws, member] of this.lines()) if (member !== who.member.id) ws.send(news);
    return { head, now: Date.now(), ring: ring.n };
  }
  private pull(after: number, max: number): Out<'pull'> {
    const snap = this.rows<{ id: number; upto: number; parts: number }>('SELECT id, upto, parts FROM snap WHERE live = 1')[0];
    const more = { head: this.head(), now: Date.now(), ring: this.ring(0)!.n };
    if (snap && after < snap.upto) return { ...more, rows: [], snap };
    const rows: Out<'pull'>['rows'] = [];
    let left = max;
    // One row at a time, stopping when the answer is full: what is not read is not paid for.
    for (const r of this.sql.exec<{ seq: number; dev: number; n: number; box: ArrayBuffer }>('SELECT seq, dev, n, box FROM log WHERE seq > ? ORDER BY seq', after)) {
      rows.push({ ...r, box: new Uint8Array(r.box) });
      left -= r.box.byteLength;
      if (left <= 0) break;
    }
    return { ...more, rows };
  }

  // --- Folding: the only step that deletes boxes ----------------------------------------------------------------------

  private foldStart(upto: number, parts: number): Out<'foldStart'> {
    const no = takeFold(this.head(), this.rows<{ upto: number }>('SELECT upto FROM snap WHERE live = 1')[0]?.upto ?? 0, upto, parts,
      this.ring(0)!.epoch, this.rows<{ box: ArrayBuffer }>('SELECT box FROM log WHERE seq > ? ORDER BY seq LIMIT 1', upto).map((r) => new Uint8Array(r.box))[0]);
    if (no) throw new Refused(no.no, no);
    // A random number and not the next one. If numbers came round again, a late part of an abandoned fold could land in a new one.
    const snap = crypto.getRandomValues(new Uint32Array(1))[0];
    this.ctx.storage.transactionSync(() => {
      this.spend('writes', 1);
      for (const s of this.rows<{ id: number }>('SELECT id FROM snap WHERE live = 0')) this.clearSnap(s.id);
      this.sql.exec('INSERT INTO snap(id, upto, parts, live) VALUES(?, ?, ?, 0)', snap, upto, parts);
    });
    return { snap };
  }
  private clearSnap(id: number): void {
    this.sql.exec('DELETE FROM part WHERE id >= ? AND id < ?', id * PART, (id + 1) * PART);
    this.sql.exec('DELETE FROM snap WHERE id = ?', id);
  }
  private foldPart(snap: number, i: number, box: Bytes): Out<'foldPart'> {
    const s = this.rows<{ parts: number; live: number }>('SELECT parts, live FROM snap WHERE id = ?', snap)[0];
    if (!s) throw new Refused('gone');
    if (i >= s.parts) throw new Refused('bad');
    if (s.live || this.rows('SELECT 1 FROM part WHERE id = ?', snap * PART + i).length) return {};
    this.newestKey(box);
    this.room(box.length, 2); this.spend('writes', 1);
    this.sql.exec('INSERT INTO part(id, box) VALUES(?, ?)', snap * PART + i, buf(box));
    return {};
  }
  private foldEnd(snap: number): Out<'foldEnd'> {
    this.ctx.storage.transactionSync(() => {
      const s = this.rows<{ upto: number; parts: number; live: number }>('SELECT upto, parts, live FROM snap WHERE id = ?', snap)[0];
      if (!s) throw new Refused('gone');
      if (s.live) return;                                               // the answer was lost
      if (this.rows<{ c: number }>('SELECT count(*) AS c FROM part WHERE id >= ? AND id < ?', snap * PART, (snap + 1) * PART)[0].c !== s.parts) throw new Refused('bad');
      const live = this.rows<{ id: number; upto: number }>('SELECT id, upto FROM snap WHERE live = 1')[0];
      if (live && s.upto <= live.upto) throw new Refused('behind');
      if (live) this.clearSnap(live.id);
      this.sql.exec('UPDATE snap SET live = 1 WHERE id = ?', snap);
      this.sql.exec('DELETE FROM log WHERE seq <= ?', s.upto);
    });
    return {};
  }

  // --- Reminders for browsers, and files that were never finished -----------------------------------------------------------------------------------------

  /** Phones that could not be told yet: when each is told again, and until when it is tried. */
  private nudges(): Record<string, { soon: boolean; until: number; next: number }> { return this.ctx.storage.kv.get<Record<string, { soon: boolean; until: number; next: number }>>('nudge') ?? {}; }
  /** Tells a phone that something lies here for it. A new place that its maker calls gone is asked again each minute for ten minutes, as with a browser: on 31 December one was not known for longer than half a minute, and the phone was never woken. `again`: this is such a time. */
  private async nudge(dev: number, soon: boolean, again = false): Promise<void> {
    const where = () => (this.made ? this.rows<{ push: string | null }>('SELECT push FROM device WHERE dev = ?', dev)[0]?.push : undefined), url = where(), now = Date.now(); let how: Sent = url ? await wakePhone(this.env, url, soon, now) : 'no';
    for (const seconds of again ? [] : NOT_YET) { if (how !== 'gone' && how !== 'later') break; await new Promise((go) => { setTimeout(go, seconds * 1000); }); if (where() !== url) return; how = await wakePhone(this.env, url!, soon, Date.now()); }
    if (!this.made) return; if (url) log({ event: how, route: 'leave', code: 0, ms: Date.now() - now, version: 1 });
    const all = this.nudges(), had = all[dev], until = had?.until ?? now + NEW * 1000;
    if ((how === 'gone' || how === 'later') && Date.now() < until) { all[dev] = { soon: soon || !!had?.soon, until, next: Date.now() + RETRY * 1000 }; this.ctx.storage.kv.put('nudge', all); await this.wake(); return; }
    if (how === 'gone') this.sql.exec('UPDATE device SET push = NULL WHERE dev = ? AND push = ?', dev, url!);
    if (had) { delete all[dev]; this.ctx.storage.kv.put('nudge', all); }
  }
  private silence(dev: number): void { this.sql.exec('DELETE FROM remind WHERE id >= ? AND id < ?', dev * REMIND, (dev + 1) * REMIND); }
  /** `again`: what could not be sent is tried then, and what has its hour before that still goes at its hour. `sweep`: the files wait until then. */
  private async wake(again = 0, sweep = 0): Promise<void> {
    const ring = this.rows<{ at: number | null }>('SELECT min(at) AS at FROM remind WHERE at > ?', again ? Date.now() / 1000 : 0)[0].at, half = this.files.due(), unused = this.ctx.storage.kv.get<number>('unused'), told = Object.values(this.nudges()).map((n) => n.next), set = await this.ctx.storage.getAlarm();
    const all = [...(ring === null ? [] : [ring * 1000]), ...(again ? [again] : []), ...(half === null ? [] : [Math.max(half, sweep)]), ...(unused === undefined ? [] : [unused]), ...told], next = all.length ? Math.min(...all) : null;
    if (next === null) { if (set !== null) await this.ctx.storage.deleteAlarm(); } else if (set !== next) await this.ctx.storage.setAlarm(next);
  }
  override async alarm(): Promise<void> {
    if (!this.made) return;
    const now = Date.now();
    let again = 0;
    // Side by side: one place that does not answer holds up nobody else's hour.
    await Promise.all(this.rows<{ id: number; at: number; body: ArrayBuffer }>('SELECT id, at, body FROM remind WHERE at <= ? ORDER BY at LIMIT 40', now / 1000).map(async (r) => {
      const dev = Math.floor(r.id / REMIND), url = this.rows<{ push: string | null }>('SELECT push FROM device WHERE dev = ?', dev)[0]?.push, late = now / 1000 - r.at;
      // A reminder an hour late is no longer a reminder.
      let how = !url || late > 3600 ? 'no' : await sendPush(this.env, url, r.body, now);
      // Google's service turns some places away in their first seconds, as if they were gone. So it is asked again before that is believed, at once and then each minute, and only for what still waits: a dose may be marked meanwhile.
      for (const seconds of late < 60 ? NOT_YET : []) {
        if (how !== 'gone') break; await new Promise((go) => { setTimeout(go, seconds * 1000); });
        const still = this.rows<{ body: ArrayBuffer }>('SELECT body FROM remind WHERE id = ? AND at = ?', r.id, r.at)[0]; how = still ? await sendPush(this.env, url!, still.body, Date.now()) : 'no';
      }
      log({ event: how, route: 'reminder', code: 0, ms: Date.now() - now, version: 1 });
      if (how === 'later' || (how === 'gone' && late < NEW)) { again = Date.now() + RETRY * 1000; return; }
      if (how === 'gone') this.sql.exec('UPDATE device SET push = NULL WHERE dev = ? AND push = ?', dev, url!);
      this.sql.exec('DELETE FROM remind WHERE id = ? AND at = ?', r.id, r.at);      // unless it was replaced while we were sending
    }));
    if (await this.neverUsed(now)) return;
    await Promise.all(Object.entries(this.nudges()).filter(([, n]) => n.next <= now).map(([dev, n]) => this.nudge(Number(dev), n.soon, true)));
    const sweep = await this.files.sweep(now) ? 0 : now + 3_600_000;
    if (this.made) await this.wake(again, sweep);
  }

  /** Somebody came without an invite, never wrote anything and has not been back for as long: this vault goes. With one box in it, or one device that still signs in, it stays, and once anything stands here nobody asks again. */
  private async neverUsed(now: number): Promise<boolean> {
    const { kv } = this.ctx.storage, at = kv.get<number>('unused'); if (at === undefined || at > now) return false;
    if (this.head() > 0 || this.rows('SELECT 1 FROM file LIMIT 1').length || this.rows('SELECT 1 FROM half LIMIT 1').length) { kv.delete('unused'); return false; }
    const last = this.rows<{ s: number | null }>('SELECT max(since) AS s FROM session')[0].s ?? 0; if (last + TIMES.unused > now) { kv.put('unused', last + TIMES.unused); return false; }
    await this.erase(); return true;
  }

  // --- An open screen -------------------------------------------------------------------------------------------------

  /** Everything is correct without this. It makes a second open screen follow the first. Nothing is read from it but the token. */
  private live(req: Request): Response {
    if (req.headers.get('upgrade') !== 'websocket') throw new Status(426);
    if (!this.made) throw new Status(401);
    if (this.lines().length >= LINES) throw new Status(429, 60);
    // Anyone who knows the vault's id can open a line and say nothing. The one that has been silent longest makes room, so that a device always gets in.
    const silent = this.ctx.getWebSockets().map((ws) => [ws, ws.deserializeAttachment() as Line] as const).flatMap(([ws, l]) => ('waiting' in l ? [[ws, l.waiting] as const] : [])).sort(([, a], [, b]) => a - b);
    for (const [ws] of silent.slice(0, Math.max(0, silent.length - LINES + 1))) this.shut(ws, 'no token');
    const pair = new WebSocketPair(), ws = pair[1];
    this.ctx.acceptWebSocket(ws);
    ws.serializeAttachment({ waiting: ++this.came } satisfies Line);
    this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('p', 'p'));   // answered without waking this object
    setTimeout(() => { if ('waiting' in (ws.deserializeAttachment() as Line)) this.shut(ws, 'no token'); }, 5000);
    return new Response(null, { status: 101, webSocket: pair[0], headers: { 'sec-websocket-protocol': LIVE } });
  }
  private shut(ws: WebSocket, why: string): void { ws.serializeAttachment({ waiting: 0 } satisfies Line); ws.close(4001, why); }
  private lines(): [WebSocket, string][] {
    return this.ctx.getWebSockets().flatMap((ws) => { const l = ws.deserializeAttachment() as Line; return 'member' in l ? [[ws, l.member]] : []; });
  }
  override webSocketMessage(ws: WebSocket, data: string | ArrayBuffer): void {
    try {
      const s = 'waiting' in (ws.deserializeAttachment() as Line) && typeof data === 'string' ? sessionOf(idKey(this.env), data) : null;
      if (!s) throw new Status(401);
      ws.serializeAttachment({ member: this.who(buf(s.keep)).member.id } satisfies Line);
      // What changed while no line was open is not told again, so the first word on each line says where both stand.
      ws.send(encode({ head: this.head(), ring: this.ring(0)!.n }));
    } catch { ws.close(4001, 'signed out'); }
  }
  override webSocketClose(ws: WebSocket): void { ws.close(); }

  // --- Leaving -------------------------------------------------------------------------------------------------------

  /** Everything, at once. Cloudflare keeps a recovery copy of an object for 30 days, and the app says so. */
  private async erase(): Promise<Out<'erase'>> {
    this.files.reach();      // before the door forgets anything: a refusal leaves everything as it was
    const names = this.papers().map((p) => p.name), ring = unb64(this.ring(0)!.ring), person = this.rows('SELECT 1 FROM month').length > 0;
    // Closed first: what else is on its way finds no vault, and leaves nothing behind at the door or in the bucket.
    this.made = false;
    try { await doorOf(this.env).forget(names, ring); await this.files.forget(); } catch (e) { this.made = true; throw e; }
    for (const ws of this.ctx.getWebSockets()) ws.close(4001, 'signed out');
    await this.ctx.storage.deleteAll();
    // One more who left, once it is done. If this fails, a number is wrong and nobody's forgetting is held up.
    if (person) await doorOf(this.env).left().catch((e: unknown) => { log({ event: 'error', route: 'counted', code: where(e), ms: 0, version: 1 }); });
    return {};
  }
}

/** The wrapped keys are in the changes themselves. The kept state needs only who is in, the head, the epoch, since when and who waits for a key on paper, and of those who left the id, which
 *  nobody gets again. So it stays small, however often a ring has changed. */
export const slim = (r: Ring): Ring => ({
  ...r, heads: [], wraps: {}, prevKeys: {}, told: [], since: new Map([...r.since].filter(([id]) => r.members.has(id))), past: new Map([...r.past.keys()].map((id) => [id, []])), joined: new Map([...r.joined].filter(([id]) => r.members.has(id))),
});
