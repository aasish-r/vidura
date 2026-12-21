/** The only door to a database. In memory for tests and the demo, encrypted SQLite in the app. Small on purpose, so the engine behind it can be swapped. */
export interface Sql {
  all<T = Record<string, unknown>>(sql: string, args?: unknown[]): T[];
  run(sql: string, args?: unknown[]): void;
  /** All or nothing. */
  transaction(statements: { sql: string; args?: unknown[] }[]): void;
}
