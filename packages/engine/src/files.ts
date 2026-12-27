// The bytes of a file have their home at the server, locked, and a device keeps what it used last (#127, decision 191). The record says that a file is there (`cloud`); what this device has still to do stands beside the records.
// Nothing here holds up a sentence: a file goes part by part, after the records, and whatever stops it, it goes on from there.
import { type Id, isThing, type Thing } from '@vidura/core';
import { L } from './lines.ts';
import { keep, type Statement } from './saved.ts';
import type { Sql } from './sql.ts';
import type { Vault } from './vault.ts';
import type { Ctx } from './views/types.ts';

/** `part`: so many went out, the last of them at `at`. `full`: no room, then. `drop`: it is to be deleted at the server. `gone`: that is done, and its record cannot come back. `sent`: this device has sent all of it. `used`: when it was last wanted here. */
export interface Row { used?: number; sent?: true; part?: number; at?: number; full?: number; drop?: true; gone?: true; bad?: true }
export type FileState = 'only' | 'going' | 'waiting' | 'full' | 'lone' | 'kept' | 'elsewhere';

/** Shown under the name of a file, where it is named. The page has the words for each (copy.ts), so that a first day does not carry them. */
export const whereIs = (c: Ctx, t: Thing): { where?: FileState } => { const at = c.fileAt?.(t); return at ? { where: at } : {}; };
/** A row that opens the file itself. */
export const opens = (c: Ctx, t: Thing): { opens?: string; where?: FileState } => (t.role === 'file' && t.file && c.fileAt ? { opens: t.file.type, ...whereIs(c, t) } : {});

export interface FilesSetup {
  sql?: Sql; ctx(): Ctx; clock(): number; vault(): Vault | undefined; hasVault(): boolean; over(): boolean;
  /** The bytes, where there is no database. */
  mem: Map<Id, Uint8Array>;
  /** As in host.ts: a change of the records, written with what `more` gives. */
  change<T>(work: () => T, more?: () => Statement[]): T;
  mistake(e: unknown): void; refresh(): void;
  room?: number;
  /** Files go to the server. Without it nothing new does, and nothing is taken from this device for it. What lies there already is opened, forgotten and named as ever. */
  go: boolean;
}
export type Files = ReturnType<typeof filesOf>;

export function filesOf(o: FilesSetup) {
  const rows = new Map<Id, Row>(), here = new Map<Id, number>(); let stale = true, going: Promise<void> | undefined, once = false, away: Promise<import('./files-far.ts').Far> | undefined;
  const write = (q: Statement[]) => { o.sql?.transaction(q); }, key = (id: Id) => `file:${id}`;
  const note = (id: Id, r: Row): Statement => { rows.set(id, r); return keep(key(id), r); }, put = (id: Id, r: Row) => { write([note(id, r)]); }, gone = (id: Id): Statement => { rows.delete(id); return { sql: 'DELETE FROM kept WHERE k = ?', args: [key(id)] }; };
  /** Which files lie here, and what is still to be done. Read again after something was put in or taken away. */
  const look = () => {
    if (!stale) return; stale = false; here.clear(); if (!o.sql) { for (const [id, b] of o.mem) here.set(id, b.length); return; }
    for (const x of o.sql.all<{ id: Id; n: number }>('SELECT id, length(bytes) AS n FROM file')) here.set(x.id, x.n);
    if (!once) { once = true; rows.clear(); for (const x of o.sql.all<{ k: string; v: string }>("SELECT k, v FROM kept WHERE k >= 'file:' AND k < 'file;'")) rows.set(x.k.slice(5), JSON.parse(x.v) as Row); }
  };
  const bytes = (id: Id): Uint8Array | undefined => (o.sql ? o.sql.all<{ bytes: Uint8Array }>('SELECT bytes FROM file WHERE id = ?', [id])[0]?.bytes : o.mem.get(id));
  /** The record, also of one that was taken back. */
  const rec = (id: Id): (Thing & { gone?: true }) | undefined => { const r = o.ctx().s.recs.get(id); return r && isThing(r) && r.role === 'file' ? r as Thing & { gone?: true } : undefined; };
  /** The way to the server, once there is a file at all. */
  const far = () => { away ??= import('./files-far.ts').then((m) => m.farOf(o, { rows, here, look, write, note, put, away: gone, bytes, rec, fresh: () => { stale = true; } })); away.catch(() => { away = undefined; }); return away; };
  return {
    /** Something may be waiting to go. One walk at a time, and it never keeps anybody waiting. */
    work(): Promise<void> { look(); if (!rows.size && !here.size) return Promise.resolve(); going ??= far().then((f) => f.all()).catch(() => { /* its code did not come. It is asked for again the next time */ }).finally(() => { going = undefined; }); return going; },
    /** Bytes were put in, or the records were read again. */
    changed(whole = false) { stale = true; if (whole) once = false; },
    /** Written with the change that forgets a file, so that no stop in between leaves it at the server. */
    forgotten(f: ReadonlySet<Id>): Statement[] { look(); const out: Statement[] = []; for (const id of new Set([...rows.keys(), ...here.keys()])) if (f.has(id)) { if (rows.has(id) && !rows.get(id)!.drop) out.push(note(id, { drop: true })); if (here.has(id)) { o.mem.delete(id); stale = true; } } return out; },
    clear(): void { rows.clear(); here.clear(); o.mem.clear(); stale = true; once = false; },
    /** Every file that lies at the server, or partly, has a row here before anybody can forget it. */
    known(): void { look(); const more: Statement[] = []; for (const t of o.ctx().s.things('file')) if (t.cloud && !rows.has(t.id)) more.push(note(t.id, { used: o.clock() })); if (more.length) write(more); },
    state(t: Thing): FileState | undefined {
      look(); if (t.cloud) return 'kept'; if (!o.go) return undefined; if (!here.has(t.id)) return 'elsewhere'; if (!o.hasVault()) return 'only'; const v = o.vault();
      return rows.get(t.id)?.full ? v?.account.alone ? 'lone' : 'full' : v?.heard() ? 'going' : 'waiting';
    },
    /** Bytes that nothing else has. */
    loose(): boolean { look(); return o.ctx().s.things('file').some((t) => here.has(t.id) && !t.cloud); },
    bytes,
    /** The file, from here or fetched. A line when it cannot be had. `keepIt`: it stays here, because somebody looks at it. */
    async open(id: Id, keepIt = true): Promise<Uint8Array | string> {
      const mine = bytes(id), t = rec(id); if (!t || t.gone) return L.noBytes; if (mine) { if (keepIt) put(id, { ...rows.get(id), used: o.clock() }); return mine; }
      return far().then((f) => f.fetched(id, keepIt), () => L.notReadYet);
    },
  };
}
