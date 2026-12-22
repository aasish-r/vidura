// What the page imports: an Engine whose work happens in a worker.
import type { Engine } from './api.ts';
import { type Ask, connect, nothingYet, type Port, type Shell, type Start } from './wire.ts';

export type { Start } from './wire.ts';
/**
 * Start the engine in its worker (`src/worker.ts`). `make` creates the Worker, because only the page knows its address and its policy for scripts.
 * `shell`: the phone's own place for keys, which only the page can reach. A browser has none, and its worker keeps them out of the page's sight.
 * Nothing else is needed from the page. Two things are done for it here:
 * - The worker ends when the page is left, and a new one starts if the page comes back with the Back button. Safari keeps the files of a page that was
 *   left by a link in its hold, and the next page could not open them, however long it tried (docs/research/r1.md).
 * - The tab a person looks at is the one that holds the records, so the worker is told when the page comes to the front.
 */
export function openEngine(make: () => Worker, given: Start, shell?: Shell): Engine {
  // The bundler's address counts from the page, and the worker lives elsewhere.
  const start: Start = given.papers ? { ...given, papers: new URL(given.papers, location.href).href } : given;
  const begin = () => { const w = make(); w.addEventListener('error', () => { if (w === worker) engine.broken(nothingYet(start, { trouble: 'broken' })); }); w.postMessage({ k: 'open', with: start } satisfies Ask); return w; };
  let worker: Worker | undefined; worker = begin(); const engine = connect(worker as unknown as Port, shell);
  addEventListener('pagehide', () => { worker?.terminate(); worker = undefined; engine.move(undefined); });
  addEventListener('pageshow', () => { if (!worker) { worker = begin(); engine.move(worker as unknown as Port); } });
  // A phone puts a page to sleep soon after it is covered. What was just said is sent before that, and not when it wakes.
  const front = () => { worker?.postMessage({ k: document.visibilityState === 'visible' ? 'front' : 'away' } satisfies Ask); };
  document.addEventListener('visibilitychange', front); addEventListener('focus', front);
  return engine;
}
