// "It is mine": which device is meant is said by the number on its screen, because a name can be written by anybody who is in.
import { useSignal } from '@preact/signals';
import { COPY } from '../../copy.ts';
import { Button, Field, Pair } from '../../parts/words.tsx';

const ONE = COPY.keys.device;
export function Mine({ ask, busy, onYes, onNo }: { ask: string; busy: boolean; onYes: (number: string) => unknown; onNo?: () => unknown }) {
  const typed = useSignal(''), whole = typed.value.replace(/\D/g, '').length === 6;
  return (
    <form class="keys-form" onSubmit={(e) => { e.preventDefault(); if (whole) void onYes(typed.value); }}>
      <p>{ask}</p>
      <Field label={ONE.number} value={typed.value} inputmode="numeric" autocomplete="off" onInput={(e) => { typed.value = e.currentTarget.value; }} />
      <Pair><Button look="main" type="submit" small disabled={busy || !whole}>{ONE.mine}</Button>{onNo && <Button small disabled={busy} onClick={() => void onNo()}>{ONE.notMine}</Button>}</Pair>
    </form>
  );
}
