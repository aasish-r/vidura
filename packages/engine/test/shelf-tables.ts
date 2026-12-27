// Every table and index that the records and sync make, read from a file that was just made.
import { SYNC_TABLES } from '../../sync/src/store.ts';
import { prepare } from '../src/saved.ts';
import { nodeSql } from './node-sql.ts';
export const STEPS_TABLES = (): string[] => { const sql = nodeSql(); prepare(sql); for (const s of SYNC_TABLES) sql.run(s); return sql.all<{ name: string }>("SELECT name FROM sqlite_master WHERE name NOT LIKE 'words_%' AND name NOT LIKE 'sqlite_%'").map((x) => x.name).sort(); };
