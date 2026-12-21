// The gate. It checks what costs nothing to check (version, address, the server's own signature on an id) before anything is
// opened, so that a stranger with a loop reaches no vault and writes no row. Everything about one person happens in vault.ts.
import { b64u, log, mac, same, where } from '@vidura/server';
import { No, STATUS, answer, body, isNo, message, refusal } from './answer.ts';
import { type Env, hosts } from './env.ts';
import { type Token, COOKIE, doorOf, mustBeOurPage, newChallenge, newVaultId, realChallenge, realVaultId, tokenOf, tokenText, vaultOf } from './ids.ts';
import * as M from './messages.ts';
import { goodDeviceKey, sha256 } from './proof.ts';
import { follow, pack } from './ring.ts';
import { type Found, type Name, find } from './routes.ts';
import type { Read } from './shape.ts';
import { pushKey } from './webpush.ts';

export { Door } from './door.ts';
export { Vault } from './vault.ts';

/** The protocol versions this server speaks: the newest and, once there is one, the one before it. */
const SPEAKS = [1];
const YEAR = 365 * 86_400;

export default {
  async fetch(req, env): Promise<Response> {
    const started = Date.now(), at = find(req.method, new URL(req.url).pathname);
    const spoken = versionOf(req);
    let out: Response, event = 'ok';
    try {
      if (!at) throw new No('gone');
      if (!SPEAKS.includes(spoken) && at.route !== '/v1/about') throw new No('version', { speaks: SPEAKS });
      out = at.who === 'open' ? await openRoute(req, env, at) : await signedRoute(req, env, at.name);
    } catch (e) {
      if (!(e instanceof No)) log({ event: 'error', route: at?.route ?? 'none', code: where(e), ms: 0, version: 0 });
      out = answer(refusal(e instanceof No ? e : new No('error')));
    }
    const why = out.headers.get('x-why');
    if (why) event = why in STATUS ? `no-${why}` : 'no';
    log({ event, route: at?.route ?? 'none', code: out.status, ms: Date.now() - started, version: spoken });
    return out;
  },
} satisfies ExportedHandler<Env>;

function versionOf(req: Request): number {
  const v = req.headers.get('x-vidura') ?? /(?:^|,\s*)vidura\.(\d{1,3})(?:,|$)/.exec(req.headers.get('sec-websocket-protocol') ?? '')?.[1];
  return v && /^\d{1,3}$/.test(v) ? Number(v) : 0;
}

/** Routes for someone signed in. The body is passed on unread. */
async function signedRoute(req: Request, env: Env, name: Name): Promise<Response> {
  const token = await checkedToken(req, env);
  if (!(await env.BY_VAULT.limit({ key: b64u(token.vault.subarray(0, 16)) })).success) throw new No('busy');
  const out = await vaultOf(env, token.vault).fetch(req);
  return name === 'DELETE /v1/session' && out.ok ? withCookie(out, '', 0) : out;
}
async function checkedToken(req: Request, env: Env): Promise<Token> {
  const t = tokenOf(req);
  if (!t) throw new No('signed-out');
  if (t.cookie) mustBeOurPage(req, hosts(env));
  if (!await realVaultId(env, t.token.vault)) throw new No('signed-out');
  return t.token;
}

async function openRoute(req: Request, env: Env, at: Found): Promise<Response> {
  if (!(await env.BY_ADDRESS.limit({ key: req.headers.get('cf-connecting-ip') ?? 'none' })).success) throw new No('busy');
  return open[at.name as Name<'open'>](req, env);
}
const read = async <T>(req: Request, shape: Read<T>): Promise<T> => shape(message(await body(req, M.MAX.small)));

const open: Record<Name<'open'>, (req: Request, env: Env) => Promise<Response>> = {
  'GET /v1/about': async (_, env) => answer({ t: 'ok', speaks: SPEAKS, now: Date.now(), host: env.APP_HOST, pushKey: pushKey(env) }),

  'POST /v1/vaults': async (req, env) => {
    const m = await read(req, M.newVault);
    if (!await goodDeviceKey(m.key)) throw new No('bad');
    const { state, op } = await follow(null, m.genesis);
    if (op.kind !== 'genesis') throw new No('ring');
    // The invite is spent only once everything else is known to be right.
    const code = await inviteHash(env, m.invite), by = await sha256(m.genesis.sig);
    const id = await doorOf(env).redeem(code, by, await newVaultId(env));
    if (!id) throw new No('invite');
    const made = await vaultOf(env, id).create(id as Uint8Array<ArrayBuffer>, { body: m.genesis.body, sig: m.genesis.sig, state: pack(state), member: op.add.id, key: m.key });
    return isNo(made) ? answer(made) : signedIn(req, env, made, { vault: id });
  },

  'POST /v1/challenge': async (req, env) => {
    const { vault } = await read(req, M.ask);
    if (!await realVaultId(env, vault)) throw new No('no-vault');
    return answer({ t: 'ok', challenge: await newChallenge(env, vault, Date.now()) });
  },

  'POST /v1/session': async (req, env) => {
    const { vault, challenge, by } = await read(req, M.signIn);
    if (!await realVaultId(env, vault)) throw new No('no-vault');
    if (!await realChallenge(env, vault, challenge, Date.now())) throw new No('signature');
    const got = await vaultOf(env, vault).signIn(vault, challenge, by);
    return isNo(got) ? answer(got) : signedIn(req, env, got, {});
  },

  'POST /v1/find': async (req, env) => {
    const vault = await doorOf(env).find((await read(req, M.find)).name);
    if (!vault) throw new No('no-vault');
    return answer({ t: 'ok', vault });
  },

  'POST /v1/box': async (req, env) => {
    const m = await read(req, M.mailbox), door = doorOf(env);
    if (m.do === 'open') {
      const token = await checkedToken(req, env), no = await vaultOf(env, token.vault).mayLink(token);
      if (no) return answer(no);
      if (!await door.open(m.name, m.body)) throw new No('taken');
    } else if (m.do === 'put') {
      const how = await door.put(m.name, m.slot, m.body);
      if (how !== 'ok') throw new No(how);
    } else if (m.do === 'take') {
      const got = await door.take(m.name, m.slot);
      if (!got) throw new No('wait');
      return answer({ t: 'ok', body: got });
    } else await door.close(m.name);
    return answer({ t: 'ok' });
  },

  // Only the owner of the service makes invites, with a key that is nowhere in the app.
  'POST /v1/invites': async (req, env) => {
    const given = req.headers.get('x-owner') ?? '';
    if (env.OWNER_KEY.length < 32) throw new Error('secret missing');
    // Compared as signatures, which takes the same time whatever was sent.
    if (!same(await mac(env.ID_KEY, 'vidura/1/owner', utf8(given)), await mac(env.ID_KEY, 'vidura/1/owner', utf8(env.OWNER_KEY)))) throw new No('gone');
    const { count, days } = await read(req, M.invites), codes = Array.from({ length: count }, newInvite);
    await doorOf(env).invite(await Promise.all(codes.map((c) => inviteHash(env, c))), Date.now() + days * 86_400_000);
    return answer({ t: 'ok', codes });
  },
};

const utf8 = (s: string) => new TextEncoder().encode(s);
/** Ten characters without I, L, O and U, so that a code can be read aloud and typed: 50 random bits. */
const LETTERS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const newInvite = (): string => [...crypto.getRandomValues(new Uint8Array(10))].map((x) => LETTERS[x & 31]).join('');
/** The Door keeps only this. The key stops anyone who has the Door's rows from trying all the codes. */
const inviteHash = (env: Env, typed: string) => mac(env.ID_KEY, 'vidura/1/invite', utf8(typed.toUpperCase().replace(/[\s-]/g, '').replaceAll('O', '0').replace(/[IL]/g, '1')));

/** In our own page the token travels as a cookie that no script can read. The phone's app gets it in the answer. */
function signedIn(req: Request, env: Env, got: { token: Token; dev: number }, more: Record<string, Uint8Array>): Response {
  const token = tokenText(got.token), ours = hosts(env).some((h) => req.headers.get('origin') === `https://${h}`);
  const out = answer({ t: 'ok', dev: got.dev, ...more, ...(ours ? {} : { token }) });
  return ours ? withCookie(out, token, YEAR) : out;
}
function withCookie(out: Response, value: string, seconds: number): Response {
  const r = new Response(out.body, out);
  r.headers.append('set-cookie', `${COOKIE}=${value}; Path=/; Max-Age=${seconds}; Secure; HttpOnly; SameSite=Strict`);
  return r;
}
