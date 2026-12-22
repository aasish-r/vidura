// What the say bar and the first page share while the first minute lasts.
import { computed, signal } from '@preact/signals';
import { run, status } from '../engine.ts';
import { place } from '../router.ts';

/** Where the first minute stands, while its page is the one that is open. */
export const beginning = computed(() => (place.value.to === 'today' ? status.value?.start : undefined));
/** "By my name" was chosen: the bar asks for it. */
export const askingName = signal(false);
/** What was typed while the question stood. True: it was the answer to it, and no sentence. */
export async function greeted(said: string): Promise<boolean> {
  const { ok } = await run({ do: 'greet', said });
  if (ok) askingName.value = false;
  return ok;
}
