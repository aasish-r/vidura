// The whole server in memory: the door (invite codes, linking, paper notes) and the vaults behind it. For tests and the demo.
// It uses the same decisions as the Worker (server.ts here, and @vidura/crypto/server), and stores exactly what the Worker may store.
import {
  type Bytes, type Ring, RingError, b64, epochOf, inviteCodeHash, isVaultId, makeVaultId, newChallenge, newInviteCode, newSession, nextRing, sessionOf, signInOk,
} from '@vidura/crypto/server';
import { decode, encode } from './cbor.ts';
import { BY_DEVICE, type Call, type In, LIMITS, type Live, type No, OPEN, type Ringed, type Row, SignedOut, TIMES, type Transport, fits } from './protocol.ts';
import { type Seat, boxSum, takeFold, takePush } from './server.ts';

type Signed = In<'ringAdd'>['change'];
interface Snapshot { id: number; upto: number; parts: number; boxes: Map<number, Bytes>; live: boolean }
/** One person's vault, as the server sees it. */
export class Space {
  rings: Record<Ringed, { ring: Ring | null; changes: Signed[] }> = { vault: { ring: null, changes: [] }, sealed: { ring: null, changes: [] } };
  log: Row[] = []; head = 0; seats = new Map<number, Seat>(); snaps: Snapshot[] = []; nextSnap = 1;
  files = new Map<string, { parts: number; boxes: Map<number, Bytes> }>();
  challenges = new Map<string, number>(); sessions = new Map<string, { member: string; since: number }>(); paper: string | null = null;
  lines = new Set<{ member: string; heard: (l: Live) => void; ended: () => void }>();
  get live(): Snapshot | undefined { return this.snaps.find((s) => s.live); }
  get bytes(): number {
    let n = 0;
    for (const r of this.log) n += r.box.length;
    for (const s of [...this.snaps, ...this.files.values()]) for (const b of s.boxes.values()) n += b.length;
    return n;
  }
}

/** Something besides a device that opens the vault. */
const spare = (k: string) => k === 'passkey' || k === 'paper';
const hasSpare = (r: Ring) => [...r.members.values()].some((m) => spare(m.kind));
interface Who { space: Space; id: Bytes; member: string; since: number }

export class MemoryServer {
  readonly host = 'app.example';
  readonly secret: Bytes = newChallenge();
  spaces = new Map<string, Space>(); codes = new Map<string, string | null>();       // hash of the code -> the ring that used it
  boxes = new Map<string, { until: number; notes: Map<string, Bytes> }>(); papers = new Map<string, Bytes>();
  now: () => number;
  tickets?: () => string[];
  constructor(now: () => number = Date.now) { this.now = now; }
  invite(): string { const c = newInviteCode(); this.codes.set(b64(inviteCodeHash(c)), null); return c; }

  /** `sent` sees the bytes of every request, and may throw to play a dead network before or after the server has acted. */
  transport(sent: (call: Call, bytes: Bytes, after: boolean) => void = () => {}): Transport {
    return {
      call: async (call, body, token) => {
        const bytes = encode(body) as Bytes; sent(call, bytes, false);
        const out = await this.handle(call, decode(bytes), token); sent(call, bytes, true);
        return decode(encode(out)) as never;
      },
      listen: (token, heard, ended) => {
        let who: Who;
        try { who = this.#signedIn(token); } catch { queueMicrotask(ended); return () => {}; }       // as a socket does: it opens, and closes
        const line = { member: who.member, heard, ended }; who.space.lines.add(line);
        return () => { who.space.lines.delete(line); };
      },
    };
  }
  #signedIn(token: string | undefined): Who {
    const t = token ? sessionOf(this.secret, token) : null, space = t && this.spaces.get(b64(t.vault)), s = space?.sessions.get(b64(t!.keep));
    if (!t || !space || !s || s.since + TIMES.session < this.now()) throw new SignedOut('sign in again');
    return { space, id: t.vault, ...s };
  }
  async handle(call: Call, body: unknown, token?: string): Promise<object> {
    if (!fits(call, body)) return { no: 'bad' } satisfies No;
    return OPEN.has(call) ? this.#open(call, body as never) : this.#inside(call, body as never, this.#signedIn(token));
  }

  async #open(call: Call, body: never): Promise<object> {
    const now = this.now();
    switch (call) {
      case 'begin': {
        const { code, ring, sealed } = body as In<'begin'>, s = new Space(), key = b64(inviteCodeHash(code));
        for (const [which, changes] of [['vault', ring], ['sealed', sealed]] as const)
          for (const c of changes) { const no = await this.#ringAdd(s, which, c); if (no) return no; }
        const kinds = [...s.rings.vault.ring!.members.values()].map((m) => m.kind);
        if (kinds.filter((k) => k === 'device').length > 1 && !kinds.some(spare)) return { no: 'lone' };
        const name = s.rings.vault.ring!.ring, used = this.codes.get(key), id = makeVaultId(this.secret, name);
        if (used === undefined || (used !== null && used !== name)) return { no: 'code' };
        this.codes.set(key, name);
        if (!this.spaces.has(b64(id))) this.spaces.set(b64(id), s);
        return { vault: id };
      }
      case 'challenge': {
        const { vault } = body as In<'challenge'>;
        if (!isVaultId(this.secret, vault)) return { no: 'unknown' };
        const challenge = newChallenge(); this.spaces.get(b64(vault))?.challenges.set(b64(challenge), now + TIMES.challenge);
        return { challenge };
      }
      case 'session': {
        const { vault, key, challenge, sig } = body as In<'session'>, s = this.spaces.get(b64(vault)), until = s?.challenges.get(b64(challenge));
        if (!s) return { no: 'gone' };
        s.challenges.delete(b64(challenge));                                 // one use, whether it works or not
        if (!until || until < now) return { no: 'proof' };
        const ring = s.rings.vault.ring!;
        if (![...ring.members.values()].some((m) => m.sign === b64(key))) return { no: 'unknown' };
        const m = await signInOk(ring, this.host, vault, key, challenge, sig);
        if (!m || !s.rings.vault.ring!.members.has(m.id)) return { no: 'proof' };
        const made = newSession(vault); s.sessions.set(b64(made.keep), { member: m.id, since: now });
        return { token: made.token, until: now + TIMES.session, now };
      }
      case 'pushKey': return { key: this.secret };                          // reminders are the Worker's: here they are taken and never ring
      case 'find': { const note = this.papers.get(b64((body as In<'find'>).name)); return note ? { note } : { no: 'unknown' }; }
      case 'linkPut': {
        const { name, slot, body: note } = body as In<'linkPut'>, box = this.#mailbox(name);
        if (!box) return { no: 'unknown' };
        const old = box.notes.get(slot);
        if (old && b64(old) !== b64(note)) return { no: 'taken' };
        box.notes.set(slot, note); return {};
      }
      default: { const { name, slot } = body as In<'linkGet'>, box = this.#mailbox(name), note = box?.notes.get(slot); return !box ? { no: 'unknown' } : note ? { body: note } : { no: 'wait' }; }
    }
  }
  #mailbox(name: Bytes) { const b = this.boxes.get(b64(name)); return b && b.until >= this.now() ? b : undefined; }

  async #ringAdd(s: Space, which: Ringed, change: Signed, by?: Who): Promise<No | null> {
    const at = s.rings[which], before = at.ring;
    try {
      const r = await nextRing(before, change);
      if (at.ring !== before) return { no: 'behind' };                       // someone was quicker while the signature was checked
      if (by) {
        if (r.out.length && by.since + TIMES.fresh < this.now()) return { no: 'proof' };
        if (which === 'vault' && r.by !== by.member) return { no: 'bad' };             // a session speaks for one holder
        if (which === 'vault' && r.in.some((m) => m.kind === 'device') && !hasSpare(before!)) return { no: 'lone' };
      }
      at.ring = r.ring; at.changes.push(change);
      if (which === 'vault') {
        for (const [k, x] of s.sessions) if (r.out.includes(x.member)) s.sessions.delete(k);
        for (const l of s.lines) if (r.out.includes(l.member)) { s.lines.delete(l); l.ended(); }
      }
      return null;
    } catch (e) {
      if (!(e instanceof RingError)) throw e;
      return { no: /second genesis|does not follow/.test(e.message) ? 'behind' : 'bad' };
    }
  }

  async #inside(call: Call, body: never, who: Who): Promise<object> {
    const { space: s, id, member } = who;
    const ring = () => s.rings.vault.ring!, now = this.now(), dev = ring().joined.get(member)!;
    const full = (more: number) => s.bytes + more > (ring().members.size === 1 ? LIMITS.lone : LIMITS.vault);
    if (BY_DEVICE.has(call) && ring().members.get(member)!.kind !== 'device') return { no: 'bad' };
    switch (call) {
      case 'push': {
        const { items } = body as In<'push'>, sized: { n: number; box: Bytes; sum: Bytes }[] = [];
        for (const x of items) sized.push({ ...x, sum: await boxSum(x.box) });
        const take = takePush(s.seats.get(dev), ring().epoch, sized);
        if ('no' in take) return take;
        const fresh = sized.slice(take.from);
        if (full(fresh.reduce((n, x) => n + x.box.length, 0))) return { no: 'full' };
        for (const x of fresh) { s.log.push({ seq: ++s.head, dev, n: x.n, box: x.box }); s.seats.set(dev, { lastN: x.n, lastSum: x.sum }); }
        if (fresh.length) for (const l of s.lines) l.heard({ head: s.head });
        return { head: s.head, now, ring: ring().n };
      }
      case 'pull': {
        const { after, max } = body as In<'pull'>, top = { head: s.head, now, ring: ring().n }, live = s.live;
        if (live && after < live.upto) return { ...top, rows: [], snap: { id: live.id, upto: live.upto, parts: live.parts } };
        const rows: Row[] = []; let size = 0;
        for (const r of s.log) if (r.seq > after) { rows.push(r); size += r.box.length; if (size >= Math.min(max, LIMITS.pull)) break; }
        return { ...top, rows };
      }
      case 'part': { const { snap, i } = body as In<'part'>, x = s.live; return x?.id === snap && x.boxes.has(i) ? { box: x.boxes.get(i)! } : { no: 'gone' }; }
      case 'foldStart': {
        const { upto, parts } = body as In<'foldStart'>, no = takeFold(s.head, s.live?.upto ?? 0, upto, parts, ring().epoch, s.log.find((r) => r.seq > upto)?.box);
        if (no) return no;
        const snap = s.nextSnap++; s.snaps.push({ id: snap, upto, parts, boxes: new Map(), live: false });
        return { snap };
      }
      case 'foldPart': {
        const { snap, i, box } = body as In<'foldPart'>, x = s.snaps.find((y) => y.id === snap && !y.live);
        if (!x) return { no: 'gone' };
        if (i >= x.parts) return { no: 'bad' };
        if (epochOf(box) !== ring().epoch) return { no: 'old-key', epoch: ring().epoch };
        x.boxes.set(i, box); return {};
      }
      case 'foldEnd': {
        const x = s.snaps.find((y) => y.id === (body as In<'foldEnd'>).snap);
        if (!x) return { no: 'gone' };
        if (x.live) return {};
        if (x.boxes.size !== x.parts) return { no: 'bad' };
        if (s.live && x.upto <= s.live.upto) return { no: 'behind' };
        x.live = true; s.snaps = [x]; s.log = s.log.filter((r) => r.seq > x.upto);
        return {};
      }
      case 'ring': { const { which, after } = body as In<'ring'>; return { changes: s.rings[which].changes.slice(after + 1) }; }
      case 'ringAdd': { const { which, change } = body as In<'ringAdd'>; return (await this.#ringAdd(s, which, change, who)) ?? {}; }
      case 'linkOpen': if (!hasSpare(ring())) return { no: 'lone' }; this.boxes.set(b64((body as In<'linkOpen'>).name), { until: now + TIMES.mailbox, notes: new Map() }); return {};
      case 'paperPut': {
        const { name, note } = body as In<'paperPut'>;
        if (s.paper && s.paper !== b64(name)) { if (who.since + TIMES.fresh < now) return { no: 'proof' }; this.papers.delete(s.paper); }
        s.paper = b64(name); this.papers.set(s.paper, note); return {};
      }
      case 'filePut': {
        const { file, i, parts, box } = body as In<'filePut'>, k = b64(file), f = s.files.get(k) ?? { parts, boxes: new Map<number, Bytes>() };
        if (i >= parts || parts > LIMITS.fileParts || f.parts !== parts) return { no: 'bad' };
        if (full(box.length)) return { no: 'full' };
        f.boxes.set(i, box); s.files.set(k, f); return {};
      }
      case 'fileGet': { const { file, i } = body as In<'fileGet'>, f = s.files.get(b64(file)), box = f?.boxes.size === f?.parts ? f?.boxes.get(i) : undefined; return f && box ? { box, parts: f.parts } : { no: 'unknown' }; }
      case 'fileDrop': for (const f of (body as In<'fileDrop'>).files) s.files.delete(b64(f)); return {};
      case 'endpoint': case 'remind': return {};
      case 'tickets': return this.tickets ? { day: 0, tickets: this.tickets() } : { no: 'full' };   // and there is no relay either, unless a test plays one
      case 'erase': if (who.since + TIMES.fresh < now) return { no: 'proof' }; for (const l of s.lines) l.ended(); if (s.paper) this.papers.delete(s.paper); this.spaces.delete(b64(id)); return {};
      default: return { no: 'bad' };
    }
  }
}
