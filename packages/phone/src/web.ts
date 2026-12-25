// What a browser can do. For the rest it says `cannot`, and the screens say so in turn.
import type { Bytes, Leave, Phone, SourceName, Speech, Trouble } from './index.ts';
import { SOURCES } from './index.ts';
import { passkeysOver, type Question, type Reply, RULES, type Sheet } from './passkeys.ts';

// ---- passkeys ----

const known = (id: Bytes): PublicKeyCredentialDescriptor[] => [{ type: 'public-key', id }];
function reply(c: PublicKeyCredential): Reply {
  const got = c.getClientExtensionResults().prf?.results, user = (c.response as AuthenticatorAssertionResponse).userHandle;
  const bytes = (b: BufferSource) => new Uint8Array(ArrayBuffer.isView(b) ? b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) : b) as Bytes;
  // When one is made the same bytes are behind a call, which an older browser does not have.
  const data = (c.response as AuthenticatorAssertionResponse).authenticatorData ?? (c.response as AuthenticatorAttestationResponse).getAuthenticatorData?.(), flags = data && data.byteLength > 32 ? new Uint8Array(data)[32] : undefined;
  return { id: new Uint8Array(c.rawId), ...(flags === undefined ? {} : { flags }), ...(user?.byteLength ? { user: new Uint8Array(user) } : {}), ...(got?.first && got.second ? { prf: { first: bytes(got.first), second: bytes(got.second) } } : {}) };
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

export const webPhone = (host: string, also: readonly string[] = []): Phone => ({
  kind: 'web',
  start: async () => ({ opened: { by: 'person' }, facts: 0 }),
  on: () => () => {},
  speech, passkeys: passkeysOver(sheet, host, also),
  inbox: { take: async () => [], done: async () => {}, bytes: async () => null },
  // A page that is closed cannot ring. The server can wake a browser with a locked message, and that is sync's work (`remind`).
  reminders: { leave: async () => ({ ring: 'cannot', exact: false }), ask: async () => ({ ring: 'cannot', exact: false }), set: async () => {} },
  sources: { leave: async () => none(), ask: async () => none(), read: async () => ({ facts: [], refused: [] }), follow: async () => {} },
  copy: (secret) => navigator.clipboard.writeText(secret),
  tile: async () => 'cannot', offerTile: async () => 'cannot', save: async () => 'cannot',
  settings: async () => {},
  forget: async () => {},                                                  // nothing is kept here
});
