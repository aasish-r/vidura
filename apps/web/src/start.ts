// Which engine this window talks to. It always lives in a worker, so a long answer never holds up the page.
import type { Engine } from '@vidura/engine';
import { openEngine } from '@vidura/engine/client';
import records from '@vidura/engine/worker?worker&url';
import papers from '@vidura/money/pdf-thread?worker&url';
import example from './demo/example.ts?worker&url';
import { forgetting } from './engine.ts';
import { demoAt } from './keep.ts';
import { joins } from './lock.ts';
import { MADE, mistake } from './mistakes.ts';
import { follow, phone } from './phone.ts';
import { ownScript } from './trusted.ts';

/** This person's records. `?demo` opens Meera's life instead, kept in memory and gone when the window closes; `?demo=2026-12-18T07:10` opens it at that moment, and `?demo=new` is somebody's first minute. */
export async function start(): Promise<Engine> {
  const at = demoAt;
  const here = await (await phone).start();                       // on the phone: the key of the records, and what the app was opened for
  follow(here.opened);
  // The moment goes along as the thread's name and not in its address. What a thread fetches later shares a file with it by its plain address, and under another one that file would run a second time: two engines in one thread.
  const make = () => new Worker(ownScript(at === null ? records : example), { type: 'module', name: at === null ? 'engine' : `at ${at}` });
  const way = joins(), { locale, timeZone } = Intl.DateTimeFormat().resolvedOptions();
  return openEngine(make, { locale: navigator.language || locale, zone: timeZone, papers, made: MADE, ...(at === null && here.database ? { key: here.database } : {}), ...(way ? { joins: way } : {}) }, way?.keeps ? (await phone).keys : undefined, at === null ? forgetting : undefined, mistake);
}
