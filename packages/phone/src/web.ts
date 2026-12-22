// What a browser can do. For the rest it says `cannot`, and the screens say so in turn.
import type { Bytes, Leave, Phone, SourceName, Speech, Trouble } from './index.ts';
import { SOURCES } from './index.ts';
import { passkeysOver, type Question, type Reply, RULES, type Sheet } from './passkeys.ts';

// ---- keys: a seed in the browser's own store, locked by a key that script can use and cannot read ----

interface Box { by: CryptoKey; iv: Bytes; box: ArrayBuffer }
const NAME = 'vidura-keys', STORE = 'seed';
const settle = <T>(r: IDBRequest<T>) => new Promise<T>((yes, no) => { r.onsuccess = () => yes(r.result); r.onerror = () => no(r.error); });
async function withStore<T>(mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const asked = indexedDB.open(NAME, 1);
  asked.onupgradeneeded = () => { asked.result.createObjectStore(STORE); };
  const db = await settle(asked);
  try {
    const t = db.transaction(STORE, mode, { durability: 'strict' }), kept = new Promise<void>((yes, no) => { t.oncomplete = () => yes(); t.onabort = () => no(t.error); });
    const [out] = await Promise.all([settle(work(t.objectStore(STORE))), kept]);
    return out;
  } finally { db.close(); }
}
const keys: Phone['keys'] = {
  async load(which) {
    if (which === 'sealed') return null;                            // a page has no lock that a fingerprint opens each time. A passkey opens the sealed ring instead
    const kept = await withStore<Box | undefined>('readonly', (s) => s.get(which));
    return kept ? new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: kept.iv }, kept.by, kept.box)) : null;
  },
  async save(which, seed) {
    if (which === 'sealed') throw new Error('this device cannot keep a sealed seed');
    const by = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']), iv = crypto.getRandomValues(new Uint8Array(12));
    const box = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, by, seed);
    await withStore('readwrite', (s) => s.put({ by, iv, box } satisfies Box, which));
  },
  canSeal: async () => 'cannot',
};

// ---- passkeys ----

const known = (id: Bytes): PublicKeyCredentialDescriptor[] => [{ type: 'public-key', id }];
function reply(c: PublicKeyCredential): Reply {
  const got = c.getClientExtensionResults().prf?.results, user = (c.response as AuthenticatorAssertionResponse).userHandle;
  const bytes = (b: BufferSource) => new Uint8Array(ArrayBuffer.isView(b) ? b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) : b) as Bytes;
  return { id: new Uint8Array(c.rawId), ...(user?.byteLength ? { user: new Uint8Array(user) } : {}), ...(got?.first && got.second ? { prf: { first: bytes(got.first), second: bytes(got.second) } } : {}) };
}
const sheet: Sheet = {
  async create(q) {
    const made = await navigator.credentials.create({ publicKey: {
      rp: { id: q.host, name: RULES.name }, user: { id: q.user, name: RULES.name, displayName: RULES.name }, challenge: q.challenge, timeout: RULES.timeout,
      pubKeyCredParams: RULES.algorithms.map((alg) => ({ type: 'public-key', alg })), authenticatorSelection: RULES.selection, extensions: { prf: { eval: q.prf } },
    } });
    return reply(made as PublicKeyCredential);
  },
  async get(q: Question) {
    try {
      const got = await navigator.credentials.get({ publicKey: { rpId: q.host, challenge: q.challenge, timeout: RULES.timeout, userVerification: 'required', allowCredentials: q.only ? known(q.only) : [], extensions: { prf: { eval: q.prf } } } });
      return got && reply(got as PublicKeyCredential);
    } catch (e) { if ((e as Error).name === 'NotAllowedError') return null; throw e; }      // cancelled, or there is none: a browser does not say which
  },
};

// ---- hearing ----

/** The part of the browser's speech interface that we use. TypeScript does not know the on-device half yet. */
interface Recognition extends EventTarget {
  lang: string; interimResults: boolean; processLocally: boolean; start(): void; stop(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null;
}
interface RecognitionType {
  new (): Recognition;
  available?(o: { langs: string[]; processLocally: true }): Promise<'available' | 'downloadable' | 'downloading' | 'unavailable'>;
  install?(o: { langs: string[]; processLocally: true }): Promise<boolean>;
}
const recognition = () => (globalThis as { SpeechRecognition?: RecognitionType }).SpeechRecognition;
const local = () => ({ langs: [navigator.language], processLocally: true as const });
const WHY: Record<string, Trouble | undefined> = { available: undefined, downloadable: 'fetch', downloading: 'fetching' };

const speech: Speech = {
  listen(on, ended) {
    const Type = recognition();
    let stop = () => {}, over = false;
    void (async () => {
      const can = Type?.available ? await Type.available(local()).catch(() => 'unavailable') : 'unavailable';
      if (over) return ended();
      // A browser that cannot say it listens on this device may be listening elsewhere, so it does not listen at all.
      if (!Type || can !== 'available') return ended(WHY[can] ?? 'none');
      const r = new Type();
      r.lang = navigator.language; r.interimResults = true; r.processLocally = true;
      let trouble: Trouble | undefined;
      r.onresult = (e) => { const parts = Array.from(e.results); on({ words: parts.map((p) => p[0].transcript).join('').trim(), final: parts.every((p) => p.isFinal) }); };
      r.onerror = (e) => { if (e.error === 'not-allowed') trouble = 'refused'; else if (e.error === 'language-not-supported') trouble = 'none'; else if (e.error !== 'aborted' && e.error !== 'no-speech') trouble = 'failed'; };
      r.onend = () => ended(trouble);
      stop = () => r.stop();
      r.start();
    })();
    return () => { over = true; stop(); };
  },
  fetch: async () => (await recognition()?.install?.(local()).catch(() => false)) ?? false,
  // A browser listens for its own language. It is asked about one language at a time and gives no list.
  languages: async () => undefined, speaks: async () => {},
};

// ---- the rest ----

const none = () => Object.fromEntries(SOURCES.map((s) => [s, 'cannot'])) as Record<SourceName, Leave>;

export const webPhone = (host: string): Phone => ({
  kind: 'web',
  start: async () => ({ opened: { by: 'person' }, facts: 0 }),
  on: () => () => {},
  keys, speech, passkeys: passkeysOver(sheet, host),
  inbox: { take: async () => [], done: async () => {}, bytes: async () => null },
  // A page that is closed cannot ring. The server can wake a browser with a locked message, and that is sync's work (`remind`).
  reminders: { leave: async () => ({ ring: 'cannot', exact: false }), ask: async () => ({ ring: 'cannot', exact: false }), set: async () => {} },
  sources: { leave: async () => none(), ask: async () => none(), read: async () => [], follow: async () => {} },
  offerTile: async () => 'cannot',
  settings: async () => {},
  forget: async () => { await settle(indexedDB.deleteDatabase(NAME)); },
});
