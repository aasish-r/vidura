// Where the locked bytes of attachments sit. FILES = "object" keeps them in the person's own object, which is all the free
// plan offers. FILES = "r2" is eleven times cheaper per GB on the paid plan. The list of files stays in the object either way.
import type { Env } from './env.ts';
import { FILE } from './tables.ts';

export interface FileStore {
  put(file: number, i: number, box: ArrayBuffer): Promise<void>;
  get(file: number, i: number): Promise<ArrayBuffer | null>;
  have(file: number): Promise<number[]>;
  drop(file: number): Promise<void>;
  /** Bytes held outside the object's own database, which knows its own size. */
  outside(): number;
}

export function fileStore(env: Env, sql: () => SqlStorage, vault: string): FileStore {
  if (env.FILES === 'r2') {
    const bucket = env.BUCKET;
    if (!bucket) throw new Error('FILES is r2 and there is no BUCKET');
    const at = (file: number, i: number) => `${vault}/${file}/${i}`;
    const have = async (file: number) => (await bucket.list({ prefix: `${vault}/${file}/` })).objects.map((o) => Number(o.key.split('/').at(-1))).sort((a, b) => a - b);
    return {
      put: async (file, i, box) => { await bucket.put(at(file, i), box, { onlyIf: { etagDoesNotMatch: '*' } }); },
      get: async (file, i) => (await (await bucket.get(at(file, i)))?.arrayBuffer()) ?? null,
      have,
      drop: async (file) => { const all = await have(file); if (all.length) await bucket.delete(all.map((i) => at(file, i))); },
      outside: () => sql().exec<{ b: number | null }>('SELECT sum(bytes) AS b FROM file').one().b ?? 0,
    };
  }
  const range = (file: number) => [file * FILE, file * FILE + FILE - 1] as const;
  return {
    put: async (file, i, box) => { sql().exec('INSERT OR IGNORE INTO file_part VALUES(?, ?)', file * FILE + i, box); },
    get: async (file, i) => sql().exec<{ box: ArrayBuffer }>('SELECT box FROM file_part WHERE id = ?', file * FILE + i).toArray()[0]?.box ?? null,
    have: async (file) => sql().exec<{ id: number }>('SELECT id FROM file_part WHERE id BETWEEN ? AND ? ORDER BY id', ...range(file)).toArray().map((r) => r.id % FILE),
    drop: async (file) => { sql().exec('DELETE FROM file_part WHERE id BETWEEN ? AND ?', ...range(file)); },
    outside: () => 0,
  };
}
