// Everything that a browser does its own way. Firefox gets a second file like this one, and nothing else changes.
import type { Look } from './count.ts';
import { siteOf } from './site.ts';

interface Heard<A extends unknown[]> { addListener(f: (...a: A) => unknown): void }
interface Tab { id?: number; windowId?: number; index: number; active: boolean; lastAccessed?: number; url?: string; audible?: boolean; status?: string; incognito: boolean }
interface Going { tabId: number; url: string; frameId: number; documentLifecycle?: string }
/** Only what is used here. */
interface Chrome {
  tabs: { query(q: object): Promise<Tab[]>; get(id: number): Promise<Tab>; remove(id: number): Promise<void>; goBack(id: number): Promise<void>; create(o: object): Promise<unknown>; update(id: number, o: object): Promise<unknown>; onActivated: Heard<[]>; onUpdated: Heard<[number, { url?: string; audible?: boolean }]>; onRemoved: Heard<[]> };
  webNavigation: { onBeforeNavigate: Heard<[Going]>; onCommitted: Heard<[Going]> };
  windows: { update(id: number, o: object): Promise<unknown>; getLastFocused(): Promise<{ id?: number; focused: boolean; incognito: boolean }>; onFocusChanged: Heard<[]> };
  idle: { setDetectionInterval(s: number): void; queryState(s: number): Promise<'active' | 'idle' | 'locked'>; onStateChanged: Heard<[]> };
  alarms: { create(name: string, o: object): Promise<void>; onAlarm: Heard<[]> };
  storage: { local: { get(k: string | string[] | null): Promise<Record<string, unknown>>; set(o: object): Promise<void>; remove(k: string | string[]): Promise<void> } };
  runtime: { id: string; getURL(p: string): string; sendMessage(q: unknown): Promise<unknown>; onMessage: Heard<[unknown, { id?: string; tab?: Tab }, (answer: unknown) => void]>; onMessageExternal: Heard<[unknown, { origin?: string; url?: string; frameId?: number; tab?: Tab }, (answer: unknown) => void]>; onInstalled: Heard<[]>; onStartup: Heard<[]> };
}
const c = (globalThis as unknown as { chrome: Chrome }).chrome;

export const store = {
  get: async (...names: string[]) => c.storage.local.get(names), all: async () => c.storage.local.get(null),
  put: async (o: object) => c.storage.local.set(o), drop: async (names: string[]) => { if (names.length) await c.storage.local.remove(names); },
};
/** THE ONE PLACE where it is decided what counts: the active tab of the window that has the focus, and nothing else. Another program in front: no window has it. A private window is nothing, also where somebody lets the extension into one. */
export async function look(away: number): Promise<Look> {
  // One window and not a list: a browser can say of two that they have the focus. None at all is an error there, and then nothing is in front.
  const [last, state] = await Promise.all([c.windows.getLastFocused().catch(() => undefined), c.idle.queryState(away / 1000)]), w = last?.focused ? last : undefined;
  const [tab] = w && !w.incognito ? await c.tabs.query({ active: true, windowId: w.id }) : [], site = tab && !tab.incognito ? siteOf(tab.url) : undefined;
  return { ...(site ? { site } : {}), there: state === 'active', sound: !!site && !!tab.audible, ...(state === 'locked' ? { shut: true as const } : {}) };
}
/** Whatever may have changed what is in front. A tab says what it loads all the time; only its address and its sound matter. */
export function whenever(away: number, now: (beat: boolean) => void): void {
  c.idle.setDetectionInterval(away / 1000);
  for (const e of [c.tabs.onActivated, c.tabs.onRemoved, c.windows.onFocusChanged, c.idle.onStateChanged, c.runtime.onInstalled, c.runtime.onStartup]) e.addListener(() => { now(false); });
  c.alarms.onAlarm.addListener(() => { now(true); });
  c.tabs.onUpdated.addListener((_, what) => { if (what.url !== undefined || what.audible !== undefined) now(false); });
  void c.alarms.create('look', { periodInMinutes: 0.5 });
}
/** Questions from a page, and only from the page itself: at this address, not in a frame, not in a private window. */
export function asked(at: string, answer: (q: unknown) => Promise<unknown>): void {
  c.runtime.onMessageExternal.addListener((q, from, back) => {
    if (from.origin !== at || from.frameId !== 0 || !from.tab || from.tab.incognito) return false;
    answer(q).then(back, () => { back(undefined); }); return true;
  });
}
/** Between the small window and the script behind it. A page cannot come in here. */
export const behind = async <T>(q: string | object): Promise<T | undefined> => await c.runtime.sendMessage(q) as T | undefined;
export function heard(answer: (q: unknown, tab?: number) => Promise<unknown>): void { c.runtime.onMessage.addListener((q, from, back) => { if (from.id !== c.runtime.id) return false; answer(q, from.tab?.id).then(back, () => { back(undefined); }); return true; }); }
/** Vidura, where it is open already, or else in a new tab. */
export async function openPage(at: string): Promise<void> {
  const tab = (await c.tabs.query({})).find((t) => !t.incognito && t.url?.startsWith(`${at}/`)); if (tab?.id === undefined) { await c.tabs.create({ url: `${at}/` }); return; }
  await c.tabs.update(tab.id, { active: true }); if (tab.windowId !== undefined) await c.windows.update(tab.windowId, { focused: true });
}

// ---- the page before a site (#191) ----

const page = () => c.runtime.getURL('ask.html'), isAsk = (t: Tab | undefined) => !!t?.url?.startsWith(page());
const where = (to: string, more: Record<string, string> = {}) => `${page()}#${new URLSearchParams({ to, ...more }).toString()}`;
/** The tabs in which a question stands. */
export const asking = async (): Promise<number[]> => (await c.tabs.query({})).filter(isAsk).flatMap((t) => t.id ?? []);
/** Somebody is on their way to a site in the tab in front. `wants`: is it to be asked? Then our page stands there first.
 *  A tab that shows this site already is left alone, because something unsent could be lost, and so is one that comes from our page: whoever was let through is let through. */
export function going(wants: (site: string) => Promise<boolean>): void {
  /** What each tab showed when it set out: a site can be there before we are asked, or be sent to by another address. Then it is new all the same, and nothing in it can be lost. */
  const before = new Map<number, Promise<Tab | undefined>>();
  const seen = async (d: Going) => {
    const site = siteOf(d.url); if (d.frameId !== 0 || !site || (d.documentLifecycle ?? 'active') !== 'active') return; const [was, ask] = await Promise.all([before.get(d.tabId), wants(site)]);
    if (!ask || !was?.active || was.incognito || isAsk(was) || siteOf(was.url) === site) return; if (!isAsk(await c.tabs.get(d.tabId))) await c.tabs.update(d.tabId, { url: where(d.url) });
  };
  c.webNavigation.onBeforeNavigate.addListener((d) => { if (d.frameId !== 0) return; before.set(d.tabId, c.tabs.get(d.tabId).catch(() => undefined)); seen(d).catch(() => { /* then it opens */ }); });
  c.webNavigation.onCommitted.addListener((d) => { seen(d).catch(() => { /* then it is open */ }); });
}
/** Back in this tab to the last page that is not asked about. Where there is none, the tab was opened for the site, and goes. */
export async function goBack(tab: number, wants: (site: string) => Promise<boolean>): Promise<void> {
  const url = async () => (await c.tabs.get(tab)).url ?? '';
  for (let steps = 0; steps < 4; steps++) {
    const from = await url(); try { await c.tabs.goBack(tab); } catch { break; } let now = from, loads = false;
    // A page that is slow to come is still a page: as long as the browser loads it, it is waited for, and the tab is never closed over it.
    for (let i = 0; now === from && (i < 20 || (loads && i < 600)); i++) { await new Promise((y) => { setTimeout(y, 50); }); const t = await c.tabs.get(tab); now = t.url ?? ''; loads = t.status === 'loading'; }
    if (now === from && loads) return;
    const site = siteOf(now); if (now === from || now === '' || now === 'about:blank') break; if (!now.startsWith(page()) && !(site && await wants(site))) return;
  }
  await away(tab, undefined, wants); await c.tabs.remove(tab);
}
/** A site that is open already came to the front, or its five minutes are over: the question opens beside it. One question at a time. */
export async function besides(wants: (site: string) => Promise<boolean>): Promise<void> {
  const w = await c.windows.getLastFocused().catch(() => undefined); if (!w?.focused || w.incognito) return; const all = await c.tabs.query({ windowId: w.id }), t = all.find((x) => x.active), site = siteOf(t?.url);
  if (!t?.id || !site || all.some((x) => isAsk(x) && new URLSearchParams(new URL(x.url!).hash.slice(1)).get('beside') === String(t.id)) || !await wants(site)) return;
  await c.tabs.create({ url: where(t.url!, { beside: String(t.id) }), index: t.index + 1, windowId: w.id, active: true });
}
/** Something came to the front, or a time is over. */
export function fronts(now: () => void): void { for (const e of [c.tabs.onActivated, c.windows.onFocusChanged, c.alarms.onAlarm]) e.addListener(() => { now(); }); }
export const wake = (at: number): void => { void c.alarms.create('five', { when: at }); };
export async function show(tab: number): Promise<boolean> { try { await c.tabs.update(tab, { active: true }); return true; } catch { return false; } }
/** Away from this tab, to the one they were in last that is none of those that are asked about. The tab itself stays, and nothing in it is lost. */
export async function away(tab: number | undefined, from: number | undefined, wants: (site: string) => Promise<boolean>): Promise<void> {
  const mine = tab === undefined ? undefined : await c.tabs.get(tab).catch(() => undefined), all = (await c.tabs.query(mine ? { windowId: mine.windowId } : {})).filter((t) => t.id !== tab && t.id !== from && !isAsk(t)).sort((a, b) => (b.lastAccessed ?? 0) - (a.lastAccessed ?? 0));
  for (const t of all) { const s = siteOf(t.url); if (!s || !await wants(s)) { await c.tabs.update(t.id!, { active: true }); return; } } await c.tabs.create({ active: true });
}
