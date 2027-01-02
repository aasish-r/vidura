// The whole server in memory: the door (invite codes, linking, paper notes) and the vaults behind it. For tests and the demo.
// It uses the same decisions as the Worker (server.ts here, and @vidura/crypto/server), stores exactly what the Worker may store, and refuses
// what the Worker refuses: test/suite.ts asks both the same questions, so that no test passes against a softer server.
import {
  type Bytes, type Member, type Ring, type Signed, b64, epochOf, equal, hasSpare, inviteCodeHash, isVaultId, makeVaultId, newChallenge, newInviteCode, newSession, requestOk, sessionOf, signInOk,
} from '@vidura/crypto/server';
import { decode, encode } from './cbor.ts';
import { BY_DEVICE, type Call, FOR_OLDER, type In, LIMITS, SHELF, type Live, type No, OPEN, type PER_MINUTE, READS, Resting, type Ringed, type Row, SignedOut, TIMES, type Transport, fits, isCall, papersFor } from './protocol.ts';
import { type Allowance, type Changes, type Note, type Seat, type Spent, boxSum, dayNoteFits, goodEndpoint, hourOf, isFresh, isLeft, isRepeat, type Made, makesShelf, mayAsk, mayErase, mayHold, mayLeave, over, ringsFit, roomFor, sizeOf, spendOf, takeFold, takePush, takeRings, usedLately } from './server.ts';

interface Snapshot { id: number; upto: number; parts: number; boxes: Map<number, Bytes>; live: boolean }
/** One person's vault, as the server sees it. */
export class Space {
  rings: Record<Ringed, { ring: Ring | null; changes: Signed[] }> = { vault: { ring: null, changes: [] }, sealed: { ring: null, changes: [] } };
  log: Row[] = []; head = 0; seats = new Map<number, Seat>(); snaps: Snapshot[] = []; nextSnap = 1;
  files = new Map<string, { parts: number; boxes: Map<number, Bytes> }>();
  challenges = new Map<string, number>(); sessions = new Map<string, { member: string; since: number }>(); papers = new Map<string, Note>();       // papers: by the note's name
  sent = new Map<number, { day: number; boxes: number }>(); allow: Allowance | undefined;
  push = new Map<number, string | null>(); reminders = new Map<number, Map<number, { at: number; body: Bytes }>>();
  /** What was left for closed phones, and each time that one of them was told of it. */
  lists = new Map<number, { n: number; mark: Bytes; body: Bytes; got: Bytes }>(); woken: { dev: number; soon: boolean }[] = [];
  lines = new Set<{ member: string; heard: (l: Live) => void; ended: () => void }>();
  /** How many shared vaults it made. */ shelves?: Made;
  /** When it began without an invite. */ born?: number;
  /** What the owner of the service opened for this vault. Undefined: a vault from before anybody decided. */ opens?: string[];
  get live(): Snapshot | undefined { return this.snaps.find((s) => s.live); }
  get ringBytes(): number { return [...this.rings.vault.changes, ...this.rings.sealed.changes].reduce((n, c) => n + sizeOf(c), 0); }
  get bytes(): number {
    let n = this.ringBytes;
    for (const r of this.log) n += r.box.length;
    for (const s of [...this.snaps, ...this.files.values()]) for (const b of s.boxes.values()) n += b.length;
    return n;
  }
}
class No_ extends Error { readonly no: No; constructor(no: No) { super(no.no); this.no = no; } }
const refuse = (no: No['no'], more: Partial<No> = {}): never => { throw new No_({ ...more, no }); };
interface Who { space: Space; id: Bytes; member: Member; keep: Bytes }

export class MemoryServer {
  readonly host = 'app.example';
  readonly secret: Bytes = newChallenge();
  spaces = new Map<string, Space>(); codes = new Map<string, { until: number; ring: string | null; opens?: string[] }>();       // hash of the code -> the ring that used it, for a day
  boxes = new Map<string, { until: number; notes: Map<string, Bytes>; day?: boolean }>(); papers = new Map<string, Bytes>();
  now: () => number;
  tickets?: () => string[];
  /** Requests in a minute, as the real server counts them (PER_MINUTE). Off unless a test sets it, because in most tests no time passes at all. */
  perMinute: Partial<Record<keyof typeof PER_MINUTE, number>> = {};
  #minutes = new Map<string, { at: number; n: number }>(); #addresses = 0;
  constructor(now: () => number = Date.now) { this.now = now; }
  /** What is open for everybody, as OPEN_FOR_ALL at the real one. */
  forAll: string[] = [];
  /** Whether anybody begins without an invite, and how many in a day, in all and from one address: JOIN, NEW_A_DAY and NEW_FROM_ONE at the real one. */
  join: 'invite' | 'open' = 'invite'; newADay = { all: 100, one: 20 }; #new = new Map<string, number>();
  invite(days = 30, opens?: string[]): string { const c = newInviteCode(); this.codes.set(b64(inviteCodeHash(c)), { until: this.now() + days * 86_400_000, ring: null, ...(opens ? { opens } : {}) }); return c; }

  /** `sent` sees the bytes of every request, and may throw to play a dead network before or after the server has acted. Each transport has an address of its own. */
  transport(sent: (call: Call, bytes: Bytes, after: boolean) => void = () => {}): Transport {
    const address = String(++this.#addresses);
    return {
      call: async (call, body, as) => {
        const bytes = encode(body) as Bytes, { token, proof } = papersFor(call, bytes, as); sent(call, bytes, false);
        const out = await this.handle(call, bytes, { token, proof, address }); sent(call, bytes, true);
        return decode(encode(out)) as never;
      },
      listen: (token, heard, ended) => {
        let who: Who;
        try { who = this.#signedIn(token); } catch { queueMicrotask(ended); return () => {}; }       // as a socket does: it opens, and closes
        const line = { member: who.member.id, heard, ended }; who.space.lines.add(line); const { space } = who;
        queueMicrotask(() => { if (space.lines.has(line)) heard({ head: space.head, ring: space.rings.vault.ring!.n }); });       // the first word on a line, as from the real one
        return () => { who.space.lines.delete(line); };
      },
    };
  }
  #notTooFast(what: keyof typeof PER_MINUTE, whose: string): void {
    const most = this.perMinute[what]; if (most === undefined) return;
    const key = `${what} ${whose}`, at = Math.floor(this.now() / 60_000), m = this.#minutes.get(key), n = m?.at === at ? m.n + 1 : 1;
    this.#minutes.set(key, { at, n }); if (n > most) throw new Resting(60_000);
  }
  #signedIn(token: string | undefined): Who {
    const t = token ? sessionOf(this.secret, token) : null, space = t && this.spaces.get(b64(t.vault)), s = space?.sessions.get(b64(t!.keep)), member = s && space?.rings.vault.ring?.members.get(s.member);
    if (!t || !space || !s || !member || !mayHold(space.opens ?? [], member) || over(space.rings.vault.ring!, member.id, this.now()) || s.since + TIMES.session <= this.now()) throw new SignedOut('sign in again');
    return { space, id: t.vault, member, keep: t.keep };
  }
  async handle(call: Call, bytes: Bytes, o: { token?: string; proof?: string; address?: string } = {}): Promise<object> {
    if (!isCall(call)) return { no: 'bad' } satisfies No;
    let body: unknown; try { body = decode(bytes); } catch { return { no: 'bad' } satisfies No; }
    try {
      if (OPEN.has(call)) { this.#notTooFast(call === 'linkGet' ? 'link' : 'address', o.address ?? ''); return fits(call, body) ? await this.#open(call, body as never, o.address ?? '') : { no: 'bad' }; }
      const t = o.token ? sessionOf(this.secret, o.token) : null; if (!t) throw new SignedOut('not ours'); this.#notTooFast('session', b64(t.keep));
      const who = this.#signedIn(o.token);
      if ((BY_DEVICE.has(call) && who.member.kind !== 'device') || !mayAsk(who.space.opens ?? [], who.member, call)) return { no: 'bad' };
      if (!fits(call, body)) return { no: 'bad' };
      if (!READS.has(call) && !await requestOk(who.member, who.id, call, who.keep, new Uint8Array(await crypto.subtle.digest('SHA-256', new Uint8Array(bytes))), o.proof ?? '')) return { no: 'proof' };
      return await this.#inside(call, body as never, this.#signedIn(o.token));
    } catch (e) { if (e instanceof No_) return e.no; if (e instanceof SignedOut) this.#notTooFast('address', o.address ?? ''); throw e; }        // a refused token counts where it comes from
  }

  /** One more new person today, if there is room for them. */
  #newcomer(address: string, now: number): boolean {
    const day = Math.floor(now / 86_400_000), all = `${day}`, one = `${day} ${address}`, n = (k: string) => this.#new.get(k) ?? 0;
    if (n(all) >= this.newADay.all || n(one) >= this.newADay.one) return false; this.#new.set(all, n(all) + 1); this.#new.set(one, n(one) + 1); return true;
  }
  async #open(call: Call, body: never, address: string): Promise<object> {
    const now = this.now();
    switch (call) {
      case 'begin': {
        const { code, ring, sealed } = body as In<'begin'>, s = new Space(), key = b64(inviteCodeHash(code)), took = await takeRings({ vault: null, sealed: null }, { vault: ring, sealed }, now);
        if ('no' in took) return took.no === 'behind' ? { no: 'bad' } : took;
        s.rings = { vault: { ring: took.vault, changes: ring }, sealed: { ring: took.sealed, changes: sealed } };
        const name = took.vault.ring, used = this.codes.get(key), id = makeVaultId(this.secret, name);
        if (!code) {
          if (this.spaces.has(b64(id))) return { vault: id };                  // its answer was lost
          if (this.join !== 'open') return { no: 'code' }; if (!this.#newcomer(address, now)) return { no: 'tomorrow' };
          s.opens = []; s.born = hourOf(now); this.spaces.set(b64(id), s); return { vault: id };
        }
        if (!used || used.until <= now || (used.ring !== null && used.ring !== name)) return { no: 'code' };
        if (![...took.vault.members.values()].every((m) => mayHold(used.opens ?? [], m))) return { no: 'bad' };
        if (!used.ring) this.codes.set(key, { ...used, until: now + TIMES.spentCode, ring: name }); s.opens = used.opens ?? [];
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
        if (!isVaultId(this.secret, vault)) return { no: 'unknown' };
        if (!s) return { no: 'gone' };
        s.challenges.delete(b64(challenge));                                 // one use, whether it works or not
        if (!until || until < now) return { no: 'proof' };
        const ring = s.rings.vault.ring!;
        if (![...ring.members.values()].some((m) => m.sign === b64(key))) return { no: 'unknown' };
        const m = await signInOk(ring, this.host, vault, key, challenge, sig);
        if (!m) return { no: 'proof' };
        if (!s.rings.vault.ring!.members.has(m.id) || !mayHold(s.opens ?? [], m) || over(s.rings.vault.ring!, m.id, now)) return { no: 'unknown' };
        // One holder may have a few sessions, for two tabs. The oldest go.
        const old = [...s.sessions].filter(([, x]) => x.member === m.id).sort(([, a], [, b]) => b.since - a.since).slice(2);
        for (const [k, x] of [...s.sessions]) if (x.since < now - TIMES.session || (old.some(([o]) => o === k) && x.since < now - TIMES.challenge)) s.sessions.delete(k);
        const made = newSession(this.secret, vault); s.sessions.set(b64(made.keep), { member: m.id, since: now });
        return { token: made.token, until: now + TIMES.session, now };
      }
      case 'pushKey': return { key: this.secret };                          // reminders are the Worker's: here they are taken and never ring
      case 'find': { const note = this.papers.get(b64((body as In<'find'>).name)); return note ? { note } : { no: 'unknown' }; }
      case 'linkPut': {
        const { name, slot, body: note } = body as In<'linkPut'>, box = this.#mailbox(name);
        if (!box) return { no: 'unknown' };
        if (box.day && !dayNoteFits(slot, note.length)) return { no: 'bad' };
        const old = box.notes.get(slot);
        if (old && !equal(old, note)) return { no: 'taken' };
        box.notes.set(slot, note); return {};
      }
      default: { const { name, slot } = body as In<'linkGet'>, box = this.#mailbox(name), note = box?.notes.get(slot); return !box ? { no: 'unknown' } : note ? { body: note } : { no: 'wait' }; }
    }
  }
  #mailbox(name: Bytes) { const b = this.boxes.get(b64(name)); return b && b.until > this.now() ? b : undefined; }

  async #ringAdd(s: Space, changes: Changes, by: string): Promise<void> {
    const { vault, sealed } = s.rings, kept = { vault: vault.ring, sealed: sealed.ring };
    if (isRepeat({ vault: vault.changes.at(-1)?.sig, sealed: sealed.changes.at(-1)?.sig }, changes)) return;
    const took = await takeRings(kept, changes, this.now(), by, usedLately(this.now(), [...s.sessions.values()], [...s.sent].map(([dev, x]) => ({ dev, day: x.day })), vault.ring!), s.opens);
    if ('no' in took) return refuse(took.no, took);
    if (vault.ring !== kept.vault || sealed.ring !== kept.sealed) return refuse('behind');        // someone was quicker while the signatures were checked
    if (took.counted.changes) { if (!ringsFit(s.bytes, s.ringBytes, took.counted.bytes)) refuse('full'); this.#spend(s, 'writes', took.counted.changes); }
    if (took.strange && !spendOf(s.allow, Math.floor(this.now() / 86_400_000), 'holders', took.came.length + LIMITS.keptForHer, undefined, s.opens)) refuse('full');
    if (took.came.length) this.#spend(s, 'holders', took.came.length);
    vault.ring = took.vault; vault.changes.push(...changes.vault); sealed.ring = took.sealed; if (took.anew) sealed.changes.length = 0; sealed.changes.push(...changes.sealed);
    for (const [k, x] of s.sessions) if (took.went.includes(x.member)) s.sessions.delete(k);
    for (const l of s.lines) if (took.went.includes(l.member)) { s.lines.delete(l); l.ended(); }
    for (const l of s.lines) if (l.member !== by) l.heard({ head: s.head, ring: took.vault.n });
    for (const id of took.went) { const dev = kept.vault!.joined.get(id)!; s.reminders.delete(dev); s.lists.delete(dev); if (s.push.has(dev)) s.push.set(dev, null); }
    this.#tidy(s, (p) => took.went.includes(p.id) || (took.went.includes(p.who ?? '') && !took.vault.members.has(p.id)));
  }
  /** Take notes back from the door. */
  #tidy(s: Space, which: (p: Note) => boolean): void { for (const [name, p] of s.papers) if (which(p)) { s.papers.delete(name); this.papers.delete(name); } }
  #spend(s: Space, what: Spent, n: number, tickets?: number): number {
    const took = spendOf(s.allow, Math.floor(this.now() / 86_400_000), what, n, tickets, s.opens);
    if (!took) return refuse('full');
    s.allow = took.next; return took.got;
  }

  async #inside(call: Call, body: never, who: Who): Promise<object> {
    const { space: s, id, member } = who;
    const ring = () => s.rings.vault.ring!, now = this.now(), dev = ring().joined.get(member.id)!, day = Math.floor(now / 86_400_000);
    const room = (more: number, spare = 1) => { if (s.bytes + more > roomFor(ring(), s.opens, isFresh(s.born, now)) * spare) refuse('full'); };
    const newestKey = (box: Bytes) => {
      let epoch = 0; try { epoch = epochOf(box); } catch { refuse('bad'); }
      if (epoch !== ring().epoch) refuse(epoch < ring().epoch ? 'old-key' : 'bad', epoch < ring().epoch ? { epoch: ring().epoch } : {});
    };
    switch (call) {
      case 'push': {
        const { items } = body as In<'push'>, sized: { n: number; box: Bytes; sum: Bytes }[] = [];
        for (const x of items) sized.push({ ...x, sum: await boxSum(x.box) });
        if (!ring().members.has(member.id)) throw new SignedOut('taken out while we were counting');
        const take = takePush(s.seats.get(dev), ring().epoch, sized);
        if ('no' in take) return take;
        const fresh = sized.slice(take.from), today = [...s.sent.values()].reduce((n, x) => n + (x.day === day ? x.boxes : 0), 0);
        if (fresh.length) {
          if (today + fresh.length > LIMITS.boxesADay) return { no: 'full', lastN: s.seats.get(dev)?.lastN ?? 0 };
          room(fresh.reduce((n, x) => n + x.box.length, 0));
          const mine = s.sent.get(dev); s.sent.set(dev, { day, boxes: (mine?.day === day ? mine.boxes : 0) + fresh.length });
        }
        for (const x of fresh) { s.log.push({ seq: ++s.head, dev, n: x.n, box: x.box }); s.seats.set(dev, { lastN: x.n, lastSum: x.sum }); }
        if (fresh.length) for (const l of s.lines) if (l.member !== member.id) l.heard({ head: s.head });
        return { head: s.head, now, ring: ring().n };
      }
      case 'pull': {
        const { after, max } = body as In<'pull'>, top = { head: s.head, now, ring: ring().n }, live = s.live;
        if (live && after < live.upto) return { ...top, rows: [], snap: { id: live.id, upto: live.upto, parts: live.parts } };
        const rows: Row[] = []; let size = 0;
        for (const r of s.log) if (r.seq > after) { rows.push(r); size += r.box.length; if (size >= Math.min(max || LIMITS.pull, LIMITS.pull)) break; }
        return { ...top, rows };
      }
      case 'part': { const { snap, i } = body as In<'part'>, x = s.live; return x?.id === snap && x.boxes.has(i) ? { box: x.boxes.get(i)! } : { no: 'gone' }; }
      case 'foldStart': {
        const { upto, parts } = body as In<'foldStart'>, no = takeFold(s.head, s.live?.upto ?? 0, upto, parts, ring().epoch, s.log.find((r) => r.seq > upto)?.box);
        if (no) return no;
        this.#spend(s, 'writes', 1); const snap = s.nextSnap++; s.snaps = [...s.snaps.filter((x) => x.live), { id: snap, upto, parts, boxes: new Map(), live: false }];
        return { snap };
      }
      case 'foldPart': {
        const { snap, i, box } = body as In<'foldPart'>, x = s.snaps.find((y) => y.id === snap);
        if (!x) return { no: 'gone' };
        if (i >= x.parts) return { no: 'bad' };
        if (x.live || x.boxes.has(i)) return {};
        newestKey(box); room(box.length, 2); this.#spend(s, 'writes', 1);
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
      case 'ringAdd': await this.#ringAdd(s, body as In<'ringAdd'>, member.id); return {};
      case 'linkOpen': {
        if (!hasSpare(ring())) return { no: 'lone' };
        const { name } = body as In<'linkOpen'>, day = 'day' in (body as object); if (day && !s.opens?.includes(SHELF)) return { no: 'bad' };
        this.#spend(s, 'links', day ? LIMITS.dayLink : 1);
        if (!this.#mailbox(name)) this.boxes.set(b64(name), { until: now + (day ? TIMES.dayLink : TIMES.mailbox), notes: new Map(), ...(day ? { day } : {}) });
        return {};
      }
      case 'linkDrop': {
        const { name } = body as In<'linkDrop'>; if (!s.opens?.includes(SHELF)) return { no: 'bad' };
        this.#spend(s, 'writes', 1); if (this.#mailbox(name)?.day) this.boxes.delete(b64(name)); return {};
      }
      case 'paperPut': {
        const { id: holder, name, note } = body as In<'paperPut'>, k = b64(name), there = this.papers.get(k);
        const mine: Note = { id: holder, name, who: member.id }; if (!mayLeave(ring(), [...s.papers.values()], mine)) return { no: 'taken' };
        if (there && !s.papers.has(k) && !equal(there, note)) return { no: 'taken' };
        this.#spend(s, 'writes', 1); this.#tidy(s, (p) => !equal(p.name, name) && isLeft(ring(), p, member.id));
        s.papers.set(k, mine); this.papers.set(k, note); return {};
      }
      case 'filePut': {
        const { file, i, parts, box } = body as In<'filePut'>, k = b64(file), f = s.files.get(k);
        if (parts < 1 || parts > LIMITS.fileParts || i >= parts || (f && f.parts !== parts)) return { no: 'bad' };
        if (f?.boxes.has(i)) return {};
        newestKey(box); room(box.length); this.#spend(s, 'writes', 1);
        const into = f ?? { parts, boxes: new Map<number, Bytes>() }; into.boxes.set(i, box); s.files.set(k, into); return {};
      }
      case 'fileGet': { const { file, i } = body as In<'fileGet'>, f = s.files.get(b64(file)), box = f?.boxes.get(i); return f && box ? { box, parts: f.parts } : { no: 'unknown' }; }
      case 'fileDrop': { const mine = (body as In<'fileDrop'>).files.map(b64).filter((f) => s.files.has(f)); if (mine.length) this.#spend(s, 'writes', mine.length); for (const f of mine) s.files.delete(f); return {}; }
      case 'endpoint': {
        const { url } = body as In<'endpoint'>; if (url !== null && !goodEndpoint(url)) return { no: 'bad' };
        if ((s.push.get(dev) ?? null) !== url) { if (url !== null) this.#spend(s, 'writes', 1); s.push.set(dev, url); }
        if (url === null) s.reminders.delete(dev);
        return {};
      }
      case 'remind': {
        const { set, drop, dev: to = dev } = body as In<'remind'>, mine = new Map(s.reminders.get(to));
        if (set.some((r) => r.at % TIMES.reminderStep !== 0)) return { no: 'bad' };
        if (!s.push.get(to)) return { no: 'unknown' };
        const less = drop.filter((x) => mine.delete(x)).length, more = set.filter((r) => { const old = mine.get(r.id); return !old || old.at !== r.at || !equal(old.body, r.body); });
        for (const r of more) mine.set(r.id, { at: r.at, body: r.body });
        if (mine.size > LIMITS.reminders) return { no: 'full' };
        if (less + more.length) this.#spend(s, 'writes', less + more.length);
        s.reminders.set(to, mine); return { waits: [...mine.keys()].sort((a, b) => a - b) };
      }
      case 'silence': s.reminders.delete((body as In<'silence'>).dev); return {};
      case 'leave': {
        const m = body as In<'leave'>, { joined, members } = ring(), had = s.lists.get(m.dev); if (![...joined].some(([id, d]) => d === m.dev && members.get(id)?.kind === 'device')) return { no: 'unknown' };
        if ('body' in m) { this.#spend(s, 'writes', 1); s.lists.set(m.dev, { n: (had?.n ?? 0) + 1, mark: m.mark, body: m.body, got: had?.got ?? new Uint8Array(0) }); if (s.push.get(m.dev)) s.woken.push({ dev: m.dev, soon: m.soon }); }
        const l = s.lists.get(m.dev); return { mark: l?.mark ?? new Uint8Array(0), got: l?.got ?? new Uint8Array(0) };
      }
      case 'left': { const { after, got } = body as In<'left'>, l = s.lists.get(dev); if (!l) return { n: 0 }; if (got.length && !equal(l.got, got)) { this.#spend(s, 'writes', 1); l.got = got; } return l.n === after ? { n: l.n } : { n: l.n, body: l.body }; }
      case 'tickets': {                                                      // and there is no relay either, unless a test plays one
        if (!this.tickets || s.opens?.includes(SHELF)) return { no: 'full' };
        this.#spend(s, (body as In<'tickets'>).kind, 0, 400); return { day, tickets: this.tickets() };
      }
      case 'shelf': { const next = makesShelf(s.shelves, s.opens ?? [], now, isFresh(s.born, now)); if (!next) return refuse(s.opens?.includes(SHELF) ? 'bad' : 'full'); this.#spend(s, 'writes', 1); s.shelves = next; return { code: this.invite(1, [SHELF]) }; }
      case 'opens': {
        const { code } = body as In<'opens'>, key = code && b64(inviteCodeHash(code)), used = key ? this.codes.get(key) : undefined, name = s.rings.vault.ring!.ring; const withAll = (own: string[]) => [...new Set([...own, ...this.forAll, ...FOR_OLDER])]; if (!code) return { opens: withAll(s.opens ?? []), decided: !!s.opens };
        this.#spend(s, 'writes', 1); if (!used?.opens?.length || used.opens.includes(SHELF) || used.until <= now || (used.ring !== null && used.ring !== name)) return { no: 'code' };
        this.codes.set(key, { ...used, until: used.ring ? used.until : now + TIMES.spentCode, ring: name }); s.opens = [...new Set([...s.opens ?? [], ...used.opens])]; return { opens: withAll(s.opens), decided: true };
      }
      case 'erase':
        if (!mayErase(ring(), member.id)) refuse('bad');
        for (const l of s.lines) l.ended();
        this.#tidy(s, () => true); this.spaces.delete(b64(id));
        for (const [code, x] of this.codes) if (x.ring === s.rings.vault.ring!.ring) this.codes.delete(code);
        return {};
      default: return { no: 'bad' };
    }
  }
}
