// Which engine this window talks to. It always lives in a worker, so a long answer never holds up the page.
import type { Engine } from '@vidura/engine';
import type { Phone } from '@vidura/phone';
import { openEngine } from '@vidura/engine/client';
import papers from '@vidura/money/pdf-thread?worker&url';
import { thread } from './early.ts';
import { forgetting } from './engine.ts';
import { byPhone, mailClient } from './google-on.ts';
import { groupsOn } from './groups-on.ts';
import { demoAt } from './keep.ts';
import { FILES_GO } from './files-go.ts';
import { NAMES_ON } from './names-on.ts';
import { SOME_DAYS } from './some-days.ts';
import { joins } from './lock.ts';
import { OWN } from './own.ts';
import { MADE, mistake } from './mistakes.ts';
import { follow, phone } from './phone.ts';

/** This person's records. `?demo` opens Meera's life instead, kept in memory and gone when the window closes; `?demo=2026-12-18T07:10` opens it at that moment, and `?demo=new` is somebody's first minute. */
export async function start(): Promise<Engine> {
  const at = demoAt;
  // A link to a group that somebody put away before they went to Google, and never came back to, does not lie here for longer than it is wanted.
  if (groupsOn) setTimeout(() => { void import('./groups.ts').then((m) => m.waited()).catch(() => {}); }, 15_000);
  const way = joins(), { locale, timeZone } = Intl.DateTimeFormat().resolvedOptions();
  const open = (key?: Uint8Array, shell?: Phone['keys']) => openEngine(thread, { locale: navigator.language || locale, zone: timeZone, papers, ...(mailClient || byPhone ? { mail: true as const } : {}), made: MADE, own: OWN, ...(groupsOn ? { shelves: true as const } : {}), labs: true, ...(SOME_DAYS ? { someDays: true as const } : {}), ...(NAMES_ON ? { names: true as const } : {}), ...(at === null ? { sqlite: true as const } : {}), ...(key ? { key } : {}), ...(way ? { joins: way } : {}), ...(FILES_GO ? { files: true as const } : {}) }, shell, at === null ? forgetting : undefined, mistake);
  // In a browser the thread needs nothing from the page, so it is told to open at once and does its part while the page is drawn. In the phone's shell it waits for the key.
  const early = 'Capacitor' in globalThis ? undefined : open(), device = await phone, here = await device.start();
  follow(here.opened);                                                                               // what the app was opened for
  return early ?? open(at === null ? here.database : undefined, way?.keeps ? device.keys : undefined);
}
