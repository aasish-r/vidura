// The way to the real server. See protocol.ts for the rules it follows.
import { b64, readToken } from '@vidura/crypto/server';
import { decode, encode } from './cbor.ts';
import { type Call, LIVE, type Live, Offline, Outdated, Resting, SignedOut, type Transport, papersFor } from './protocol.ts';

/** The calls of a first minute, before anybody is signed in. Each may be sent again as it is: the same invite and ring give the same vault. */
const FIRST = new Set<Call>(['begin', 'challenge', 'session', 'find']);
/** How long to wait before each of the three repeats. The first request a new server gets is the dearest, and the runtime may end it. The next one mostly passes. */
export const REPEATS = [100, 300, 900] as const;

export interface Net { fetch: typeof fetch; WebSocket?: typeof WebSocket }
/** `base` is the app's own address, such as https://app.example. Answers later than `patience` count as offline. */
export function httpTransport(base: string, net: Net = globalThis, patience = 30_000): Transport {
  return {
    async call(call, body, as) {
      const out = encode(body) as Uint8Array<ArrayBuffer>, { token, proof } = papersFor(call, out, as), ask = {
        method: 'POST', body: out, signal: AbortSignal.timeout(patience), cache: 'no-store', credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer',
        headers: { 'content-type': 'application/cbor', ...(token ? { authorization: `Bearer ${token}` } : {}), ...(proof ? { 'x-proof': proof } : {}) },
      } as const;
      let r: Response, bytes: Uint8Array;
      try {
        r = await net.fetch(`${base}/v1/${call}`, ask);
        // Nobody of ours says that: the request was ended half-way. When the server itself wants a rest, it says for how long.
        if (FIRST.has(call)) for (const ms of REPEATS) { if (r.status < 500 || r.headers.has('retry-after')) break; await new Promise((d) => { setTimeout(d, ms); }); r = await net.fetch(`${base}/v1/${call}`, ask); }      // `base` is the address the app was built for, or the page's own, and `call` one of our names
        bytes = new Uint8Array(await r.arrayBuffer());
      } catch { throw new Offline('no answer'); }
      if (r.status === 401) throw new SignedOut('sign in again');
      if (r.status === 429 || r.status === 503) { const s = Number(r.headers.get('retry-after')); throw new Resting(s > 0 ? s * 1000 : undefined); }
      if (r.status === 410) throw new Outdated('please update');
      if (!r.ok) throw new Offline(`status ${r.status}`);
      try { return decode(bytes) as never; } catch { throw new Offline('not our server'); }     // a hotel's sign-in page, for one
    },
    // A browser cannot set headers on a socket. The vault's id goes in its list of protocols, so that the Worker finds the object,
    // and the token is the first message. Neither goes in the address, which gets logged.
    ...(net.WebSocket ? {
      listen(token, heard, ended) {
        const ws = new net.WebSocket!(`${base.replace(/^http/, 'ws')}/v1/live`, [LIVE, b64(readToken(token)!.vault)]); let quiet = false, over = false;
        const end = () => { if (over) return; over = true; clearInterval(beat); ws.close(); ended(); };
        // A phone that changed networks keeps a dead socket that never says so. Ask now and then, and give up when nothing came back.
        const beat = setInterval(() => { if (quiet) { end(); return; } quiet = true; if (ws.readyState === 1) ws.send('p'); }, BEAT);
        ws.binaryType = 'arraybuffer';
        ws.onopen = () => ws.send(token);
        ws.onmessage = (e) => { quiet = false; if (typeof e.data !== 'string') try { heard(decode(new Uint8Array(e.data as ArrayBuffer)) as Live); } catch { /* the next pull tells the same */ } };
        ws.onclose = end;
        return () => { over = true; clearInterval(beat); ws.close(); };
      },
    } satisfies Pick<Transport, 'listen'> : {}),
  };
}
const BEAT = 45_000;
