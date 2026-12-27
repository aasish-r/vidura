// The time that the extension of the browser counted (issue 189), as one more thing that this device can read. Fetched only where the browser has such an extension.
import { appOfSite } from './site-apps.ts';
import type { Fact, Leave, Nudge, Phone, SourceName } from './index.ts';

/** Chrome makes it from the public half of a key in the extension's manifest, so it is the same everywhere (apps/extension/id.ts). */
export const EXTENSION = 'pilbpeefegmpiddmchlghhmfnlfgkpmd';
type Told = { words: Record<string, string>; work: [number, number][] };
type Says = { v: 1; is: 'ask' | 'on'; computer?: string; all?: [string, number, number][]; since?: number; sites?: string[]; pulls?: { id: string; at: number; focus: string; app: string; why?: string; own?: string; way?: 'back' | 'open' }[] };
interface Runtime { sendMessage(id: string, q: object, back: (a: unknown) => void): void; lastError?: unknown }
const runtime = (): Runtime | undefined => (globalThis as { chrome?: { runtime?: Runtime } }).chrome?.runtime;
/** Undefined: there is none, or it did not answer in time. */
const send = (q: object) => new Promise<Says | undefined>((yes) => {
  setTimeout(yes, 4000, undefined); const r = runtime(); if (!r) { yes(undefined); return; }
  try { r.sendMessage(EXTENSION, { v: 1, ...q }, (a) => { void r.lastError; yes(a && typeof a === 'object' && (a as Says).v === 1 ? a as Says : undefined); }); } catch { yes(undefined); }
});

const midnight = (t: number, more = 0): number => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + more).getTime(); };
const two = (n: number) => String(n).padStart(2, '0'), nameOf = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };
/** Whole days only, cut at this computer's midnight. A day of which only a part was counted would look like a day with little in it, so it is left out, and the page says of it that nothing is known. */
export function daysOf(all: [string, number, number][], since: number, now: number): { day: string; end: number; sites: { site: string; at: [number, number][] }[] }[] {
  const out = []; for (let from = midnight(since) === since ? since : midnight(since, 1), to = midnight(from, 1); to <= now; from = to, to = midnight(from, 1)) {
    const by = new Map<string, [number, number][]>(); for (const [site, a, b] of all) { const x = Math.max(a, from), y = Math.min(b, to); if (y > x) by.set(site, [...by.get(site) ?? [], [x, y]]); }
    if (by.size) out.push({ day: nameOf(from), end: to, sites: [...by].map(([site, at]) => ({ site, at })) });
  }
  return out;
}

/** `there`: this browser has the extension. */
/** The sites of a day as the records know them. x.com and twitter.com are one app. */
export function appsOf(sites: { site: string; at: [number, number][] }[]) {
  const by = new Map<string, { id: string; name: string; kind?: string; minutes: number; at: [number, number][] }>();
  for (const { site, at } of sites) { const a = appOfSite(site), all = [...by.get(a.id)?.at ?? [], ...at]; by.set(a.id, { ...a, minutes: all.reduce((n, [x, y]) => n + y - x, 0) / 60_000, at: all }); }
  return [...by.values()];
}

export interface Computer { phone: Phone; there(): Promise<boolean>; /** The words for its small window, asked of the engine. */ tell(words: (ids: string[]) => Promise<Told>): Promise<void> }
/** `whose`: a name for the records that are open here, made by chance and kept in this browser. Undefined where nothing can be kept, and then nothing is connected. */
export function withComputer(phone: Phone, whose: () => Promise<string | undefined>, clock: () => number = Date.now): Computer {
  let name: ReturnType<typeof whose> | undefined;
  const ask = async (q: object): Promise<Says | undefined> => { name ??= whose(); const who = await name; return who ? send({ who, ...q }) : undefined; };
  let hears: ((n: Nudge) => void)[] = [], followed = false, days: { id: string; end: number }[] = [], pulled = new Map<string, string>();
  const nudge = () => { for (const h of hears) h({ is: 'facts' }); }, state = async (): Promise<Leave> => { const s = await ask({ ask: 'there' }); return s ? s.is === 'on' ? 'yes' : 'ask' : 'cannot'; };
  const leave = async () => ({ ...await phone.sources.leave(), screen: await state() });
  // A window that stays open over midnight fetches the day when somebody comes back to it.
  document.addEventListener('visibilitychange', () => { if (!document.hidden) nudge(); });
  return {
    there: async () => await state() !== 'cannot',
    phone: {
      ...phone,
      on(hear) { const end = phone.on(hear); hears.push(hear); return () => { hears = hears.filter((h) => h !== hear); end(); }; },
      inbox: {
        ...phone.inbox,
        async take(): Promise<Fact[]> {
          const now = clock(), s = await ask({ ask: 'days', until: midnight(now) }); if (s?.is !== 'on' || !s.computer || !Array.isArray(s.all)) return phone.inbox.take();
          // What pulled somebody during a focus (#191). An older extension knows no such question and answers nothing.
          const pulls = (await ask({ ask: 'pulls' }))?.pulls ?? []; pulled = new Map(pulls.map((p) => [`pulled:${p.id}@${p.at}`, p.id]));
          const got = daysOf(s.all, s.since ?? now, midnight(now)); days = got.map((d) => ({ id: `sites:${s.computer}:${d.day}@${d.end}`, end: d.end }));
          // biome-ignore lint/suspicious/noThenProperty: the shape of a fact, which nobody waits for
          return [...await phone.inbox.take(), ...pulls.map((p): Fact => ({ id: `pulled:${p.id}@${p.at}`, at: p.at, source: 'focus', kind: 'pulled', body: { focus: p.focus, app: p.app, ...(p.why ? { why: p.why } : {}), ...(p.own ? { own: p.own } : {}), ...(p.way ? { then: p.way } : {}) } })), ...got.map(({ day, sites }, i): Fact => ({ id: days[i].id, at: now, source: 'screen', kind: 'sites', body: { computer: s.computer!, day, apps: appsOf(sites) } }))];
        },
        // Only now may the extension forget: the days are in the records. One that could not be filed holds back itself and those after it.
        async done(ids) { let until = 0; for (const d of days) { if (!ids.includes(d.id)) break; until = d.end; } if (until) await ask({ ask: 'forget', until }); const got = ids.flatMap((i) => pulled.get(i) ?? []); if (got.length) await ask({ ask: 'took', ids: got }); const mine = new Set([...days.map((d) => d.id), ...pulled.keys()]), rest = ids.filter((i) => !mine.has(i)); if (rest.length) await phone.inbox.done(rest); },
      },
      sources: {
        ...phone.sources, leave,
        async ask(names: SourceName[]) { if (names.includes('screen') && await ask({ ask: 'begin' })) nudge(); return leave(); },
        async read(names, n) { const r = await phone.sources.read(names.filter((x) => x !== 'screen'), n); return names.includes('screen') && await state() === 'yes' ? { ...r, none: ['screen'] } : r; },
        // Turned off here: the counting ends and what waits is gone. That it was off already when the page opened says less: this browser may not know yet what another device switched on.
        async follow(names) { const on = names.includes('screen'); if (followed && !on) await ask({ ask: 'stop' }); followed = on; await phone.sources.follow(names); },
      },
      // Connected once, it asks during a focus too. Our page stands before the site, so there is nothing more to be allowed.
      focus: { leave: async () => ({ see: await state(), over: 'yes' }), set: async (now) => { await ask({ ask: 'focus', focus: now }); } },
      async forget() { await ask({ ask: 'stop' }); await phone.forget(); },
    },
    async tell(words) { const s = await ask({ ask: 'days', until: 0 }); if (s?.is !== 'on') return; const ids = new Map((s.sites ?? []).map((x) => [x, appOfSite(x).id])), { words: w, work } = await words([...new Set(ids.values())]); await ask({ ask: 'tell', words: Object.fromEntries([...ids].filter(([, id]) => w[id]).map(([x, id]) => [x, w[id]])), work }); },
  };
}
