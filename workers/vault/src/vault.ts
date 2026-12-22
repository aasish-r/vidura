// One person's vault: numbered boxes that only their devices can open. This object orders them, counts them and hands them
// back. It never holds a key, and it never learns how many records there are or which one changed.
import { DurableObject } from 'cloudflare:workers';
import { type Member, type Ring, RingError, type Signed, b64, epochOf, equal, nextRing, packRing, sessionOf, signInOk, unpackRing } from '@vidura/crypto/server';
import { encode } from '@vidura/sync/cbor';
import { BY_DEVICE, type Call, type In, LIMITS, LIVE, OPEN, type Out, type Ringed, TIMES, type TicketKind, isCall } from '@vidura/sync/protocol';
import { log, makeTicket, monthOf, stepOf, stepsFrom, today, where } from '@vidura/server';
import { Refused, Status, answer, read, told } from './answer.ts';
import { boxSum, takeFold, takePush } from '@vidura/sync/server';
import { type Env, doorOf, hosts, idKey } from './env.ts';
import { Files } from './files.ts';
import { PART, REMIND, RING, STEPS } from './tables.ts';
import { goodEndpoint, sendPush } from './webpush.ts';

type Bytes = Uint8Array;
type Signedin = Exclude<Call, 'begin' | 'challenge' | 'session' | 'find' | 'linkPut' | 'linkGet' | 'pushKey'>;
/** Who is asking. `dev` is the number of the ring change that let them in: devices write their boxes under it. */
interface Who { member: Member; dev: number; since: number }
/** An open socket: whose it is, once it has shown its token. */
type Line = { member: string } | { waiting: true };

const buf = (b: Bytes): ArrayBuffer => (b.byteLength === b.buffer.byteLength ? b.buffer : b.slice().buffer) as ArrayBuffer;
const which = (r: Ringed): 0 | 1 => (r === 'vault' ? 0 : 1);

export class Vault extends DurableObject<Env> {
  sql = this.ctx.storage.sql;
  private files = new Files(this.env, () => this.sql, this.ctx.id.toString());
  /** False until someone with an invite has made this vault, and again after it is forgotten. Nothing is written before. */
  private made = false;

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

  /** The invite is spent and the changes are checked. A second call with the same ring is a lost answer, and changes nothing. */
  begin(vault: { changes: Signed[]; ring: Bytes }, sealed: { changes: Signed[]; ring: Bytes | null }): boolean {
    if (this.made) return false;
    this.upgrade(0);
    this.ctx.storage.transactionSync(() => {
      [vault, sealed].forEach((r, w) => {
        r.changes.forEach((c, n) => { this.sql.exec('INSERT INTO ring VALUES(?, ?, ?)', w * RING + n, buf(c.body), buf(c.sig)); });
        if (r.ring) this.sql.exec('INSERT INTO holders VALUES(?, ?)', w, buf(r.ring));
      });
    });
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
      if (!this.ring(0)?.members.has(member)) return 'unknown';       // taken out while the signature was being checked
      if (this.rows('SELECT 1 FROM session WHERE used = ?', buf(used)).length) return 'proof';
      // One holder may have a few sessions, for two tabs. Never drop one whose challenge could still be tried again.
      this.sql.exec(`DELETE FROM session WHERE since < ? OR (since < ? AND member = ? AND keep NOT IN
        (SELECT keep FROM session WHERE member = ? ORDER BY since DESC LIMIT 2))`, now - TIMES.session, now - TIMES.challenge, member, member);
      this.sql.exec('INSERT INTO session VALUES(?, ?, ?, ?)', buf(keep), buf(used), member, now);
      this.counted();
      return 'ok';
    });
  }

  private who(keep: ArrayBuffer): Who {
    const s = this.made ? this.rows<{ member: string; since: number }>('SELECT member, since FROM session WHERE keep = ?', keep)[0] : undefined;
    const ring = s && s.since + TIMES.session > Date.now() ? this.ring(0) : null, member = ring?.members.get(s!.member);
    if (!s || !ring || !member) throw new Status(401);
    return { member, dev: ring.joined.get(member.id)!, since: s.since };
  }

  // --- Answering ----------------------------------------------------------------------------------------------------

  override async fetch(req: Request): Promise<Response> {
    const name = new URL(req.url).pathname.slice('/v1/'.length);
    try {
      if (name === 'live') return this.live(req);
      if (!isCall(name) || OPEN.has(name)) throw new Status(404);
      const token = /^Bearer (\S+)$/.exec(req.headers.get('authorization') ?? '')?.[1], s = token ? sessionOf(idKey(this.env), token) : null;
      if (!s) throw new Status(401);
      const keep = buf(s.keep), asks = this.who(keep);
      if (BY_DEVICE.has(name) && asks.member.kind !== 'device') throw new Refused('bad');
      const m = await read(req, name);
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
    ringAdd: (m, who) => this.ringAdd(m.which, m.change, who),
    linkOpen: async ({ name }) => { this.notAlone(); this.spend('links', 1, 20); await doorOf(this.env).open(name); return {}; },
    paperPut: async ({ name, note }, who) => {
      const last = this.paper(), mine = !!last && equal(last, name);
      // Replacing one leaves the old paper key unable to find this vault, so it needs a recent sign-in like any removal.
      if (last && !mine) { this.fresh(who); await doorOf(this.env).drop(last); }
      if (!await doorOf(this.env).keep(name, note, mine)) throw new Refused('taken');
      if (!mine) this.sql.exec('INSERT OR REPLACE INTO paper VALUES(1, ?)', buf(name));
      return {};
    },
    filePut: async (m) => {
      const file = buf(m.file), parts = this.files.parts(file);
      if (m.parts < 1 || m.parts > LIMITS.fileParts || m.i >= m.parts || (parts !== undefined && parts !== m.parts)) throw new Refused('bad');
      if (this.files.has(file, m.i)) return {};
      this.newestKey(m.box);
      this.room(m.box.length);
      await this.files.put(file, m.i, m.parts, buf(m.box));
      return {};
    },
    fileGet: async (m) => {
      const p = await this.files.get(buf(m.file), m.i);
      if (!p) throw new Refused('unknown');
      return { parts: p.parts, box: new Uint8Array(p.box) };
    },
    fileDrop: async ({ files }) => { for (const f of files) await this.files.drop(buf(f)); return {}; },
    tickets: async ({ kind }) => {
      const most = Number({ read: this.env.LIMIT_READ, words: this.env.LIMIT_WORDS, paper: this.env.LIMIT_PAPER }[kind]);
      const got = this.spend(kind, { read: 50, words: 5, paper: 20 }[kind], most), day = today(Date.now());
      this.counted(got, kind, this.rows<Record<string, number>>('SELECT read, words, paper FROM allow')[0][kind] >= most ? kind : undefined);
      return { day, tickets: await Promise.all(Array.from({ length: got }, () => makeTicket(this.env.TICKET_KEY, day, kind))) };
    },
    endpoint: async ({ url }, who) => {
      if (url !== null && !goodEndpoint(url)) throw new Refused('bad');
      this.sql.exec('INSERT INTO device VALUES(?, 0, NULL, 0, 0, ?) ON CONFLICT(dev) DO UPDATE SET push = excluded.push', who.dev, url);
      if (url === null) { this.silence(who.dev); await this.wake(); }
      return {};
    },
    remind: async (m, who) => {
      if (m.set.some((r) => r.at % TIMES.reminderStep !== 0)) throw new Refused('bad');
      if (!this.rows('SELECT 1 FROM device WHERE dev = ? AND push IS NOT NULL', who.dev).length) throw new Refused('unknown');
      const from = who.dev * REMIND;
      this.ctx.storage.transactionSync(() => {
        for (const id of m.drop) this.sql.exec('DELETE FROM remind WHERE id = ?', from + id);
        for (const r of m.set) this.sql.exec('INSERT OR REPLACE INTO remind VALUES(?, ?, ?)', from + r.id, r.at, buf(r.body));
        if (this.rows<{ c: number }>('SELECT count(*) AS c FROM remind WHERE id >= ? AND id < ?', from, from + REMIND)[0].c > LIMITS.reminders) throw new Refused('full');
      });
      await this.wake();
      return {};
    },
    silence: async ({ dev }) => { this.silence(dev); await this.wake(); return {}; },
    erase: (_, who) => this.erase(who),
  };

  // --- Rules that several calls share --------------------------------------------------------------------------------

  /** What cannot be undone needs a sign-in from the last few minutes, so a stolen token alone cannot do it. */
  private fresh(who: Who): void { if (Date.now() - who.since > TIMES.fresh) throw new Refused('proof'); }
  /** A locked box says in the open which key locked it. Work locked with a key someone removed still holds is refused. */
  private newestKey(box: Bytes): void {
    let epoch: number;
    try { epoch = epochOf(box); } catch { throw new Refused('bad'); }
    const now = this.ring(0)!.epoch;
    if (epoch !== now) throw epoch < now ? new Refused('old-key', { epoch: now }) : new Refused('bad');
  }
  private paper(): Bytes | null { const r = this.rows<{ name: ArrayBuffer }>('SELECT name FROM paper')[0]; return r ? new Uint8Array(r.name) : null; }
  /** Until a passkey or a paper key can open the vault too, one lost device loses everything. So it stays alone and small. */
  private notAlone(): void { if (![...this.ring(0)!.members.values()].some((m) => m.kind === 'passkey' || m.kind === 'paper')) throw new Refused('lone'); }
  /** `spare`: a snapshot is written beside what it replaces, so folding must still work in a vault that is full. */
  private room(more: number, spare = 1): void {
    const limit = this.ring(0)!.members.size === 1 ? LIMITS.lone : LIMITS.vault;
    if (this.sql.databaseSize + this.files.away() + more > limit * spare) throw new Refused('full');
  }
  /** Takes up to `n` from today's allowance and says how many it got. One row for every person, whatever they do. */
  private spend(what: TicketKind | 'holders' | 'links', n: number, most: number): number {
    const day = today(Date.now()), row = this.rows<Record<string, number>>('SELECT * FROM allow')[0];
    const a = row?.day === day ? row : { day, read: 0, words: 0, paper: 0, holders: 0, links: 0 };
    const got = Math.min(n, most - a[what]);
    if (got <= 0) throw new Refused('full');
    a[what] += got;
    this.sql.exec('INSERT OR REPLACE INTO allow VALUES(1, ?, ?, ?, ?, ?, ?)', a.day, a.read, a.words, a.paper, a.holders, a.links);
    return got;
  }

  // --- The ring ------------------------------------------------------------------------------------------------------

  private ring(w: 0 | 1): Ring | null {
    const r = this.made ? this.rows<{ state: ArrayBuffer }>('SELECT state FROM holders WHERE which = ?', w)[0] : undefined;
    return r ? unpackRing(new Uint8Array(r.state)) : null;
  }
  private async ringAdd(name: Ringed, change: Signed, who: Who): Promise<Out<'ringAdd'>> {
    const w = which(name), kept = this.ring(w);
    // The same change again: its answer was lost.
    const last = this.rows<{ sig: ArrayBuffer }>('SELECT sig FROM ring WHERE id = ?', w * RING + (kept?.n ?? 0))[0];
    if (last && equal(new Uint8Array(last.sig), change.sig)) return {};
    if (kept && numberOf(change) !== kept.n + 1) throw new Refused('behind');
    let step: Awaited<ReturnType<typeof nextRing>>;
    try { step = await nextRing(kept, change); } catch (e) { if (e instanceof RingError) throw new Refused('bad'); throw e; }
    if (w === 0 && step.by !== who.member.id) throw new Refused('bad');      // a session speaks for one holder
    if (step.out.length) this.fresh(who);
    this.ctx.storage.transactionSync(() => {
      // The check waited for the runtime, so look again: another device may have changed the ring meanwhile.
      if ((this.ring(w)?.n ?? -1) !== step.ring.n - 1) throw new Refused('behind');
      if (w === 0 && step.in.some((m) => m.kind === 'device')) this.notAlone();
      if (w === 0 && step.in.length) this.spend('holders', step.in.length, LIMITS.newHoldersADay);
      this.sql.exec('INSERT INTO ring VALUES(?, ?, ?)', w * RING + step.ring.n, buf(change.body), buf(change.sig));
      this.sql.exec('INSERT OR REPLACE INTO holders VALUES(?, ?)', w, buf(packRing(slim(step.ring))));
      // A holder taken out of the vault's ring is signed out in the same step.
      if (w === 0) for (const id of step.out) {
        this.sql.exec('DELETE FROM session WHERE member = ?', id);
        this.silence(kept!.joined.get(id)!);
        this.sql.exec('UPDATE device SET push = NULL WHERE dev = ? AND push IS NOT NULL', kept!.joined.get(id)!);
      }
    });
    if (w === 0) for (const [ws, member] of this.lines()) if (step.out.includes(member)) ws.close(4001, 'signed out');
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
      for (const i of fresh) this.sql.exec('INSERT INTO log VALUES(?, ?, ?, ?)', ++seq, who.dev, i.n, buf(i.box));
      this.sql.exec('INSERT INTO device VALUES(?, ?, ?, ?, ?, NULL) ON CONFLICT(dev) DO UPDATE SET last_n = excluded.last_n, last_sum = excluded.last_sum, day = excluded.day, boxes = excluded.boxes',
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
      for (const s of this.rows<{ id: number }>('SELECT id FROM snap WHERE live = 0')) this.clearSnap(s.id);
      this.sql.exec('INSERT INTO snap VALUES(?, ?, ?, 0)', snap, upto, parts);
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
    if (s.live) return {};
    this.newestKey(box);
    this.room(box.length, 2);
    this.sql.exec('INSERT OR IGNORE INTO part VALUES(?, ?)', snap * PART + i, buf(box));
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

  // --- Reminders for browsers -----------------------------------------------------------------------------------------

  private silence(dev: number): void { this.sql.exec('DELETE FROM remind WHERE id >= ? AND id < ?', dev * REMIND, (dev + 1) * REMIND); }
  private async wake(notBefore = 0): Promise<void> {
    const at = this.rows<{ at: number | null }>('SELECT min(at) AS at FROM remind')[0].at, set = await this.ctx.storage.getAlarm();
    const next = at === null ? null : Math.max(at * 1000, notBefore);
    if (next === null) { if (set !== null) await this.ctx.storage.deleteAlarm(); } else if (set !== next) await this.ctx.storage.setAlarm(next);
  }
  override async alarm(): Promise<void> {
    if (!this.made) return;
    const now = Date.now();
    let again = 0;
    for (const r of this.rows<{ id: number; at: number; body: ArrayBuffer }>('SELECT id, at, body FROM remind WHERE at <= ? ORDER BY at LIMIT 40', now / 1000)) {
      const dev = Math.floor(r.id / REMIND), url = this.rows<{ push: string | null }>('SELECT push FROM device WHERE dev = ?', dev)[0]?.push;
      // A reminder an hour late is no longer a reminder.
      const how = !url || now / 1000 - r.at > 3600 ? 'no' : await sendPush(this.env, url, r.body, now);
      log({ event: how, route: 'reminder', code: 0, ms: Date.now() - now, version: 1 });
      if (how === 'later') { again = now + TIMES.reminderStep * 1000; continue; }
      if (how === 'gone') this.sql.exec('UPDATE device SET push = NULL WHERE dev = ? AND push = ?', dev, url!);
      this.sql.exec('DELETE FROM remind WHERE id = ? AND at = ?', r.id, r.at);      // unless it was replaced while we were sending
    }
    await this.wake(again);
  }

  // --- An open screen -------------------------------------------------------------------------------------------------

  /** Everything is correct without this. It makes a second open screen follow the first. Nothing is read from it but the token. */
  private live(req: Request): Response {
    if (req.headers.get('upgrade') !== 'websocket') throw new Status(426);
    if (!this.made) throw new Status(401);
    if (this.ctx.getWebSockets().length >= 20) throw new Status(429, 60);
    const pair = new WebSocketPair(), ws = pair[1];
    this.ctx.acceptWebSocket(ws);
    ws.serializeAttachment({ waiting: true } satisfies Line);
    this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('p', 'p'));   // answered without waking this object
    setTimeout(() => { if ('waiting' in (ws.deserializeAttachment() as Line)) ws.close(4001, 'no token'); }, 5000);
    return new Response(null, { status: 101, webSocket: pair[0], headers: { 'sec-websocket-protocol': LIVE } });
  }
  private lines(): [WebSocket, string][] {
    return this.ctx.getWebSockets().flatMap((ws) => { const l = ws.deserializeAttachment() as Line; return 'member' in l ? [[ws, l.member]] : []; });
  }
  override webSocketMessage(ws: WebSocket, data: string | ArrayBuffer): void {
    try {
      const s = 'waiting' in (ws.deserializeAttachment() as Line) && typeof data === 'string' ? sessionOf(idKey(this.env), data) : null;
      if (!s) throw new Status(401);
      ws.serializeAttachment({ member: this.who(buf(s.keep)).member.id } satisfies Line);
      ws.send(encode({ head: this.head() }));
    } catch { ws.close(4001, 'signed out'); }
  }
  override webSocketClose(ws: WebSocket): void { ws.close(); }

  // --- Leaving -------------------------------------------------------------------------------------------------------

  /** Everything, at once. Cloudflare keeps a recovery copy of an object for 30 days, and the app says so. */
  private async erase(who: Who): Promise<Out<'erase'>> {
    this.fresh(who);
    const paper = this.paper();
    if (paper) await doorOf(this.env).drop(paper);
    if (this.rows('SELECT 1 FROM month').length) await doorOf(this.env).left();
    await this.files.drop();
    for (const ws of this.ctx.getWebSockets()) ws.close(4001, 'signed out');
    this.made = false;
    await this.ctx.storage.deleteAll();
    return {};
  }
}

/** Which change it says it is, read before anything is checked. */
function numberOf(change: Signed): unknown {
  try { return (JSON.parse(new TextDecoder().decode(change.body)) as { n?: unknown }).n; } catch { throw new Refused('bad'); }
}
/** The wrapped keys are in the changes themselves. The kept state needs only who is in, the head and the epoch. */
export const slim = (r: Ring): Ring => ({ ...r, heads: [], wraps: {}, prevKeys: {} });
