import assert from 'node:assert/strict';
import { test } from 'node:test';
import { there } from '../../there.ts';

const AT = 'https://site.example', PAGE = '<script type="module" src="/assets/index-a1.js"></script><link rel="stylesheet" href="/assets/look-b2.css"><a href="/privacy">x</a>', RULES = { 'content-type': 'text/html', 'content-security-policy': "default-src 'none'; script-src 'self'" };
/** A site that is as it should be, but for what a test changes: an address, and what it answers there. */
function site(other: Record<string, (n: number) => Response | Error> = {}) {
  const asked: { at: string; init?: RequestInit }[] = [], waits: number[] = [], times = new Map<string, number>();
  const all: Record<string, () => Response> = { '/': () => new Response(PAGE, { headers: RULES }), '/assets/index-a1.js': () => new Response('1', { headers: { 'content-type': 'text/javascript' } }), '/assets/look-b2.css': () => new Response('a{}', { headers: { 'content-type': 'text/css' } }), '/v1/ask': () => Response.json({ no: 'input' }) };
  const look = () => there(async (at, init) => { asked.push({ at, ...(init ? { init } : {}) }); const p = new URL(at).pathname, n = (times.get(p) ?? 0) + 1; times.set(p, n); const r = other[p]?.(n) ?? all[p]?.() ?? new Response(null, { status: 404 }); if (r instanceof Error) throw r; return r; }, async (ms) => { waits.push(ms); }, [AT]);
  return { look, asked, waits };
}
test('a site that is there is looked at once: the page, each file it names, and the way to the model with nothing in the question', async () => {
  const s = site(); assert.deepEqual(await s.look(), []); assert.deepEqual(s.asked.map((a) => new URL(a.at).pathname).sort(), ['/', '/assets/index-a1.js', '/assets/look-b2.css', '/v1/ask']); assert.deepEqual(s.waits, []);
  assert.equal(s.asked.find((a) => a.at.endsWith('/v1/ask'))!.init!.body, '{}');
});
const HTML = () => new Response(PAGE, { headers: RULES });
for (const [what, other, says] of [
  ['the page is gone', { '/': () => new Response('', { status: 522 }) }, /answers 522/],
  ['nobody answers', { '/': () => new Error('getaddrinfo') }, /does not answer: getaddrinfo/],
  ['the page without its rules', { '/': () => new Response(PAGE) }, /without its rules/],
  ['another page in its place', { '/': () => new Response('<h1>Parked</h1>', { headers: RULES }) }, /names no script/],
  ['a file that is gone', { '/assets/index-a1.js': () => new Response('', { status: 404 }) }, /index-a1\.js answers 404/],
  ['the page in the place of a file', { '/assets/look-b2.css': HTML }, /look-b2\.css answers 200, text\/html/],
  ['no way to the model', { '/v1/ask': () => new Response('', { status: 404 }) }, /v1\/ask answers 404/],
  ['the page in the place of the way to the model', { '/v1/ask': HTML }, /v1\/ask answers 200, and not/],
  ['a relay that is broken', { '/v1/ask': () => Response.json({ no: 'resting' }) }, /v1\/ask answers 200, and not/],
] as [string, Record<string, () => Response | Error>, RegExp][]) test(`it is said, after a second look: ${what}`, async () => { const s = site(other), bad = await s.look(); assert.equal(bad.length, 1, bad.join('; ')); assert.match(bad[0], says); assert.deepEqual(s.waits, [60_000]); });
test('what is well again a minute later is no mail to anybody', async () => { const s = site({ '/v1/ask': (n) => (n === 1 ? new Response('', { status: 503 }) : Response.json({ no: 'input' })) }); assert.deepEqual(await s.look(), []); assert.deepEqual(s.waits, [60_000]); });
