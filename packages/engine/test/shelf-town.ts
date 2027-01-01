// Whole engines with real keys and the server in memory, and people who share something: for the tests about groups.
import assert from 'node:assert/strict';
import { after } from 'node:test';
import { MemoryServer } from '../../sync/src/memory.ts';
import { createEngine, type Host } from '../src/host.ts';
import type { Done } from '../../assistant/src/acting.ts';
import { Finger, keyAt } from './finger.ts';
import { nodeSql } from './node-sql.ts';
import { ACTS } from './shelf-acts.ts';

export const BASE = 'https://app.example'; const running: Host[] = []; after(() => { for (const e of running) e.stop(); });
export class Town {
  /** What the place it runs in does to empty itself. */ wipe?: () => Promise<boolean>;
  time = Date.parse('2026-12-28T09:00:00+05:30'); server = new MemoryServer(() => this.time); asked: string[] = []; wire: Uint8Array[] = []; /** What the invented model has no answer for is a mistake in the test. */ unknown: string[] = []; acts: Record<string, Partial<Done>[]> = { ...ACTS }; /** What the model waits for before it answers. */ before?: (said: string) => Promise<void> | undefined;
  /** The app that a device opens with. */ engine: typeof createEngine = createEngine;
  open(sql = nodeSql(), seeds: Record<string, Uint8Array> = {}, on: boolean | 'as it is' = true, /** A browser cannot keep a key behind a finger, and its id begins with `~`. */ browser = false) {
    const lock = { is: 'yes' as 'yes' | 'no' }, e = this.engine({ clock: () => this.time, random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', sql, place: () => ({ kind: 'phone' }), ...(on === 'as it is' ? {} : { shelves: on }), ...(this.wipe ? { wipe: this.wipe } : {}), relay: (async (job: string, input: { said?: string }) => { this.asked.push(`${job} ${JSON.stringify(input)}`); if (job !== 'act') return { ok: false, why: 'late' }; await this.before?.(input.said ?? ''); const acts = this.acts[input.said ?? '']; if (!acts) this.unknown.push(input.said ?? ''); return acts ? { ok: true, out: { acts, sure: true } } : { ok: false, why: 'late' }; }) as never,
      joins: { base: BASE, host: 'app.example', name: 'Pixel', seeds: { load: async (w: string) => (seeds[w] ?? null) as never, save: async (w: string, s: Uint8Array) => { seeds[w] = s; }, prove: async () => lock.is, ...(browser ? { drop: async () => {} } : {}) }, transport: this.server.transport((_c, bytes, late) => { if (!late) this.wire.push(bytes); }), wait: async (ms: number) => { await new Promise((d) => { setTimeout(d, ms / 1000); }); }, clockwork: { now: () => this.time, random: () => 0.5, after: () => 0, cancel: () => {} }, post: async () => { throw new Error('no'); }, send: async () => ({}) } } as never);
    running.push(e); return { e, sql, seeds, lock };
  }
  async person() { const d = this.open(); await d.e.keys({ step: 'invite', code: this.server.invite() }); await d.e.wake(); await keyAt(new Finger()).lay(d.e); await d.e.run({ do: 'connect', source: 'model', on: true }); return d; }
  async round(...ds: Person[]) { for (let i = 0; i < 4; i++) for (const d of ds) { this.time += 1000; await (await d.e.shelves())!.round(); } }
  async say(d: Person, text: string) { this.time += 60_000; const t = await d.e.say(text); await d.e.idle(); assert.deepEqual(this.unknown, [], 'the model of the test knows this sentence'); return t; }
}
export type Person = ReturnType<Town['open']>;
/** Put on the list of a group, and what somebody does with it there. What is said to a group is an act of the AI and comes with D3 (docs/next-tasks.md); until then these begin here. */
export const puts = async (d: Person, on: string, name: string, role: 'task' | 'known' = 'task') => (await d.e.shelves())!.add(on, [{ role, name }]), itemOf = async (d: Person, on: string, name: string) => (await d.e.shelves())!.all().find((x) => x.id === on)!.items.find((i) => i.name === name)!.id;
export const does = async (d: Person, on: string, name: string, how: 'done' | 'take' | 'give') => { const x = await d.e.run({ do: 'shared', group: on, id: await itemOf(d, on, name), how }); assert.ok(x.ok, `${how}: ${name}`); return x; };
export const items = async (d: Person) => ((await d.e.shelves())!.all()[0]?.items ?? []).map((i) => `${i.name}${i.done ? ' (done)' : i.holder ? ` (${i.holder.name})` : ''}`).sort();
export async function family() {
  const t = new Town(), meera = await t.person(), arjun = await t.person(), kiran = await t.person(), hers = (await meera.e.shelves())!, sid = await hers.make('The family', 'Meera');
  for (const [d, name] of [[arjun, 'Arjun'], [kiran, 'Kiran']] as const) { const { link, meeting } = await hers.invite(sid, BASE), [a, b] = await Promise.all([meeting, (await d.e.shelves())!.join(link, name)]); assert.equal(a.digits, b.digits); await Promise.all([a.yes(), b.yes()]); }
  await t.round(meera, arjun, kiran); return { t, meera, arjun, kiran, all: [meera, arjun, kiran] as const, sid, hers };
}

/** Meera in three groups. Arjun is in the flat and in the one for two, Papa in the parents' alone. Nobody has an invite of the owner's for a group. */
export async function groups() {
  const t = new Town(), meera = await t.person(), arjun = await t.person(), papa = await t.person(), hers = (await meera.e.shelves())!, ids: Record<string, string> = {};
  for (const [name, who] of [['Flat 402', [arjun]], ['Parents', [papa]], ['Arjun and me', [arjun]]] as [string, Person[]][]) {
    const sid = await hers.make(name, name === 'Parents' ? 'Beti' : 'Meera'); ids[name] = sid; for (const d of who) { const { link, meeting } = await hers.invite(sid, BASE), [a, b] = await Promise.all([meeting, (await d.e.shelves())!.join(link, d === papa ? 'Papa' : 'Arjun')]); await Promise.all([a.yes(), b.yes()]); }
  }
  await t.round(meera, arjun, papa); const has = async (d: Person, name: string) => ((await d.e.shelves())!.all().find((x) => x.name === name)?.items ?? []).map((i) => i.name); return { t, meera, arjun, papa, all: [meera, arjun, papa] as const, hers, ids, has };
}
