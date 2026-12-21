// Which engine this window talks to.
import type { Engine } from '@vidura/engine';
import { useDemoDrawer } from './keep.ts';

/** `?demo` opens Meera's life, kept in memory and gone when the window closes. `?demo=2026-12-18T07:10` opens it at that moment. */
export async function start(): Promise<Engine> {
  const demo = new URLSearchParams(location.search).get('demo');
  if (demo !== null) useDemoDrawer();
  const { standIn } = await import('./stand-in/meera.ts');
  return standIn(demo || undefined);
}
