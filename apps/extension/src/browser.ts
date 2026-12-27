// Everything that a browser does its own way. Firefox gets a second file like this one, and nothing else changes.
import type { Look } from './count.ts';
import { siteOf } from './site.ts';

interface Heard<A extends unknown[]> { addListener(f: (...a: A) => unknown): void }
interface Tab { id?: number; windowId?: number; url?: string; audible?: boolean; incognito: boolean }
/** Only what is used here. */
interface Chrome {
  tabs: { query(q: object): Promise<Tab[]>; create(o: { url: string }): Promise<unknown>; update(id: number, o: object): Promise<unknown>; onActivated: Heard<[]>; onUpdated: Heard<[number, { url?: string; audible?: boolean }]>; onRemoved: Heard<[]> };
  windows: { update(id: number, o: object): Promise<unknown>; getLastFocused(): Promise<{ id?: number; focused: boolean; incognito: boolean }>; onFocusChanged: Heard<[]> };
  idle: { setDetectionInterval(s: number): void; queryState(s: number): Promise<'active' | 'idle' | 'locked'>; onStateChanged: Heard<[]> };
  alarms: { create(name: string, o: object): Promise<void>; onAlarm: Heard<[]> };
  storage: { local: { get(k: string | string[] | null): Promise<Record<string, unknown>>; set(o: object): Promise<void>; remove(k: string | string[]): Promise<void> } };
  runtime: { id: string; sendMessage(q: unknown): Promise<unknown>; onMessage: Heard<[unknown, { id?: string }, (answer: unknown) => void]>; onMessageExternal: Heard<[unknown, { origin?: string; url?: string; frameId?: number; tab?: Tab }, (answer: unknown) => void]>; onInstalled: Heard<[]>; onStartup: Heard<[]> };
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
export const behind = async <T>(q: string): Promise<T | undefined> => await c.runtime.sendMessage(q) as T | undefined;
export function heard(answer: (q: unknown) => Promise<unknown>): void { c.runtime.onMessage.addListener((q, from, back) => { if (from.id !== c.runtime.id) return false; answer(q).then(back, () => { back(undefined); }); return true; }); }
/** Vidura, where it is open already, or else in a new tab. */
export async function openPage(at: string): Promise<void> {
  const tab = (await c.tabs.query({})).find((t) => !t.incognito && t.url?.startsWith(`${at}/`)); if (tab?.id === undefined) { await c.tabs.create({ url: `${at}/` }); return; }
  await c.tabs.update(tab.id, { active: true }); if (tab.windowId !== undefined) await c.windows.update(tab.windowId, { focused: true });
}
