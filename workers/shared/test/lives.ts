// Three made-up people with everything a person can have, and what a version keeps of them, written down so that a later version can be tried on it.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { decode, encode } from '../../../packages/sync/src/cbor.ts';
import { type App, type Device, KEYS, type Kept, type Service } from './service.ts';

export const invites = async (s: Service, count: number): Promise<string[]> => { const r = await fetch(`${s.url}/v1/invites`, { method: 'POST', headers: { 'x-owner': KEYS.OWNER_KEY }, body: encode({ count, days: 1 }) as Uint8Array<ArrayBuffer> }); assert.equal(r.status, 200); return (decode(new Uint8Array(await r.arrayBuffer())) as { codes: string[] }).codes; };
export const letIn = async (a: App, old: Device, fresh: Device) => { const secret = a.secret(), [x, y] = await Promise.all([old.account.linkOther(secret), fresh.account.linkHere(secret)]); assert.equal(x.digits, y.digits); await Promise.all([x.letIn(), y.come()]); await fresh.sync.round(); };
export const onPaper = async (d: Device): Promise<string> => { const paper = await d.account.newPaper(); await d.account.wroteDown(); return paper; };
const HOOK = 'https://fcm.googleapis.com/fcm/send/x';
export const FILE = new Uint8Array(16).fill(5), PHOTO = new Uint8Array(3000).fill(7), tomorrow = (): number => Math.ceil(Date.now() / 1000 / 300) * 300 + 86_400;

export interface Lives { meera: { phone: Kept; laptop: Kept; paper: string; card: Uint8Array }; arjun: Kept; asha: { fresh: Kept; lost: Kept; paper: string } }
/** Three people. Meera has two devices, a key on paper, a snapshot, a photo, a sealed number, reminders and a note that has not left yet. Arjun has one device and nothing else. Asha lost a phone, so her records have a second key. */
export async function live(a: App, s: Service): Promise<Lives> {
  const codes = await invites(s, 3), phone = await a.device(s.url), laptop = await a.device(s.url);
  await phone.account.begin(codes[0]); for (let i = 0; i < 20; i++) phone.note(`m${i}`, `Meera's note ${i}`); await phone.sync.round();
  const paper = await onPaper(phone); await letIn(a, phone, laptop); laptop.note('m1', 'changed on the laptop'); phone.forget('m2'); for (const d of [laptop, phone]) await d.sync.round();
  assert.equal(await phone.sync.fold(), true); await phone.sync.sendFile(FILE, PHOTO); const card = await phone.hide('m3', '1234');
  // This also runs on older versions, which do not name what waits.
  assert.deepEqual(await phone.account.call('endpoint', { url: HOOK }), {}); assert.deepEqual({ waits: [1], ...await phone.account.call('remind', { set: [{ id: 1, at: tomorrow(), body: new Uint8Array(200) }], drop: [] }) }, { waits: [1] });
  phone.note('m4', 'said when there was no connection');
  const arjun = await a.device(s.url); await arjun.account.begin(codes[1]); arjun.note('a1', 'Arjun has one device'); await arjun.sync.round();
  const lost = await a.device(s.url), fresh = await a.device(s.url); await lost.account.begin(codes[2]); lost.note('d1', 'Asha, before'); await lost.sync.round();
  const key = await onPaper(lost); assert.equal(await fresh.account.enterWithPaper(key), true); await fresh.sync.round();
  await fresh.account.remove([lost.account.holders.find((h) => h.me)!.id]); fresh.note('d2', 'Asha, after the phone was lost'); await fresh.sync.round();
  return { meera: { phone: phone.keep(), laptop: laptop.keep(), paper, card }, arjun: arjun.keep(), asha: { fresh: fresh.keep(), lost: lost.keep(), paper: key } };
}

/** Every database on that disk: how each table was made, and its rows. */
type Tables = Record<string, { made: string[]; rows: Record<string, unknown[][]> }>;
/** What tools/older.ts writes: a version, its tables on the server, and what the devices of the three hold. */
export interface Older { commit: string; steps: string; tables: Tables; lives: Lives }
const bytes = (_: string, v: unknown) => { if (typeof v === 'bigint') return { big: `${v}` }; const b = v instanceof Uint8Array ? v : (v as { type?: string; data?: number[] } | null)?.type === 'Buffer' ? Uint8Array.from((v as { data: number[] }).data) : undefined; return b ? { b64: Buffer.from(b).toString('base64') } : v; };
export const write = (o: Older): string => `${JSON.stringify(o, bytes, 1).replace(/\[\n\s+([^[\]{}]*?)\n\s+\]/g, (_, x: string) => `[${x.replace(/\n\s+/g, ' ')}]`)}\n`;
export const older = (file: string): Older => JSON.parse(readFileSync(path.join(import.meta.dirname, 'older', file), 'utf8'), (_, v: { b64?: string; big?: string } | null) => (typeof v?.big === 'string' ? BigInt(v.big) : typeof v?.b64 === 'string' ? new Uint8Array(Buffer.from(v.b64, 'base64')) : v)) as Older;
/** An alarm stands there in nanoseconds, which is more than a plain number can say. */
const every = (db: DatabaseSync, table: string): unknown[][] => { const q = db.prepare(`SELECT * FROM "${table}"`); q.setReadBigInts(true); return q.all().map((r) => Object.values(r).map((v) => (typeof v === 'bigint' && Number.isSafeInteger(Number(v)) ? Number(v) : v))); };
export function takeDown(disk: string): Tables {
  const out: Tables = {};
  for (const f of readdirSync(disk, { recursive: true }).map(String).filter((x) => x.endsWith('.sqlite')).sort()) {
    const db = new DatabaseSync(path.join(disk, f)), all = db.prepare("SELECT name, sql FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY rowid").all() as { name: string; sql: string }[];
    const rows = Object.fromEntries(all.map(({ name }) => [name, every(db, name)]).filter(([, r]) => r.length));
    out[f] = { made: all.map((t) => t.sql), rows }; db.close();
  }
  return out;
}
/** A reminder was left "for tomorrow", and tomorrow has come since: on 23 December 2026 at 15:10 UTC it was due the moment the server started, the made-up push address refused it, and the browser had none any more. So it is put
 *  back for tomorrow again, with the alarm that wakes the server for it. Every other time stays as it was written: the ring's are signed. That a refused address is taken away is held by workers/vault/test/rules.workerd.test.ts. */
export function forTomorrow(tables: Tables): Tables {
  const at = tomorrow(), alarm = new Map<bigint, bigint>(), out = structuredClone(tables);
  for (const { rows } of Object.values(out)) for (const r of rows.remind ?? []) { alarm.set(BigInt(r[1] as number) * 1_000_000_000n, BigInt(at) * 1_000_000_000n); r[1] = at; }
  for (const { rows } of Object.values(out)) for (const all of Object.values(rows)) for (const r of all) r.forEach((v, i) => { if (typeof v === 'bigint' && alarm.has(v)) r[i] = alarm.get(v); });
  return out;
}
export function putBack(disk: string, tables: Tables): void {
  for (const [f, { made, rows }] of Object.entries(tables)) {
    const at = path.join(disk, f); assert.ok(!existsSync(at)); mkdirSync(path.dirname(at), { recursive: true }); const db = new DatabaseSync(at); for (const m of made) db.exec(m);
    for (const [t, all] of Object.entries(rows)) for (const r of all) db.prepare(`INSERT INTO "${t}" VALUES(${r.map(() => '?').join()})`).run(...r as SQLInputValue[]);
    db.close();
  }
}
