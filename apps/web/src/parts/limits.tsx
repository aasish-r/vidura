// How long a day of work may become, in two fields. On the page of the hours of work, and on that of a look ahead where a limit keeps longer days from being offered.
import { useSignal } from '@preact/signals';
import type { Out } from '@vidura/engine';
import { useRef } from 'preact/hooks';
import { run } from '../engine.ts';
import { Button, Undo, useRefused } from './words.tsx';

type Form = NonNullable<Out<'task'>['limits']>;
/** `undo`: the way back stands here. On the page of a look the picture answers by itself, and there it is said as well. */
export function Limits({ f }: { f: Form }) {
  const open = useSignal(false), did = useSignal<string | undefined>(undefined), refused = useRefused(), day = useRef<HTMLInputElement>(null), extra = useRef<HTMLInputElement>(null), hours = (x: HTMLInputElement | null) => Math.round(Number(x?.value.trim().replace(',', '.') || NaN) * 60);
  const put = async (e: Event) => { e.preventDefault(); const d = refused.told(await run({ do: 'limits', day: hours(day.current), extra: hours(extra.current) })); if (d.ok) { open.value = false; did.value = d.change; } else day.current?.focus(); };
  return (
    <div class="limits">
      <div class="limits-ways"><Button look="text" small aria-expanded={open.value} onClick={() => { open.value = !open.value; }}>{f.button}</Button>{did.value && <Undo key={did.value} change={did.value} look="text" />}</div>
      {open.value && <form onSubmit={(e) => void put(e)}>{([[f.day, day], [f.extra, extra]] as const).map(([x, ref]) => <label class="field" key={x.label}><span>{x.label}</span><input ref={ref} type="text" inputMode="decimal" autocomplete="off" required defaultValue={x.value} /></label>)}<Button small type="submit" onClick={() => { /* the form sends it */ }}>{f.set}</Button></form>}
      {refused.line}
    </div>
  );
}
