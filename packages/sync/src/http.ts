// The way to the real server. See protocol.ts for the rules it follows.
import { decode, encode } from './cbor.ts';
import { b64, readToken } from '@vidura/crypto/server';
import { LIVE, type Live, Offline, Resting, SignedOut, type Transport } from './protocol.ts';

export interface Net { fetch: typeof fetch; WebSocket?: typeof WebSocket }
/** `base` is the app's own address, such as https://app.example. Answers later than `patience` count as offline. */
export function httpTransport(base: string, net: Net = globalThis, patience = 30_000): Transport {
  return {
    async call(call, body, token) {
      let r: Response, bytes: Uint8Array;
      try {
        r = await net.fetch(`${base}/v1/${call}`, {
          method: 'POST', body: encode(body) as Uint8Array<ArrayBuffer>, signal: AbortSignal.timeout(patience), cache: 'no-store', credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer',
          headers: { 'content-type': 'application/cbor', ...(token ? { authorization: `Bearer ${token}` } : {}) },
        });
        bytes = new Uint8Array(await r.arrayBuffer());
      } catch { throw new Offline('no answer'); }
      if (r.status === 401) throw new SignedOut('sign in again');
      if (r.status === 429 || r.status === 503) { const s = Number(r.headers.get('retry-after')); throw new Resting(s > 0 ? s * 1000 : undefined); }
      if (!r.ok) throw new Offline(`status ${r.status}`);
      try { return decode(bytes) as never; } catch { throw new Offline('not our server'); }     // a hotel's sign-in page, for one
    },
    // A browser cannot set headers on a socket. The vault's id travels as its second protocol name, so that the Worker finds the
    // object, and the token is the first message. Neither goes in the address, which gets logged.
    ...(net.WebSocket ? {
      listen(token: string, heard: (l: Live) => void) {
        const ws = new net.WebSocket!(`${base.replace(/^http/, 'ws')}/v1/live`, [LIVE, b64(readToken(token)!.vault)]);
        ws.binaryType = 'arraybuffer';
        ws.onopen = () => ws.send(token);
        ws.onmessage = (e) => { try { heard(decode(new Uint8Array(e.data as ArrayBuffer)) as Live); } catch { /* the next pull tells the same */ } };
        return () => ws.close();
      },
    } : {}),
  };
}
