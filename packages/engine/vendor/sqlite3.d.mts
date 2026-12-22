// Only the part of the library that the engine uses.
export interface Database { exec(o: string | { sql: string; bind?: unknown[]; rowMode?: 'object'; returnValue?: 'resultRows' }): unknown; prepare(sql: string): Prepared; selectValue(sql: string): unknown; close(): void }
export interface Prepared { bind(args: unknown[]): Prepared; stepReset(): Prepared; finalize(): void }
export interface Pool { pauseVfs(): void; unpauseVfs(): Promise<unknown>; isPaused(): boolean; getFileNames(): string[]; unlink(name: string): boolean; wipeFiles(): Promise<unknown>; reserveMinimumCapacity(n: number): Promise<number> }
export interface PoolOptions { name: string; initialCapacity: number; preserveOnInitFailure: boolean; forceReinitIfPreviouslyFailed: boolean }
export interface Sqlite {
  installOpfsSAHPoolVfs(o: PoolOptions): Promise<Pool>;
  capi: { sqlite3mc_vfs_create(vfs: string, makeDefault: number): number };
  oo1: { DB: new (o: { filename: string; flags: string; vfs?: string }) => Database };
}
declare const init: (o?: { print?: () => void; printErr?: () => void; locateFile?: (name: string) => string; instantiateWasm?: (imports: WebAssembly.Imports, done: (made: WebAssembly.Instance, of: WebAssembly.Module) => void) => void }) => Promise<Sqlite>;
export default init;
