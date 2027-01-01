// The phone's half that runs in the page. Each call crosses to a small Kotlin plugin in apps/android and back.
import { b64url, unb64 } from './bytes.ts';
import type { Agenda, Bytes, Drawer, Fact, Keys, Languages, Leave, Nudge, Opened, Phone, Reached, SourceName, Speech, Trouble } from './index.ts';
import { passkeysOver, type Question, type Reply, RULES, type Sheet } from './passkeys.ts';
import { facts, type Raw } from './readers.ts';

/** What Capacitor's shell puts in the page before our first script. This is all of it that we use, so none of its own script is packed. */
export interface Bridge {
  nativePromise(plugin: string, method: string, options?: object): Promise<unknown>;
  nativeCallback(plugin: string, method: string, options: object, back: (data: unknown, error?: unknown) => void): string;
  addListener(plugin: string, event: string, back: (data: unknown) => void): { remove(): Promise<void> };
}

/** The languages of the phone's own settings, in their order, each once. Nobody's language is guessed from a country: who speaks another one says so (`speaks`). */
export function languages(all: readonly string[]): string[] {
  const once = new Map<string, string>();
  for (const l of all) { const own = l.split('-')[0].toLowerCase(); if (own && !once.has(own)) once.set(own, l); }
  return once.size ? [...once.values()].slice(0, MOST) : ['en-US'];
}
/** Each language more makes it likelier that a word is taken for one of another. */
export const MOST = 3;

/** So much of a file crosses at a time. One message cannot carry a whole life. */
export const PART = 1 << 19;
/** The place is asked eight times to take a half file away, half a second apart. Longer than this nobody waits for its answer. */
const LET_GO = 8000;

type Json = Record<string, unknown>;
const prfJson = (q: Question) => ({ prf: { eval: { first: b64url(q.prf.first), second: b64url(q.prf.second) } } });
/** The answer of Android's Credential Manager is the standard's own JSON. */
export function replyFrom(json: string): Reply {
  const c = JSON.parse(json) as { rawId?: string; id: string; response?: { userHandle?: string; authenticatorData?: string }; clientExtensionResults?: { prf?: { results?: { first?: string; second?: string } } } };
  const got = c.clientExtensionResults?.prf?.results, user = c.response?.userHandle, data = c.response?.authenticatorData ? unb64(c.response.authenticatorData) : undefined;
  return { id: unb64(c.rawId ?? c.id), ...(data && data.length > 32 ? { flags: data[32] } : {}), ...(user ? { user: unb64(user) } : {}), ...(got?.first && got.second ? { prf: { first: unb64(got.first), second: unb64(got.second) } } : {}) };
}

export function androidPhone(host: string, bridge: Bridge = (globalThis as unknown as { Capacitor: Bridge }).Capacitor, also: readonly string[] = []): Phone {
  const call = <T = void>(plugin: string, method: string, o: object = {}) => bridge.nativePromise(plugin, method, o) as Promise<T>;

  const sheet: Sheet = {
    async create(q) {
      const json = JSON.stringify({
        rp: { id: q.host, name: RULES.name }, user: { id: b64url(q.user), name: RULES.name, displayName: RULES.name }, challenge: b64url(q.challenge), timeout: RULES.timeout,
        pubKeyCredParams: RULES.algorithms.map((alg) => ({ type: 'public-key', alg })), authenticatorSelection: RULES.selection, attestation: 'none', excludeCredentials: [], extensions: prfJson(q),
      });
      return replyFrom((await call<{ json: string }>('Passkeys', 'create', { json })).json);
    },
    async get(q) {
      const json = JSON.stringify({ rpId: q.host, challenge: b64url(q.challenge), timeout: RULES.timeout, userVerification: 'required', allowCredentials: q.only ? [{ type: 'public-key', id: b64url(q.only) }] : [], extensions: prfJson(q) });
      const got = await call<{ json?: string }>('Passkeys', 'get', { json });
      return got.json ? replyFrom(got.json) : null;
    },
  };

  /** The shell says "cancelled" when the person closed the prompt, and the name of a fault for everything else. */
  const closed = (e: unknown): never => { throw (e as { code?: string; message?: string })?.code === 'cancelled' || (e as Error)?.message === 'cancelled' ? new Error('cancelled') : e; };
  const keys: Keys = {
    async load(which) { const { seed } = await call<{ seed?: string }>('Keys', 'load', { which }).catch(closed); return seed ? unb64(seed) : null; },
    save: (which, seed) => call('Keys', 'save', { which, seed: b64url(seed) }).catch(closed),
    async prove(why = 'ways') { const { lock } = await call<{ lock?: string }>('Keys', 'prove', { why }).catch(() => ({ lock: 'no' })); return lock === 'yes' || lock === 'none' ? lock : 'no'; },
    canSeal: async () => (await call<{ leave: Leave }>('Keys', 'canSeal')).leave,
  };

  const google: Drawer = {
    ask: (quiet) => call('Google', 'ask', quiet ? { quiet } : {}),
    list: async () => (await call<{ ids: string[] }>('Google', 'list')).ids,
    read: async (id) => (await call<{ text: string }>('Google', 'read', { id })).text,
    write: async (text) => (await call<{ id: string }>('Google', 'write', { text })).id,
    remove: async (id) => { await call('Google', 'remove', { id }); },
  };

  const speech: Speech = {
    listen(on, ended, hints = []) {
      let over = false;
      const end = (why?: Trouble) => { if (!over) { over = true; ended(why); } };
      bridge.nativeCallback('Speech', 'listen', { languages: languages(navigator.languages), hints }, (data, error) => {
        if (over) return;
        const m = data as { words?: string; final?: boolean; ended?: Trouble | '' } | null;
        if (error || !m) end('none');
        else if (m.ended !== undefined) end(m.ended || undefined);
        else on({ words: m.words ?? '', final: m.final === true });
      });
      return () => { void call('Speech', 'stop').catch(() => {}); };   // the last words still come, and then `ended`
    },
    fetch: async () => (await call<{ there: boolean }>('Speech', 'fetch', { languages: languages(navigator.languages) })).there,
    languages: async () => {
      const l = await call<Partial<Languages>>('Speech', 'languages').catch(() => ({} as Partial<Languages>));
      return l.here && l.could ? { here: l.here, could: l.could, mine: l.mine?.length ? l.mine : languages(navigator.languages) } : undefined;
    },
    speaks: (all) => call('Speech', 'speaks', { languages: all.slice(0, MOST) }),
  };

  /** A shared file comes over in parts, because it may be larger than one message can carry. */
  const bytes = async (id: string): Promise<Bytes | null> => {
    const parts: Bytes[] = [];
    for (let part = 0; ; part++) {
      const p = await call<{ data?: string; more: boolean }>('Inbox', 'bytes', { id, part });
      if (p.data === undefined) return null;
      parts.push(unb64(p.data));
      if (!p.more) break;
    }
    const all = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
    let at = 0;
    for (const p of parts) { all.set(p, at); at += p.length; }
    return all;
  };

  /** The place first, and then the file, part by part, straight into it. No readable copy ever lies in the app's own folder. */
  const save: Phone['save'] = async ({ name, type, bytes }, watch) => {
    // Whoever stops does not wait for a place that no longer answers.
    const stopped = new Promise<never>((_, no) => { watch?.stop.addEventListener('abort', () => { no({ code: 'stopped' }); }); }); stopped.catch(() => {});
    const step = (method: string, o?: object) => Promise.race([call('Save', method, o), stopped]);
    try {
      if (!(await call<{ open: boolean }>('Save', 'open', { name, type })).open) return 'closed';
      watch?.on(0);
      for (let at = 0; at < bytes.length; at += PART) { await step('write', { data: b64url(bytes.subarray(at, at + PART)) }); watch?.on(Math.min(at + PART, bytes.length)); }
      await step('close');
      return 'saved';
    } catch (e) {
      // Half a file looks like a whole one, so it is taken away, and it is said when that could not be done.
      const late = new Promise<{ gone: boolean }>((yes) => { setTimeout(yes, LET_GO, { gone: false }); }), { gone } = await Promise.race([call<{ gone: boolean }>('Save', 'drop').catch(() => ({ gone: false })), late]);
      const code = (e as { code?: string }).code;
      return gone ? (code === 'full' || code === 'stopped' ? code : 'failed') : 'half';
    }
  };

  return {
    kind: 'android', save, keys, google, speech, passkeys: passkeysOver(sheet, host, also),
    async start() { const s = await call<{ opened: Opened; facts: number; database: string }>('Shell', 'start'); return { opened: s.opened, facts: s.facts, database: unb64(s.database) }; },
    on(tell) { const l = bridge.addListener('Shell', 'nudge', (n) => tell(n as Nudge)); return () => { void l.remove(); }; },
    inbox: {
      take: async () => (await call<{ facts: string[] }>('Inbox', 'take')).facts.map((f) => JSON.parse(f) as Fact),
      done: (ids) => call('Inbox', 'done', { ids }),
      bytes,
    },
    focus: { leave: () => call('Focus', 'leave'), set: (now) => call('Focus', 'set', now ? { focus: JSON.stringify(now) } : {}) },
    news: { set: (all) => call('News', 'set', { all: JSON.stringify(all) }) },
    reminders: {
      leave: () => call('Reminders', 'leave'), ask: () => call('Reminders', 'ask'),
      set: (agenda: Agenda) => call('Reminders', 'set', { agenda: JSON.stringify(agenda) }),
      async place(key): Promise<Reached> { const r = await call<{ url?: string; key: string; auth: string }>('Reminders', 'reach', { key: b64url(key) }); return { url: r.url ?? '', key: unb64(r.key), auth: unb64(r.auth) }; },
      look: (token) => call('Reminders', 'look', token ? { token } : {}),
      notes: async () => JSON.parse((await call<{ notes: string }>('Reminders', 'notes')).notes) as unknown[],
    },
    places: {
      leave: async () => (await call<{ leave: Leave }>('Places', 'leave')).leave, ask: async () => (await call<{ leave: Leave }>('Places', 'ask')).leave,
      now: async () => { const { lat, lon } = await call<{ lat?: number; lon?: number }>('Places', 'now'); return lat === undefined || lon === undefined ? null : { lat, lon }; },
    },
    sources: {
      leave: (names = []) => call<Record<SourceName, Leave>>('Sources', 'leave', { names }),
      ask: (names) => call<Record<SourceName, Leave>>('Sources', 'ask', { names }),
      read: async (names, days = 30, asked = false) => { const raw = JSON.parse((await call<{ raw: string }>('Sources', 'read', { names, days, asked })).raw) as Raw; return { facts: facts(raw), refused: (raw.refused ?? []) as SourceName[] }; },
      past: (since) => call('Sources', 'past', { since }),
      follow: (names) => call('Sources', 'follow', { names }),
    },
    tile: async () => (await call<{ tile: 'yes' | 'ask' | 'cannot' }>('Shell', 'tile')).tile,
    number: async () => (await call<{ number: number }>('Shell', 'number')).number,
    copy: (secret) => call('Shell', 'copy', { secret }),
    share: async (words, url) => { await call('Shell', 'share', { words, url }); return true; },
    offerTile: async () => (await call<{ tile: 'added' | 'no' | 'cannot' }>('Shell', 'offerTile')).tile,
    settings: (of) => call('Shell', 'settings', { of } satisfies Json),
    forget: () => call('Shell', 'forget'),
  };
}
