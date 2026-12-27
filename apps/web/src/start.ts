// Which engine this window talks to. It always lives in a worker, so a long answer never holds up the page.
import type { Engine } from '@vidura/engine';
import type { Phone } from '@vidura/phone';
import { openEngine } from '@vidura/engine/client';
import papers from '@vidura/money/pdf-thread?worker&url';
import { thread } from './early.ts';
import { forgetting } from './engine.ts';
import { demoAt } from './keep.ts';
import { joins } from './lock.ts';
import { OWN } from './own.ts';
import { MADE, mistake } from './mistakes.ts';
import { byPhone, client } from './mail-on.ts';
import { follow, phone } from './phone.ts';

/** What a lab measured is written down by nobody yet (docs/decisions/162). A page on this very computer may ask for it with `?labs`, and that is for the tests: no address that somebody else opens can. */
const LABS = location.hostname === 'localhost' && new URLSearchParams(location.search).has('labs');
/** This person's records. `?demo` opens Meera's life instead, kept in memory and gone when the window closes; `?demo=2026-12-18T07:10` opens it at that moment, and `?demo=new` is somebody's first minute. */
export async function start(): Promise<Engine> {
  const at = demoAt;
  const way = joins(), { locale, timeZone } = Intl.DateTimeFormat().resolvedOptions();
  const open = (key?: Uint8Array, shell?: Phone['keys']) => openEngine(thread, { locale: navigator.language || locale, zone: timeZone, papers, ...(client || byPhone ? { mail: true as const } : {}), made: MADE, own: OWN, ...(LABS ? { labs: true as const } : {}), ...(at === null ? { sqlite: true as const } : {}), ...(key ? { key } : {}), ...(way ? { joins: way } : {}) }, shell, at === null ? forgetting : undefined, mistake);
  // In a browser the thread needs nothing from the page, so it is told to open at once and does its part while the page is drawn. In the phone's shell it waits for the key.
  const early = 'Capacitor' in globalThis ? undefined : open(), device = await phone, here = await device.start();
  follow(here.opened);                                                                               // what the app was opened for
  return early ?? open(at === null ? here.database : undefined, way?.keeps ? device.keys : undefined);
}
