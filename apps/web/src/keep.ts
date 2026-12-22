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

async function namesOf(start: string): Promise<string[]> {
  try {
    const { db } = await drawer();
    return (await done(db.transaction(STORE).objectStore(STORE).getAllKeys(IDBKeyRange.bound(start, `${start}\uffff`)))).map(String);
  } catch { return []; }
}
/** Everything whose name begins so, oldest name first. */
export const readAll = async <T>(start: string): Promise<T[]> => (await Promise.all((await namesOf(start)).map((n) => read<T>(n)))).filter((x) => x !== undefined);

// ---- a place for each window ----

/** Two windows of one browser share the drawer, and neither may write over the other's words. So what is being written stands in a place of this window's own. */
const me = crypto.randomUUID(), OWN = '@';
export const mine = (what: string) => `${what}${OWN}${me}`;
const locks = globalThis.navigator?.locks, lockOf = (id: string) => `${drawerName}${OWN}${id}`;
/** Held for as long as this window lives. A browser lets go of it when the window ends, however it ends. */
void locks?.request(lockOf(me), () => new Promise<void>(() => {})).catch(() => {});
/** Who this tab was before it was loaded again. Its end may be a moment away, so it is waited for longer than for a window that may well be open. */
const before = (() => { try { const id = sessionStorage.getItem('window'); sessionStorage.setItem('window', me); return id; } catch { return null; } })();

/** What windows that are gone have left under names that begin so, the oldest first. `take` puts each where it belongs now, and only then it leaves its old place. A window that is open keeps its own. */
export async function leftBehind<T extends { at: number }>(start: string, take: (left: T) => Promise<void> | void): Promise<void> {
  const names = (await namesOf(start)).filter((n) => !n.endsWith(me)), windows = Map.groupBy(names, (n) => n.split(OWN)[1] ?? '');
  const free: { name: string; value: T }[] = [], held: (() => void)[] = [];
  await Promise.all([...windows].map(([id, theirs]) => new Promise<void>((looked) => {
    const look = async () => { for (const name of theirs) { const value = await read<T>(name); if (value) free.push({ name, value }); } };
    if (!id || !locks) { void look().then(looked); return; }
    // Its lock is kept until all is taken over, so that two windows that open together do not both take it.
    locks.request(lockOf(id), { signal: AbortSignal.timeout(id === before ? 1000 : 300) }, async () => { await look(); looked(); await new Promise<void>((yes) => { held.push(yes); }); }).catch(() => looked());
  })));
  try {
    for (const { name, value } of free.sort((a, b) => a.value.at - b.value.at)) { await take(value); await keep(name, undefined); }
  } finally { for (const go of held) go(); }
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
