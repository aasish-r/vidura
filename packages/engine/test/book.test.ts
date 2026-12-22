// "Give me everything", as a page. It holds a whole life and is opened in any browser, so nothing in the records may become a part of the page.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Rec } from '@vidura/core';
import { IST, meera, NOW } from '@vidura/core/demo';
import { createEngine } from '../src/host.ts';

const EVIL = '<img src=y onerror=alert(1)>', KEEP = new Set(['id', 'role', 'act', 'state', 'via', 'kind', 'shape', 'freq', 'day', 'start', 'from', 'to', 'at', 'until', 'made', 'closed', 'by', 'since', 'parent', 'serves', 'thing', 'with', 'about', 'holder', 'replaces', 'copyOf', 'instead', 'slot', 'zone', 'notBefore', 'after', 'as', 'expires', 'of', 'per', 'page', 'give', 'energy']);
/** Every text in a record becomes a tag, except what says what kind of record it is, when it is and what it belongs to. */
const spoilt = (v: unknown, k = ''): unknown => typeof v === 'string' ? (KEEP.has(k) ? v : EVIL) : Array.isArray(v) ? v.map((x) => spoilt(x, k)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([f, x]) => [f, spoilt(x, f)])) : v;
test('whatever a record holds, the page to read has no tag but its own, and nothing in it may run or call out', async () => {
  const records = meera(), was = new Set((await page(meera())).match(/<\/?[a-z0-9]+/gi)); records.restore({ ...records.snapshot(), recs: [...records.recs.values()].map((r) => spoilt(structuredClone(r)) as Rec) });
  const html = await page(records); assert.ok(html.split('&lt;img').length > 300, 'they are there, as words'); assert.doesNotMatch(html, /<img/i); for (const t of html.match(/<\/?[a-z0-9]+/gi)!) assert.ok(was.has(t), t);
  const policy = html.indexOf(`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">`); assert.ok(policy > 0 && policy < html.indexOf('<title>'));
});
async function page(records: ReturnType<typeof meera>): Promise<string> {
  const e = createEngine({ records, me: 'meera', clock: () => NOW * 60_000, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: IST, locale: 'en-IN' }), d = await e.run({ do: 'export', as: 'page' }); assert.ok(d.file, d.line); return new TextDecoder().decode(d.file.bytes);
}
test('one record with a unit that is none does not keep everything else from being written', async () => {
  const records = meera(); records.restore({ ...records.snapshot(), recs: [...records.recs.values()].map((r) => (r.id === 'food' && 'line' in r ? { ...r, line: { ...r.line!, unit: '!' } } : r)) }); assert.match(await page(records), /Day by day/);
});
test('a weekday that is none, or a day that is none, stands there by its name, and everything else is written', async () => {
  const records = meera(), run = [...records.things('rhythm')].find((t) => t.rule)!; const recs = [...records.recs.values()].map((r) => (r.id === run.id ? { ...run, name: 'Run by <b>night</b>', rule: { ...run.rule!, freq: 'week' as const, on: [1e308] } } : r)); records.restore({ ...records.snapshot(), recs });
  const html = await page(records); assert.match(html, /<li>Run by &lt;b&gt;night&lt;\/b&gt; · could not be written here/); assert.match(html, /Day by day/); assert.ok(html.split('<li>').length > 300); assert.equal(html.split('could not be written').length, 2, 'and only that one');
});
