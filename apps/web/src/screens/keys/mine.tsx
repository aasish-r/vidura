// "Is it yours?" A yes is said with the number on the screen of that device, because a name can be written by anybody who is in. It is never shown here.
import { useSignal } from '@preact/signals';
import { useRef } from 'preact/hooks';
import { COPY } from '../../copy.ts';
import { Button, Field, Pair } from '../../parts/words.tsx';

const ONE = COPY.keys.device;
export function Mine({ ask, busy, onYes, onNo }: { ask: string; busy: boolean; onYes: (number: string) => unknown; onNo: () => unknown }) {
  const typed = useSignal(''), hers = useSignal(false), whole = typed.value.replace(/\D/g, '').length === 6, form = useRef<HTMLFormElement>(null);
  if (!hers.value) return (
    <>
      <p>{ask}</p>
      <Pair><Button look="main" small disabled={busy} onClick={() => { hers.value = true; setTimeout(() => form.current?.querySelector('input')?.focus()); }}>{ONE.mine}</Button><Button small disabled={busy} onClick={() => void onNo()}>{ONE.notMine}</Button></Pair>
      <details class="second"><summary>{ONE.why}</summary>{ONE.whyNote}</details>
    </>
  );
  return (
    <form ref={form} class="keys-form" onSubmit={(e) => { e.preventDefault(); if (whole) void onYes(typed.value); }}>
      <p>{ONE.where}</p>
      <Field label={ONE.number} value={typed.value} inputmode="numeric" autocomplete="off" onInput={(e) => { typed.value = e.currentTarget.value; }} />
      <Pair><Button look="main" type="submit" small disabled={busy || !whole}>{ONE.mine}</Button><Button small onClick={() => { hers.value = false; }}>{COPY.keys.notNow}</Button></Pair>
    </form>
  );
}
