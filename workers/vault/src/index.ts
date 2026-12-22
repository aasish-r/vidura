// The gate. It checks what costs nothing to check (the address, the server's own signature on an id) before anything is
// opened, so that a stranger with a loop reaches no vault and writes no row. Everything about one person is in vault.ts.
import { type Ring, type Signed, RingError, b64, inviteCodeHash, isVaultId, makeVaultId, newInviteCode, newSession, nextRing, packRing, sessionOf, unb64 } from '@vidura/crypto/server';
import { decode } from '@vidura/sync/cbor';
import { type In, LIVE, OPEN, type Out, TIMES, isCall } from '@vidura/sync/protocol';
import { log, mac, same, where } from '@vidura/server';
import { Refused, Status, WHY, answer, body, read, told } from './answer.ts';
import { goodChallenge, nameOf, newChallenge } from './challenge.ts';
import { type Env, doorOf, idKey, vaultOf } from './env.ts';
import { slim } from './vault.ts';
import { pushKey } from './webpush.ts';

export { Door } from './door.ts';
export { Vault } from './vault.ts';

type Open = 'begin' | 'challenge' | 'session' | 'find' | 'linkPut' | 'linkGet' | 'pushKey';

export default {
  async fetch(req, env): Promise<Response> {
    const started = Date.now(), name = new URL(req.url).pathname.replace(/^\/v1\//, '');
    // Only names from our own list reach the log: a path is something a stranger wrote.
    const route = name === 'live' || name === 'invites' || name === 'people' || isCall(name) ? name : 'none';
    let out: Response, event = 'ok';
    try { out = await answerTo(route, req, env); } catch (e) {
      const said = told(e);
      if (!said) log({ event: 'error', route, code: where(e), ms: 0, version: 1 });
      out = said ?? new Response(null, { status: 500 });
    }
    if (!out.ok && out.status !== 101) event = 'turned-away';
    const why = out.headers.get(WHY);
    if (why) { event = `no-${why}`; out = new Response(out.body, out); out.headers.delete(WHY); }
    log({ event, route, code: out.status, ms: Date.now() - started, version: 1 });
    return out;
  },
} satisfies ExportedHandler<Env>;

async function answerTo(name: string, req: Request, env: Env): Promise<Response> {
  if (name === 'live') {
    // A browser can put nothing but a list of protocols on a socket. The vault's id goes there, only to find the object:
    // it opens nothing. The token follows as the first message.
    const said = (req.headers.get('sec-websocket-protocol') ?? '').split(',').map((s) => s.trim()), id = said[0] === LIVE ? unb64Safe(said[1]) : null;
    if (!id || !isVaultId(idKey(env), id)) throw new Status(401);
    await notTooFast(env.BY_VAULT, b64(id));
    return vaultOf(env, id).fetch(req);
  }
  if (req.method !== 'POST') throw new Status(404);
  if (name === 'invites') { await notTooFast(env.BY_ADDRESS, addressOf(req)); return invites(req, env); }
  if (name === 'people') { await notTooFast(env.BY_ADDRESS, addressOf(req)); if (!await holds(env, req.headers.get('x-count'), env.COUNT_KEY)) throw new Status(404); return Response.json(await doorOf(env).sums(), { headers: { 'cache-control': 'no-store' } }); }
  if (!isCall(name)) throw new Status(404);
  if (OPEN.has(name)) { await notTooFast(env.BY_ADDRESS, addressOf(req)); return answer(await open[name as Open](await read(req, name) as never, env)); }
  // Signed in: the token names the vault. Its body is passed on unread.
  const token = /^Bearer (\S+)$/.exec(req.headers.get('authorization') ?? '')?.[1], s = token ? sessionOf(idKey(env), token) : null;
  if (!s) throw new Status(401);
  await notTooFast(env.BY_VAULT, b64(s.vault));
  return vaultOf(env, s.vault).fetch(req);
}
const unb64Safe = (s = ''): Uint8Array | null => { try { return unb64(s); } catch { return null; } };
const addressOf = (req: Request): string => req.headers.get('cf-connecting-ip') ?? 'none';
async function notTooFast(limit: RateLimit, key: string): Promise<void> { if (!(await limit.limit({ key })).success) throw new Status(429, 60); }

const open: { [K in Open]: (m: In<K>, env: Env) => Promise<Out<K>> } = {
  async begin(m, env) {
    const vault = await checked(m.ring), sealed = m.sealed.length ? await checked(m.sealed) : null;
    // A second device needs something else that opens the vault, here as anywhere.
    const kinds = [...vault.members.values()].map((x) => x.kind);
    if (kinds.filter((k) => k === 'device').length > 1 && !kinds.some((k) => k !== 'device')) throw new Refused('lone');
    // The invite is spent only once everything else is known to be right.
    if (!await doorOf(env).redeem(inviteCodeHash(m.code), unb64(vault.ring))) throw new Refused('code');
    const id = makeVaultId(idKey(env), vault.ring);
    const made = await vaultOf(env, id).begin({ changes: m.ring, ring: packRing(slim(vault)) }, { changes: m.sealed, ring: sealed && packRing(slim(sealed)) });
    // The door learns that one more came, and which word the owner gave that batch of invites. A lost answer that is asked for again counts once.
    if (made && !await doorOf(env).came(inviteCodeHash(m.code))) await vaultOf(env, id).uncounted();
    return { vault: id };
  },
  async challenge({ vault }, env) {
    if (!isVaultId(idKey(env), vault)) throw new Refused('unknown');
    return { challenge: await newChallenge(env, vault, Date.now()) };
  },
  async session(m, env) {
    if (!isVaultId(idKey(env), m.vault)) throw new Refused('unknown');
    if (!await goodChallenge(env, m.vault, m.challenge, Date.now())) throw new Refused('proof');
    const s = newSession(m.vault), how = await vaultOf(env, m.vault).signIn(m.vault, m.key, m.challenge, m.sig, nameOf(m.challenge), s.keep);
    if (how !== 'ok') throw new Refused(how);
    const now = Date.now();
    return { token: s.token, until: now + TIMES.session, now };
  },
  async find({ name }, env) {
    const note = await doorOf(env).find(name);
    if (!note) throw new Refused('unknown');
    return { note };
  },
  async linkPut(m, env) {
    const how = await doorOf(env).put(m.name, m.slot, m.body);
    if (how !== 'ok') throw new Refused(how);
    return {};
  },
  async linkGet(m, env) {
    const got = await doorOf(env).get(m.name, m.slot);
    if (typeof got === 'string') throw new Refused(got);
    return { body: got };
  },
  pushKey: async (_, env) => ({ key: pushKey(env) }),
};
async function checked(changes: Signed[]): Promise<Ring> {
  let ring: Ring | null = null;
  try { for (const c of changes) ring = (await nextRing(ring, c)).ring; } catch (e) { if (e instanceof RingError) throw new Refused('bad'); throw e; }
  return ring!;
}

/** Is this the key? Compared as signatures, which takes the same time whatever was sent. */
async function holds(env: Env, shown: string | null, key: string | undefined): Promise<boolean> {
  const sign = (s: string) => mac(env.ID_KEY, 'vidura/1/owner', new TextEncoder().encode(s));
  return (key?.length ?? 0) >= 32 && same(await sign(shown ?? ''), await sign(key!));
}
/** Only the owner of the service makes invites, with a key that is nowhere in the app. Not part of the protocol. */
async function invites(req: Request, env: Env): Promise<Response> {
  if (!(env.OWNER_KEY?.length >= 32)) throw new Error('secret missing');
  if (!await holds(env, req.headers.get('x-owner'), env.OWNER_KEY)) throw new Status(404);
  let m: unknown;
  try { m = decode(await body(req, 100)); } catch { throw new Refused('bad'); }
  const { count, days, how = '' } = (m ?? {}) as Record<string, unknown>, whole = (v: unknown, max: number): v is number => Number.isInteger(v) && (v as number) > 0 && (v as number) <= max;
  if (!whole(count, 50) || !whole(days, 60) || typeof how !== 'string' || !/^[a-z]{0,20}$/.test(how)) throw new Refused('bad');
  const codes = Array.from({ length: count }, newInviteCode);
  await doorOf(env).invite(codes.map(inviteCodeHash), Date.now() + days * 86_400_000, how);
  return answer({ codes });
}
