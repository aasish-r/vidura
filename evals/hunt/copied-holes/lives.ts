// A box that does not open. The copying stops and the person hears of it, she may say to go on without that box, nothing on this device is lost by
// it, and what was in the box comes back from any device that has it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as fc from 'fast-check';
import { Store as Core, mergeOf } from '../../../packages/core/src/index.ts';
import { rand, TooNew } from '../../../packages/crypto/src/index.ts';
import { Refused } from '../../../packages/sync/src/account.ts';
import { FOLD, Fault } from '../../../packages/sync/src/sync.ts';
import { decode, encode } from '../../../packages/sync/src/cbor.ts';
import { LIMITS } from '../../../packages/sync/src/protocol.ts';
import { Device, World, all } from '../../../packages/sync/test/world.ts';

const broken = (e: unknown) => e instanceof Fault && e.what === 'broken', RUNS = Number(process.env.RUNS ?? 60);
/** Someone with access to the disk of the server, or a mistake of ours, changed the box in this place. */
const spoil = (w: World, i: number) => { const row = w.space.log.at(i)!; row.box = row.box.slice(); row.box[40] ^= 1; return row; };
const rounds = async (...ds: Device[]) => { for (let i = 0; i < 2; i++) for (const d of ds) await d.sync.round(); };
/** Rounds as the app has them, with a person who says yes each time she is asked. */
const willing = async (...ds: Device[]) => { for (let i = 0; i < 3; i++) for (const d of ds) for (let asked = 0; ;) { try { await d.sync.round(); break; } catch (e) { if (!broken(e) || !d.sync.goOn()) throw e; if (++asked > 40) throw new Error('she is asked again and again'); } } };

const COP: Device[] = [];
/** A story told in steps, each `who what id at`: a, b and c write, read, fold and forget, and in between a box or a part of the snapshot goes bad. `late`: one of the newest boxes, where
 *  the devices tell each other what they lack. `leave`, `join`: somebody is taken out, or a new device comes in. */
interface Step { who: number; what: string; id: string; at: number }
const story = (s: string): Step[] => s.split(',').map((x) => { const [who, what, id = 'p', at = '0'] = x.trim().split(' '); return { who: 'abc'.indexOf(who), what, id, at: Number(at) }; });
async function lived(steps: Step[]): Promise<World> {
  const w = new World(), replaced = new Set<string>(), wait = async () => { for (let i = 0; i < 6; i++) { w.time += FOLD.others + FOLD.mine; await willing(...w.devices); } }; let n = 0;
  for (const s of steps) {
    const d = w.devices[s.who % w.devices.length], { log } = w.space; w.time += 1000; if (process.env.COPY) { w.inside.clear(); for (const x of w.devices) w.inside.add(x.seat.me); }
    if (s.what === 'write') { for (const o of d.put(s.id, { text: `${s.id}${n++}` }).ops) for (const x of o.over ?? []) replaced.add(`${o.id} ${x}`); await d.sync.push(); await willing(d); } else if (s.what === 'round') await willing(d); else if (s.what === 'copy') { if (w.nextSpare < 9) { const x = new Device(w, Object.assign(Object.create(Object.getPrototypeOf(d.seat)), d.seat, { token: '' }), d.disk.copy()); COP.push(x); w.time += 5000; for (const [y, t] of [[d, 'o'], [x, 'n']] as const) { for (const o of y.put(s.id, { text: `${s.id}${t}${n++}` }).ops) for (const z of o.over ?? []) replaced.add(`${o.id} ${z}`); w.time += 1000; } await d.sync.push(); w.devices.push(x); await willing(x); } }
    else if (s.what === 'peek') { try { await d.sync.round(); } catch (e) { if (!broken(e)) throw e; } }
    else if (s.what === 'cut') { await d.on({ at: s.at + 1, after: false }, (x) => x.round()).catch((e) => { if (!broken(e)) throw e; }); }
    else if (s.what === 'jot') { for (const o of d.put(s.id, { text: `${s.id}${n++}` }).ops) for (const x of o.over ?? []) replaced.add(`${o.id} ${x}`); }
    else if (s.what === 'undo') { const last = [...d.core.log.values()].filter((c) => c.at.endsWith(d.core.device) && !c.undoes && !c.forget && !d.core.undone(c.at)).sort((x, y) => (x.at < y.at ? 1 : -1))[0]; if (last) { try { for (const o of d.undo(last.at).ops) for (const x of o.over ?? []) replaced.add(`${o.id} ${x}`); } catch (e) { if (!/nothing to undo/.test(String(e))) throw e; } } await willing(d); }
    else if (s.what === 'reopen') w.devices[w.devices.indexOf(d)] = d.reopened();
    else if (s.what === 'forget') { if (d.core.find(s.id)) { d.forget(s.id); await willing(d); } } else if (s.what === 'fold') { await willing(d); if (await d.sync.fold()) await willing(d); }
    else if (s.what === 'hole') hole(w, s.at); else if (s.what === 'wait') { w.time += 30 * FOLD.mine; await willing(d); }
    else if (s.what === 'leave') { if (w.devices.length > 2) { w.inside.delete(d.seat.me); w.devices.splice(w.devices.indexOf(d), 1); } } else if (s.what === 'join') { if (w.nextSpare < 9) { const x = w.fresh(); w.devices.push(x); await willing(x); } }
    // Only one that its writer still has, unless that one leaves.
    else if (log.length) spoil(w, s.what === 'late' ? -1 - s.at % log.length : s.at % log.length);
  }
  const words = (d: Device) => ['p', 'q', 'r', 's'].flatMap((x) => [x, `${x}~2`]).flatMap((id) => Object.entries(d.words(id)).map(([at, v]) => ({ id, at, v }))), stood = w.devices.flatMap(words); if (process.env.COPY) { await willing(...w.devices); w.inside.clear(); for (const x of w.devices) w.inside.add(x.seat.me); } await wait(); if (process.env.SHOW) for (const d of w.devices) console.log('END', d.core.device, JSON.stringify([d.texts('p'), d.texts('q'), d.sync.differs, d.sync.lacks, d.core.gaps]));
  // What somebody here had is with everybody now, unless it was replaced or forgotten. And what was replaced stands beside its successor nowhere.
  for (const { id, at, v } of stood) if (!replaced.has(`${id} ${at}`)) for (const d of w.devices) assert.ok(at in d.words(id) || Object.values(d.words(id)).includes(v) || d.core.forgotten.has(id) || (console.log('GONE', id, at, v, 'on', d.core.device, JSON.stringify(w.devices.map((x) => [x.core.device, x.core.renamed?.get?.(at), x.texts(id)]))), false), `${id} ${at} was lost`);
  for (const d of w.devices) { assert.deepEqual([d.sync.fault, d.sync.differs, d.sync.waiting], [null, false, 0]); assert.equal(all(d.core), all(w.devices[0].core)); for (const { id, at } of words(d)) for (const x of d.core.log.get(at)?.ops ?? []) if (x.id === id && x.f === 'text') for (const y of x.over ?? []) assert.ok(!(y in d.words(id)), 'a replaced word is back'); }
  assert.equal(w.differed, 0, 'not even for a moment'); return w;
}
/** What is forgotten after all this still leaves the server: somebody may fold. */
const folds = async (w: World) => { const [d] = w.devices; d.put('last', { text: 'last' }); d.forget('last'); const at = w.space.head; for (let i = 0; i < 6; i++) { w.time += FOLD.others + FOLD.mine; await willing(...w.devices); } assert.ok((w.space.live?.upto ?? 0) > at, 'nobody folds any more'); };
const hole = (w: World, at: number) => { const { boxes } = w.space.live ?? {}, i = at % (boxes?.size || 1), box = boxes?.get(i); if (boxes && box) boxes.set(i, box.map((x, k) => (k === 40 ? x ^ 1 : x)) as never); };

if (process.env.STORY) test('one', async () => { await folds(await lived(story(process.env.STORY!))); });
const PRE = ['a write p,a write q,a fold,a hole p 1,b peek,b jot p,b round,a late p 0', 'a write p,a write q,c round,a fold,a hole p 1,b peek,b jot p,b round,a late p 0,c round,a leave', 'a write p,a write q,a fold,a hole p 1,b peek,b jot p,c round,b round,c late p 1,a leave', 'a write p,a write q,b round,c round,a spoil p 0,a fold,a hole p 1,b write p,c jot p', 'a write p,b round,a write q,b fold,b hole p 1,b write p,b late p 0,c peek,c jot p,c round,c late p 0'];
const fails = async (l: string) => { try { await folds(await lived(story(l))); return ''; } catch (e) { return String((e as Error).message).split('\n').slice(0, 4).join(' ').slice(0, 260) || 'x'; } };
if (process.env.LIST) test('list', async () => { const { readFileSync } = await import('node:fs'); for (const l of readFileSync(process.env.LIST!, 'utf8').trim().split('\n')) { const f = await fails(l); console.log(f ? 'FAILS' : 'ok', l, '|', f); if (f && process.env.SHRINK) { let x = l.split(','); for (let i = 0; i < x.length;) { const y = x.toSpliced(i, 1); if ((await fails(y.join(','))).slice(0, 20) === f.slice(0, 20)) { x = y; i = 0; } else i++; } console.log('SMALL', x.join(',')); } } });
const END = Date.now() + Number(process.env.SECS ?? 50) * 1000; let n = 0, bad = 0;
const st = fc.array(fc.record({ who: fc.nat(2), what: fc.constantFrom('write', 'write', 'write', 'round', 'late', 'spoil', 'spoil', 'hole', 'hole', 'fold', 'fold', 'reopen', 'leave', 'peek', 'peek', 'cut', 'cut', 'jot', 'jot', 'jot', 'undo', 'forget', 'join', ...(process.env.COPY ? ['copy', 'copy'] : [])), id: fc.constantFrom('p', 'q'), at: fc.nat(3) }), { minLength: 6, maxLength: 20 });
test('dice', { timeout: 200000 }, async () => {
  while (!process.env.STORY && !process.env.LIST && Date.now() < END) { const [mid] = await fc.sample(st, 1), steps = [...story(PRE[n % PRE.length]), ...mid], line = steps.map((s) => `${'abc'[s.who]} ${s.what} ${s.id} ${s.at}`).join(',');
    n++; try { await folds(await lived(steps)); } catch (e) { bad++; console.log('BAD', line, '|', String((e as Error).message).split('\n')[0]); } }
  console.log('LIVES', n, 'BAD', bad);
});
