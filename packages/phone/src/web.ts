// What a browser can do. For the rest it says `cannot`, and the screens say so in turn.
import type { OpenRings } from './open-rings.ts';
import type { Ringer } from './ringer.ts';
import type { Agenda, Bytes, Leave, News, Opened, Phone, Reached, Reminders, SourceName, Speech, Trouble } from './index.ts';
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

// ---- ringing ----

/** Not on an iPhone or an iPad yet: there only an icon on the Home Screen can ring, and nobody has tried it with one. */
const apple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
/** Where Vidura rings with the app closed. The page "This is an early version" says the same, and a test holds the two together (apps/web/test/early.test.ts). `iphone`: true on the day its app is with people, and not before. */
export const WHERE_IT_RINGS = { android: true, iphone: false, browser: true } as const satisfies Record<string, boolean>;
/** THE SWITCH for a browser is `browser` above, on since 27 December 2026 by the owner's word. No hour goes to the server before the person has allowed it under an answer. Seen in a real Chrome with its real maker since 28 December (e2e/chrome). While it is off nobody is asked. */
const RINGS: boolean = WHERE_IT_RINGS.browser;
const canRing = () => RINGS && 'Notification' in globalThis && 'PushManager' in globalThis && 'serviceWorker' in navigator && !apple();
const files = async () => (canRing() ? navigator.serviceWorker.getRegistration().catch(() => undefined) : undefined);
const where = (s: PushSubscription | null | undefined): Reached | null => { const key = s?.getKey('p256dh'), auth = s?.getKey('auth'); return s && key && auth ? { url: s.endpoint, key: new Uint8Array(key), auth: new Uint8Array(auth) } : null; };
const ring = (): Leave => (!canRing() ? 'cannot' : Notification.permission === 'granted' ? 'yes' : Notification.permission === 'denied' ? 'no' : 'ask');
let own: OpenRings | undefined, mine: Agenda['entries'] = [], sure = (_medicine: boolean): boolean => true, noted = (_id: string): void => {}; const heard = new Set<(tag: string) => void>();
/** The tone, beside the notice. Where the browser lets no sound out the notice stands alone. */
let tone: Promise<Ringer | undefined> | undefined; const sounds = (tag: string): void => { tone ??= import('./ringer.ts').then((x) => x.ringer(), () => undefined); void tone.then((t) => t?.start(tag)); }, stops = (tag: string): void => { void tone?.then((t) => t?.stop(tag)); };
/** The name of the one ring to try it (browser-rings.ts). */
const TRY = 'once';
const reminders: Reminders = {
  leave: async () => ({ ring: ring(), exact: false }),
  // Asked from the tap itself, before anything is waited for, or a browser does not show its question.
  ask: async () => { if (canRing()) await Notification.requestPermission().catch(() => {}); return { ring: ring(), exact: false }; },
  // The engine leaves the hours at the server. Here only what rang already is put right: what is marked or done by now goes from the screen, or somebody takes a second tablet for a notice that was left standing.
  async set({ over, entries }) {
    mine = entries; const gone = new Set(over); for (const n of await (await files())?.getNotifications() ?? []) if (gone.has(n.tag)) n.close(); for (const tag of gone) stops(tag);
    // While it is open the page rings by itself for what does not come from its maker.
    if (ring() === 'yes' && entries.length) own ??= (await import('./open-rings.ts').catch(() => undefined))?.openRings({ files, may: () => ring() === 'yes', sure: (medicine) => sure(medicine), rang: (id, quiet) => { noted(id); if (!quiet) sounds(id); }, lang: 'en', home: new URL('./', location.href).href }); own?.set(mine);
  },
  came: () => new Promise((yes) => { const hear = (tag: string) => { if (tag === TRY) { heard.delete(hear); yes(); } }; heard.add(hear); }),
  async reach(key) {
    // The files are kept only after the first visit, and they are what is woken.
    const it = await files() ? await Promise.race([navigator.serviceWorker.ready, new Promise<undefined>((no) => { setTimeout(no, 10_000); })]) : undefined; if (!it) return null;
    const old = await it.pushManager.getSubscription(), had = old?.options.applicationServerKey; if (old && had && new Uint8Array(had).join() !== key.join()) await old.unsubscribe();      // it was made for another server
    return it.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: new Uint8Array(key) }).then(where, () => null);
  },
  reached: async () => (ring() === 'yes' ? where(await (await files())?.pushManager.getSubscription()) : null),
};
/** Asked by name in a group, while the page is open and nobody is looking at it (218). Nothing is asked for and nothing sent for it: the open page has heard it anyway. A page that is closed hears nothing, and to wake it the server would have to learn whom it is for.
 *  What stood there when the page opened is no news. The name of the group is all it says: a page cannot know who is looking. */
function asking(): News {
  let was: Map<string, Set<string>> | undefined; return { async set(all) {
    const had = was, now = new Map(all.map((g) => [g.id, new Set(g.asked)])); was = now; const it = ring() === 'yes' ? await files() : undefined; if (!it) return; const tag = (id: string) => `group@${id}`;
    for (const n of await it.getNotifications()) if (n.tag.startsWith('group@') && !all.some((g) => tag(g.id) === n.tag && now.get(g.id)!.size)) n.close();
    for (const g of all) { const before = had?.get(g.id); if (before && g.asked.some((x) => !before.has(x)) && (document.hidden || !document.hasFocus())) await it.showNotification(g.title, { tag: tag(g.id), renotify: true, lang: 'en', icon: './apple-touch-icon.png', data: { navigate: `${new URL('./', location.href).href}#ring=${encodeURIComponent(g.go)}` } } as NotificationOptions); }
  } };
}
/** The app was opened by a tap on a ring: the address says where that leads, and is made plain again. */
function opened(): Opened {
  const m = /^#ring=(.*)$/.exec(location.hash); if (!m) return { by: 'person' };
  history.replaceState(history.state, '', location.pathname + location.search); try { return { by: 'reminder', entry: '', go: decodeURIComponent(m[1]) }; } catch { return { by: 'person' }; }
}

// ---- the rest ----

const none = () => Object.fromEntries(SOURCES.map((s) => [s, 'cannot'])) as Record<SourceName, Leave>;

/** What was pressed on a notice of this browser and is not filed yet, the oldest first. */
export interface Pressed { all(): Promise<{ id: string; at: number; entry: string; about: string; button: string }[]>; done(ids: string[]): Promise<void> }
/** `speaks`: see `sure` in open-rings.ts. */
export const webPhone = (host: string, also: readonly string[] = [], speaks: (medicine: boolean) => boolean = () => true, rang: (id: string) => void = () => {}, pressed: Pressed = { all: async () => [], done: async () => {} }): Phone => { sure = speaks; noted = rang; return {
  kind: 'web',
  start: async () => ({ opened: opened(), facts: 0 }),
  // A ring was tapped while a window was open: the thread that showed it says so.
  on(hear) { const got = ({ data }: MessageEvent<{ ring?: unknown; rang?: unknown; gone?: unknown; pressed?: unknown }>) => { if (data?.pressed === true) hear({ is: 'facts' }); if (Array.isArray(data?.rang)) { const [tag, until, loud] = data.rang as [string, unknown, unknown]; if (loud === true && typeof tag === 'string') sounds(tag); own?.came(`${tag} ${String(until)}`); for (const f of heard) f(tag); } if (typeof data?.gone === 'string') stops(data.gone); if (typeof data?.ring === 'string') hear({ is: 'opened', opened: { by: 'reminder', entry: '', go: data.ring } }); }, w = canRing() ? navigator.serviceWorker : undefined; w?.addEventListener('message', got); return () => { w?.removeEventListener('message', got); }; },
  speech, passkeys: passkeysOver(sheet, host, also),
  // All that comes in by itself here is a button under a ring. The thread that showed it has put it away.
  inbox: { take: async () => (await pressed.all()).map(({ id, at, entry, about, button }) => ({ id, at, source: 'reminder' as const, kind: 'answered' as const, body: { entry, about, button } })), done: (ids) => pressed.done(ids), bytes: async () => null },
  reminders, news: asking(),
  sources: { leave: async () => none(), ask: async () => none(), read: async () => ({ facts: [], refused: [] }), follow: async () => {} },
  copy: (secret) => navigator.clipboard.writeText(secret),
  // Closing the sheet is an answer too. Everything else that goes wrong means that there was none.
  share: async (text, url) => { if (typeof navigator.share !== 'function') return false; try { await navigator.share({ text, url }); return true; } catch (e) { return (e as Error).name === 'AbortError'; } },
  tile: async () => 'cannot', offerTile: async () => 'cannot', save: async () => 'cannot',
  settings: async () => {},
  forget: async () => {},                                                  // nothing is kept here
}; };
