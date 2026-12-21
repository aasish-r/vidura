// The server's side of a keyring: it orders the signed changes and checks each one, and never holds a key.
// It keeps the state it has checked, so only the newest change costs any work.
import { type Member, type Op, type Signed, type State, apply, b64, text, unb64 } from '@vidura/crypto';
import { No } from './answer.ts';
import { byHolder } from './proof.ts';

type Bytes = Uint8Array<ArrayBuffer>;

/** Follow one change. Throws `ring` when the ring's rules refuse it, `conflict` when another change came first. */
export async function follow(prev: State | null, change: Signed): Promise<{ state: State; op: Op }> {
  let op: Op;
  try { op = JSON.parse(text(change.body)) as Op; } catch { throw new No('ring'); }
  if (prev && op?.kind !== 'genesis' && op?.n !== prev.n + 1) throw new No('conflict', { n: prev.n });
  // `apply` runs once with every signature noted and none checked, then native Ed25519 checks them all. The state it
  // returned counts only if each one holds.
  const noted: [Bytes, Bytes, Bytes][] = [];
  let state: State;
  try { state = apply(prev, change, (...s) => { noted.push(s as [Bytes, Bytes, Bytes]); return true; }); } catch { throw new No('ring'); }
  for (const s of noted) if (!await byHolder(...s)) throw new No('ring');
  return { state, op };
}

// Kept as text: who holds a key, the newest key's number, the head of the chain. The wrapped keys are in the changes themselves.
export const pack = (s: State): string => JSON.stringify({ ring: s.ring, n: s.n, head: b64(s.head), epoch: s.epoch, commit: b64(s.commit), mustRotate: s.mustRotate, members: [...s.members], past: [...s.past] });
export function unpack(t: string): State {
  const j = JSON.parse(t) as { ring: string; n: number; head: string; epoch: number; commit: string; mustRotate: boolean; members: [string, Member][]; past: [string, Member[]][] };
  return { ...j, head: unb64(j.head), commit: unb64(j.commit), heads: [], wraps: {}, prevKeys: {}, members: new Map(j.members), past: new Map(j.past) };
}
