// node left.mjs chromium|webkit   When a request fails, had its words left this device? The list of what was sent rests on the answer (src/post.ts), so it is asked of a real browser.
import assert from 'node:assert/strict';
import * as playwright from 'playwright';
import { serve } from './serve.mjs';

const kind = process.argv[2], AT = 'http://localhost:8812'; let got = '', failed = 0;
const pages = await serve(8812, undefined, (q, r) => {
  if (q.method !== 'POST') return false; let b = '';
  q.on('data', (d) => { b += d; }).on('end', () => { got = b; switch (q.url) { case '/ok': r.writeHead(200).end('{"out":1}'); break; case '/gateway': r.writeHead(502).end('no'); break; case '/words': r.writeHead(200).end('<p>not ours'); break; case '/elsewhere': r.writeHead(307, { location: '/ok' }).end(); break; case '/drop': q.socket.destroy(); break; default: /* it never answers */ } });
  return true;
});
const br = await playwright[kind].launch(), ctx = await br.newContext(), p = await ctx.newPage(); await p.goto(`${AT}/packages/engine/e2e/left.html`);
/** What `posted` says, and whether the server had the words. */
const ask = async (url, ms = 1500) => { got = ''; return [await p.evaluate(([u, t]) => new Promise((yes) => { window.w ??= new Worker('left-worker.mjs', { type: 'module' }); const { w } = window; w.onmessage = (e) => yes(e.data); w.postMessage([u, t]); }), [url, ms]), got.includes('zephyr')]; };
const step = async (name, url, wanted, ms) => { try { assert.deepEqual(await ask(url, ms), wanted); console.log(`ok    ${name}`); } catch (e) { failed++; console.log(`FAIL  ${name}: ${e.message}`); } };
console.log(kind);
await step('an answer', `${AT}/ok`, ['{"out":1}', true]);
await step('an answer that is none, from something in between', `${AT}/gateway`, ['Error', true]);
await step('an answer that is no JSON', `${AT}/words`, ['Error', true]);
await step('an answer from another address', `${AT}/elsewhere`, ['Error', true]);
await step('the connection breaks before the answer', `${AT}/drop`, ['Error', true]);
await step('no answer in time', `${AT}/never`, ['Error', true], 400);
await step('no time left at all', `${AT}/ok`, ['NotSent', false], 0);
await ctx.setOffline(true); await step('offline', `${AT}/ok`, ['NotSent', false]); await ctx.setOffline(false);
pages.close(); pages.closeAllConnections(); await step('nobody listens', `${AT}/ok`, ['NotSent', false]);
await br.close(); process.exit(failed ? 1 : 0);
