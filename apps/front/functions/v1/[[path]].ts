// The one door for /v1/*. Questions for a model go to the relay, with nothing that says who asks. Everything else goes to the vault.
interface Env { VAULT: Fetcher; RELAY: Fetcher }

/** The phone app's page lives here. It is the only other origin that may call, and it signs in with a token like everyone. */
const PHONE = 'https://localhost';
const ANSWERS: Record<string, string> = {
  'cache-control': 'no-store', 'content-security-policy': "default-src 'none'; frame-ancestors 'none'", 'referrer-policy': 'no-referrer',
  'strict-transport-security': 'max-age=31536000', 'x-content-type-options': 'nosniff', vary: 'origin',
};

/** What goes to the relay, which never learns who sent it: a question to a model, one answer about use, what somebody tells us, and the sums. */
const NAMELESS = new Set(['/v1/ask', '/v1/count', '/v1/words', '/v1/sums']);

/** The relay takes no more than this. */
const LARGEST = 64_000;
/** The body, or nothing when it is larger. It is read piece by piece, whatever its header says, so what is too large is never held whole. */
async function within(request: Request): Promise<Uint8Array | undefined> {
  const parts: Uint8Array[] = []; let n = 0; if (Number(request.headers.get('content-length') ?? 0) > LARGEST) return undefined;
  const reader = request.body?.getReader(); while (reader) { const { done, value } = await reader.read(); if (done) break; n += value.byteLength; if (n > LARGEST) { await reader.cancel().catch(() => {}); return undefined; } parts.push(value); }
  const all = new Uint8Array(n); let at = 0; for (const p of parts) { all.set(p, at); at += p.byteLength; } return all;
}

export const onRequest: PagesFunction<Env> = async ({ request, env }) => {
  const path = new URL(request.url).pathname, key = request.headers.get('x-count');
  const phone = request.headers.get('origin') === PHONE;
  let out: Response;
  // A Worker that the runtime ended throws here. Uncaught, the phone app could not even read that something was wrong, because the answer would lack its header.
  try {
    if (request.method === 'OPTIONS') out = new Response(null, { status: phone ? 204 : 403 });
    else if (NAMELESS.has(path)) {
      // A new request, not a copy of theirs: no token, no address, no cookie, not even the browser's name. `x-count` is the owner's, and only for the sums.
      const body = await within(request);
      if (!body) out = new Response(null, { status: 413 });
      else out = await env.RELAY.fetch(`https://relay${path}`, { method: request.method, ...(request.method === 'POST' ? { body } : {}), headers: { 'content-type': 'application/json', 'content-length': String(body.byteLength), ...(path === '/v1/sums' && key ? { 'x-count': key } : {}) } });
    } else out = await env.VAULT.fetch(request);
  } catch { out = new Response(null, { status: 502 }); }

  if (out.status === 101) return out;                 // an open socket must be handed back untouched
  out = new Response(out.body, out);
  for (const [k, v] of Object.entries(ANSWERS)) out.headers.set(k, v);
  if (phone) {
    out.headers.set('access-control-allow-origin', PHONE);
    out.headers.set('access-control-expose-headers', 'retry-after');
    if (request.method === 'OPTIONS') { out.headers.set('access-control-allow-headers', 'authorization, content-type, x-proof'); out.headers.set('access-control-allow-methods', 'POST'); out.headers.set('access-control-max-age', '86400'); }
  }
  return out;
};
