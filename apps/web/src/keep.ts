// A small locked drawer for words that have been typed and are not yet in the records: the sentence being written,
// and the ones on their way to the engine. The key is made in this browser and cannot be read out of it, not even by us.
// It is not the vault. It exists so that a closed app never costs anyone a sentence.

interface Box { iv: Uint8Array<ArrayBuffer>; data: ArrayBuffer }
const STORE = 'kept';
/** `?demo`: Meera's life instead of this person's, and at which moment. null: these are the person's own records. */
export const demoAt = new URLSearchParams(location.search).get('demo');
/** The demo has a drawer of its own, so that trying it never touches a person's words. */
const drawerName = demoAt === null ? 'vidura-page' : 'vidura-demo';

const done = <T>(r: IDBRequest<T>) => new Promise<T>((yes, no) => { r.onsuccess = () => yes(r.result); r.onerror = () => no(r.error); });

async function openDrawer(): Promise<{ db: IDBDatabase; key: CryptoKey }> {
  const asked = indexedDB.open(drawerName, 1);
  asked.onupgradeneeded = () => { asked.result.createObjectStore(STORE); };
  const db = await done(asked);
  db.onversionchange = () => { db.close(); opened = undefined; };   // another window is forgetting everything: do not stand in its way
  const mine = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  // One transaction decides, so two windows opening together end with one key.
  const store = db.transaction(STORE, 'readwrite').objectStore(STORE);
  const there = await done<CryptoKey | undefined>(store.get('key'));
  if (!there) await done(store.put(mine, 'key'));
  return { db, key: there ?? mine };
}

let opened: ReturnType<typeof openDrawer> | undefined, over = false;
/** A browser that refused once is asked again the next time. */
function drawer() {
  if (over) return Promise.reject(new Error('forgotten'));
  opened ??= openDrawer().catch((e: unknown) => { opened = undefined; throw e; });
  return opened;
}

export async function read<T>(name: string): Promise<T | undefined> {
  try {
    const { db, key } = await drawer();
    const box = await done<Box | undefined>(db.transaction(STORE).objectStore(STORE).get(name));
    if (!box) return undefined;
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: box.iv }, key, box.data))) as T;
  } catch { return undefined; }                                    // a browser that keeps nothing still works, for as long as it is open
}

/** Everything whose name begins so, oldest name first. */
export async function readAll<T>(start: string): Promise<T[]> {
  try {
    const { db } = await drawer();
    const names = await done(db.transaction(STORE).objectStore(STORE).getAllKeys(IDBKeyRange.bound(start, `${start}\uffff`)));
    return (await Promise.all(names.map((n) => read<T>(String(n))))).filter((x) => x !== undefined);
  } catch { return []; }
}

const next = new Map<string, unknown>();
const writing = new Map<string, Promise<void>>();

/** Writes the newest value. Values that arrive while one is being written are skipped, except the last. `undefined` empties the place. */
export function keep(name: string, value: unknown): Promise<void> {
  next.set(name, value);
  const busy = writing.get(name);
  if (busy) return busy;
  const work = (async () => {
    while (next.has(name)) {
      const now = next.get(name);
      next.delete(name);
      try {
        const { db, key } = await drawer();
        if (now === undefined) { await done(db.transaction(STORE, 'readwrite').objectStore(STORE).delete(name)); continue; }
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(now)));
        await done(db.transaction(STORE, 'readwrite', { durability: 'strict' }).objectStore(STORE).put({ iv, data } satisfies Box, name));
      } catch { /* kept in memory only */ }
    }
    writing.delete(name);
  })();
  writing.set(name, work);
  return work;
}

/** Everything that was given to `keep` so far has been put away, or could not be. */
export const settled = async (): Promise<void> => { await Promise.all(writing.values()); };

/** Part of "Forget everything": the drawer and its key are gone, and this window puts nothing into a new one. false: the browser did not let go of them. */
export async function forgetDrawer(): Promise<boolean> {
  const { db } = await (opened ?? Promise.resolve({ db: undefined })).catch(() => ({ db: undefined }));
  over = true; db?.close();
  opened = undefined;
  return done(indexedDB.deleteDatabase(drawerName)).then(() => true);
}
/** Nothing was forgotten after all, so the drawer is used as before. */
export const drawerAgain = () => { over = false; };
