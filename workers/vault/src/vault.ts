// One person's vault: numbered boxes that only their devices can open. This object orders them, counts them and hands them
// back. It never holds a key, and it never learns how many records there are or which one changed.
import { DurableObject } from 'cloudflare:workers';
import { type Kind, b64u, encode, log, makeTicket, same, today, where } from '@vidura/server';
import { type State, unb64 } from '@vidura/crypto';
import { No, type Refusal, answer, body, message, refusal } from './answer.ts';
import { type Env, hosts } from './env.ts';
import { type FileStore, fileStore } from './files.ts';
import { type Token, doorOf, signInMessage, tokenOf } from './ids.ts';
import * as M from './messages.ts';
import { type Alg, byDevice, byHolder, byPasskey, goodDeviceKey, goodPasskey, sha256 } from './proof.ts';
import { follow, pack, unpack } from './ring.ts';
import { type Found, type Name, find } from './routes.ts';
import type { Read } from './shape.ts';
import { REMIND, RING, SNAP, STEPS } from './tables.ts';
import { goodEndpoint, sendPush } from './webpush.ts';

type Bytes = Uint8Array<ArrayBuffer>;
type Reply = Response | Record<string, unknown>;
interface Who { vault: Bytes; sid: Bytes; dev: number; member: string }
export type Opened = { token: Token; dev: number };

const DAY = 86_400_000, HOUR = 3_600_000, MB = 1024 * 1024;
const buf = (b: Uint8Array): ArrayBuffer => (b.byteLength === b.buffer.byteLength ? b.buffer : b.slice().buffer) as ArrayBuffer;
const hexOf = (b: Uint8Array): string => [...b].map((x) => x.toString(16).padStart(2, '0')).join('');

export class Vault extends DurableObject<Env> {
  sql = this.ctx.storage.sql;
  private files: FileStore = fileStore(this.env, () => this.sql, this.ctx.id.toString());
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

  // --- Coming in -----------------------------------------------------------------------------------------------------

  /** Called once the invite is spent and the first ring change has been checked. Safe to repeat with the same change. */
  async create(id: Bytes, first: { body: Bytes; sig: Bytes; state: string; member: string; key: Bytes }): Promise<Opened | Refusal> {
    if (this.made) {
      const mine = this.rows<{ sig: ArrayBuffer }>('SELECT sig FROM ring WHERE id = 0')[0];
      if (!mine || !same(new Uint8Array(mine.sig), first.sig)) return refusal(new No('taken'));
    } else {
      this.upgrade(0);
      this.ctx.storage.transactionSync(() => {
        this.sql.exec('INSERT INTO ring VALUES(0, ?, ?)', buf(first.body), buf(first.sig));
        this.sql.exec('INSERT INTO holders VALUES(0, ?)', first.state);
        this.sql.exec('INSERT INTO device VALUES(1, ?, ?, 0, NULL, ?, 0, 0, NULL)', first.member, buf(first.key), today(Date.now()));
      });
    }
    return this.open(id, crypto.getRandomValues(new Uint8Array(16)), 1, first.member, 30 * DAY);
  }

  /** The Worker has checked that the vault and the challenge are ours and that the challenge is fresh. */
  async signIn(vault: Bytes, challenge: Bytes, by: M.SignIn['by']): Promise<Opened | Refusal> {
    try {
      if (!this.made) throw new No('no-vault');
      const msg = signInMessage(vault, challenge), sid = challenge.slice(0, 16);
      if ('dev' in by) {
        const d = this.rows<{ key: ArrayBuffer | null; member: string; gone: number }>('SELECT key, member, gone FROM device WHERE dev = ?', by.dev)[0];
        if (d?.gone) throw new No('removed');
        if (!d?.key || !await byDevice(new Uint8Array(d.key), msg, by.sig)) throw new No('signature');
        return await this.open(vault, sid, by.dev, d.member, 30 * DAY);
      }
      if ('passkey' in by) {
        const p = this.rows<{ member: string; key: ArrayBuffer; alg: number; host: string }>('SELECT member, key, alg, host FROM passkey WHERE cred = ?', buf(by.passkey.id))[0];
        const origins = [...hosts(this.env).map((h) => `https://${h}`), ...this.env.PASSKEY_ORIGINS.split(' ').filter(Boolean)];
        if (!p || !await byPasskey({ key: new Uint8Array(p.key), alg: p.alg as Alg, host: p.host }, by.passkey, b64u(challenge), origins)) throw new No('signature');
        return await this.open(vault, sid, 0, p.member, HOUR);
      }
      const known = this.rows('SELECT 1 FROM recovery WHERE member = ?', by.member).length ? this.ring(0)?.members.get(by.member) : undefined;
      if (!known || !await byHolder(unb64(known.sign) as Bytes, msg, by.sig)) throw new No('signature');
      return await this.open(vault, sid, 0, by.member, HOUR);
    } catch (e) { return this.told(e, '/v1/session'); }
  }

  private async open(vault: Bytes, id: Bytes, dev: number, member: string, lasts: number): Promise<Opened> {
    const secret = crypto.getRandomValues(new Uint8Array(32)), hash = await sha256(secret), now = Date.now();
    // Checked again here, because another request may have removed this holder while the signature was being checked.
    if (!this.ring(0)?.members.has(member)) throw new No('removed');
    this.sql.exec('DELETE FROM session WHERE until < ?', now);
    // The challenge names the session, and a name works once. This is what makes a challenge good for one use.
    if (!this.sql.exec('INSERT OR IGNORE INTO session VALUES(?, ?, ?, ?, ?)', buf(id), buf(hash), dev, member, now + lasts).rowsWritten) throw new No('signature');
    return { token: { vault, id, secret }, dev };
  }

  private async session(t: Token | undefined): Promise<Who> {
    const s = t && this.made ? this.rows<{ hash: ArrayBuffer | null; dev: number; member: string; until: number }>('SELECT hash, dev, member, until FROM session WHERE id = ?', buf(t.id))[0] : undefined;
    if (!t || !s?.hash || s.until <= Date.now() || !same(new Uint8Array(s.hash), await sha256(t.secret))) throw new No('signed-out');
    const day = today(Date.now());
    if (s.dev) this.sql.exec('UPDATE device SET seen_day = ?, boxes = 0 WHERE dev = ? AND seen_day <> ?', day, s.dev, day);
    return { vault: t.vault, sid: t.id, dev: s.dev, member: s.member };
  }

  /** For the Worker, when a mailbox is opened: is this a device that may link another one? */
  async mayLink(t: Token): Promise<Refusal | null> {
    try {
      const who = await this.session(t);
      if (!who.dev) throw new No('device');
      if (this.oneKey()) throw new No('one-key');
      this.spend('links', 1, 20);
      return null;
    } catch (e) { return this.told(e, '/v1/box'); }
  }

  // --- Answering ----------------------------------------------------------------------------------------------------

  override async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url), at = find(req.method, url.pathname);
    try {
      if (!at) throw new No('gone');
      const who = await this.session(tokenOf(req)?.token);
      const out = await this.handle[at.name as Name<'signed'>](who, req, at, url);
      return out instanceof Response ? out : answer(out as never);
    } catch (e) { return answer(this.told(e, at?.route ?? 'none')); }
  }

  /** What went wrong, fit to be sent. Anything we did not mean to throw is logged by class and place only. */
  private told(e: unknown, route: string): Refusal {
    if (e instanceof No) return refusal(e);
    log({ event: 'error', route, code: where(e), ms: 0, version: 0 });
    return refusal(new No('error'));
  }

  private handle: Record<Name<'signed'>, (who: Who, req: Request, at: Found, url: URL) => Reply | Promise<Reply>> = {
    'DELETE /v1/session': (who) => { this.sql.exec('UPDATE session SET hash = NULL WHERE id = ?', buf(who.sid)); this.hangUp(`s${hexOf(who.sid)}`); return { t: 'ok' }; },
    'GET /v1/devices': (who) => ({ t: 'ok', devices: this.rows<{ dev: number; member: string; day: number }>('SELECT dev, member, seen_day AS day FROM device WHERE gone = 0 ORDER BY dev').map((d) => ({ ...d, me: d.dev === who.dev })) }),
    'GET /v1/ring/:id': (_, __, at, url) => this.ringGet(at.id, Number(url.searchParams.get('after') ?? -1)),
    'POST /v1/ring/:id': async (who, req, at) => this.ringAdd(who, at.id, await this.read(req, M.ringChange)),
    'POST /v1/push': async (who, req) => this.push(who, await this.read(req, M.push, M.MAX.push)),
    'POST /v1/pull': async (_, req) => this.pull(await this.read(req, M.pull)),
    'GET /v1/socket': (who, req) => this.socket(who, req),
    'POST /v1/snap': async (who, req) => this.snapBegin(who, await this.read(req, M.snap)),
    'PUT /v1/snap/:id/:i': async (who, req, at) => { this.device(who); return this.snapPut(at.id, at.i, await body(req, M.MAX.part)); },
    'POST /v1/snap/:id/live': (who, _, at) => { this.device(who); return this.snapLive(at.id); },
    'GET /v1/snap/:id/:i': (_, __, at) => this.raw(this.rows<{ box: ArrayBuffer }>('SELECT part.box FROM part JOIN snap ON snap.id = ? WHERE part.id = ? AND snap.live = 1', at.id, at.id * SNAP + at.i)[0]?.box),
    'POST /v1/file': async (who, req) => this.fileBegin(who, await this.read(req, M.file)),
    'GET /v1/file/:id': async (_, __, at) => { const f = this.fileRow(at.id); return { t: 'ok', ...f, have: await this.files.have(at.id) }; },
    'DELETE /v1/file/:id': async (who, _, at) => { this.device(who); await this.files.drop(at.id); this.sql.exec('DELETE FROM file WHERE id = ?', at.id); return { t: 'ok' }; },
    'PUT /v1/file/:id/:i': async (who, req, at) => { this.device(who); return this.filePut(at.id, at.i, await body(req, M.MAX.part)); },
    'GET /v1/file/:id/:i': async (_, __, at) => this.raw(await this.files.get(at.id, at.i) ?? undefined),
    'POST /v1/remind': async (who, req) => this.remind(who, await this.read(req, M.remind, 1024 * 1024)),
    'POST /v1/endpoint': async (who, req) => this.endpoint(who, (await this.read(req, M.endpoint)).url),
    'POST /v1/tickets': async (who, req) => this.tickets(who, (await this.read(req, M.tickets)).kind),
    'POST /v1/forget': async (who, req) => { await this.read(req, M.forget); return this.forget(who); },
  };
  private async read<T>(req: Request, shape: Read<T>, max = M.MAX.small): Promise<T> { return shape(message(await body(req, max))); }
  private device(who: Who): number { if (!who.dev) throw new No('device'); return who.dev; }
  private raw(box: ArrayBuffer | undefined): Response {
    if (!box) throw new No('gone');
    return new Response(box, { headers: { 'content-type': 'application/octet-stream', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
  }

  // --- Space and today's allowance -----------------------------------------------------------------------------------

  /** Until a passkey or a recovery key exists, losing this one device loses everything. So such a vault stays small and alone. */
  private oneKey(): boolean { return !this.rows('SELECT 1 FROM passkey UNION ALL SELECT 1 FROM recovery LIMIT 1').length; }
  /** `spare`: a snapshot is written beside what it replaces, so folding must still work in a vault that is full. */
  private room(more: number, spare = 1): void {
    const limit = Number(this.oneKey() ? this.env.LIMIT_ONE_KEY_MB : this.env.LIMIT_VAULT_MB) * MB;
    if (this.sql.databaseSize + this.files.outside() + more > limit * spare) throw new No('full', { of: 'space' });
  }
  /** Takes up to `n` from today's allowance and says how many it got. */
  private spend(what: Kind | 'devices' | 'links', n: number, max: number): number {
    const day = today(Date.now());
    const row = this.rows<Record<string, number>>('SELECT * FROM allow')[0];
    const a = row?.day === day ? row : { day, read: 0, words: 0, paper: 0, devices: 0, links: 0 };
    const got = Math.min(n, max - a[what]);
    if (got <= 0) throw new No(what === 'devices' ? 'devices' : 'limit', { of: what });
    a[what] += got;
    this.sql.exec('INSERT OR REPLACE INTO allow VALUES(1, ?, ?, ?, ?, ?, ?)', a.day, a.read, a.words, a.paper, a.devices, a.links);
    return got;
  }
  private async tickets(who: Who, kind: Kind): Promise<Reply> {
    this.device(who);
    const max = { read: this.env.LIMIT_READ, words: this.env.LIMIT_WORDS, paper: this.env.LIMIT_PAPER }[kind];
    const got = this.spend(kind, { read: 50, words: 5, paper: 20 }[kind], Number(max)), day = today(Date.now());
    return { t: 'ok', day, tickets: await Promise.all(Array.from({ length: got }, () => makeTicket(this.env.TICKET_KEY, day, kind))) };
  }

  // --- The ring ------------------------------------------------------------------------------------------------------

  private ring(which: number): State | null {
    const r = this.made ? this.rows<{ state: string }>('SELECT state FROM holders WHERE which = ?', which)[0] : undefined;
    return r ? unpack(r.state) : null;
  }
  private epoch(): number { return this.ring(0)!.epoch; }
  private ringGet(which: number, after: number): Reply {
    if (which > 1 || !Number.isInteger(after) || after < -1) throw new No('bad');
    const changes = this.rows<{ body: ArrayBuffer; sig: ArrayBuffer }>('SELECT body, sig FROM ring WHERE id > ? AND id < ? ORDER BY id', which * RING + after, (which + 1) * RING);
    return { t: 'ok', epoch: this.ring(which)?.epoch ?? 0, changes: changes.map((c) => ({ body: new Uint8Array(c.body), sig: new Uint8Array(c.sig) })) };
  }

  /** Ring 0 is the vault's own, ring 1 the sealed one. A change that adds a holder to ring 0 also says how that holder signs in. */
  private async ringAdd(who: Who, which: number, m: M.RingChange): Promise<Reply> {
    if (which > 1) throw new No('bad');
    const { state, op } = await follow(this.ring(which), m);
    // Invites into a ring and leaving one belong to things shared between people, which this release does not have.
    if (op.kind === 'claim' || op.kind === 'leave' || (op.kind === 'add' && op.add.invite)) throw new No('ring');
    if (which === 1) this.device(who);
    else if (op.kind === 'genesis' || op.by !== who.member) throw new No('ring');
    const adds = which === 0 && op.kind === 'add' ? op.add.id : undefined;
    if (!adds !== !m.signIn) throw new No('bad');
    if (adds && m.signIn) await this.checkSignIn(m.signIn);

    const recovery = m.signIn && 'recovery' in m.signIn ? m.signIn.recovery : undefined;
    if (recovery && !await doorOf(this.env).keepName(recovery, who.vault)) throw new No('taken');
    const removed = which === 0 && op.kind === 'remove' ? op.ids : [];
    const { dev, names } = this.ctx.storage.transactionSync(() => {
      // Everything above waited for something, so look again: another device may have changed the ring meanwhile.
      const now = this.ring(which);
      if ((now?.n ?? -1) !== state.n - 1) throw new No('conflict', { n: now?.n ?? -1 });
      this.sql.exec('INSERT INTO ring VALUES(?, ?, ?)', which * RING + state.n, buf(m.body), buf(m.sig));
      this.sql.exec('INSERT OR REPLACE INTO holders VALUES(?, ?)', which, pack(state));
      return { dev: adds && m.signIn ? this.admit(adds, m.signIn) : undefined, names: this.dismiss(removed) };
    });
    if (names.length) await doorOf(this.env).dropNames(names);
    return { t: 'ok', n: state.n, epoch: state.epoch, ...(dev ? { dev } : {}) };
  }
  private async checkSignIn(s: NonNullable<M.RingChange['signIn']>): Promise<void> {
    if ('device' in s) {
      if (this.oneKey()) throw new No('one-key');
      if (!await goodDeviceKey(s.device)) throw new No('bad');
      if (this.rows('SELECT 1 FROM device WHERE gone = 0').length >= Number(this.env.LIMIT_DEVICES)) throw new No('devices', { of: 'all' });
    }
    if ('passkey' in s && (!hosts(this.env).includes(s.passkey.host) || !await goodPasskey(s.passkey.key, s.passkey.alg) || this.rows('SELECT 1 FROM passkey WHERE cred = ?', buf(s.passkey.id)).length)) throw new No('bad');
  }
  private admit(member: string, s: NonNullable<M.RingChange['signIn']>): number | undefined {
    if ('passkey' in s) { this.sql.exec('INSERT INTO passkey(member, cred, key, alg, host) VALUES(?, ?, ?, ?, ?)', member, buf(s.passkey.id), buf(s.passkey.key), s.passkey.alg, s.passkey.host); return; }
    if ('recovery' in s) { this.sql.exec('INSERT INTO recovery VALUES(?, ?)', buf(s.recovery), member); return; }
    this.spend('devices', 1, Number(this.env.LIMIT_DEVICES_A_DAY));
    // Numbers are never used twice, so a removed device's boxes can never be mistaken for a new one's.
    const dev = this.rows<{ dev: number }>('SELECT max(dev) + 1 AS dev FROM device')[0].dev;
    this.sql.exec('INSERT INTO device VALUES(?, ?, ?, 0, NULL, ?, 0, 0, NULL)', dev, member, buf(s.device), today(Date.now()));
    return dev;
  }
  /** A holder taken out of the ring is signed out in the same step. */
  private dismiss(members: string[]): Bytes[] {
    const names: Bytes[] = [];
    for (const m of members) {
      for (const d of this.rows<{ dev: number }>('SELECT dev FROM device WHERE member = ? AND gone = 0', m)) {
        this.sql.exec('UPDATE device SET gone = 1, key = NULL, push = NULL WHERE dev = ?', d.dev);
        this.sql.exec('DELETE FROM remind WHERE id BETWEEN ? AND ?', d.dev * REMIND, d.dev * REMIND + REMIND - 1);
      }
      for (const r of this.rows<{ name: ArrayBuffer }>('SELECT name FROM recovery WHERE member = ?', m)) names.push(new Uint8Array(r.name));
      this.sql.exec('DELETE FROM recovery WHERE member = ?', m);
      this.sql.exec('DELETE FROM passkey WHERE member = ?', m);
      this.sql.exec('DELETE FROM session WHERE member = ?', m);
      this.hangUp(`m${m}`);
    }
    return names;
  }

  // --- Boxes ---------------------------------------------------------------------------------------------------------

  private head(): number {
    return this.rows<{ s: number | null }>('SELECT max(seq) AS s FROM log')[0].s ?? this.rows<{ upto: number }>('SELECT upto FROM snap WHERE live = 1')[0]?.upto ?? 0;
  }
  private async push(who: Who, m: M.Push): Promise<Reply> {
    const dev = this.device(who), sums = await Promise.all(m.items.map((i) => sha256(i.box)));
    const head = this.ctx.storage.transactionSync(() => {
      const d = this.rows<{ last_n: number; last_sum: ArrayBuffer | null; boxes: number; gone: number }>('SELECT last_n, last_sum, boxes, gone FROM device WHERE dev = ?', dev)[0];
      if (!d || d.gone) throw new No('removed');
      const epoch = this.epoch();
      if (m.epoch !== epoch) throw new No('old-key', { epoch, lastN: d.last_n });
      let seq = this.head();
      if (!m.items.length) return seq;
      if (m.items.some((i, k) => k > 0 && i.n !== m.items[k - 1].n + 1)) throw new No('bad');
      // An honest device sends again everything not yet acknowledged, so its list reaches at least the last number we took,
      // and the box with that number is the same box. Anything else is a second device using a copied identity.
      const again = m.items.findIndex((i) => i.n === d.last_n);
      if (m.items.at(-1)!.n < d.last_n || (again >= 0 && !same(sums[again], new Uint8Array(d.last_sum!)))) throw new No('copy', { lastN: d.last_n });
      const fresh = m.items.filter((i) => i.n > d.last_n);
      if (!fresh.length) return seq;
      if (fresh[0].n !== d.last_n + 1) throw new No('gap', { lastN: d.last_n });
      const day = today(Date.now());
      const sent = this.rows<{ s: number | null }>('SELECT sum(boxes) AS s FROM device WHERE seen_day = ?', day)[0].s ?? 0;
      if (sent + fresh.length > Number(this.env.LIMIT_BOXES)) throw new No('full', { of: 'day', lastN: d.last_n });
      this.room(fresh.reduce((n, i) => n + i.box.length, 0));
      for (const i of fresh) this.sql.exec('INSERT INTO log VALUES(?, ?, ?, ?, ?)', ++seq, dev, i.n, epoch, buf(i.box));
      // A socket can stay open past midnight, so the day is set here too.
      this.sql.exec('UPDATE device SET last_n = ?, last_sum = ?, boxes = CASE seen_day WHEN ? THEN boxes ELSE 0 END + ?, seen_day = ? WHERE dev = ?', fresh.at(-1)!.n, buf(sums.at(-1)!), day, fresh.length, day, dev);
      return seq;
    });
    const news = encode({ t: 'head', head });
    for (const ws of this.ctx.getWebSockets()) if ((ws.deserializeAttachment() as Who | null)?.dev !== dev) try { ws.send(news); } catch { /* it is closing */ }
    return { t: 'ok', head, now: Date.now() };
  }
  private pull(m: M.Pull): Reply {
    const live = this.rows<{ id: number; upto: number; parts: number; epoch: number }>('SELECT id, upto, parts, epoch FROM snap WHERE live = 1')[0];
    const behind = live && m.after < live.upto;
    const rows: Record<string, unknown>[] = [];
    let left = m.max ?? MB;
    // Read one row at a time and stop when the answer is full: what is not read is not paid for.
    for (const r of this.sql.exec<{ seq: number; dev: number; n: number; epoch: number; box: ArrayBuffer }>('SELECT seq, dev, n, epoch, box FROM log WHERE seq > ? ORDER BY seq', behind ? live.upto : m.after)) {
      if (rows.length && r.box.byteLength > left) break;
      left -= r.box.byteLength;
      rows.push({ ...r, box: new Uint8Array(r.box) });
      if (left <= 0) break;
    }
    return { t: 'rows', head: this.head(), rows, ...(behind ? { snap: { ...live } } : {}) };
  }

  // --- Folding: the only step that deletes boxes ----------------------------------------------------------------------

  private snapBegin(who: Who, m: { upto: number; parts: number; epoch: number }): Reply {
    this.device(who);
    this.underNewestKey(m.epoch);
    const live = this.rows<{ upto: number }>('SELECT upto FROM snap WHERE live = 1')[0]?.upto ?? 0;
    if (m.upto > this.head() || m.upto <= live) throw new No('behind', { upto: live });
    // A number that is never used again. If it were, a late part of an abandoned fold could land in a new one.
    const id = crypto.getRandomValues(new Uint32Array(1))[0] * 1024 + crypto.getRandomValues(new Uint8Array(1))[0] + 1;
    this.ctx.storage.transactionSync(() => {
      for (const s of this.rows<{ id: number }>('SELECT id FROM snap WHERE live = 0')) this.sql.exec('DELETE FROM part WHERE id BETWEEN ? AND ?', s.id * SNAP, s.id * SNAP + SNAP - 1);
      this.sql.exec('DELETE FROM snap WHERE live = 0');
      this.sql.exec('INSERT INTO snap VALUES(?, ?, ?, ?, 0)', id, m.upto, m.parts, m.epoch);
    });
    return { t: 'ok', id };
  }
  private snapPut(id: number, i: number, box: Bytes): Reply {
    const s = this.rows<{ parts: number }>('SELECT parts FROM snap WHERE id = ? AND live = 0', id)[0];
    if (!s) throw new No('gone');
    if (i >= s.parts || !box.length) throw new No('bad');
    this.room(box.length, 2);
    this.sql.exec('INSERT OR IGNORE INTO part VALUES(?, ?)', id * SNAP + i, buf(box));
    return { t: 'ok' };
  }
  private snapLive(id: number): Reply {
    return this.ctx.storage.transactionSync(() => {
      const s = this.rows<{ upto: number; parts: number; live: number; epoch: number }>('SELECT upto, parts, live, epoch FROM snap WHERE id = ?', id)[0];
      if (!s) throw new No('gone');
      if (s.live) return { t: 'ok', upto: s.upto };
      this.underNewestKey(s.epoch);
      const got = this.rows<{ c: number }>('SELECT count(*) AS c FROM part WHERE id BETWEEN ? AND ?', id * SNAP, id * SNAP + SNAP - 1)[0].c;
      if (got !== s.parts) throw new No('gap', { have: got });
      const live = this.rows<{ id: number; upto: number }>('SELECT id, upto FROM snap WHERE live = 1')[0];
      if (live && s.upto <= live.upto) throw new No('behind', { upto: live.upto });
      if (live) {
        this.sql.exec('DELETE FROM part WHERE id BETWEEN ? AND ?', live.id * SNAP, live.id * SNAP + SNAP - 1);
        this.sql.exec('DELETE FROM snap WHERE id = ?', live.id);
      }
      this.sql.exec('UPDATE snap SET live = 1 WHERE id = ?', id);
      this.sql.exec('DELETE FROM log WHERE seq <= ?', s.upto);
      return { t: 'ok', upto: s.upto };
    });
  }
  private underNewestKey(epoch: number): void { const now = this.epoch(); if (epoch !== now) throw new No('old-key', { epoch: now }); }

  // --- Files ---------------------------------------------------------------------------------------------------------

  private fileRow(id: number): { parts: number; epoch: number; bytes: number } {
    const f = this.rows<{ parts: number; epoch: number; bytes: number }>('SELECT parts, epoch, bytes FROM file WHERE id = ?', id)[0];
    if (!f) throw new No('gone');
    return f;
  }
  private fileBegin(who: Who, m: { id: number; parts: number; epoch: number; bytes: number }): Reply {
    this.device(who);
    if (m.bytes > Number(this.env.LIMIT_FILE_MB) * MB) throw new No('big');
    const there = this.rows<{ parts: number; bytes: number }>('SELECT parts, bytes FROM file WHERE id = ?', m.id)[0];
    if (there) { if (there.parts !== m.parts || there.bytes !== m.bytes) throw new No('taken'); return { t: 'ok' }; }
    this.underNewestKey(m.epoch);
    this.room(m.bytes);
    this.sql.exec('INSERT INTO file VALUES(?, ?, ?, ?)', m.id, m.parts, m.epoch, m.bytes);
    return { t: 'ok' };
  }
  private async filePut(id: number, i: number, box: Bytes): Promise<Reply> {
    const f = this.fileRow(id);
    if (i >= f.parts || !box.length || box.length > f.bytes) throw new No('bad');
    this.room(this.env.FILES === 'object' ? box.length : 0);
    await this.files.put(id, i, buf(box));
    return { t: 'ok' };
  }

  // --- Reminders for browsers -----------------------------------------------------------------------------------------

  private endpoint(who: Who, url: string | null): Reply {
    const dev = this.device(who);
    if (url !== null && !goodEndpoint(url)) throw new No('bad');
    this.sql.exec('UPDATE device SET push = ? WHERE dev = ?', url, dev);
    if (url === null) this.sql.exec('DELETE FROM remind WHERE id BETWEEN ? AND ?', dev * REMIND, dev * REMIND + REMIND - 1);
    return { t: 'ok' };
  }
  private async remind(who: Who, m: { set: { id: number; at: number; body: Bytes }[]; drop: number[] }): Promise<Reply> {
    const dev = this.device(who), from = dev * REMIND;
    if (m.set.some((r) => r.at % M.STEP !== 0)) throw new No('bad');
    if (!this.rows('SELECT 1 FROM device WHERE dev = ? AND push IS NOT NULL', dev).length) throw new No('gone');
    this.ctx.storage.transactionSync(() => {
      for (const id of m.drop) this.sql.exec('DELETE FROM remind WHERE id = ?', from + id);
      for (const r of m.set) this.sql.exec('INSERT OR REPLACE INTO remind VALUES(?, ?, ?)', from + r.id, r.at, buf(r.body));
      if (this.rows<{ c: number }>('SELECT count(*) AS c FROM remind WHERE id BETWEEN ? AND ?', from, from + REMIND - 1)[0].c > 200) throw new No('full', { of: 'reminders' });
    });
    await this.wake();
    return { t: 'ok' };
  }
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
      log({ event: how, route: 'reminder', code: 0, ms: Date.now() - now, version: 0 });
      if (how === 'later') { again = now + M.STEP * 1000; continue; }
      if (how === 'gone') this.sql.exec('UPDATE device SET push = NULL WHERE dev = ? AND push = ?', dev, url!);
      // Unless the device replaced it while we were sending.
      this.sql.exec('DELETE FROM remind WHERE id = ? AND at = ?', r.id, r.at);
    }
    await this.wake(again);
  }

  // --- An open line ---------------------------------------------------------------------------------------------------

  private talk = { since: 0, count: 0 };
  private socket(who: Who, req: Request): Response {
    if (req.headers.get('upgrade') !== 'websocket') throw new No('bad');
    if (this.ctx.getWebSockets().length >= 2 * Number(this.env.LIMIT_DEVICES)) throw new No('busy');
    const pair = new WebSocketPair();
    this.ctx.acceptWebSocket(pair[1], [`m${who.member}`, `s${hexOf(who.sid)}`]);
    pair[1].serializeAttachment(who);
    this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('p', 'p'));   // answered without waking this object
    return new Response(null, { status: 101, webSocket: pair[0], headers: { 'sec-websocket-protocol': 'vidura.1' } });
  }
  private hangUp(tag: string): void { for (const ws of this.ctx.getWebSockets(tag)) ws.close(4001, 'signed out'); }
  override async webSocketMessage(ws: WebSocket, data: string | ArrayBuffer): Promise<void> {
    let out: Reply;
    try {
      const who = ws.deserializeAttachment() as Who, now = Date.now();
      if (now - this.talk.since > 60_000) this.talk = { since: now, count: 0 };
      if (++this.talk.count > 300) throw new No('busy');
      if (!this.rows('SELECT 1 FROM session WHERE id = ? AND hash IS NOT NULL AND until > ?', buf(who.sid), now).length) { ws.close(4001, 'signed out'); return; }
      if (typeof data === 'string') throw new No('bad');
      if (data.byteLength > M.MAX.push) throw new No('big');
      const m = message(new Uint8Array(data)), t = (m as { t?: unknown } | null)?.t;
      out = t === 'push' ? await this.push(who, M.push(m)) : t === 'pull' ? this.pull(M.pull(m)) : refusal(new No('bad'));
    } catch (e) { out = this.told(e, '/v1/socket'); }
    ws.send(encode(out as never));
  }
  override webSocketClose(ws: WebSocket): void { ws.close(); }

  // --- Leaving -------------------------------------------------------------------------------------------------------

  /** Everything, at once. Cloudflare keeps a recovery copy of an object for 30 days, and the app says so. */
  private async forget(who: Who): Promise<Reply> {
    this.device(who);
    const names = this.rows<{ name: ArrayBuffer }>('SELECT name FROM recovery').map((r) => new Uint8Array(r.name));
    if (names.length) await doorOf(this.env).dropNames(names);
    if (this.env.FILES === 'r2') for (const f of this.rows<{ id: number }>('SELECT id FROM file')) await this.files.drop(f.id);
    for (const ws of this.ctx.getWebSockets()) ws.close(4001, 'signed out');
    this.made = false;
    await this.ctx.storage.deleteAll();
    return { t: 'ok' };
  }
}
