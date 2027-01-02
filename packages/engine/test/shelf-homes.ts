// Devices of invented people who share something, with real keys and the server in memory: for the tests of shelf.ts and shelf-whose.ts.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { after } from 'node:test';
import { Store } from '@vidura/core';
import { Offline } from '@vidura/sync';
import { MemoryServer } from '../../sync/src/memory.ts';
import { type Shelves, shelvesOf } from '../src/shelf.ts';
import { prepare } from '../src/saved.ts';
import type { Ctx } from '../src/views/types.ts';
import { nodeSql } from './node-sql.ts';

export const BASE = 'https://app.example', DAY = 86_400_000; const running = new Set<{ stop(): void }>(); after(() => { for (const s of running) s.stop(); });
/** What each person's own vault has and no other. */
const secrets = new WeakMap<object, string>();
export class Town {
  codes = (): string | undefined => this.server.invite(1, ['shelf']); n = 0; time = 1_797_000_000_000; wire: { call: string; bytes: Uint8Array }[] = []; off = new Set<string>(); /** This one hears the server, and nothing that it writes arrives. */ late = ''; server = new MemoryServer(() => this.time);
  /** One device. `records`: the person's own vault, which their devices share here by sharing the store. */
  device(name: string, records = new Store(`own${name.length}x`.slice(0, 6), () => this.time), devices: { all: string[] } = { all: [] }, /** An app of another version. */ app: typeof shelvesOf = shelvesOf) {
    const id = `d${this.n++}-${name}`, sql = nodeSql(); prepare(sql); devices.all.push(id); const transport = this.server.transport((call, bytes, after) => { if (this.off.has(id) || (this.late === id && call === 'push')) throw new Offline('cut'); if (!after) this.wire.push({ call, bytes }); });
    const make = (): Shelves => { const s = d.app({ sql, transport: async () => transport, host: 'app.example', clock: () => this.time, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', wait: async (ms) => { await new Promise((d) => { setTimeout(d, ms / 1000); }); }, clockwork: { now: () => this.time, random: () => 0.5, after: () => 0, cancel: () => {} },
      ctx: () => ({ w: { me: 'me' }, now: '2026-12-27T09:00', today: '2026-12-27', place: { kind: 'phone' }, f: { clock: (x: string) => x, day: (x: string) => x } }) as unknown as Ctx, own: () => records, code: async () => this.codes(), change: (work) => { work(records); }, takenBack: () => false, refresh() {}, holders: () => ({ me: id, all: devices.all }), alike: (what) => new Uint8Array(createHash('sha256').update(`${what} ${secrets.get(devices) ?? secrets.set(devices, `${Math.random()}`).get(devices)}`).digest()) }); running.add(s); return s; };
    const d = { id, sql, records, devices, app, shelves: undefined as unknown as Shelves, again: async () => { d.shelves.stop(); d.shelves = make(); await d.shelves.start(); }, shelf: () => d.shelves.all()[0], names: () => d.shelf()?.items.map((i) => i.name).sort() ?? [], item: (n: string) => d.shelf().items.find((i) => i.name === n)! }; d.shelves = make(); return d;
  }
  async round(...ds: Dev[]) { for (let i = 0; i < 3; i++) for (const d of ds) { this.time += 1000; await d.shelves.round(); } }
  async meet(from: Dev, to: Dev, name: string) {
    const { link, meeting } = await from.shelves.invite(from.shelf().id, BASE), [a, b] = await Promise.all([meeting, to.shelves.join(link, name)]); assert.equal(a.digits, b.digits); await Promise.all([a.yes(), b.yes()]); return link;
  }
}
export type Dev = ReturnType<Town['device']>;
/** `app`: the version that all three begin with. */
export const family = async (app: typeof shelvesOf = shelvesOf, her = 'Meera') => { const t = new Town(), one = (name: string) => t.device(name, undefined, undefined, app), meera = one('Meera'), arjun = one('Arjun'), kiran = one('Kiran'); await meera.shelves.make('The family', her); await t.meet(meera, arjun, 'Arjun'); await t.meet(meera, kiran, 'Kiran'); await t.round(meera, arjun, kiran); return { t, meera, arjun, kiran, all: [meera, arjun, kiran] as const, sid: meera.shelf().id }; };
