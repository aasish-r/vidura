/** The only door to a database. In memory for tests and the demo, encrypted SQLite in the app. Small on purpose, so the engine behind it can be swapped. */
export interface Sql {
  all<T = Record<string, unknown>>(sql: string, args?: unknown[]): T[];
  run(sql: string, args?: unknown[]): void;
  /** All or nothing. */
  transaction(statements: { sql: string; args?: unknown[] }[]): void;
}
/** What is written in here lies on the disk when this comes back, also if the power goes in the next moment. Elsewhere such a cut may undo the last step, and the file stays whole (`synchronous = NORMAL` in browser.ts). */
export function firmly<T>(sql: Sql, work: () => T): T { sql.run('PRAGMA synchronous = FULL'); try { return work(); } finally { sql.run('PRAGMA synchronous = NORMAL'); } }
