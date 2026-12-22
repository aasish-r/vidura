// A small locked drawer for words that have been typed and are not yet in the records: the sentence being written,
// and the ones on their way to the engine. The key is made in this browser and cannot be read out of it, not even by us.
// It is not the vault. It exists so that a closed app never costs anyone a sentence.

interface Box { iv: Uint8Array<ArrayBuffer>; data: ArrayBuffer }
const STORE = 'kept';
/** `?demo`: Meera's life instead of this person's, and at which moment. null: these are the person's own records. */
export const demoAt = new URLSearchParams(location.search).get('demo');
/** The demo has a drawer of its own, so that trying it never touches a person's words. */
const drawerName = demoAt === null ? 'vidura-page' : 'vidura-demo';

const HERE = 'vidura-here';
/** Has somebody begun in this browser before? One word beside the records, and nothing of theirs: it lets the page be drawn at once for them, and keeps an empty day from a stranger. */
export const wasHere = demoAt !== null ? demoAt !== 'new' : (() => { try { return localStorage.getItem(HERE) !== null; } catch { return false; } })();
export function here(yes: boolean) { if (demoAt !== null) return; try { if (yes) localStorage.setItem(HERE, '1'); else localStorage.removeItem(HERE); } catch { /* a browser that keeps nothing: the page waits for the records each time */ } }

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

/** What windows that are gone have left under names that begin so, the oldest first. A window that is open keeps its own.
 *  `take` puts each where it belongs now and hands `from` to `keep`, so that it leaves its old place in the same write: a page may be closed at any moment, and then the words stand in one place, never in none and never in two. false: they are not wanted any more. */
export async function leftBehind<T extends { at: number }>(start: string, take: (left: T, from: string) => Promise<void> | false): Promise<void> {
  const names = (await namesOf(start)).filter((n) => !n.endsWith(me)), windows = Map.groupBy(names, (n) => n.split(OWN)[1] ?? '');
  const free: { name: string; value: T }[] = [], held: (() => void)[] = [];
  await Promise.all([...windows].map(([id, theirs]) => new Promise<void>((looked) => {
    const look = async () => { for (const name of theirs) { const value = await read<T>(name); if (value) free.push({ name, value }); } };
    if (!id || !locks) { void look().then(looked); return; }
    // Its lock is kept until all is taken over, so that two windows that open together do not both take it.
    locks.request(lockOf(id), { signal: AbortSignal.timeout(id === before ? 1000 : 300) }, async () => { await look(); looked(); await new Promise<void>((yes) => { held.push(yes); }); }).catch(() => looked());
  })));
  try {
    for (const { name, value } of free.sort((a, b) => a.value.at - b.value.at)) await (take(value, name) || keep(name, undefined));
  } finally { for (const go of held) go(); }
}

const next = new Map<string, unknown>();
const writing = new Map<string, Promise<void>>();
/** The old places of what the next write of a name holds. */
const leaves = new Map<string, Set<string>>();

/** Writes the newest value. Values that arrive while one is being written are skipped, except the last. `undefined` empties the place. `from`: where this stood until now. That place is emptied in the same transaction, whichever value is written in the end. */
export function keep(name: string, value: unknown, from?: string): Promise<void> {
  next.set(name, value);
  if (from) leaves.set(name, (leaves.get(name) ?? new Set()).add(from));
  const busy = writing.get(name);
  if (busy) return busy;
  const work = (async () => {
    while (next.has(name)) {
      // Taken together: a value that was given before the words came does not hold them, and must not empty the place where they still stand.
      const now = next.get(name), old = leaves.get(name) ?? [];
      next.delete(name); leaves.delete(name);
      try {
        const { db, key } = await drawer();
        // Locked before the transaction begins: a transaction that has to wait for anything else ends by itself.
        const iv = crypto.getRandomValues(new Uint8Array(12)), data = now === undefined ? undefined : await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(now)));
        const write = db.transaction(STORE, 'readwrite', { durability: 'strict' }), store = write.objectStore(STORE);
        if (data) store.put({ iv, data } satisfies Box, name); else store.delete(name);
        for (const from of old) store.delete(from);
        await new Promise<void>((yes, no) => { write.oncomplete = () => yes(); write.onabort = () => no(write.error); });
      } catch { for (const from of old) leaves.set(name, (leaves.get(name) ?? new Set()).add(from)); }   // kept in memory only, and what it came from stays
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
