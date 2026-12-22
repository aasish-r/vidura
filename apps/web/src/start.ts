// Which engine this window talks to. It always lives in a worker, so a long answer never holds up the page.
import type { Engine } from '@vidura/engine';
import records from '@vidura/engine/worker?worker&url';
import { demoAt } from './keep.ts';
import { follow, phone } from './phone.ts';
import example from './demo/worker.ts?worker&url';
import { ownScript } from './trusted.ts';

/** This person's records. `?demo` opens Meera's life instead, kept in memory and gone when the window closes; `?demo=2026-12-18T07:10` opens it at that moment. */
export async function start(onStop: () => void): Promise<Engine> {
  const at = demoAt;
  // The engine's script and, on the phone, the key of the records and what the app was opened for: asked for side by side.
  const [{ openEngine }, here] = await Promise.all([import('@vidura/engine/client'), phone.then((p) => p.start())]);
  follow(here.opened);
  const address = at === null ? records : `${example}?at=${encodeURIComponent(at)}`;
  const make = () => {
    const worker = new Worker(ownScript(address), { type: 'module', name: 'engine' });
    worker.addEventListener('error', onStop);
    return worker;
  };
  const { locale, timeZone } = Intl.DateTimeFormat().resolvedOptions();
  return openEngine(make, { locale: navigator.language || locale, zone: timeZone, ...(at === null && here.database ? { key: here.database } : {}) });
}
