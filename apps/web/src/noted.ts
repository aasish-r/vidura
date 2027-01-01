// What rang in this browser, and when: the minute and the name of the ring, which is a kind and an id. No word of it. The thread that shows a ring while no page is open writes it. Only sw.ts may import this: a file that a page needs too would be a file of its own, and that thread can fetch none. An open page writes the same by keep.ts.
// It lies in the drawer of keep.ts, under its lock, and goes with it. It is written after the ring was shown and never keeps one from being shown.
const RANG = 'rang:', PRESSED = 'pressed:', DRAWER = 'vidura-page', STORE = 'kept', DAYS = 14, MOST = 200, minutes = (n: number) => String(n).padStart(9, '0');
const done = <T>(r: IDBRequest<T>) => new Promise<T>((yes, no) => { r.onsuccess = () => yes(r.result); r.onerror = () => no(r.error); });
export async function noteRang(id: string, now = Date.now()): Promise<void> {
  let db: IDBDatabase | undefined;
  try {
    // Only into a drawer that is there. A new one is made by a page, and none is made after everything was forgotten.
    const asked = indexedDB.open(DRAWER, 1); asked.onupgradeneeded = () => { asked.transaction!.abort(); }; db = await done(asked);
    const key = await done<CryptoKey | undefined>(db.transaction(STORE).objectStore(STORE).get('key')); if (!key) return;
    const at = Math.floor(now / 60_000), iv = crypto.getRandomValues(new Uint8Array(12)), data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify({ at, is: 'rang', id })));
    const store = db.transaction(STORE, 'readwrite').objectStore(STORE); store.put({ iv, data }, `${RANG}${minutes(at)}:${crypto.randomUUID()}`);
    const all = (await done(store.getAllKeys(IDBKeyRange.bound(RANG, `${RANG}\uffff`)))).map(String), old = `${RANG}${minutes(at - DAYS * 1440)}`; for (const [i, k] of all.entries()) if (k < old || i < all.length - MOST) store.delete(k);
  } catch { /* it rang, and that is what counts */ } finally { db?.close(); }
}
/** A button on a notice, pressed while perhaps no page was open. It waits in the same drawer until a page has filed it (phone.ts). False: there is no drawer, or it took nothing. */
export async function notePress(body: { entry: string; about: string; button: string }, now = Date.now()): Promise<boolean> {
  let db: IDBDatabase | undefined;
  try {
    const asked = indexedDB.open(DRAWER, 1); asked.onupgradeneeded = () => { asked.transaction!.abort(); }; db = await done(asked);
    const key = await done<CryptoKey | undefined>(db.transaction(STORE).objectStore(STORE).get('key')); if (!key) return false;
    const id = `${PRESSED}${String(now).padStart(15, '0')}:${crypto.randomUUID()}`, iv = crypto.getRandomValues(new Uint8Array(12)), data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify({ id, at: now, ...body })));
    const write = db.transaction(STORE, 'readwrite'); write.objectStore(STORE).put({ iv, data }, id); await new Promise<void>((yes, no) => { write.oncomplete = () => yes(); write.onabort = () => no(write.error); }); return true;
  } catch { return false; } finally { db?.close(); }
}
