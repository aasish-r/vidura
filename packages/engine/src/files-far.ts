// The way of a file to the server and back (files.ts, decision 191). It comes when there is a file at all, so a first day does not pay for it.
import { EVENED, type Id, isThing, type Thing, timeOf, UNDO_DAYS } from '@vidura/core';
import { hash } from '@vidura/crypto';
import { Fault, Forgotten, Full, Offline, Outdated, Refused, Removed, Resting, SignedOut } from '@vidura/sync';
import type { FilesSetup, Row } from './files.ts';
import { L } from './lines.ts';
import type { Statement } from './saved.ts';
import { Ended, type Vault } from './vault.ts';

/** What this device keeps for itself of files that lie at the server as well. */
export const ROOM = 50_000_000;
/** As in sync.ts, which is not loaded here: a test holds the two together. */
export const PART = 2 ** 20 - 1;
const DAY = 86_400_000, AGAIN = 3_600_000;
/** The name of a file at the server. It is worked out from the record's own id, which is random and which the server never sees: so every device of the person knows it, and nobody else. */
export const fileName = (id: Id): Uint8Array => hash(new TextEncoder().encode(`vidura file ${id}`)).slice(0, 16) as Uint8Array;
type Later = 'offline' | 'resting';
export const SAID = { offline: 'That file is in the cloud, and I cannot reach it without a connection.', broken: 'A part of that file is missing in the cloud. A device of yours that still has it sends it again.' };
/** Is it only that nobody answers now? Anything else is a mistake, and is thrown on. */
const notNow = (e: unknown): Later => { if (e instanceof Resting) return 'resting'; if (e instanceof Offline || e instanceof SignedOut || e instanceof Outdated || e instanceof Removed || e instanceof Forgotten || e instanceof Ended) return 'offline'; throw e; };
/** One part of a file goes out, locked. 'full': the vault has no room for it. 'bad': what lies there does not go with it. */
async function goes(v: Vault, id: Id, i: number, parts: number, text: Uint8Array): Promise<'ok' | 'full' | 'bad' | Later> { try { await v.files().sync.sendPart(fileName(id), i, parts, text); return 'ok'; } catch (e) { if (e instanceof Full) return 'full'; if (e instanceof Refused) return 'bad'; return notNow(e); } }
/** The whole file, opened here. undefined: a part of it is missing, or does not open. Never said when only nobody answered. */
async function comes(v: Vault, id: Id): Promise<Uint8Array | undefined | Later> { try { return await v.files().sync.getFile(fileName(id)) ?? undefined; } catch (e) { if (e instanceof Fault) return undefined; return notNow(e); } }
/** These are deleted at the server, whole or not, whoever sent them. */
async function drop(v: Vault, ids: Id[]): Promise<boolean> { try { return !('no' in await v.files().account.call('fileDrop', { files: ids.map(fileName) })); } catch (e) { notNow(e); return false; } }
/** What files.ts knows, and lets this one write. `fresh`: the bytes that lie here have changed. */
interface Near {
  rows: Map<Id, Row>; here: Map<Id, number>; look(): void; write(q: Statement[]): void; note(id: Id, r: Row): Statement; put(id: Id, r: Row): void; away(id: Id): Statement;
  bytes(id: Id): Uint8Array | undefined; rec(id: Id): (Thing & { gone?: true }) | undefined; fresh(): void;
}
export type Far = ReturnType<typeof farOf>;
export function farOf(o: FilesSetup, { rows, here, look, write, note, put, away, bytes, rec, fresh }: Near) {
  let rest = 0, tries = 0;
  const part = (id: Id, i: number): Uint8Array => o.sql ? new Uint8Array(o.sql.all<{ b: Uint8Array }>('SELECT substr(bytes, ?, ?) AS b FROM file WHERE id = ?', [i * PART + 1, PART, id])[0]?.b ?? []) : o.mem.get(id)!.subarray(i * PART, (i + 1) * PART);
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
    if (rows.get(t.id)?.sent) { if (!await drop(v, [t.id])) return false; const { sent: _, part: __, ...r } = rows.get(t.id) ?? {}; put(t.id, r); }
    const size = here.get(t.id)!, parts = Math.max(1, Math.ceil(size / PART)), was = rows.get(t.id) ?? {};
    // The server lets go of a file whose parts stopped coming, after two days. So one that rested for a day begins again. What is there already is not written twice.
    let i = was.part && o.clock() - (was.at ?? 0) < DAY ? was.part : 0;
    for (; i < parts; i++) {
      const got = await goes(v, t.id, i, parts, part(t.id, i)); if (o.over()) return false; if (got === 'resting') rest = o.clock() + 600_000; else if (got === 'offline') later(); else tries = 0; if (got === 'resting' || got === 'offline') return false;
      const now = rec(t.id), r = rows.get(t.id) ?? {}; if (!now || now.gone || r.drop) return true;                      // forgotten or taken back meanwhile. What lies there goes with `clear`
      if (got === 'full') { put(t.id, { ...r, part: i, at: o.clock(), full: o.clock() }); o.refresh(); return true; }
      // What lies there under its name is something else. It is taken away once, and sent anew.
      if (got === 'bad') { if (r.bad) { put(t.id, { ...r, full: o.clock() }); return true; } if (!await drop(v, [t.id])) return false; put(t.id, { ...(r.used ? { used: r.used } : {}), bad: true }); return true; }
      const { full: _, ...left } = r; put(t.id, { ...left, part: i + 1, at: o.clock() });
    }
    const { part: _, at: __, bad: ___, ...left } = rows.get(t.id) ?? {}; say(t.id, true, [note(t.id, { ...left, sent: true, used: left.used ?? o.clock() })]); return true;
  }
  /** Those that are to go at the server: forgotten here or elsewhere, or taken back so long ago that nothing brings them again. */
  async function clear(v: Vault): Promise<void> {
    for (const r of o.ctx().s.recs.values()) if (isThing(r) && r.role === 'file' && (r as Thing).cloud && !rows.get(r.id)?.gone && !rows.get(r.id)?.drop && past(r.id)) put(r.id, { drop: true });
    for (const id of [...here.keys()]) if (past(id)) { write([{ sql: 'DELETE FROM file WHERE id = ?', args: [id] }]); o.mem.delete(id); fresh(); }
    const ids = [...rows].filter(([, r]) => r.drop).map(([id]) => id).slice(0, 1000); if (!ids.length || !await drop(v, ids) || o.over()) return;
    write(ids.map((id) => (o.ctx().s.forgotten.has(id) ? away(id) : note(id, { gone: true }))));
  }
  /** Over the limit what was used longest ago goes, and only what was read back from the server just now and is the same. Nothing that was wanted in the last day. */
  async function thin(v: Vault): Promise<void> {
    let sum = [...here.values()].reduce((a, b) => a + b, 0); const now = o.clock(), used = (id: Id) => rows.get(id)?.used ?? 0;
    for (const id of [...here.keys()].filter((x) => rec(x)?.cloud && !rec(x)?.gone && now - used(x) > DAY).sort((a, b) => used(a) - used(b))) {
      if (sum <= (o.room ?? ROOM)) return; const there = await comes(v, id); if (o.over() || typeof there === 'string') return; const mine = bytes(id), same = !!there && !!mine && there.length === mine.length && mine.every((x, i) => x === there[i]);
      if (!same) { if (mine && rec(id)) say(id, undefined, [note(id, { used: now, sent: true })]); continue; }      // it is not whole there: it stays, and goes out again
      write([{ sql: 'DELETE FROM file WHERE id = ?', args: [id] }]); o.mem.delete(id); sum -= here.get(id) ?? 0; fresh(); look(); o.refresh();
    }
  }
  async function all(): Promise<void> {
    const v = ready(); if (!v || o.clock() < rest) return;
    try { look(); await clear(v); if (!o.go) return; look(); for (let t = next(); t && ready(); t = next()) { if (!await send(v, t)) return; look(); } if (ready()) await thin(v); }
    catch (e) { rest = o.clock() + 600_000; o.mistake(e); }
  }
  return {
    all,
    /** The bytes of a file that does not lie here. */
    async fetched(id: Id, keepIt: boolean): Promise<Uint8Array | string> {
      const v = o.vault(), t = rec(id); if (!v?.account.vault || !t) return L.noBytes;
      const got = await comes(v, id); if (typeof got === 'string') return SAID.offline; if (o.over()) return L.noBytes; const now = rec(id); if (!now || now.gone) return L.noBytes;
      if (!got || got.length !== t.file?.size) { if (!now.cloud) return L.noBytes; say(id, undefined); return SAID.broken; }      // nothing is deleted for it: whoever still has the bytes sends them again
      // A disk that takes no more keeps nobody from looking at it.
      if (keepIt) try { if (o.sql) write([{ sql: 'INSERT INTO file VALUES (?, ?) ON CONFLICT(id) DO NOTHING', args: [id, got] }, note(id, { ...rows.get(id), used: o.clock() })]); else o.mem.set(id, got); fresh(); look(); } catch { /* it is fetched again the next time */ }
      return got;
    },
  };
}
