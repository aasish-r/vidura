// One question on its way to the relay. `fetch` says only that it failed. This older way also says whether any of it had left by then, in Chromium and in
// WebKit, and the list of what was sent must be right in both cases (docs/decisions/044-what-went-is-written-down-first.md).
import { NotSent } from './relay.ts';

/** Like `fetch` without credentials: a cookie would go only to our own address, and we set none. An answer from any other address than the one that was asked is none. */
export function posted(url: string, body: unknown, signal: AbortSignal): Promise<unknown> {
  return new Promise((yes, no) => {
    const x = new XMLHttpRequest(); let left = false; const failed = (why: string) => { no(left ? new Error(why) : new NotSent(why)); };
    if (signal.aborted) { failed('late'); return; }
    // `progress` comes when bytes have gone, `load` when all have. A connection that was never made fires neither.
    x.upload.onprogress = (e) => { if (e.loaded > 0) left = true; }; x.upload.onload = () => { left = true; };
    x.open('POST', url); x.setRequestHeader('content-type', 'application/json'); x.responseType = 'text';
    x.onerror = () => { failed('no connection'); }; x.onabort = () => { failed('late'); };
    x.onload = () => { left = true; if (x.status < 200 || x.status > 299 || x.responseURL !== url) { failed('no answer'); return; } try { yes(JSON.parse(x.responseText)); } catch { failed('no answer'); } };
    signal.addEventListener('abort', () => { x.abort(); }, { once: true }); x.send(JSON.stringify(body));
  });
}
