// The one way from a screen to the engine. Screens watch views, run commands and say sentences.
import { signal } from '@preact/signals';
import type { Command, Done, Engine, In, Out, Status, ViewName } from '@vidura/engine';
import { useEffect, useState } from 'preact/hooks';
import { demoAt, forgetDrawer } from './keep.ts';
import { phone } from './phone.ts';

export const status = signal<Status | undefined>(undefined);
/** The engine could not start. Its records are untouched; the page says so and offers to try again. */
export const failed = signal(false);

let started: (e: Engine) => void;
/** Screens may ask before the engine is there. Their questions wait here, and the page is drawn meanwhile. */
export const engine = new Promise<Engine>((resolve) => { started = resolve; });

export async function connect(start: (onStop: () => void) => Promise<Engine>) {
  try {
    const e = await start(() => { failed.value = true; });
    e.status((s) => { status.value = s; });
    started(e);
  } catch {
    failed.value = true;
  }
}

/** The last answer to each question, so that going back draws at once. Memory only: nothing is written down. */
const last = new Map<string, unknown>();
function remember(key: string, out: unknown) {
  last.delete(key);
  last.set(key, out);
  if (last.size > 40) last.delete(last.keys().next().value!);
}

/** What a view says now, and again whenever it changes. `undefined` until the first answer. */
export function useView<K extends ViewName>(view: K, input: In<K>): Out<K> | undefined {
  const key = view + JSON.stringify(input);
  const [drawn, draw] = useState<{ key: string; out: Out<K> }>();
  useEffect(() => {
    let over = false, stop = () => {};
    void engine.then((e) => {
      if (!over) stop = e.watch(view, input, (out) => { remember(key, out); draw({ key, out }); });
    });
    return () => { over = true; stop(); };
  }, [key]);
  return drawn?.key === key ? drawn.out : (last.get(key) as Out<K> | undefined);
}

/** The records are gone; what the page itself still holds goes too, and nothing survives a reload. */
async function startAfresh() {
  await forgetDrawer();
  sessionStorage.clear();
  if (demoAt === null) await (await phone).forget();               // in the phone's shell the app ends here
  history.replaceState(null, '', location.pathname + location.search);
  location.reload();
}

/** For Ctrl+Z: the newest change this window made. */
export const lastChange = signal<string | undefined>(undefined);
export async function run(c: Command): Promise<Done> {
  const d = await (await engine).run(c);
  if (d.ok && c.do === 'forgetEverything') await startAfresh();
  if (d.ok) lastChange.value = c.do === 'undo' ? undefined : d.change;
  return d;
}
