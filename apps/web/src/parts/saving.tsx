// How far a file is that takes longer than a moment, and the way to stop it.
import { useSignal } from '@preact/signals';
import { useEffect } from 'preact/hooks';
import { COPY } from '../copy.ts';
import { saving } from '../save.ts';
import { announce } from './announce.tsx';
import { Button } from './words.tsx';

/** Nothing for the first second, as with an answer. Read aloud once, and not at every step. */
export function Saving() {
  const now = saving.value, slow = useSignal(false), busy = !!now;
  useEffect(() => {
    if (!busy) return;
    const t = setTimeout(() => { slow.value = true; announce(COPY.savingNow); }, 1000);
    return () => { clearTimeout(t); slow.value = false; };
  }, [busy]);
  if (!now || !slow.value) return null;
  const mb = (n: number) => Math.ceil(n / 1e6);
  return <><p class="second">{now.size === undefined ? COPY.makingFile : COPY.savingSoFar(mb(now.done ?? 0), mb(now.size))}</p>{now.stop && <Button onClick={now.stop}>{COPY.stopSaving}</Button>}</>;
}
