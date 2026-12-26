// Who may open, as every version that was online wrote it down. A new device checks it from the first change on, so what was right once stays right for ever.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { brotliDecompressSync } from 'node:zlib';
import { apply, Lock, leadsTo, mayInSealed, memberOf, paperHolder, parseRecovery, type Ring, replay, text, unb64, unpackRing } from '@vidura/crypto';
import { type Chain, DIR, type Kept, chains, open } from '../tools/chains.ts';

const signed = (all: Chain['vault']) => all.map((c) => ({ body: unb64(c.body), sig: unb64(c.sig) }));
/** The ring for sealed facts, as a new device reads it: each change beside who may open the records now. */
const second = (all: Chain['vault'], vault: Ring): Ring => signed(all).reduce<Ring | null>((s, c) => { assert.ok(mayInSealed(vault, JSON.parse(text(c.body)))); return apply(s, c, 'sealed'); }, null)!;
async function fits({ name, vault, sealed, state, holds, paper }: Chain): Promise<void> {
  let ring: Ring, inner: Ring | null = null; try { ring = replay(signed(vault)); if (sealed.length) inner = second(sealed, ring); } catch (e) { throw new Error(`${name}: a new device would be shut out (${(e as Error).message})`); }
  assert.deepEqual([...ring.members.values()].map((m) => m.kind + (ring.unsure.includes(m.id) ? '?' : '')).sort(), holds, name);
  // Whoever has lost everything else types the key, and it opens.
  if (paper) { const h = await paperHolder(parseRecovery(paper)!, 'vault'), me = memberOf(ring, h); assert.ok(me, name); assert.equal((await Lock.open(ring, me.id, h)).key.length, 32); }
  for (const [kept, now] of [[state?.vault, ring], [state?.sealed, inner]] as const) if (kept) { assert.ok(now); const was = unpackRing(unb64(kept)); assert.deepEqual([was.n, was.head, was.epoch, [...was.members.keys()], was.unsure], [now.n, now.head, now.epoch, [...now.members.keys()], now.unsure], name); }
}
const FILES = existsSync(DIR) ? readdirSync(DIR).filter((f) => f.endsWith('.br')) : [];
for (const file of FILES) test(`what ${file.slice(0, 7)} wrote down when it was online is right in this version too`, async () => {
  const kept: Kept = open(file); assert.equal(`${kept.version}.br`, file); if (kept.anew) { assert.equal(kept.chains.length, 0); return; }
  assert.ok(kept.chains.length >= 20, 'every life there is'); for (const c of kept.chains) await fits(c);
});
test('and what this one writes down can be kept in the same way: every life, in a browser and on a phone', async () => {
  const all = await chains(); assert.equal(all.length, 20); for (const c of all) await fits(c); assert.equal(all.filter((c) => c.state).length, 2); assert.ok(all.some((c) => c.sealed.length));
});
test('four vaults of the version of 24 December: two of them no new device can open, and it is these very changes that say so', () => {
  const { chains: all } = JSON.parse(String(brotliDecompressSync(readFileSync(new URL('early.br', import.meta.url))))) as { chains: Record<string, { rows: Chain['vault']; state: string }> }, open: string[] = [];
  for (const [name, { rows, state }] of Object.entries(all)) {
    const ring = unpackRing(unb64(state)), ops = signed(rows).slice(0, ring.n + 1); assert.ok(leadsTo(ops, ring), name); try { replay(signed(rows)); open.push(name); } catch { /* one of the two */ }
    // One left out, one put in another's place, one signed otherwise, or none at all: they do not lead there.
    const bent = { ...ops[1], sig: ops[1].sig.map((x, i) => i ? x : x ^ 1) }; for (const others of [[], ops.slice(1), [...ops].reverse(), ops.slice(0, -1), [ops[0], ...ops.slice(2)], [ops[0], bent, ...ops.slice(2)]]) assert.equal(leadsTo(others, ring), false, name);
  }
  assert.deepEqual(open, ['browser: paper, confirmed', 'browser: paper confirmed, second comes in']);
});
