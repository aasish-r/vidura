// What a device or a stranger may ask of the server, and what it must answer. The same questions go to the vault in memory (server.test.ts) and to
// the real Worker in its own runtime (workers/vault/test/suite.workerd.test.ts). If the one in memory were kinder, every test that uses it would
// prove less than it says.
import { CLOSED_PHONE } from '../src/closed-phone.ts';
import { DAY_LINK } from '../src/day-link.ts';
import {
  type Bytes, type Holder, type Kind, type Member, type Ring, type Signed, Lock, WAIT, add, apply, askPaper, b64, confirm, create, holder, memberEntry, nameSealed, paperName, paperNote, prove, rand, remove, signIn, stopPaper,
} from '@vidura/crypto';
import { sign } from '../../crypto/src/identity.ts';
import { opMsg } from '../../crypto/src/rules.ts';
import { follows, signed } from '../../crypto/src/ring.ts';
import { type Call, type In, LIMITS, type No, OPEN, type Out, PER_MINUTE, type Pass, READS, TIMES, isCall } from '../src/protocol.ts';

export type Got<K extends Call> = Partial<Out<K>> & Partial<No> & { status?: number };
export interface World {
  host: string;
  /** What came back, or `{ status }` where the server answered with nothing but a number. */
  call<K extends Call>(name: K, body: In<K>, as?: Pass | string, address?: string): Promise<Got<K>>;
  invite(days?: number, opens?: string[]): Promise<string>;
  /** The switch of the door, and how many may come in a day without an invite: in all, and from one address. */
  join(how: 'invite' | 'open', all?: number, one?: number): void;
  later(ms: number): void;
  /** `got` is exactly `want`. */
  is(got: unknown, want: unknown, note?: string): void;
  /** From here on requests are counted as the real limits count them, and no new minute begins before the next few hundred are done. */
  minute(): void | Promise<void>;
}
interface Seat { h: Holder; me: string; as: Pass; dev: number; n: number }

const nobody: Pass = { token: '', prove: () => '' };
class Life {
  w: World; vault!: Bytes; ring!: Ring; key!: Bytes; phone!: Seat; code = ''; first!: Signed;
  constructor(w: World) { this.w = w; }
  /** `id`: a browser's begins with a wave. */
  async begin(id?: string, free = false): Promise<this> {
    const h = await holder(), g = await create(h, 'device', id); this.code = free ? '' : await this.w.invite(); this.first = g.op;
    this.vault = (await this.w.call('begin', { code: this.code, ring: [g.op], sealed: [] })).vault!; this.ring = g.state; this.key = g.key;
    this.phone = { h, me: g.me, as: (await this.signIn(h)).as, dev: 0, n: 0 }; return this;
  }
  async signIn(h: Holder): Promise<{ as: Pass; got: Got<'session'> }> {
    const { challenge } = await this.w.call('challenge', { vault: this.vault }), got = await this.w.call('session', { vault: this.vault, key: h.signPub, challenge: challenge!, sig: signIn(h, this.w.host, this.vault, challenge!) });
    return { got, as: got.token ? { token: got.token, prove: (c, b) => prove(h, got.token!, c, b) } : nobody };
  }
  async add(vault: Signed[], sealed: Signed[] = [], as = this.phone.as): Promise<Got<'ringAdd'>> {
    const got = await this.w.call('ringAdd', { vault, sealed }, as); if (!('no' in got) && !('status' in got)) for (const c of vault) this.ring = apply(this.ring, c);
    return got;
  }
  /** `name`: a key on paper whose note is left at the door before it comes in, as a device does it. */
  async letIn(kind: Kind, sure = true, name?: Bytes, note: Bytes = rand(72)): Promise<Seat & { got: Got<'ringAdd'> }> {
    const h = await holder(), m = memberEntry(this.ring.ring, h, kind); if (name) this.w.is(await this.call('paperPut', { id: m.id, name, note }), {});
    const op = await add(this.ring, this.phone.h, this.phone.me, this.key, m);
    const got = await this.add([op, ...(kind === 'paper' && sure ? [confirm(apply(this.ring, op), this.phone.h, this.phone.me, [m.id])] : [])]);
    return { h, me: m.id, as: 'no' in got ? nobody : (await this.signIn(h)).as, dev: this.ring.joined.get(m.id) ?? -1, n: 0, got };
  }
  async takeOut(ids: string[]): Promise<Got<'ringAdd'>> {
    const r = await remove(this.ring, this.phone.h, this.phone.me, this.key, ids), got = await this.add([r.op]); if (!('no' in got)) this.key = r.key; return got;
  }
  box(d = this.phone, size = 200, n = ++d.n): { n: number; box: Bytes } { return { n, box: new Lock(this.ring, this.key).seal({ at: 'box', dev: d.dev, n }, new Uint8Array(size)) }; }
  call<K extends Call>(name: K, body: In<K>, as: Pass | string = this.phone.as): Promise<Got<K>> { return this.w.call(name, body, as); }
}
/** A new key that nobody can use: the right shapes, and noise in them. What a changed app may send as often as it likes. */
const turn = (r: Ring, by: { h: Holder; me: string }): Signed => signed({ ...follows(r, by.me), kind: 'rotate', epoch: r.epoch + 1, commit: b64(rand(32)), prevKey: b64(rand(72)),
  wraps: Object.fromEntries([...r.members.keys()].map((id) => [id, { enc: b64(rand(1120)), ct: b64(rand(48)) }])) }, by.h);
const begun = (w: World) => new Life(w).begin();
/** What several people share: a vault of its own, made with an invite from a person's. */
const shelfOf = async (w: World, l: Life): Promise<Life> => { const g = new Life(w), invite = w.invite; w.invite = async () => (await l.call('shelf', {})).code!; try { await g.begin(); } finally { w.invite = invite; } await g.letIn('paper'); return g; };
const inBrowser = (w: World) => new Life(w).begin(`~${b64(rand(16))}`);
const push = 'https://fcm.googleapis.com/fcm/send/x';

/** One good body for each call that needs a session. */
const bodies = (l: Life): { [K in Call]?: In<K> } => { const name = rand(16), box = l.box(l.phone, 50, 1).box; return {
  push: { items: [{ n: 1, box }] }, pull: { after: 0, max: 0 }, part: { snap: 1, i: 0 }, foldStart: { upto: 1, parts: 1 }, foldPart: { snap: 1, i: 0, box }, foldEnd: { snap: 1 }, ring: { which: 'vault', after: -1 },
  ringAdd: { vault: [], sealed: [] }, linkOpen: { name }, ...(DAY_LINK ? { linkDrop: { name } } : {}), paperPut: { id: l.phone.me, name, note: rand(72) }, filePut: { file: name, i: 0, parts: 1, box }, fileGet: { file: name, i: 0 }, fileDrop: { files: [name] },
  tickets: { kind: 'read' }, endpoint: { url: null }, remind: { set: [], drop: [] }, silence: { dev: 0 }, ...(CLOSED_PHONE ? { leave: { dev: 0 }, left: { after: 0, got: new Uint8Array(0) as Bytes } } : {}), opens: { code: '' }, erase: { sure: true },
}; };

export const QUESTIONS: [name: string, ask: (w: World) => Promise<void>][] = [
  ['an invite makes one vault, for one day more, and a lost answer costs nothing', async (w) => {
    const code = await w.invite(), g = await create(await holder()), other = await create(await holder()), first = await w.call('begin', { code, ring: [g.op], sealed: [] });
    w.is(first.vault?.length, 32); w.later(3_600_000);
    w.is(await w.call('begin', { code: ` ${code.toLowerCase()}`, ring: [g.op], sealed: [] }), first); w.is(await w.call('begin', { code, ring: [other.op], sealed: [] }), { no: 'code' });
    w.later(TIMES.spentCode); w.is(await w.call('begin', { code, ring: [g.op], sealed: [] }), { no: 'code' });
    const old = await w.invite(1); w.later(86_400_000); w.is(await w.call('begin', { code: old, ring: [other.op], sealed: [] }), { no: 'code' });
    w.is(await w.call('begin', { code: 'ABCDEFGHJK', ring: [other.op], sealed: [] }), { no: 'code' });
  }],
  ['without an invite a vault begins only while the door is open, and whoever is in stays in when it closes', async (w) => {
    const h = await holder(), g = await create(h), other = await create(await holder()), free = (op: Signed) => w.call('begin', { code: '', ring: [op], sealed: [] }); w.join('invite');
    w.is(await free(g.op), { no: 'code' }); w.join('open'); const got = await free(g.op); w.is(got.vault?.length, 32); w.is(await free(g.op), got, 'its answer was lost');
    w.is(await w.call('begin', { code: 'ABCDEFGHJK', ring: [other.op], sealed: [] }), { no: 'code' }, 'a made-up invite is still none');
    w.join('invite'); w.is(await free(other.op), { no: 'code' }); w.is(await free(g.op), got, 'closed, and the same ring again');
    const { challenge } = await w.call('challenge', { vault: got.vault! }), s = await w.call('session', { vault: got.vault!, key: h.signPub, challenge: challenge!, sig: signIn(h, w.host, got.vault!, challenge!) }); w.is(typeof s.token, 'string', 'who is in signs in with the door closed');
    w.is(await w.call('opens', { code: '' }, { token: s.token!, prove: (c, b) => prove(h, s.token!, c, b) }), { opens: ['medicines'], decided: true }, 'no part that is not open for everybody');
    const code = await w.invite(); w.is((await w.call('begin', { code, ring: [other.op], sealed: [] })).vault?.length, 32, 'an invite opens it as before');
  }],
  ['without an invite so many come in a day, in all and from one address, also when all ask at once, and an invite is not counted', async (w) => {
    const ops = await Promise.all(Array.from({ length: 12 }, async () => (await create(await holder())).op)), free = (op: Signed, at: string) => w.call('begin', { code: '', ring: [op], sealed: [] }, undefined, at), said = (all: Got<'begin'>[]) => [all.filter((x) => x.vault).length, all.filter((x) => x.no === 'tomorrow').length];
    w.join('open', 5, 3); w.is(said(await Promise.all(ops.slice(0, 6).map((op) => free(op, '192.0.2.1')))), [3, 3], 'from one address'); w.is(said(await Promise.all(ops.slice(6, 10).map((op, i) => free(op, `192.0.2.${i + 10}`)))), [2, 2], 'and in all');
    w.is((await w.call('begin', { code: await w.invite(), ring: [ops[10]], sealed: [] }, undefined, '192.0.2.1')).vault?.length, 32); w.is(await free({ ...ops[11], sig: rand(64) }, '192.0.2.99'), { no: 'bad' });
    w.later(86_400_000); w.is(said(await Promise.all([ops[11], ...ops.slice(0, 6)].map((op) => free(op, '192.0.2.1'))))[0] >= 3, true, 'tomorrow there is room again');
    w.join('open', 0, 3); w.is(await free((await create(await holder())).op, '192.0.2.50'), { no: 'tomorrow' });
  }],
  ['a vault without an invite holds less and makes fewer groups while it is new, and then as much as any', async (w) => {
    w.join('open'); const l = await new Life(w).begin(undefined, true), m = await begun(w), makes = async (x: Life) => { let n = 0; while (!('no' in await x.call('shelf', {}))) n++; return n; };
    w.is([await makes(l), await makes(m)], [LIMITS.freshShelves, LIMITS.shelves]); for (const x of [l, m]) await x.letIn('passkey');
    const file = (x: Life) => x.box(x.phone, 1_000_000, 1).box, fill = async (x: Life, most: number) => { for (let n = 0; n < most; n++) { const got = await x.call('filePut', { file: rand(16), i: 0, parts: 1, box: file(x) }); if ('no' in got) return [n, got.no]; } return [most]; };
    const [n, why] = await fill(l, 25); w.is([(n as number) >= 15 && (n as number) <= 20, why], [true, 'full'], `${n} of a megabyte`); w.is(await fill(m, 25), [25]);
    w.later(TIMES.fresh); w.is(await fill(l, 5), [5]); w.is(await makes(l), LIMITS.shelves - LIMITS.freshShelves);
  }],
  ['a vault does not begin with a ring that breaks its rules, and the invite is not spent', async (w) => {
    const code = await w.invite(), h = await holder(), g = await create(h), lone = await add(g.state, h, g.me, g.key, memberEntry(g.state.ring, await holder(), 'device')), s = await create(h, 'device', g.me);
    for (const ring of [[{ ...g.op, sig: rand(64) }], [g.op, g.op], [lone]]) w.is(await w.call('begin', { code, ring, sealed: [] }), { no: 'bad' });
    w.is(await w.call('begin', { code, ring: [g.op, lone], sealed: [] }), { no: 'lone' });
    w.is(await w.call('begin', { code, ring: [g.op], sealed: [s.op] }), { no: 'bad' }, 'a sealed ring that the vault does not name');
    w.is(await w.call('begin', { code, ring: [g.op, nameSealed(g.state, h, g.me, s.state.ring)], sealed: [] }), { no: 'bad' }, 'one that is named and missing');
    w.is((await w.call('begin', { code, ring: [g.op, nameSealed(g.state, h, g.me, s.state.ring)], sealed: [s.op] })).vault?.length, 32);
  }],
  ['signing in: one use, two minutes, this host, this vault, a holder of the ring', async (w) => {
    const l = await begun(w), m = await begun(w), { h } = l.phone, ask = async () => (await w.call('challenge', { vault: l.vault })).challenge!, sign = (challenge: Bytes, host = w.host, by = h, vault = l.vault) => w.call('session', { vault, key: by.signPub, challenge, sig: signIn(by, host, vault, challenge) });
    const c = await ask(); w.is((await sign(c)).no, undefined); w.is(await sign(c), { no: 'proof' });
    w.is(await sign(await ask(), 'look-alike.example'), { no: 'proof' }); w.is(await sign(await ask(), w.host, await holder()), { no: 'unknown' }); w.is(await sign(await ask(), w.host, m.phone.h, m.vault), { no: 'proof' });
    const old = await ask(); w.later(TIMES.challenge + 1000); w.is(await sign(old), { no: 'proof' });
    w.is(await w.call('challenge', { vault: rand(32) }), { no: 'unknown' }); w.is(await w.call('session', { vault: rand(32), key: h.signPub, challenge: rand(32), sig: rand(64) }), { no: 'unknown' });
  }],
  ['a session ends after ninety days', async (w) => {
    const l = await begun(w); w.later(TIMES.session - 60_000); w.is((await l.call('pull', { after: 0, max: 0 })).head, 0); w.later(60_001); w.is(await l.call('pull', { after: 0, max: 0 }), { status: 401 });
    for (const t of ['x', l.phone.as.token.split('.')[0], `${l.phone.as.token}A`, `${l.phone.as.token.split('.')[0]}.${'A'.repeat(64)}`]) w.is(await l.call('pull', { after: 0, max: 0 }, t), { status: 401 });
  }],
  ['a token alone reads, and does nothing else', async (w) => {
    const l = await begun(w), m = await begun(w), file = rand(16); await l.letIn('passkey'); await l.call('push', { items: [l.box()] }); await l.call('filePut', { file, i: 0, parts: 1, box: l.box(l.phone, 50, 1).box });
    const all = Object.entries({ ...bodies(l), fileDrop: { files: [file] } }) as [Call, In<Call>][], { token } = l.phone.as, h = l.phone.h, again = (await l.signIn(h)).as;
    for (const [name, body] of all.filter(([n]) => !READS.has(n))) {
      w.is(await l.call(name, body as never, token), { no: 'proof' }, name);
      const by = (what: string, p: Pass['prove']) => l.call(name, body as never, { token, prove: p }).then((got) => { w.is(got, { no: 'proof' }, `${name}, signed ${what}`); });
      await by('by someone else', (c, b) => prove(m.phone.h, token, c, b)); await by('for another call', (_, b) => prove(h, token, 'pull', b)); await by('for another body', (c) => prove(h, token, c, rand(20)));
      await by('for another session', (c, b) => again.prove(c, b)); await by('with rubbish', () => 'x');
    }
    w.is([(await l.call('pull', { after: 0, max: 0 }, token)).rows?.length, (await l.call('fileGet', { file, i: 0 }, token)).parts, (await l.call('ring', { which: 'vault', after: -1 }, token)).changes?.length], [1, 1, 2]);
    w.is([...READS].sort(), ['fileGet', ...(CLOSED_PHONE ? ['left'] : []), 'part', 'pull', 'ring'], 'and nothing is ever added to what goes without a signature. `left` is what a locked phone asks, whose key to sign with sleeps: all that it writes is a sign that means nothing unless it stood inside the list (248)'); w.is(all.length + OPEN.size, (CLOSED_PHONE ? 28 : 26) + (DAY_LINK ? 1 : 0), 'every call was asked');
  }],
  ['a passkey and a paper key read, change the ring and forget, and do not write or spend', async (w) => {
    const l = await begun(w), key = await l.letIn('passkey');
    for (const name of ['push', 'foldStart', 'foldPart', 'foldEnd', 'linkOpen', ...(DAY_LINK ? ['linkDrop'] as const : []), 'filePut', 'fileDrop', 'tickets', 'endpoint', 'remind', 'silence', ...(CLOSED_PHONE ? ['leave', 'left'] as const : []), 'opens'] as const) w.is(await l.call(name, bodies(l)[name] as never, key.as), { no: 'bad' }, name);
    w.is((await l.call('pull', { after: 0, max: 0 }, key.as)).ring, 1); const op = await add(l.ring, key.h, key.me, l.key, memberEntry(l.ring.ring, await holder(), 'device')); w.is(await l.add([op], [], key.as), {});
    w.is(await l.call('erase', { sure: true }, key.as), {});
  }],
  ['one device stays alone until something else opens the vault, and a paper key nobody wrote down is nothing', async (w) => {
    const l = await begun(w); w.is((await l.letIn('device')).got, { no: 'lone' }); w.is(await l.call('linkOpen', { name: rand(16) }), { no: 'lone' });
    const paper = await l.letIn('paper', false); w.is(paper.got, {}); w.is((await l.letIn('device')).got, { no: 'lone' }); w.is(await l.call('linkOpen', { name: rand(16) }), { no: 'lone' });
    w.is(await l.add([confirm(l.ring, l.phone.h, l.phone.me, [paper.me])]), {}); w.is((await l.letIn('device')).got, {}); w.is(await l.call('linkOpen', { name: rand(16) }), {});
  }],
  ['a change to the ring: by the holder who asks, in turn, once', async (w) => {
    const l = await begun(w), key = await l.letIn('passkey'), entry = async (by: Seat) => add(l.ring, by.h, by.me, l.key, memberEntry(l.ring.ring, await holder(), 'paper')), mine = await entry(l.phone), theirs = await entry(key), ask = (c: Signed, as = l.phone.as) => l.call('ringAdd', { vault: [c], sealed: [] }, as);
    w.is(await ask(mine, key.as), { no: 'bad' }); w.is(await ask({ ...mine, sig: rand(64) }), { no: 'bad' }); w.is(await ask({ body: rand(50), sig: rand(64) }), { no: 'behind' });
    w.is(await ask(mine), {}); w.is(await ask(mine), {}, 'the answer was lost'); w.is(await ask(theirs, key.as), { no: 'behind' }); w.is(await l.call('ringAdd', { vault: [], sealed: [] }), { no: 'bad' });
  }],
  ['a change to the ring says when it was made, and the server holds that against its own clock', async (w) => {
    const l = await begun(w), now = Date.now(), op = async (at: number) => add(l.ring, l.phone.h, l.phone.me, l.key, memberEntry(l.ring.ring, await holder(), 'passkey'), { at });
    for (const at of [now - 3_600_000, now + 3_600_000, now - 4 * 86_400_000]) w.is(await l.add([await op(at)]), { no: 'clock', now }, String(at - now));
    w.is(await l.add([await op(now)]), {});
  }],
  ['a browser changes who can open the vault with a lock behind it, once there is one, and not alone', async (w) => {
    const l = await inBrowser(w), { h, me } = l.phone, entry = async (kind: Kind) => memberEntry(l.ring.ring, await holder(), kind), key = await l.letIn('passkey'), paper = await l.letIn('paper', false); w.is(key.got, {}, 'the first way in: there was no lock yet'); w.is(paper.got, { no: 'bad' });
    const lock = { id: key.me, h: key.h }, other = { id: key.me, h: await holder() }, mine = { id: me, h };
    for (const [what, by] of [['none', null], ['somebody else\'s hand', other], ['its own', mine]] as const) {
      for (const kind of ['paper', 'passkey', 'device'] as const) w.is(await l.add([await add(l.ring, h, me, l.key, await entry(kind), { lock: by })]), { no: 'bad' }, `${kind}: ${what}`);
      w.is(await l.add([(await remove(l.ring, h, me, l.key, [key.me], { lock: by })).op]), { no: 'bad' }, what);
    }
    w.is(await l.add([await add(l.ring, h, me, l.key, await entry('paper'), { waited: true })]), { no: 'bad' }, 'nobody asked');
    // The signature of the lock is for this very change.
    const good = await add(l.ring, h, me, l.key, await entry('paper'), { lock }), { lock: from } = JSON.parse(new TextDecoder().decode(good.body)) as { lock: object }, taken = await add(l.ring, h, me, l.key, await entry('paper'));
    const body = new TextEncoder().encode(JSON.stringify({ ...JSON.parse(new TextDecoder().decode(taken.body)) as object, lock: from })); w.is(await l.add([{ body, sig: sign(h, opMsg(body)) }]), { no: 'bad' }, 'taken from another change');
    w.is(await l.add([good]), {});
  }],
  ['a key on paper without a lock: asked for first, three days by the clock of the server, and anyone who is in can stop it', async (w) => {
    const l = await inBrowser(w), { h, me } = l.phone, key = await l.letIn('passkey'), make = async () => add(l.ring, h, me, l.key, memberEntry(l.ring.ring, await holder(), 'paper'), { waited: true }), wait = WAIT * 900_000;
    w.is(await l.add([askPaper(l.ring, h, me, { at: Date.now() - wait })]), { no: 'clock', now: Date.now() }, 'nobody waits in the past'); w.is(await l.add([askPaper(l.ring, h, me)]), {}); w.is(await l.add([await make()]), { no: 'bad' }); w.later(wait - 1_000_000); w.is(await l.add([await make()]), { no: 'bad' }, 'not quite');
    w.is(await l.add([askPaper(l.ring, h, me)]), { no: 'bad' }, 'asking again changes nothing'); w.is(await l.add([stopPaper(l.ring, key.h, key.me)], [], key.as), {}); w.later(1_000_000); w.is(await l.add([await make()]), { no: 'bad' }, 'stopped');
    w.is(await l.add([askPaper(l.ring, h, me)]), {}); w.later(wait); const other = await add(l.ring, h, me, l.key, memberEntry(l.ring.ring, await holder(), 'passkey'), { waited: true }); w.is(await l.add([other]), { no: 'bad' }, 'a key on paper and nothing else');
    w.is(await l.add([await make()]), {}); w.is(await l.add([await make()]), { no: 'bad' }, 'one'); w.is(await l.add([askPaper(l.ring, h, me)]), {}); w.later(8 * 86_400_000 + wait); w.is(await l.add([await make()]), { no: 'bad' }, 'and not weeks later');
  }],
  ['a request that was stopped stays stopped, whichever arrives first, the stop or the key', async (w) => {
    const l = await inBrowser(w), { h, me } = l.phone, key = await l.letIn('passkey'), wait = WAIT * 900_000, stop = () => stopPaper(l.ring, key.h, key.me), make = async () => add(l.ring, h, me, l.key, memberEntry(l.ring.ring, await holder(), 'paper'), { waited: true });
    const ask = async () => { w.is(await l.add([askPaper(l.ring, h, me)]), {}); w.later(wait); }, kinds = async () => (await l.call('ring', { which: 'vault', after: -1 })).changes!.map((c) => (JSON.parse(new TextDecoder().decode(c.body)) as { kind: string }).kind).slice(-2);
    // The stop, and then the key that was drawn up before it: also when that is made again on top of the stop.
    await ask(); const early = await make(); w.is(await l.add([stop()], [], key.as), {}); w.is(await l.call('ringAdd', { vault: [early], sealed: [] }), { no: 'behind' }); w.is(await l.add([await make()]), { no: 'bad' }, 'there is nothing that was asked for'); w.is(await kinds(), ['ask', 'stop']);
    // The key first: the stop that was drawn up before it is not taken for one, so nobody is told that it was.
    await ask(); const late = stop(); w.is(await l.add([await make()]), {}); w.is(await l.call('ringAdd', { vault: [late], sealed: [] }, key.as), { no: 'behind' }); w.is(await l.add([stop()], [], key.as), { no: 'bad' }); w.is(await kinds(), ['ask', 'add']);
    // Both at the same moment, some times over: one of them stands, and the server says to the other that it does not.
    for (let i = 0; i < 4; i++) {
      w.later(86_400_000); await ask(); const [a, b] = [stop(), await make()], send = [() => l.call('ringAdd', { vault: [a], sealed: [] }, key.as), () => l.call('ringAdd', { vault: [b], sealed: [] })], got = i % 2 ? await Promise.all(send.map((f) => f())) : (await Promise.all(send.toReversed().map((f) => f()))).toReversed();
      const won = got.findIndex((x) => !x.no); w.is(got[1 - won], { no: 'behind' }); w.is(got.filter((x) => !x.no).length, 1); l.ring = apply(l.ring, [a, b][won]); w.is(await kinds(), ['ask', won ? 'add' : 'stop']); if (!won) w.is(await l.add([await make()]), { no: 'bad' });
    }
  }],
  ['a key on paper that nobody has confirmed lets a device in and does nothing else, and is not confirmed by whoever came in with it', async (w) => {
    const l = await begun(w), old = await l.letIn('paper'), fresh = await l.letIn('paper', false), late = await holder(), mine = memberEntry(l.ring.ring, late, 'device');
    w.is(await l.add([(await remove(l.ring, fresh.h, fresh.me, l.key, [old.me])).op], [], fresh.as), { no: 'bad' }); w.is(await l.add([confirm(l.ring, fresh.h, fresh.me, [fresh.me])], [], fresh.as), { no: 'bad' });
    w.is(await l.add([await add(l.ring, fresh.h, fresh.me, l.key, memberEntry(l.ring.ring, await holder(), 'paper'))], [], fresh.as), { no: 'bad' });
    w.is(await l.add([await add(l.ring, fresh.h, fresh.me, l.key, mine)], [], fresh.as), {}); const as = (await l.signIn(late)).as; w.is(await l.add([confirm(l.ring, late, mine.id, [fresh.me])], [], as), { no: 'bad' });
    // Nor does that device let anybody in or take anybody out, until the key is confirmed.
    const more = async () => add(l.ring, late, mine.id, l.key, memberEntry(l.ring.ring, await holder(), 'passkey')); w.is(await l.add([(await remove(l.ring, late, mine.id, l.key, [old.me])).op], [], as), { no: 'bad' }); w.is(await l.add([await more()], [], as), { no: 'bad' });
    w.is(await l.add([confirm(l.ring, l.phone.h, l.phone.me, [fresh.me, mine.id])]), {}); w.is(await l.takeOut([old.me]), {}); w.is(await l.add([await more()], [], as), {});
  }],
  ['a browser takes the whole vault away only with the lock, where there is one: it says so in a session of its own', async (w) => {
    const alone = await inBrowser(w); w.is(await alone.call('erase', { sure: true }), {}, 'where there is no lock it stays possible');
    for (const kind of ['passkey', 'paper'] as const) { const l = await inBrowser(w), lock = await l.letIn(kind); w.is(await l.call('erase', { sure: true }), { no: 'bad' }, kind); w.is((await l.call('pull', { after: 0, max: 0 })).ring, l.ring.n); w.is(await l.call('erase', { sure: true }, lock.as), {}); w.is((await l.signIn(l.phone.h)).got, { no: 'gone' }); }
    const phone = await begun(w); await phone.letIn('passkey'); w.is(await phone.call('erase', { sure: true }), {}, 'a phone asks for its own lock, and says so by itself');
  }],
  ['a key on paper that nobody has confirmed is no lock, also where there is no other: whoever comes in with it is a guest, and the one who was there stays and decides', async (w) => {
    for (const l of [await inBrowser(w), await begun(w)]) for (const id of ['', '~']) {
      const { h, me } = l.phone, paper = await l.letIn('paper', false), late = await holder(), mine = memberEntry(l.ring.ring, late, 'device', `${id}${b64(rand(16))}`); w.is(await l.add([await add(l.ring, paper.h, paper.me, l.key, mine)], [], paper.as), {}); w.is([...l.ring.guests], [[mine.id, paper.me]]);
      w.is(await l.call('erase', { sure: true }, paper.as), { no: 'bad' }, 'and takes nothing away');
      const as = (await l.signIn(late)).as, lock = { id: paper.me, h: paper.h }, more = memberEntry(l.ring.ring, await holder(), 'passkey');
      w.is(await l.call('erase', { sure: true }, as), { no: 'bad' });
      for (const by of [null, lock]) { w.is(await l.add([(await remove(l.ring, late, mine.id, l.key, [me], { lock: by })).op], [], as), { no: 'bad' }); w.is(await l.add([await add(l.ring, late, mine.id, l.key, more, { lock: by })], [], as), { no: 'bad' }); w.is(await l.add([confirm(l.ring, late, mine.id, [paper.me], { lock: by })], [], as), { no: 'bad' }); }
      w.is(await l.add([(await remove(l.ring, paper.h, paper.me, l.key, [me])).op], [], paper.as), { no: 'bad' });
      // The one who was there has no lock to be asked for, and takes both out with a tap.
      w.is(await l.takeOut([mine.id, paper.me]), {}); w.is(l.ring.guests.size, 0); w.is([...l.ring.members.keys()], [me]); void h; w.later(86_400_000);
    }
  }],
  ['without a lock, a guest and a browser confirm only a key on paper that they made themselves, take nothing out, and bring no new key, however they came in', async (w) => {
    for (const how of ['a phone, with an unconfirmed key', 'a browser, with an unconfirmed key', 'a browser that somebody let in'] as const) {
      const l = await begun(w), old = await l.letIn('paper'), late = await holder(), mine = memberEntry(l.ring.ring, late, 'device', `${how.startsWith('a browser') ? '~' : ''}${b64(rand(16))}`), by = { h: late, me: mine.id };
      if (how.endsWith('let in')) w.is(await l.add([await add(l.ring, l.phone.h, l.phone.me, l.key, mine)]), {}); else { const seen = await l.letIn('paper', false); w.is(await l.add([await add(l.ring, seen.h, seen.me, l.key, mine)], [], seen.as), {}); }
      const as = (await l.signIn(late)).as, next = await l.letIn('paper', false), no = async (op: Signed, what: string) => { w.is(await l.add([op], [], as), { no: 'bad' }, `${how}: ${what}`); }, out = async (ids: string[], lock: { id: string; h: Holder } | null = null) => remove(l.ring, late, mine.id, l.key, ids, { lock });
      await no(confirm(l.ring, late, mine.id, [next.me]), 'a later key, that it never saw'); await no((await out([old.me])).op, 'the key before it'); await no((await out([next.me])).op, 'the new one'); await no((await out([l.phone.me])).op, 'a device'); await no(turn(l.ring, by), 'a new key for everybody');
      w.later(86_400_000 + 900_000); await no((await out([next.me])).op, 'one that nobody confirmed in time');
      // It waited, and nobody stopped it: then it says that its own is on paper, and that key is a lock like any other. A guest waits only where no other device has been in use.
      const guest = !how.endsWith('let in'); if (guest) { w.is(await l.add([askPaper(l.ring, late, mine.id)], [], as), { no: 'near' }); w.later(36 * 86_400_000); }
      w.is(await l.add([askPaper(l.ring, late, mine.id)], [], (await l.signIn(late)).as), {}); w.later((guest ? 7 * 96 : WAIT) * 900_000); const now = (await l.signIn(late)).as, h = await holder(), own = memberEntry(l.ring.ring, h, 'paper'), tell = async (op: Signed) => l.add([op], [], now);
      w.is(await tell(await add(l.ring, late, mine.id, l.key, own, { waited: true })), {}); w.is(await tell(confirm(l.ring, late, mine.id, [own.id])), {}, how); w.is(await tell((await out([old.me])).op), { no: 'bad' }, 'not by its word alone, now neither');
      w.is(await tell((await out([old.me], { id: own.id, h })).op), {}, 'with the lock'); w.is(l.ring.members.has(old.me), false);
    }
  }],
  ['a guest gets no key by waiting while another device is in use, whichever way it came in: seven days without one, and otherwise somebody vouches for it there', async (w) => {
    const l = await begun(w), old = await l.letIn('paper'), seen = await l.letIn('paper', false), late = await holder(), mine = memberEntry(l.ring.ring, late, 'device'); w.is(await l.add([await add(l.ring, seen.h, seen.me, l.key, mine)], [], seen.as), {});
    const day = 86_400_000, as = async () => (await l.signIn(late)).as, make = async () => l.add([await add(l.ring, late, mine.id, l.key, memberEntry(l.ring.ring, await holder(), 'paper'), { waited: true })], [], await as()), ask = async () => l.add([askPaper(l.ring, late, mine.id)], [], await as());
    w.is(await ask(), { no: 'near' }, 'the phone was here today'); w.later(29 * day); w.is(await ask(), { no: 'near' }, 'and a month ago'); w.later(7 * day); w.is(await ask(), {}); w.later(4 * day); w.is(await make(), { no: 'bad' }, 'seven days, and not three');
    // The phone comes by on the fifth day, and says nothing: that is enough.
    w.later(day); l.phone.as = (await l.signIn(l.phone.h)).as; w.later(2 * day + 900_000); w.is(await make(), { no: 'near' });
    for (const by of [{ h: late, me: mine.id }]) w.is(await l.add([confirm(l.ring, by.h, by.me, [mine.id])], [], await as()), { no: 'bad' }, 'nobody vouches for himself');
    w.is(await l.add([confirm(l.ring, l.phone.h, l.phone.me, [mine.id])]), {}, 'the phone does'); w.is(l.ring.guests.size, 0); w.is(await l.add([(await remove(l.ring, late, mine.id, l.key, [old.me])).op], [], await as()), {}, 'and now it is a device like any other');
  }],
  ['a key on paper that somebody came in with is confirmed only together with whose they are, and goes with them if they go', async (w) => {
    for (const locked of [true, false]) {
      const l = await begun(w); if (locked) await l.letIn('passkey'); const { h, me } = l.phone, seen = await l.letIn('paper', false), late = await holder(), mine = memberEntry(l.ring.ring, late, 'device'); w.is(await l.add([await add(l.ring, seen.h, seen.me, l.key, mine)], [], seen.as), {});
      const as = (await l.signIn(late)).as, out = async () => l.add([(await remove(l.ring, late, mine.id, l.key, [me])).op], [], as);
      w.is(await l.add([confirm(l.ring, h, me, [seen.me])]), { no: 'bad' }, 'the tap that nobody thinks about'); w.is([...l.ring.guests.keys()], [mine.id]); w.is(await out(), { no: 'bad' });
      w.is(await l.takeOut([mine.id]), { no: 'bad' }, 'whoever goes knows the key'); w.is(await l.add([confirm(l.ring, h, me, [mine.id])]), {}, 'it is hers'); w.is(await l.add([confirm(l.ring, h, me, [seen.me])]), {}); w.is(l.ring.unsure, []);
      const other = await l.letIn('paper', false), more = await holder(), next = memberEntry(l.ring.ring, more, 'device'); w.is(await l.add([await add(l.ring, other.h, other.me, l.key, next)], [], other.as), {}); w.is(await l.takeOut([next.id, other.me]), {}, 'it is not'); w.is(l.ring.members.has(other.me), false);
    }
  }],
  ['a device that was vouched for by mistake takes the key along that it knows, when it goes', async (w) => {
    const l = await begun(w); await l.letIn('passkey'); const { h, me } = l.phone, seen = await l.letIn('paper', false), late = await holder(), mine = memberEntry(l.ring.ring, late, 'device'); w.is(await l.add([await add(l.ring, seen.h, seen.me, l.key, mine)], [], seen.as), {});
    w.is(await l.add([confirm(l.ring, h, me, [mine.id])]), {}); w.is(await l.takeOut([mine.id]), { no: 'bad' }); w.is(await l.takeOut([mine.id, seen.me]), {}); w.is(l.ring.members.has(seen.me), false); w.is(l.ring.vouched.size, 0);
  }],
  ['a key that nobody has confirmed cannot use up the day: whoever is in properly still lets somebody in', async (w) => {
    const l = await begun(w), seen = await l.letIn('paper', false), come = async () => l.add([await add(l.ring, seen.h, seen.me, l.key, memberEntry(l.ring.ring, await holder(), 'device'))], [], seen.as); w.later(86_400_000);
    seen.as = (await l.signIn(seen.h)).as; for (let i = LIMITS.keptForHer; i < LIMITS.newHoldersADay; i++) w.is(await come(), {}, String(i)); w.is(await come(), { no: 'full' }); w.is((await l.letIn('passkey')).got, {}); w.is((await l.letIn('paper')).got, {}); w.is((await l.letIn('passkey')).got, { no: 'full' });
  }],
  ['a key on paper is confirmed by a device that was in before it, and not by one that somebody let in later', async (w) => {
    const l = await begun(w); await l.letIn('passkey'); const paper = await l.letIn('paper', false), late = await l.letIn('device'); w.is(late.got, {}); w.is(await l.add([confirm(l.ring, late.h, late.me, [paper.me])], [], late.as), { no: 'bad' }); w.is(await l.add([confirm(l.ring, l.phone.h, l.phone.me, [paper.me])]), {});
  }],
  ['two guests do not keep each other from waiting', async (w) => {
    const l = await begun(w), seen = await l.letIn('paper', false), come = async () => { const h = await holder(), m = memberEntry(l.ring.ring, h, 'device'); w.is(await l.add([await add(l.ring, seen.h, seen.me, l.key, m)], [], (await l.signIn(seen.h)).as), {}); return { h, me: m.id }; };
    const one = await come(); w.later(36 * 86_400_000); const two = await come(), as = (await l.signIn(two.h)).as; w.is(await l.add([askPaper(l.ring, one.h, one.me)], [], (await l.signIn(one.h)).as), {}); void as;
  }],
  ['a lock behind what a guest does says whose it is', async (w) => {
    const l = await begun(w), key = await l.letIn('passkey'), seen = await l.letIn('paper', false), late = await holder(), mine = memberEntry(l.ring.ring, late, 'device', `~${b64(rand(16))}`); w.is(await l.add([await add(l.ring, seen.h, seen.me, l.key, mine)], [], seen.as), {});
    const as = (await l.signIn(late)).as; w.is(await l.add([await add(l.ring, late, mine.id, l.key, memberEntry(l.ring.ring, await holder(), 'paper'), { lock: { id: key.me, h: key.h } })], [], as), {}); w.is(l.ring.guests.size, 0);
  }],
  ['nor do they bring a new key to what is sealed: a guest and an unconfirmed key let a holder in there, and no more', async (w) => {
    const l = await begun(w), { h, me } = l.phone; await l.letIn('paper'); const seen = await l.letIn('paper', false), late = await holder(), mine = memberEntry(l.ring.ring, late, 'device'); w.is(await l.add([await add(l.ring, seen.h, seen.me, l.key, mine)], [], seen.as), {}); const as = (await l.signIn(late)).as;
    const g = await create(h, 'device', me); let s = g.state; const put = async (c: Signed, who = l.phone.as) => { const got = await l.add([], [c], who); if (!('no' in got)) s = apply(s, c, 'sealed'); return got; };
    w.is(await l.add([nameSealed(l.ring, h, me, s.ring)], [g.op]), {}); w.is(await put(await add(s, h, me, g.key, memberEntry(s.ring, seen.h, 'paper', seen.me))), {}); w.is(await put(await add(s, seen.h, seen.me, g.key, memberEntry(s.ring, late, 'device', mine.id)), as), {});
    for (const by of [{ h: late, me: mine.id }, { h: seen.h, me: seen.me }]) { w.is(await put(turn(s, by), as), { no: 'bad' }); w.is(await put((await remove(s, by.h, by.me, g.key, [me])).op, as), { no: 'bad' }); }
    w.is(await l.add([confirm(l.ring, h, me, [seen.me, mine.id])]), {}); w.is(await put(turn(s, { h: late, me: mine.id }), as), {}, 'confirmed: a device like any other');
  }],
  ['a key on paper that nobody confirms ends after a day, with the session it had, once another way in is confirmed', async (w) => {
    const l = await begun(w); await l.letIn('passkey'); const paper = await l.letIn('paper', false), read = () => l.call('pull', { after: 0, max: 0 }, paper.as); w.later(86_000_000); w.is((await read()).head, 0); w.later(1_400_000);
    w.is(await read(), { status: 401 }); w.is((await l.signIn(paper.h)).got, { no: 'unknown' }); w.is(await l.add([confirm(l.ring, l.phone.h, l.phone.me, [paper.me])]), { no: 'bad' }, 'too late'); w.is(await l.takeOut([paper.me]), {});
  }],
  ['the sealed ring is the one that the vault names, and a new one takes its place', async (w) => {
    const l = await begun(w), { h, me } = l.phone, key = await l.letIn('passkey'), s = await create(h, 'device', me), other = await create(await holder()), name = (r: string) => nameSealed(l.ring, h, me, r), read = async () => (await l.call('ring', { which: 'sealed', after: -1 })).changes;
    w.is(await l.add([], [s.op]), { no: 'bad' }, 'not named'); w.is(await l.add([name(s.state.ring)]), { no: 'bad' }, 'named, and not there'); w.is(await l.add([name(s.state.ring)], [other.op]), { no: 'bad' }, 'another one');
    w.is(await read(), []); w.is(await l.add([name(s.state.ring)], [s.op]), {}); w.is(await read(), [s.op]); w.is(await l.add([], [other.op]), { no: 'behind' });
    const m = memberEntry(s.state.ring, key.h, 'passkey', key.me), more = await add(s.state, h, me, s.key, m), stranger = await add(s.state, h, me, s.key, memberEntry(s.state.ring, await holder(), 'device'));
    w.is(await l.add([], [stranger]), { no: 'bad' }, 'who is not in the vault is not let into it'); w.is(await l.add([], [more]), {}); w.is(await l.add([], [more]), {}, 'the answer was lost'); w.is(await read(), [s.op, more]);
    w.is(await l.add([], [await add(s.state, h, me, s.key, memberEntry(s.state.ring, key.h, 'passkey', `${key.me}+2`))]), { no: 'behind' });
    const anew = await create(h, 'device', me); w.is(await l.add([], [anew.op]), { no: 'behind' }); w.is(await l.add([name(anew.state.ring)], [anew.op]), {}); w.is(await read(), [anew.op]);
    w.is((await l.call('pull', { after: 0, max: 0 })).ring, 3);
  }],
  ['a holder has an id of one shape, and nobody gets that of another, not even of one who has left', async (w) => {
    const l = await begun(w), key = await l.letIn('passkey'), { h, me } = l.phone, by = async (id: string) => l.add([await add(l.ring, h, me, l.key, memberEntry(l.ring.ring, await holder(), 'paper', id))]);
    for (const id of ['x', `${key.me}A`, `${key.me}+2`, b64(rand(30_000)), key.me]) w.is(await by(id), { no: 'bad' }, id.slice(0, 40)); w.is(await l.takeOut([key.me]), {}); w.is(await by(key.me), { no: 'bad' }, 'who has left'); w.is(await by(`~${b64(rand(16))}`), {});
  }],
  ['whatever a device inside sends, the phone can take it out', async (w) => {
    const l = await begun(w); await l.letIn('passkey'); const tablet = await l.letIn('device'), { h, me } = tablet, by = async (m: Member) => l.add([signed({ ...follows(l.ring, me), kind: 'add', add: m, wrap: { enc: b64(rand(1120)), ct: b64(rand(48)) } }, h)], [], tablet.as);
    const x = await holder(), closed = x.kemPub.slice().fill(255, 0, 3), low = x.kemPub.slice().fill(0, 1184), got = [];
    for (const [id, kemPub] of [[b64(rand(30_000)), x.kemPub], [undefined, closed], [undefined, low]] as [string | undefined, Bytes][]) got.push(await by(memberEntry(l.ring.ring, { ...x, kemPub }, 'passkey', id)));
    w.is(await l.takeOut([me]).catch(() => 'nothing could be locked to those who stay'), {}); w.is(await l.call('pull', { after: 0, max: 0 }, tablet.as), { status: 401 }); w.is(got, [{ no: 'bad' }, { no: 'bad' }, { no: 'bad' }]);
  }],
  ['the changes to the rings have a limit, and at it holders can still be taken out, of both rings, and nothing else rides along', async (w) => {
    const l = await begun(w), { h, me } = l.phone, s = await create(h, 'device', me); await l.letIn('passkey'); w.is(await l.add([nameSealed(l.ring, h, me, s.state.ring)], [s.op]), {});
    const [a, b, c] = [await l.letIn('device'), await l.letIn('device'), await l.letIn('device')], m = memberEntry(s.state.ring, a.h, 'device', a.me), more = await add(s.state, h, me, s.key, m), slip = await l.letIn('paper', false); w.is(await l.add([], [more]), {});
    let got: Got<'ringAdd'> = {}, asked = 0;
    for (const many of [8, 1]) for (got = {}; !got.no; asked++) { let r = l.ring; const some = Array.from({ length: many }, () => { const x = turn(r, b); r = apply(r, x); return x; }); got = await l.add(some, [], b.as); }
    // What is left is less than one new key takes. Small changes fill that too, so that nothing at all fits.
    for (got = {}; !got.no;) { got = await l.add([askPaper(l.ring, h, me)]); if (!got.no) w.is(await l.add([stopPaper(l.ring, h, me)]), {}, 'a stop always goes'); }
    w.is(got, { no: 'full' }); w.is(asked * 8 < LIMITS.writesADay, true, 'and not the limit of the day');
    const changes = (await l.call('ring', { which: 'vault', after: -1 })).changes!, bytes = changes.reduce((n, x) => n + x.body.length + 64, 0); w.is(bytes < LIMITS.rings + 1_000 && bytes > LIMITS.rings - 40_000, true, String(bytes)); w.is((await l.call('push', { items: [l.box()] })).head, 1, 'boxes go on');
    w.is(l.ring.asked, null); w.is(await l.add([confirm(l.ring, h, me, [slip.me])]), {}, 'nor does a paper key wait, once it is written down'); w.is(l.ring.unsure, []);
    const out = await remove(l.ring, h, me, l.key, [b.me]); w.is(await l.add([out.op, turn(apply(l.ring, out.op), l.phone)]), { no: 'full' }); w.is(await l.add([out.op], [turn(apply(s.state, more), l.phone)]), { no: 'full' });
    w.is(await l.takeOut([b.me]), {}); w.is(await l.call('pull', { after: 0, max: 0 }, b.as), { status: 401 }); w.is(await l.takeOut([a.me]), {});
    w.is(await l.add([], [(await remove(apply(s.state, more), h, me, s.key, [a.me])).op]), {}, 'also of the sealed ring alone'); w.is(await l.takeOut([c.me]), {}); w.later(86_400_000); w.is((await l.letIn('paper')).got, { no: 'full' }, 'also on a new day');
  }],
  ['one device alone with a full vault still lets a paper key in, and has room again once that is written down', async (w) => {
    const l = await begun(w); for (let size = 1_000_000; size >= 400;) if ((await l.call('push', { items: [l.box(l.phone, size, l.phone.n + 1)] })).no) size = Math.floor(size / 2); else l.phone.n++;
    const paper = await l.letIn('paper', false); w.is(paper.got, {}); w.is((await l.call('push', { items: [l.box(l.phone, 5000, l.phone.n + 1)] })).no, 'full'); w.is(await l.add([confirm(l.ring, l.phone.h, l.phone.me, [paper.me])]), {}); w.is((await l.call('push', { items: [l.box(l.phone, 5000)] })).no, undefined);
  }],
  ['changes to both rings are stored together or not at all', async (w) => {
    const l = await begun(w), { h, me } = l.phone, s = await create(h, 'device', me), m = memberEntry(l.ring.ring, await holder(), 'paper'), op = await add(l.ring, h, me, l.key, m);
    w.is(await l.add([op], [s.op]), { no: 'bad' }); w.is((await l.call('ring', { which: 'vault', after: 0 })).changes, []);
    w.is(await l.add([op, nameSealed(apply(l.ring, op), h, me, s.state.ring)], [s.op]), {}); w.is((await l.call('ring', { which: 'vault', after: -1 })).changes?.length, 3);
  }],
  ['whoever is taken out is out in the same step, and so is the note of a paper key', async (w) => {
    const l = await begun(w), secret = rand(16), name = paperName(secret), h = await holder(), m = memberEntry(l.ring.ring, h, 'paper'); w.is(await l.call('paperPut', { id: m.id, name, note: paperNote(secret, l.vault) }), {});
    const op = await add(l.ring, l.phone.h, l.phone.me, l.key, m); w.is(await l.add([op, confirm(apply(l.ring, op), l.phone.h, l.phone.me, [m.id])]), {}); await l.letIn('passkey'); const tablet = await l.letIn('device');
    w.is((await l.call('push', { items: [l.box(tablet)] }, tablet.as)).head, 1); await l.call('endpoint', { url: push }, tablet.as);
    w.is(await l.takeOut([tablet.me, m.id]), {}); w.is(await l.call('pull', { after: 0, max: 0 }, tablet.as), { status: 401 }); w.is(await l.call('push', { items: [l.box(tablet)] }, tablet.as), { status: 401 }); w.is((await l.signIn(tablet.h)).got, { no: 'unknown' }); w.is(await w.call('find', { name }), { no: 'unknown' });
  }],
  [`${LIMITS.newHoldersADay} newcomers a day, and ${LIMITS.linksADay} mailboxes`, async (w) => {
    const l = await begun(w); w.is((await l.letIn('passkey')).got, {}); for (let i = 1; i < LIMITS.newHoldersADay; i++) w.is((await l.letIn('device')).got, {}, String(i)); w.is((await l.letIn('device')).got, { no: 'full' });
    for (let i = 0; i < LIMITS.linksADay; i++) w.is(await l.call('linkOpen', { name: rand(16) }), {}); w.is(await l.call('linkOpen', { name: rand(16) }), { no: 'full' });
    w.later(86_400_000); w.is((await l.letIn('device')).got, {}); w.is(await l.call('linkOpen', { name: rand(16) }), {});
  }],
  ['boxes: in order, once, and all of a push or none of it', async (w) => {
    const l = await begun(w), [a, b, c] = [l.box(), l.box(), l.box()], ask = (...items: { n: number; box: Bytes }[]) => l.call('push', { items });
    w.is((await ask(a)).head, 1); w.is((await ask(a)).head, 1, 'the answer was lost'); w.is(await ask(c), { no: 'gap', lastN: 1 }); w.is((await ask(a, b, c)).head, 3); w.is(await ask(a, { ...a, n: 3 }), { no: 'bad' });
    w.is(await ask(l.box(l.phone, 200, 3)), { no: 'copy', lastN: 3 }); w.is(await ask(a), { no: 'copy', lastN: 3 });
    const d = l.box(), later = l.box(); later.box = later.box.slice(); later.box[5] = 9; w.is((await ask(d, later)).no, 'bad'); later.box[0] = 7; w.is((await ask(d, later)).no, 'bad');
    w.is((await l.call('pull', { after: 1, max: 0 })).rows, [{ seq: 2, dev: 0, ...b }, { seq: 3, dev: 0, ...c }]); w.is((await l.call('pull', { after: 0, max: 1 })).rows?.length, 1); w.is((await l.call('pull', { after: 9, max: 0 })).rows, []);
  }],
  ['nothing new is stored under a key that someone who was taken out still has', async (w) => {
    const l = await begun(w), key = await l.letIn('passkey'), a = l.box(), b = l.box(); await l.call('push', { items: [a] }); w.is(await l.takeOut([key.me]), {});
    w.is(await l.call('push', { items: [b] }), { no: 'old-key', epoch: 2, lastN: 1 }); w.is(await l.call('filePut', { file: rand(16), i: 0, parts: 1, box: b.box }), { no: 'old-key', epoch: 2 });
    w.is((await l.call('push', { items: [l.box(l.phone, 200, 2)] })).head, 2); w.is(await l.call('foldStart', { upto: 1, parts: 1 }).then((r) => r.no), undefined); const { snap } = await l.call('foldStart', { upto: 1, parts: 1 });
    w.is(await l.call('foldPart', { snap: snap!, i: 0, box: b.box }), { no: 'old-key', epoch: 2 });
  }],
  ['a vault that one device alone can open stays small, and a paper key nobody wrote down does not change that', async (w) => {
    const l = await begun(w); for (let i = 0; i < 4; i++) w.is((await l.call('push', { items: [l.box(l.phone, 1_000_000)] })).head, i + 1);
    const fifth = l.box(l.phone, 1_000_000), ask = () => l.call('push', { items: [fifth] }), full = async (): Promise<string | undefined> => (await ask()).no; w.is(await full(), 'full');
    const paper = await l.letIn('paper', false); w.is(await full(), 'full'); await l.add([confirm(l.ring, l.phone.h, l.phone.me, [paper.me])]); w.is((await ask()).head, 5);
  }],
  ['folding: every part, in one step, and never back', async (w) => {
    const l = await begun(w), items = Array.from({ length: 5 }, () => l.box()), part = () => l.box(l.phone, 3000, 1).box, parts = [part(), part()]; await l.call('push', { items });
    w.is(await l.call('foldStart', { upto: 9, parts: 1 }), { no: 'bad' }); w.is(await l.call('foldStart', { upto: 4, parts: LIMITS.parts + 1 }), { no: 'bad' }); w.is(await l.call('foldStart', { upto: 4, parts: 0 }), { no: 'bad' });
    const gone = (await l.call('foldStart', { upto: 2, parts: 2 })).snap!, snap = (await l.call('foldStart', { upto: 4, parts: 2 })).snap!; w.is(await l.call('foldPart', { snap: gone, i: 0, box: part() }), { no: 'gone' }); w.is(await l.call('foldEnd', { snap: gone }), { no: 'gone' });
    w.is(await l.call('foldEnd', { snap }), { no: 'bad' }); for (const i of [0, 1, 1]) w.is(await l.call('foldPart', { snap, i, box: parts[i] }), {}); w.is(await l.call('foldPart', { snap, i: 2, box: parts[0] }), { no: 'bad' }); w.is(await l.call('foldPart', { snap, i: 0, box: rand(60) }), {}, 'it is there already');
    w.is(await l.call('part', { snap, i: 0 }), { no: 'gone' }, 'not before it counts'); w.is(await l.call('foldEnd', { snap }), {}); w.is(await l.call('foldEnd', { snap }), {});
    const { rows, snap: is } = await l.call('pull', { after: 2, max: 0 }); w.is([rows, is], [[], { id: snap, upto: 4, parts: 2 }]); w.is((await l.call('part', { snap, i: 1 })).box, parts[1]); w.is((await l.call('pull', { after: 4, max: 0 })).rows, [{ seq: 5, dev: 0, ...items[4] }]);
    w.is(await l.call('foldStart', { upto: 4, parts: 1 }), { no: 'behind' }); w.is((await l.call('push', { items: [l.box()] })).head, 6);
  }],
  ['files: each part once, up to a number, and gone when they are dropped', async (w) => {
    const l = await begun(w), file = rand(16), a = l.box(l.phone, 900, 1).box, b = l.box(l.phone, 700, 1).box, put = (i: number, parts: number, box: Bytes, f = file) => l.call('filePut', { file: f, i, parts, box });
    w.is(await put(0, 2, a), {}); w.is(await put(0, 2, b), {}, 'the first stands'); w.is(await put(1, 3, b), { no: 'bad' }); w.is(await put(2, 2, b), { no: 'bad' }); w.is(await put(0, LIMITS.fileParts + 1, b, rand(16)), { no: 'bad' }); w.is(await put(0, 0, b, rand(16)), { no: 'bad' }); w.is(await put(0, 1, rand(60), rand(16)), { no: 'bad' });
    w.is(await l.call('fileGet', { file, i: 1 }), { no: 'unknown' }); w.is(await put(1, 2, b), {}); w.is(await l.call('fileGet', { file, i: 0 }), { parts: 2, box: a }); w.is(await l.call('fileDrop', { files: [file, rand(16)] }), {}); w.is(await l.call('fileGet', { file, i: 0 }), { no: 'unknown' });
  }],
  ['reminders: at a push service we know, on five-minute marks, 200 at most', async (w) => {
    const l = await begun(w), at = 2_200_000_200 - 2_200_000_200 % 300, body = rand(9), many = (n: number, from: number, more = 0) => Array.from({ length: n }, (_, i) => ({ id: from + i, at: at + more, body })), ask = async (set: In<'remind'>['set'], drop: number[] = []) => { const r = await l.call('remind', { set, drop }); return r.waits?.length ?? { no: r.no }; }, ids = async (r: Promise<unknown>) => (await r as { waits: number[] }).waits;
    w.is(await ask(many(1, 1)), { no: 'unknown' }); for (const url of ['http://fcm.googleapis.com/x', 'https://127.0.0.1/x', 'https://fcm.googleapis.com.example/x', 'x']) w.is(await l.call('endpoint', { url }), { no: 'bad' }, url);
    w.is(await l.call('endpoint', { url: push }), {}); w.is(await ask([{ id: 1, at: at + 1, body }]), { no: 'bad' }); w.is(await ask(many(200, 100)), 200); w.is(await ask(many(1, 1)), { no: 'full' }); w.is(await ask(many(1, 1), [100]), 200); w.is(await l.call('endpoint', { url: null }), {}); w.is(await ask([]), { no: 'unknown' });
    // Another device of the same person leaves an hour there, takes one away, and hears what waits. Not where nothing is to ring.
    w.is(await l.call('endpoint', { url: push }), {}); await l.letIn('passkey'); const tablet = await l.letIn('device'), of = (set: In<'remind'>['set'], drop: number[], dev = l.phone.dev) => l.call('remind', { dev, set, drop }, tablet.as);
    await ask(many(2, 5)); w.is(await ids(of(many(1, 9), [5])), [6, 9]); w.is(await ids(of([], [])), [6, 9]); w.is(await ask([]), 2); w.is(await of([], [], tablet.dev), { no: 'unknown' }); w.is(await of([], [], 4_000_000_000), { no: 'unknown' });
  }],
  ...(CLOSED_PHONE ? [] : [['the switch for a closed phone is off: the server does not know its two calls', async (w) => {
    const l = await begun(w), { dev } = l.phone; for (const [name, body] of [['left', { after: 0, got: new Uint8Array(0) }], ['leave', { dev }], ['leave', { dev, mark: rand(8), body: rand(50), soon: true }]] as const) w.is(await l.call(name, body as never).then((r) => ('no' in r || 'status' in r ? 'refused' : 'taken'), () => 'refused'), 'refused', name); w.is([isCall('left'), isCall('leave'), READS.has('left')], [false, false, false]);
  }] satisfies [string, (w: World) => Promise<void>]]),
  ...(!CLOSED_PHONE ? [] : [['a list for a closed phone: any other device leaves it in place of the last one, the phone alone gets it, and its sign is heard by the others', async (w) => {
    const l = await begun(w), none = new Uint8Array(0) as Bytes, mark = rand(8), body = rand(500), got = rand(16); await l.letIn('passkey'); const tablet = await l.letIn('device'), { dev } = l.phone, laptop = tablet.as;
    w.is(await l.call('left', { after: 0, got: none }), { n: 0 }); w.is(await l.call('leave', { dev }, laptop), { mark: none, got: none }, 'nothing lies there'); w.is(await l.call('leave', { dev, mark, body, soon: true }, laptop), { mark, got: none });
    w.is(await l.call('left', { after: 0, got: none }), { n: 1, body }); w.is(await l.call('left', { after: 1, got }), { n: 1 }, 'it has that one'); w.is(await l.call('leave', { dev }, laptop), { mark, got });
    w.is(await l.call('left', { after: 0, got: none }, laptop), { n: 0 }, 'nobody else is handed it'); w.is(await l.call('left', { after: 1, got: none }), { n: 1 }); w.is(await l.call('leave', { dev }, laptop), { mark, got }, 'to look is not to take the sign back');
    const next = rand(8), other = rand(700); w.is(await l.call('leave', { dev, mark: next, body: other, soon: false }, laptop), { mark: next, got }); w.is(await l.call('left', { after: 1, got }), { n: 2, body: other });
    for (const no of [4_000_000_000, 1]) w.is(await l.call('leave', { dev: no, mark, body, soon: true }, laptop), { no: 'unknown' }, 'no such device, and a passkey rings nowhere'); w.is(await l.call('leave', { dev, mark, body: new Uint8Array(LIMITS.list + 1) as Bytes, soon: true }, laptop), { no: 'bad' });
    const { dev: theirs } = tablet; w.is(await l.call('leave', { dev: theirs, mark, body, soon: true }), { mark, got: none }); await l.takeOut([tablet.me]); w.is(await l.call('leave', { dev: theirs }), { no: 'unknown' });
  }] satisfies [string, (w: World) => Promise<void>]]),
  [`${LIMITS.writesADay} other rows a day, and what is there already costs none`, async (w) => {
    const l = await begun(w), at = 2_200_000_200 - 2_200_000_200 % 300; w.is(await l.call('endpoint', { url: push }), {}); const ask = (k: number) => l.call('remind', { set: Array.from({ length: 200 }, (_, id) => ({ id, at: at + 300 * k, body: new Uint8Array([7]) as Bytes })), drop: [] });
    const most = Math.floor((LIMITS.writesADay - 1) / 200); for (let k = 0; k < most; k++) w.is('waits' in await ask(k), true, String(k)); for (let i = 0; i < 20; i++) w.is('waits' in await ask(most - 1), true, 'the same again'); w.is(await ask(most), { no: 'full' });
    w.is((await l.call('push', { items: [l.box()] })).head, 1, 'boxes are counted by themselves'); w.is((await l.call('pull', { after: 0, max: 0 })).head, 1); w.later(86_400_000); w.is('waits' in await ask(most), true);
  }],
  ['a day whose rows are used up: no call writes more, and a device can still be taken out and reminders switched off', async (w) => {
    const l = await begun(w), at = 2_200_000_200 - 2_200_000_200 % 300, file = rand(16), box = l.box(l.phone, 50, 1).box, key = await l.letIn('passkey'), tablet = await l.letIn('device'), slip = await l.letIn('paper', false); let used = 3;
    w.is((await l.call('push', { items: [{ n: 1, box }] })).head, 1); l.phone.n = 1; w.is(await l.call('filePut', { file, i: 0, parts: 1, box }), {}); w.is(await l.call('endpoint', { url: push }), {}); used += 2;
    for (let k = 0; used < LIMITS.writesADay; k++) { const n = Math.min(200, LIMITS.writesADay - used); w.is('waits' in await l.call('remind', { set: Array.from({ length: n }, (_, id) => ({ id, at: at + 300 * k, body: new Uint8Array([7]) as Bytes })), drop: [] }), true); used += n; }
    const paper = memberEntry(l.ring.ring, await holder(), 'paper'), no: { [K in Call]?: In<K> } = { foldStart: { upto: 1, parts: 1 }, filePut: { file: rand(16), i: 0, parts: 1, box }, fileDrop: { files: [file] }, paperPut: { id: paper.id, name: rand(16), note: rand(72) }, endpoint: { url: `${push}y` }, remind: { set: [], drop: [1] },
      ringAdd: { vault: [await add(l.ring, l.phone.h, l.phone.me, l.key, paper)], sealed: [] } };
    for (const [name, body] of Object.entries(no) as [Call, In<Call>][]) w.is(await l.call(name, body as never), { no: 'full' }, name);
    w.is(await l.add([confirm(l.ring, l.phone.h, l.phone.me, [slip.me])]), {}, 'a paper key counts from the day it is written down');
    const out = await remove(l.ring, l.phone.h, l.phone.me, l.key, [tablet.me]); w.is(await l.add([out.op, turn(apply(l.ring, out.op), l.phone)]), { no: 'full' }, 'and nothing else rides along');
    w.is(await l.call('endpoint', { url: null }), {}); w.is(await l.takeOut([tablet.me]), {}); w.is(await l.call('pull', { after: 0, max: 0 }, tablet.as), { status: 401 }); w.is(await l.takeOut([key.me]), {}); w.is((await l.call('push', { items: [l.box()] })).head, 2);
  }],
  ['a mailbox: open for ten minutes, and whoever writes a slot first has it', async (w) => {
    const l = await begun(w), name = rand(16), note = rand(500); await l.letIn('passkey'); w.is(await w.call('linkGet', { name, slot: 'old1' }), { no: 'unknown' }); w.is(await w.call('linkPut', { name, slot: 'old1', body: note }), { no: 'unknown' }); w.is(await l.call('linkOpen', { name }), {});
    w.is(await w.call('linkGet', { name, slot: 'new1' }), { no: 'wait' }); for (let i = 0; i < 2; i++) w.is(await w.call('linkPut', { name, slot: 'new1', body: note }), {}); w.is(await w.call('linkPut', { name, slot: 'new1', body: rand(500) }), { no: 'taken' }); w.is(await w.call('linkGet', { name, slot: 'new1' }), { body: note });
    w.later(TIMES.mailbox + 1); w.is(await w.call('linkGet', { name, slot: 'new1' }), { no: 'unknown' });
  }],
  ...(DAY_LINK ? [] : [['the switch for a link of a day is off: the server knows neither the longer wait nor the call that ends it', async (w) => {
    const l = await begun(w), name = rand(16); await l.letIn('passkey'); const g = await shelfOf(w, l); w.is(isCall('linkDrop'), false); w.is(await g.call('linkOpen', { name, day: true }), { no: 'bad' }); w.is(await w.call('linkGet', { name, slot: 'old1' }), { no: 'unknown' });
  }] as [string, (w: World) => Promise<void>]]),
  ...(!DAY_LINK ? [] : [['a mailbox for a day: only for what several people share, small, ten in a day, and gone after it or when it is ended', async (w) => {
    const l = await begun(w), name = rand(16), other = rand(16), ten = rand(16), note = rand(100); await l.letIn('passkey'); w.is(await l.call('linkOpen', { name, day: true }), { no: 'bad' }, 'a person\u2019s own next device never gets a day'); w.is(await l.call('linkDrop', { name }), { no: 'bad' });
    const g = await shelfOf(w, l); w.is(await w.call('linkOpen', { name, day: true }), { status: 401 }); w.is(await g.call('linkOpen', { name, day: 1 } as never), { no: 'bad' }); w.is(await g.call('linkOpen', { name, day: true }), {}); w.is(await g.call('linkOpen', { name: ten }), {}, 'the ten minutes are still there');
    w.is(await w.call('linkPut', { name, slot: 'old1', body: rand(513) }), { no: 'bad' }); w.is(await w.call('linkPut', { name, slot: 'new2', body: rand(6145) }), { no: 'bad' }); w.is(await w.call('linkPut', { name: ten, slot: 'old1', body: rand(6145) }), {}); for (const [slot, most] of [['new1', 320], ['old2', 128], ['old3', 128]] as const) w.is(await w.call('linkPut', { name, slot, body: rand(most + 1) }), { no: 'bad' });
    w.is(await w.call('linkPut', { name, slot: 'new1', body: note }), {}); w.is(await w.call('linkPut', { name, slot: 'new1', body: rand(100) }), { no: 'taken' }); w.later(TIMES.mailbox + 1); w.is(await w.call('linkGet', { name, slot: 'new1' }), { body: note }); w.is(await w.call('linkGet', { name: ten, slot: 'old1' }), { no: 'unknown' });
    w.is(await g.call('linkOpen', { name, day: true }), {}, 'asked again it is no longer than it was'); w.later(TIMES.dayLink - TIMES.mailbox - 2_000); w.is(await w.call('linkGet', { name, slot: 'new1' }), { body: note }); w.later(2_001); w.is(await w.call('linkGet', { name, slot: 'new1' }), { no: 'unknown' }); w.is(await w.call('linkPut', { name, slot: 'new2', body: note }), { no: 'unknown' });
    w.is(await g.call('linkOpen', { name: other, day: true }), {}); w.is(await g.call('linkOpen', { name: ten }), {}); w.is(await w.call('linkPut', { name: other, slot: 'old1', body: note }), {}); w.is(await g.call('linkDrop', { name: other }, g.phone.as), {}); w.is(await w.call('linkGet', { name: other, slot: 'old1' }), { no: 'unknown' }); w.is(await g.call('linkDrop', { name: other }), {}, 'twice is as good');
    w.is(await g.call('linkDrop', { name: ten }), {}); w.is(await w.call('linkGet', { name: ten, slot: 'old1' }), { no: 'wait' }, 'one of ten minutes is left alone'); w.later(86_400_000); for (let i = 0; i < LIMITS.linksADay / LIMITS.dayLink; i++) w.is(await g.call('linkOpen', { name: rand(16), day: true }), {}); w.is(await g.call('linkOpen', { name: rand(16), day: true }), { no: 'full' });
  }] as [string, (w: World) => Promise<void>]]),
  ['a paper key finds its vault while it is in the ring, or on its way there', async (w) => {
    const l = await begun(w), m = await begun(w), [a, b, c] = [rand(16), rand(16), rand(16)], note = rand(72), paper = await l.letIn('paper', true, a, note), key = await l.letIn('passkey'), put = (id: string, name: Bytes, body = note, as = l) => as.call('paperPut', { id, name, note: body }), finds = async (name: Bytes) => (await w.call('find', { name })).no ?? 'found';
    for (let i = 0; i < 2; i++) w.is(await put(paper.me, a), {}); w.is(await put(paper.me, a, rand(72), m), { no: 'taken' }); w.is(await put(paper.me, a, rand(72)), {}, 'its own it may write again');
    w.is(await put('coming', b), {}); w.is([await finds(a), await finds(b)], ['found', 'found'], 'the old one works until the new one is in'); w.is(await put('another', c), {}); w.is([await finds(a), await finds(b), await finds(c)], ['found', 'unknown', 'found'], 'one that never came goes');
    w.is(await l.takeOut([paper.me]), {}); w.is([await finds(a), key.got], ['unknown', {}]);
  }],
  ['a note at the door stays with the key it was left for, whoever else leaves one', async (w) => {
    const l = await begun(w), secret = rand(16), name = paperName(secret), note = paperNote(secret, l.vault), good = await l.letIn('paper', true, name, note), web = await l.letIn('device'), maybe = await l.letIn('paper', false, rand(16)), key = await l.letIn('passkey');
    const put = (by: Seat, id: string, n: Bytes, x: Bytes = rand(72)) => l.call('paperPut', { id, name: n, note: x }, by.as), stands = async (what: string) => { w.is(await w.call('find', { name }), { note }, what); };
    for (const [what, by] of [['a device', web], ['a key that nobody confirmed', maybe], ['a passkey', key], ['the one that made it', l.phone]] as const) { w.is(await put(by, good.me, rand(16)), { no: 'taken' }, what); w.is(await put(by, 'another', name), { no: 'taken' }, what); w.is(await put(by, key.me, rand(16)), { no: 'taken' }, `${what}, for who has none`); await stands(what); }
    w.is(await put(l.phone, good.me, name, note), {}, 'said twice'); await stands('said twice');
    // One that is on its way, while others leave theirs: it is there when its key comes in.
    const next = rand(16), h = await holder(), m = memberEntry(l.ring.ring, h, 'paper'), mine = rand(72); w.is(await put(l.phone, m.id, next, mine), {}); for (const by of [web, maybe, key]) for (let i = 0; i < 2; i++) w.is(await put(by, `${by.me}${i}`, rand(16)), {}); w.is(await put(web, m.id, rand(16)), { no: 'taken' }); w.is(await put(web, 'x', next), { no: 'taken' });
    w.later(86_400_000); w.is(await l.add([await add(l.ring, l.phone.h, l.phone.me, l.key, m)]), {}); w.is(await w.call('find', { name: next }), { note: mine }); await stands('to the end');
    // Of those that never came, each holder leaves one at most, and it goes with the holder.
    const left = rand(16); w.is(await put(web, 'y', left), {}); w.is((await w.call('find', { name: left })).no, undefined); w.is(await l.takeOut([web.me]), {}); w.is(await w.call('find', { name: left }), { no: 'unknown' }); await stands('one was taken out');
  }],
  ['what the owner opens: a new vault by its invite, one that exists by a code of its own, once and for one vault; an ordinary invite opens nothing and is not used up', async (w) => {
    // `medicines` is said to every vault, for an app from before 1 January 2027 (FOR_OLDER).
    const NO = ['medicines'], YES = ['choices', 'medicines'];
    const l = await begun(w), plain = await w.invite(), code = await w.invite(30, ['choices']), open = async (x: Life, code = '') => x.call('opens', { code }); w.is(await open(l), { opens: NO, decided: true });
    for (const c of [plain, 'NOTACODE00']) w.is(await open(l, c), { no: 'code' }); w.is(await open(l), { opens: NO, decided: true }); const g = await create(await holder()); w.is((await w.call('begin', { code: plain, ring: [g.op], sealed: [] })).vault?.length, 32, 'the ordinary one is as good as before');
    w.is(await open(l, code), { opens: YES, decided: true }); w.is(await open(l, code), { opens: YES, decided: true }, 'a lost answer costs nothing'); w.is(await open(l), { opens: YES, decided: true });
    const other = await begun(w); w.is(await open(other, code), { no: 'code' }); w.is(await open(other), { opens: NO, decided: true }); w.later(2 * 86_400_000); w.is(await open(other, code), { no: 'code' });
    const old = await w.invite(1, ['choices']); w.later(86_400_000); w.is(await open(other, old), { no: 'code' }); const fresh = await w.invite(30, ['choices']), h = await holder(), made = await create(h), born = await w.call('begin', { code: fresh, ring: [made.op], sealed: [] }); w.is(born.vault?.length, 32); w.is(await open(other, fresh), { no: 'code' });
  }],
  ['a person makes eight vaults to share, one more with each month, and what is shared makes none, asks no model and counts as nobody else\'s', async (w) => {
    const l = await begun(w), more = async (x: Life) => x.call('shelf', {}), first = await more(l); w.is(first.code?.length, 10); for (let i = 1; i < 8; i++) w.is((await more(l)).no, undefined); w.is(await more(l), { no: 'full' }); w.later(32 * 86_400_000); l.phone.as = (await l.signIn(l.phone.h)).as; w.is((await more(l)).no, undefined); w.is(await more(l), { no: 'full' });
    w.later(32 * 86_400_000); l.phone.as = (await l.signIn(l.phone.h)).as; const { code } = await more(l), h = await holder(), g = await create(h), s = new Life(w); s.vault = (await w.call('begin', { code: code!, ring: [g.op], sealed: [] })).vault!; s.ring = g.state; s.key = g.key; s.phone = { h, me: g.me, as: (await s.signIn(h)).as, dev: 0, n: 0 };
    w.is(await more(s), { no: 'bad' }); w.is(await s.call('tickets', { kind: 'read' }), { no: 'full' }); w.is(await w.call('begin', { code: code!, ring: [(await create(await holder())).op], sealed: [] }), { no: 'code' }, 'good for one');
    // Eight people with their devices come on one day, and that is more than a person's own vault lets in.
    await s.letIn('paper'); for (let i = 0; i < 14; i++) w.is((await s.letIn('device')).got, {});
    // A code of this kind changes nothing in a vault that is there, and one that nobody used ends after a day.
    w.later(32 * 86_400_000); l.phone.as = (await l.signIn(l.phone.h)).as; const other = (await more(l)).code!; w.is(await l.call('opens', { code: other }), { no: 'code' }); w.later(86_400_000); w.is(await w.call('begin', { code: other, ring: [(await create(await holder())).op], sealed: [] }), { no: 'code' });
  }],
  ['what several people share is held by their devices and by keys on paper, and by nothing else', async (w) => {
    const l = await begun(w); await l.letIn('passkey'); const g = await shelfOf(w, l); w.is((await g.letIn('device')).got, {}); const slip = await g.letIn('paper'), phone = g.phone; w.is(slip.got, {});
    // The one on paper reads the ring and lets a device in, and that is all. A device is taken out and does not go by itself.
    w.is((await g.call('ring', { which: 'vault', after: -1 }, slip.as)).no, undefined); w.is(await g.call('pull', { after: 0, max: 0 }, slip.as), { no: 'bad' }); w.is((await g.call('pull', { after: 0, max: 0 })).no, undefined);
    w.is(await g.call('ringAdd', { vault: [(await remove(g.ring, slip.h, slip.me, g.key, [phone.me])).op], sealed: [] }, slip.as), { no: 'bad' }); w.is(await g.call('ringAdd', { vault: [signed({ ...follows(g.ring, phone.me), kind: 'leave' }, phone.h)], sealed: [] }), { no: 'bad' }); w.is(await g.call('ringAdd', { vault: [turn(g.ring, phone)], sealed: [] }), { no: 'bad' });
    w.is(await g.call('ringAdd', { vault: [await add(g.ring, slip.h, slip.me, g.key, memberEntry(g.ring.ring, await holder(), 'paper'))], sealed: [] }, slip.as), { no: 'bad' }); const came = await add(g.ring, slip.h, slip.me, g.key, memberEntry(g.ring.ring, await holder(), 'device')); w.is(await g.add([came], [], slip.as), {});
    for (const kind of ['passkey', 'person'] as const) { const other = new Life(w); Object.assign(other, g); w.is((await other.letIn(kind)).got, { no: 'bad' }, kind); w.is((await g.signIn(await holder())).got, { no: 'unknown' }); }
    const { code } = await l.call('shelf', {}), h = await holder(), made = await create(h), key = await add(made.state, h, made.me, made.key, memberEntry(made.state.ring, await holder(), 'passkey')); w.is(await w.call('begin', { code: code!, ring: [made.op, key], sealed: [] }), { no: 'bad' }, 'nor with the first changes'); w.is((await w.call('begin', { code: code!, ring: [made.op], sealed: [] })).vault?.length, 32, 'and the invite is not used up by that');
  }],
  ['forgetting takes everything, and the same invite opens nothing new', async (w) => {
    const l = await begun(w), name = rand(16), key = await l.letIn('passkey'); await l.call('push', { items: [l.box()] }); w.is([key.got, await l.call('paperPut', { id: 'coming', name, note: rand(72) })], [{}, {}]); w.is(await l.call('erase', { sure: true }), {});
    w.is(await l.call('pull', { after: 0, max: 0 }), { status: 401 }); w.is(await l.call('erase', { sure: true }), { status: 401 }); w.is((await l.signIn(l.phone.h)).got, { no: 'gone' }); w.is(await w.call('find', { name }), { no: 'unknown' }); w.is(await w.call('begin', { code: l.code, ring: [l.first], sealed: [] }), { no: 'code' });
  }],
  ['nobody uses up another\'s minute, and whoever asks too often waits', async (w) => {
    const l = await begun(w), tablet = (await l.letIn('passkey'), await l.letIn('device')), pull = (as: Pass | string, address: string) => w.call('pull', { after: 0, max: 0 }, as, address); await w.minute();
    const made = `${l.phone.as.token.split('.')[0]}.${'A'.repeat(64)}`; const refused = async (as: Pass | string, address: string) => { const got: Record<number, number> = {}; for (let i = 0; i < PER_MINUTE.address + 20; i++) { const { status = 200 } = await pull(as, address); got[status] = (got[status] ?? 0) + 1; } return got; };
    // Who sends tokens that are refused uses up the minute of the place they come from. Whoever has a good one is not held back by that, not even from there.
    w.is(await refused(made, '198.51.100.7'), { 401: PER_MINUTE.address, 429: 20 }); w.is((await pull(l.phone.as, '198.51.100.7')).head, 0); await w.minute(); let slow = 0; for (let i = 0; i < PER_MINUTE.session + 20; i++) if ((await pull(tablet.as, '198.51.100.8')).status === 429) slow++; w.is(slow, 20); w.is((await pull(l.phone.as, '198.51.100.8')).head, 0);
    await w.minute(); slow = 0; for (let i = 0; i < PER_MINUTE.address + 5; i++) if ((await w.call('find', { name: rand(16) }, undefined, '198.51.100.9')).status === 429) slow++; w.is(slow, 5);
    await w.minute(); slow = 0; for (let i = 0; i < PER_MINUTE.link + 5; i++) if ((await w.call('linkGet', { name: rand(16), slot: 'old1' }, undefined, '198.51.100.9')).status === 429) slow++; w.is(slow, 5); w.is(await w.call('find', { name: rand(16) }, undefined, '198.51.100.10'), { no: 'unknown' });
    const { as } = await l.signIn(tablet.h); await w.minute(); w.is(await l.takeOut([tablet.me]), {}); w.is(await refused(as, '198.51.100.11'), { 401: PER_MINUTE.address, 429: 20 }, 'a token that was good once is no better'); w.is((await pull(l.phone.as, '198.51.100.11')).head, 0);
  }],
];
