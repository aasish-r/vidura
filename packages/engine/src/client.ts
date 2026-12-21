// What the page imports: an Engine whose work happens in a worker.
import type { Engine } from './api.ts';
import { type Ask, connect, type Port, type Start } from './wire.ts';

export type { Start } from './wire.ts';
/**
 * Start the engine in its worker (`src/worker.ts`). The page makes the Worker itself, because only the page knows its address and its policy for scripts.
 * The tab a person looks at is the one that holds the records, so the page also tells the worker when it comes to the front.
 */
export function openEngine(worker: Worker, start: Start): Engine {
  const tell = (m: Ask) => { worker.postMessage(m); }, front = () => { if (document.visibilityState === 'visible') tell({ k: 'front' }); };
  tell({ k: 'open', with: start }); document.addEventListener('visibilitychange', front); addEventListener('focus', front);
  return connect(worker as unknown as Port);
}
