// Which engine this window talks to. It always lives in a worker, so a long answer never holds up the page.
import type { Engine } from '@vidura/engine';
import { useDemoDrawer } from './keep.ts';
import demo from './stand-in/worker.ts?worker&url';
import { ownScript } from './trusted.ts';

/** `?demo` opens Meera's life, kept in memory and gone when the window closes. `?demo=2026-12-18T07:10` opens it at that moment.
 *  Until the engine has its database, a window without `?demo` opens the same life. */
export async function start(onStop: () => void): Promise<Engine> {
  const at = new URLSearchParams(location.search).get('demo');
  if (at !== null) useDemoDrawer();
  const { openEngine } = await import('@vidura/engine/client');
  const worker = new Worker(ownScript(`${demo}?at=${encodeURIComponent(at ?? '')}`), { type: 'module', name: 'engine' });
  worker.addEventListener('error', onStop);
  return openEngine(worker);
}
