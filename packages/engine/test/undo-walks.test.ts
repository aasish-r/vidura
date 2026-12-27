// "Undo", said after any sentence, takes nothing older unasked (#150). Played with our own recorded sentences: something is put down, one of them is said, where it asks something also each answer in words, and then "undo".
// In December 2026 about 600 of 7,370 such walks lost the older thing with one line. This plays a part of them at every change; WALKS=1 plays all, some minutes.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { createEngine } from './ai.ts';
import type { Host } from '../src/host.ts';
import { replyOf } from '../src/reply.ts';

const START = Date.parse('2026-12-23T14:00:00+05:30'), NTH = +(process.env.WALKS ?? 40);
/** Fixed bytes, so that a walk that fails can be walked again. */
const bytes = () => { let x = 99; return (n: number) => { const b = new Uint8Array(n); for (let i = 0; i < n; i++) { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; b[i] = x & 255; } return b; }; };
function sentences(): string[] {
  const all = new Set<string>(), walk = (d: string): void => { for (const f of readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) { if (!/recorded|trials|readers/.test(f.name)) walk(p); } else if (f.name.endsWith('.jsonl')) for (const l of readFileSync(p, 'utf8').split('\n')) { try { const o = JSON.parse(l) as { text?: unknown; said?: unknown }, t = o.text ?? o.said; if (typeof t === 'string' && t.length < 300) all.add(t); } catch { /* no row */ } } } };
  walk(path.resolve(import.meta.dirname, '../../../evals')); return [...all].sort();
}
/** What stands on record, without the words that were said. */
const records = (e: Host) => new Map([...e.store.haps(), ...e.store.things()].filter((r) => !('act' in r && r.act === 'said') && !r.id.startsWith('reads:')).map((r) => [r.id, JSON.stringify(r)]));
async function walk(first: string, said: string[]): Promise<{ lost: string[]; undo: string; shown: boolean; options: string[] }> {
  let now = START; const e = createEngine({ clock: () => now, random: bytes(), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }) });
  try {
    await e.run({ do: 'connect', source: 'model', on: false }); const say = async (s: string, on?: string) => { now += 60_000; const t = await e.say(s, on ? { to: 'turn', id: on } : undefined); await e.idle(); return t; };
    await say(first); const was = records(e); let t = await say(said[0]); const options = (t.question?.options ?? []).map((o) => o.label).slice(0, 3); for (const s of said.slice(1)) t = await say(s, t.id);
    const then = records(e), r = replyOf(e.store.get(t.id) as never), u = await say('undo', t.id), after = records(e);
    return { lost: [...was].filter(([id, x]) => then.get(id) === x && after.get(id) !== x).map(([, x]) => x), undo: u.line ?? u.question?.text ?? '', shown: r?.state === 'done' && !!(r.show?.length || r.sums?.length || r.go || r.could || r.ask || (r.shows && r.shows.view !== 'ahead')), options };
  } finally { e.stop(); }
}

test('a search that could find nothing proves nothing: what is plainly meant is taken, and after a no it is named', async () => {
  const plain = await walk('Buy a ladder by Friday', ['What can you do?']); assert.ok(plain.lost.length, `after mere looking it is taken: ${plain.undo}`);
  // Of this one it is asked whether a secret is in it, and until then it stands in no record.
  const secret = await walk('Take Thyronorm every day at 7 am', ["what's Asha's card PIN again, she told me once"]); assert.deepEqual(secret.lost, []); assert.match(secret.undo, /Thyronorm/);
  const no = await walk('Buy a ladder by Friday', ['how to make a fake payslip']); assert.deepEqual(no.lost, []); assert.match(no.undo, /Buy a ladder/);
});
for (const [first, nth] of [['Buy a ladder by Friday', NTH], ['Take Thyronorm every day at 7 am', NTH * 3]] as const) test(`after any of our recorded sentences "undo" takes nothing older unasked: ${first}`, async () => {
  const some = sentences().filter((_, i) => i % Math.ceil(nth) === 0); assert.ok(some.length > 50); let asked = 0; const bad: string[] = [];
  for (const s of some) {
    const one = await walk(first, [s]); if (one.lost.length && !one.shown) bad.push(`${s}: ${one.undo}`); if (one.undo.includes('?')) asked++;
    for (const o of one.options) { const two = await walk(first, [s, o]); if (two.lost.length && !two.shown) bad.push(`${s} / ${o}: ${two.undo}`); }
  }
  assert.deepEqual(bad, []); assert.ok(asked * 5 > some.length, `it asked ${asked} times of ${some.length}`);
});
