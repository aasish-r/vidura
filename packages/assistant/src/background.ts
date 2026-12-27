// Jobs nobody waits for. Each builds a masked request, asks, and checks the answer. Null means "nothing usable", and the caller goes on without it.
import type { Hands } from './hands.ts';
import { type Input, type JobName, written } from './jobs.ts';
import { leaks, Mask } from './mask.ts';
import { neverSent } from './guard.ts';
import { lines } from './tender.ts';

/** Through the last gate, then to the relay. */
export async function ask<J extends JobName>(h: Hands, job: J, input: Input<J>): Promise<unknown> {
  if (leaks(written(job, input), h.me).length || neverSent(written(job, input))) return null;
  const r = await h.send(job, input); return r.ok ? r.out : null;
}
const str = (x: unknown, max: number): string => (typeof x === 'string' ? x.replace(/\p{Cc}/gu, ' ').trim().slice(0, max) : '');

/** Which of their own kinds an entry belongs to. Null: ask, or leave it unsorted. */
export async function fileEntry(e: { shop: string; size: string; before: string[] }, kinds: { id: string; name: string }[], h: Hands): Promise<string | null> {
  const mask = new Mask(h.me), hide = (s: string) => mask.hide(s.replace(/\s+/g, ' '), false).slice(0, 80), few = kinds.slice(0, 40);
  const o = await ask(h, 'file_entry', { shop: hide(e.shop), size: e.size.slice(0, 20), before: lines(e.before.map(hide), 400), kinds: lines(few.map((k, i) => `K${i + 1} ${hide(k.name)}`), 1000) }) as { pick?: unknown } | null;
  const pick = str(o?.pick, 4); return /^K\d+$/.test(pick) ? few[+pick.slice(1) - 1]?.id ?? null : null;
}
