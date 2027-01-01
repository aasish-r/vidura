// The screens of Track, for the list in screens.ts.
import { createEngine, type Host } from '@vidura/engine/host';
import { expect, type Page } from '@playwright/test';
import type { Shot } from './screens.ts';

type Records = Parameters<Host['store']['commit']>[1];
/** What a view says for a life that the demo does not have. The engine's own answer, made here, stands in for the one of the page's worker. */
export const shows = (view: 'track' | 'time' | 'timeWeek' | 'goal', input: { page: 'body' | 'money' } | { id: string } | Record<string, never>, records: Records, at = '2026-12-17T11:12:00Z', on: 'web' | 'phone' = view === 'time' || view === 'timeWeek' ? 'phone' : 'web', facts: Parameters<Host['take']>[0] = []) => async (page: Page) => {
  const e = createEngine({ clock: () => Date.parse(at), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: on }) });
  e.change(() => e.store.commit(e.ctx().w.me, records));
  if (facts.length) await e.take(facts, async () => null);
  await stands(page, view, await e.once(view, input as never));
};
export const stands = (page: Page, view: string, out: unknown) => page.addInitScript(({ view, out }) => {
  globalThis.Worker = class extends Worker {
    #asked = new Set<number>();   // its own, also where two views are stood in for
    override postMessage(m: { k: string; n: number; view?: string }) { if (m.k === 'watch' && m.view === view) this.#asked.add(m.n); super.postMessage(m); }
    override addEventListener(kind: string, f: EventListenerOrEventListenerObject) {
      super.addEventListener(kind, kind !== 'message' ? f : (e) => { const m = (e as MessageEvent).data; (f as (e: unknown) => void)(m.k === 'draw' && this.#asked.has(m.n) ? { data: { ...m, out } } : e); });
    }
  } as typeof Worker;
}, { view, out });

const line = (id: string, name: string, unit: string, more: object = {}) => ({ id, role: 'line', name, by: 'me', via: 'said', page: 'body', line: { unit, shape: 'sum', kind: 'body' }, ...more });
const ache = (day: string, more: object = {}) => ({ id: `ache@${day}`, act: 'do', by: 'me', via: 'said', state: 'done', when: { day, ...more }, effects: [{ thing: 'migraine', kind: 'reads', n: 1, unit: 'count' }] });
/** Someone who tracks only what ails them. */
export const ISSUES = [
  line('migraine', 'Migraine', 'count'), ...['2026-10-02', '2026-10-20', '2026-11-05', '2026-11-24', '2026-12-04', '2026-12-07'].map((d) => ache(d)), ache('2026-12-14', { start: '2026-12-14T15:00', minutes: 300 }),
  line('bp', 'Blood pressure tablet', 'dose'), { id: 'bpday', role: 'rhythm', name: 'Tablet', by: 'me', via: 'said', serves: 'bp', give: 'skip', rule: { freq: 'day', from: '2026-12-17', at: '08:00' }, does: [{ thing: 'bp', kind: 'reads', n: 1, unit: 'dose' }] },
  line('tablet', 'Sumatriptan', 'dose'), { id: 'check', role: 'task', name: 'Blood pressure check', by: 'me', via: 'said', page: 'body', state: 'open' },
  { id: 'report', role: 'file', name: 'Scan report', by: 'me', via: 'said', page: 'body', file: { type: 'application/pdf', size: 10 } },
] as unknown as Records;

const down = async (p: Page) => { await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); };
export const TRACK: Shot[] = [
  { name: 'Lines', at: '#/track' },
  { name: 'Money', at: '#/track/money' },
  { name: 'Time', at: '#/track/time' },
  { name: 'TimeWeek', at: '#/track/time/week' },
  { name: 'Body', at: '#/track/body' },
  { name: 'BodyIssues', own: true, at: '#/track/body', before: shows('track', { page: 'body' }, ISSUES) },
  { name: 'Goal', at: '#/goal/goa' },
  { name: 'GoalEnd', at: '#/goal/goa', act: down },
  { name: 'HomeGoal', at: '#/goal/home' },
  { name: 'LineMoney', at: '#/line/fund' },
  { name: 'LineMoneyEnd', at: '#/line/fund', act: down },
  { name: 'LineFocus', at: '#/line/deep' },
  { name: 'LineFocusEnd', at: '#/line/deep', act: down },
  { name: 'LineSteps', at: '#/line/steps' },
  { name: 'LineLoan', at: '#/line/loan' },
  { name: 'LineCycle', at: '#/line/cycle' },
  { name: 'Entries', at: '#/entries' },
  { name: 'EntriesEnd', at: '#/entries', act: down },
  { name: 'HaveOwe', at: '#/haveOwe' },
  { name: 'Health', at: '#/health' },
  { name: 'Medicines', at: '#/medicines' },
  { name: 'SayFile', act: async (p) => { await p.getByRole('textbox', { name: 'Tell Vidura, or ask' }).click(); await expect(p.getByRole('button', { name: 'Hand over a statement, a lab report or a picture' })).toBeVisible(); } },
  { name: 'NewTrack', own: true, at: '#/track' },
  { name: 'NewEntries', own: true, at: '#/entries' },
  { name: 'NewHaveOwe', own: true, at: '#/haveOwe' },
  { name: 'NewHealth', own: true, at: '#/health' },
  { name: 'NewMedicines', own: true, at: '#/medicines' },
  { name: 'NoLine', at: '#/line/nothing' },
];
export const TRACK_LAPTOP: Shot[] = [
  { name: 'Web', at: '#/track' },
  { name: 'WebMoney', at: '#/track/money' },
  { name: 'WebTime', at: '#/track/time' },
  { name: 'WebBody', at: '#/track/body' },
  { name: 'WebGoal', at: '#/goal/goa' },
  { name: 'WebLineFocus', at: '#/line/deep' },
  { name: 'WebEntries', at: '#/entries' },
  { name: 'WebHaveOwe', at: '#/haveOwe' },
  { name: 'WebNewTrack', own: true, at: '#/track' },
];
