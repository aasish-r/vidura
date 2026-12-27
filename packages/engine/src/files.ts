// The bytes of a file have their home at the server, locked, and a device keeps what it used last (#127, decision 191). The record says that a file is there (`cloud`); what this device has still to do stands beside the records.
// Nothing here holds up a sentence: a file goes part by part, after the records, and whatever stops it, it goes on from there.
import { EVENED, type Id, isThing, type Thing, timeOf, UNDO_DAYS } from '@vidura/core';
import { L } from './lines.ts';
import { keep, type Statement } from './saved.ts';
import type { Sql } from './sql.ts';
import type { Vault } from './vault.ts';
import type { Ctx } from './views/types.ts';

/** What this device keeps for itself of files that lie at the server as well. */
export const ROOM = 50_000_000;
/** As in sync.ts, which is not loaded here: a test holds the two together. */
export const PART = 2 ** 20 - 1;
const DAY = 86_400_000, AGAIN = 3_600_000;
/** `part`: so many went out, the last of them at `at`. `full`: no room, then. `drop`: it is to be deleted at the server. `gone`: that is done, and its record cannot come back. `sent`: this device has sent all of it. `used`: when it was last wanted here. */
interface Row { used?: number; sent?: true; part?: number; at?: number; full?: number; drop?: true; gone?: true; bad?: true }
export type FileState = 'only' | 'going' | 'waiting' | 'full' | 'lone' | 'kept' | 'elsewhere';

/** Said under the name of a file, where it is named. */
export const whereIs = (c: Ctx, t: Thing): { where?: string } => { const at = c.fileAt?.(t); return at ? { where: L.files[at] } : {}; };
/** A row that opens the file itself. */
export const opens = (c: Ctx, t: Thing): { opens?: string; where?: string } => (t.role === 'file' && t.file && c.fileAt ? { opens: t.file.type, ...whereIs(c, t) } : {});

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
  const rows = new Map<Id, Row>(), here = new Map<Id, number>(); let stale = true, going: Promise<void> | undefined, rest = 0, tries = 0, once = false;
  const write = (q: Statement[]) => { o.sql?.transaction(q); }, key = (id: Id) => `file:${id}`;
  const note = (id: Id, r: Row): Statement => { rows.set(id, r); return keep(key(id), r); }, put = (id: Id, r: Row) => { write([note(id, r)]); }, away = (id: Id): Statement => { rows.delete(id); return { sql: 'DELETE FROM kept WHERE k = ?', args: [key(id)] }; };
  /** Which files lie here, and what is still to be done. Read again after something was put in or taken away. */
  const look = () => {
    if (!stale) return; stale = false; here.clear(); if (!o.sql) { for (const [id, b] of o.mem) here.set(id, b.length); return; }
    for (const x of o.sql.all<{ id: Id; n: number }>('SELECT id, length(bytes) AS n FROM file')) here.set(x.id, x.n);
    if (!once) { once = true; rows.clear(); for (const x of o.sql.all<{ k: string; v: string }>("SELECT k, v FROM kept WHERE k >= 'file:' AND k < 'file;'")) rows.set(x.k.slice(5), JSON.parse(x.v) as Row); }
  };
  const part = (id: Id, i: number): Uint8Array => o.sql ? new Uint8Array(o.sql.all<{ b: Uint8Array }>('SELECT substr(bytes, ?, ?) AS b FROM file WHERE id = ?', [i * PART + 1, PART, id])[0]?.b ?? []) : o.mem.get(id)!.subarray(i * PART, (i + 1) * PART);
  const bytes = (id: Id): Uint8Array | undefined => (o.sql ? o.sql.all<{ bytes: Uint8Array }>('SELECT bytes FROM file WHERE id = ?', [id])[0]?.bytes : o.mem.get(id));
  /** The record, also of one that was taken back. */
  const rec = (id: Id): (Thing & { gone?: true }) | undefined => { const r = o.ctx().s.recs.get(id); return r && isThing(r) && r.role === 'file' ? r as Thing & { gone?: true } : undefined; };
  /** The Undo of it can no longer be undone. */
  const past = (id: Id): boolean => { const at = o.ctx().s.regs.get(id)?.gone?.at; return !!at && !!rec(id)?.gone && timeOf(at) / 1000 < o.clock() - (UNDO_DAYS + 1) * DAY; };
  const say = (id: Id, cloud: true | undefined, more: Statement[] = []) => o.change(() => { const r = rec(id); if (r) o.ctx().s.commit('vidura', [{ ...r, cloud }], { say: EVENED }); }, () => more);
  /** Nobody answered: two seconds, then twice as long each time, and five minutes at most. */
  const later = (): void => { rest = o.clock() + Math.min(300_000, 1000 * 2 ** ++tries); };
  const ready = (): Vault | undefined => { const v = o.vault(); return !o.over() && v?.account.vault && v.heard() ? v : undefined; };
  /** What is to be sent next: the newest first, because that is what somebody opens on another device today. */
  const next = (): Thing | undefined => [...here.keys()].map(rec).filter((t): t is Thing => { if (!t || t.gone || t.cloud) return false; const r = rows.get(t.id); return !r?.drop && !(r?.full && o.clock() - r.full < AGAIN); }).sort((a, b) => ((a.made ?? '') + a.id < (b.made ?? '') + b.id ? 1 : -1))[0];

  async function send(v: Vault, t: Thing): Promise<boolean> {
    // It was whole there once and is not any more. Only who has the bytes takes the rest away, and sends them anew.
    if (rows.get(t.id)?.sent) { if (!await v.fileDrop([t.id])) return false; const { sent: _, part: __, ...r } = rows.get(t.id) ?? {}; put(t.id, r); }
    const size = here.get(t.id)!, parts = Math.max(1, Math.ceil(size / PART)), was = rows.get(t.id) ?? {};
    // The server lets go of a file whose parts stopped coming, after two days. So one that rested for a day begins again. What is there already is not written twice.
    let i = was.part && o.clock() - (was.at ?? 0) < DAY ? was.part : 0;
    for (; i < parts; i++) {
      const got = await v.filePart(t.id, i, parts, part(t.id, i)); if (o.over()) return false; if (got === 'resting') rest = o.clock() + 600_000; else if (got === 'offline') later(); else tries = 0; if (got === 'resting' || got === 'offline') return false;
      const now = rec(t.id), r = rows.get(t.id) ?? {}; if (!now || now.gone || r.drop) return true;                      // forgotten or taken back meanwhile. What lies there goes with `clear`
      if (got === 'full') { put(t.id, { ...r, part: i, at: o.clock(), full: o.clock() }); o.refresh(); return true; }
      // What lies there under its name is something else. It is taken away once, and sent anew.
      if (got === 'bad') { if (r.bad) { put(t.id, { ...r, full: o.clock() }); return true; } if (!await v.fileDrop([t.id])) return false; put(t.id, { ...(r.used ? { used: r.used } : {}), bad: true }); return true; }
      const { full: _, ...left } = r; put(t.id, { ...left, part: i + 1, at: o.clock() });
    }
    const { part: _, at: __, bad: ___, ...left } = rows.get(t.id) ?? {}; say(t.id, true, [note(t.id, { ...left, sent: true, used: left.used ?? o.clock() })]); return true;
  }
  /** Those that are to go at the server: forgotten here or elsewhere, or taken back so long ago that nothing brings them again. */
  async function clear(v: Vault): Promise<void> {
    for (const r of o.ctx().s.recs.values()) if (isThing(r) && r.role === 'file' && (r as Thing).cloud && !rows.get(r.id)?.gone && !rows.get(r.id)?.drop && past(r.id)) put(r.id, { drop: true });
    for (const id of [...here.keys()]) if (past(id)) { write([{ sql: 'DELETE FROM file WHERE id = ?', args: [id] }]); o.mem.delete(id); stale = true; }
    const ids = [...rows].filter(([, r]) => r.drop).map(([id]) => id).slice(0, 1000); if (!ids.length || !await v.fileDrop(ids) || o.over()) return;
    write(ids.map((id) => (o.ctx().s.forgotten.has(id) ? away(id) : note(id, { gone: true }))));
  }
  /** Over the limit what was used longest ago goes, and only what was read back from the server just now and is the same. Nothing that was wanted in the last day. */
  async function thin(v: Vault): Promise<void> {
    let sum = [...here.values()].reduce((a, b) => a + b, 0); const now = o.clock(), used = (id: Id) => rows.get(id)?.used ?? 0;
    for (const id of [...here.keys()].filter((x) => rec(x)?.cloud && !rec(x)?.gone && now - used(x) > DAY).sort((a, b) => used(a) - used(b))) {
      if (sum <= (o.room ?? ROOM)) return; const there = await v.fileGet(id); if (o.over() || typeof there === 'string') return; const mine = bytes(id), same = !!there && !!mine && there.length === mine.length && mine.every((x, i) => x === there[i]);
      if (!same) { if (mine && rec(id)) say(id, undefined, [note(id, { used: now, sent: true })]); continue; }      // it is not whole there: it stays, and goes out again
      write([{ sql: 'DELETE FROM file WHERE id = ?', args: [id] }]); o.mem.delete(id); sum -= here.get(id) ?? 0; stale = true; look(); o.refresh();
    }
  }
  async function all(): Promise<void> {
    const v = ready(); if (!v || o.clock() < rest) return;
    try { look(); await clear(v); if (!o.go) return; look(); for (let t = next(); t && ready(); t = next()) { if (!await send(v, t)) return; look(); } if (ready()) await thin(v); }
    catch (e) { rest = o.clock() + 600_000; o.mistake(e); }
  }
  return {
    /** Something may be waiting to go. One walk at a time, and it never keeps anybody waiting. */
    work(): Promise<void> { going ??= all().finally(() => { going = undefined; }); return going; },
    /** Bytes were put in, or the records were read again. */
    changed(whole = false) { stale = true; if (whole) once = false; },
    /** Written with the change that forgets a file, so that no stop in between leaves it at the server. */
    forgotten(f: ReadonlySet<Id>): Statement[] { if (!once) look(); const out: Statement[] = []; for (const id of new Set([...rows.keys(), ...here.keys()])) if (f.has(id)) { if (rows.has(id) && !rows.get(id)!.drop) out.push(note(id, { drop: true })); if (here.has(id)) { o.mem.delete(id); stale = true; } } return out; },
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
      const v = o.vault(); if (!v?.account.vault) return L.noBytes;
      const got = await v.fileGet(id); if (typeof got === 'string') return L.files.offline; if (o.over()) return L.noBytes; const now = rec(id); if (!now || now.gone) return L.noBytes;
      if (!got || got.length !== t.file?.size) { if (!now.cloud) return L.noBytes; say(id, undefined); return L.files.broken; }      // nothing is deleted for it: whoever still has the bytes sends them again
      // A disk that takes no more keeps nobody from looking at it.
      if (keepIt) try { if (o.sql) write([{ sql: 'INSERT INTO file VALUES (?, ?) ON CONFLICT(id) DO NOTHING', args: [id, got] }, note(id, { ...rows.get(id), used: o.clock() })]); else o.mem.set(id, got); stale = true; look(); } catch { /* it is fetched again the next time */ }
      return got;
    },
  };
}
