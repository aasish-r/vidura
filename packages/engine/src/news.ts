// What the phone does with a group's boxes while the app is closed (docs/decisions/218). It runs with no page, no network and no records: bytes in, one yes or no out.
// It says whether this person was asked by name, and nothing of what stands there. Not a word of the group leaves here.
import { readChange } from '@vidura/core';
import { b64, epochOf, openWith, unb64 } from '@vidura/crypto/reader';
import { decode } from '@vidura/sync/cbor';

/** What a closed phone holds of one group. `token` only reads, and what it reads is locked. `key` opens boxes of `epoch` alone: none that are older, and none from the moment somebody was taken out. `after`: the last row that the app has seen. */
export interface Watched { id: string; title: string; text: string; go: string; space: string; token: string; after: number; epoch: number; key: string; who: string; /** What they are asked for and have not answered, as the app knows it. */ asked: string[] }
export interface Row { dev: number; n: number; box: string }

/** What is in the boxes, still squeezed: Android has the other half of that. A box that this key does not open is left out. */
export function openBoxes(w: { space: string; epoch: number; key: string }, rows: Row[]): string[] {
  const key = unb64(w.key), space = unb64(w.space);
  // The first byte says how it is written. What a later version writes is left for the app.
  return rows.flatMap((r) => { try { const box = unb64(r.box); if (epochOf(box) !== w.epoch) return []; const plain = openWith(key, space, { at: 'box', dev: r.dev, n: r.n }, box); return plain[0] === 1 ? [b64(plain.subarray(1))] : []; } catch { return []; } });
}
/** Did somebody ask this person by name, and does it still stand at the end of these boxes? `was`: what they had been asked for before, by the ids. */
export function askedIn(who: string, boxes: string[], was: string[] = []): { asked: string[]; news: boolean } {
  const last = new Map<string, { at: string; v: unknown }>(), old = new Set(was); let news = false;
  for (const b of boxes) try {
    const { changes } = decode(unb64(b), 300_000) as { changes?: unknown }; if (!Array.isArray(changes)) continue;
    for (const c of changes) {
      const x = c instanceof Uint8Array ? readChange(c) : undefined; if (!x) continue; for (const id of x.forget ?? []) last.set(`gone ${id}`, { at: x.at, v: true });
      for (const o of x.ops) { news = true; const k = `${o.f} ${o.id}`, had = last.get(k); if (['meant', 'holder', 'state', 'gone'].includes(o.f) && (!had || had.at < x.at)) last.set(k, { at: x.at, v: o.v }); }
    }
  } catch { /* no box of ours */ }
  const v = (f: string, id: string) => last.get(`${f} ${id}`), ids = new Set([...old, ...[...last.keys()].filter((k) => k.startsWith('meant ')).map((k) => k.slice(6))]);
  // Taken, done, put away or asked of somebody else: then it is nobody's business any more.
  const asked = [...ids].filter((id) => { const m = v('meant', id), holder = v('holder', id)?.v, state = v('state', id)?.v; return (m ? m.v === who : old.has(id)) && !holder && state !== 'done' && state !== 'dropped' && !v('gone', id)?.v; });
  return { asked, news };
}
