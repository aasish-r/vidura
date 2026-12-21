// The vault as the server sees it: numbered boxes it cannot open. The SQL is meant to be pasted into the Durable Object.
import { DatabaseSync } from 'node:sqlite';

export const SCHEMA = `
CREATE TABLE log   (seq INTEGER PRIMARY KEY, dev TEXT NOT NULL, n INTEGER NOT NULL, box BLOB NOT NULL) STRICT;
CREATE TABLE device(dev TEXT PRIMARY KEY, last_n INTEGER NOT NULL, last_sum BLOB) STRICT, WITHOUT ROWID;
CREATE TABLE snap  (id INTEGER PRIMARY KEY, upto INTEGER NOT NULL, parts INTEGER NOT NULL, live INTEGER NOT NULL) STRICT;
CREATE TABLE part  (id INTEGER PRIMARY KEY, snap INTEGER NOT NULL, i INTEGER NOT NULL, box BLOB NOT NULL) STRICT;
CREATE TABLE head  (one INTEGER PRIMARY KEY CHECK (one = 1), seq INTEGER NOT NULL) STRICT;
INSERT INTO head VALUES (1, 0);
`;
export type Item = { n: number; box: Uint8Array; sum: Uint8Array };
export type Pulled = { snap?: { upto: number; parts: Uint8Array[] }; rows: { seq: number; dev: string; n: number; box: Uint8Array }[]; head: number };
export class Fork extends Error {}
export class Gap extends Error {}
/** The key changed since this box was sealed (team R2's epoch). Says what arrived, so the device re-seals only the rest. */
export class OldKey extends Error { epoch: number; lastN: number; constructor(epoch: number, lastN: number) { super('old key'); this.epoch = epoch; this.lastN = lastN; } }

export class Vault {
  db = new DatabaseSync(':memory:');
  epoch = 1;
  constructor() { this.db.exec(SCHEMA); }
  private tx<T>(f: () => T): T { this.db.exec('BEGIN'); try { const r = f(); this.db.exec('COMMIT'); return r; } catch (e) { this.db.exec('ROLLBACK'); throw e; } }
  head() { return (this.db.prepare('SELECT seq FROM head').get() as any).seq as number; }

  push(dev: string, items: Item[], epoch = this.epoch): number {
    return this.tx(() => {
      const d = this.db.prepare('SELECT last_n, last_sum FROM device WHERE dev=?').get(dev) as any ?? { last_n: 0, last_sum: null };
      if (!items.length) return this.head();
      if (epoch !== this.epoch) throw new OldKey(this.epoch, d.last_n);
      const top = items[items.length - 1].n;
      // An honest device always resends everything not yet acknowledged, so its list reaches at least last_n.
      if (top < d.last_n) throw new Fork();
      const same = items.find(i => i.n === d.last_n);
      if (same && Buffer.compare(same.sum, d.last_sum) !== 0) throw new Fork();
      const fresh = items.filter(i => i.n > d.last_n);
      if (!fresh.length) return this.head();
      if (fresh[0].n !== d.last_n + 1) throw new Gap();
      let seq = this.head();
      for (const i of fresh) this.db.prepare('INSERT INTO log(seq,dev,n,box) VALUES(?,?,?,?)').run(++seq, dev, i.n, i.box);
      this.db.prepare('INSERT INTO device VALUES(?,?,?) ON CONFLICT(dev) DO UPDATE SET last_n=excluded.last_n,last_sum=excluded.last_sum').run(dev, top, fresh[fresh.length - 1].sum);
      this.db.prepare('UPDATE head SET seq=?').run(seq);
      return seq;
    });
  }

  pull(after: number): Pulled {
    const s = this.db.prepare('SELECT id, upto FROM snap WHERE live=1').get() as any;
    const useSnap = s && after < s.upto;
    const from = useSnap ? s.upto : after;
    return {
      snap: useSnap ? { upto: s.upto, parts: this.db.prepare('SELECT box FROM part WHERE snap=? ORDER BY i').all(s.id).map((r: any) => r.box) } : undefined,
      rows: this.db.prepare('SELECT seq,dev,n,box FROM log WHERE seq>? ORDER BY seq').all(from) as any,
      head: this.head(),
    };
  }

  snapBegin(upto: number, parts: number): number { return Number(this.db.prepare('INSERT INTO snap(upto,parts,live) VALUES(?,?,0)').run(upto, parts).lastInsertRowid); }
  snapPart(id: number, i: number, box: Uint8Array) { this.db.prepare('INSERT INTO part(snap,i,box) VALUES(?,?,?)').run(id, i, box); }
  /** The only step that deletes. All parts must be there, and it must cover more than the one it replaces. */
  snapCommit(id: number): boolean {
    return this.tx(() => {
      const s = this.db.prepare('SELECT upto,parts FROM snap WHERE id=?').get(id) as any;
      if (!s) return false;
      const live = this.db.prepare('SELECT upto FROM snap WHERE live=1').get() as any;
      const got = (this.db.prepare('SELECT count(DISTINCT i) c FROM part WHERE snap=?').get(id) as any).c;
      if (got !== s.parts || s.upto > this.head() || (live && s.upto <= live.upto)) return false;
      this.db.prepare('DELETE FROM part WHERE snap<>?').run(id);
      this.db.prepare('DELETE FROM snap WHERE id<>?').run(id);
      this.db.prepare('UPDATE snap SET live=1 WHERE id=?').run(id);
      this.db.prepare('DELETE FROM log WHERE seq<=?').run(s.upto);
      return true;
    });
  }
}
