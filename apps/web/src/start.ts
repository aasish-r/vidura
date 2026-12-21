// Which engine this window talks to. It always lives in a worker, so a long answer never holds up the page.
import type { Engine } from '@vidura/engine';
import records from '@vidura/engine/worker?worker&url';
import { useDemoDrawer } from './keep.ts';
import example from './stand-in/worker.ts?worker&url';
import { ownScript } from './trusted.ts';

/** This person's records. `?demo` opens Meera's life instead, kept in memory and gone when the window closes; `?demo=2026-12-18T07:10` opens it at that moment. */
export async function start(onStop: () => void): Promise<Engine> {
  const at = new URLSearchParams(location.search).get('demo');
  if (at !== null) useDemoDrawer();
  const { openEngine } = await import('@vidura/engine/client');
  const address = at === null ? records : `${example}?at=${encodeURIComponent(at)}`;
  const make = () => {
    const worker = new Worker(ownScript(address), { type: 'module', name: 'engine' });
    worker.addEventListener('error', onStop);
    return worker;
  };
  const { locale, timeZone } = Intl.DateTimeFormat().resolvedOptions();
  return openEngine(make, { locale: navigator.language || locale, zone: timeZone });
}
