// On the page of an account that mails tell of: which mails without a number are counted there, with a way to answer that anew, and "Not mine".
import type { Asks, Done, Out } from '@vidura/engine';
import { useSignal } from '@preact/signals';
import { run } from '../../engine.ts';
import { Paper } from '../../parts/paper.tsx';
import { Button, Undo, useRefused, Voice } from '../../parts/words.tsx';

export function Mailed({ of }: { of?: Out<'line'>['mailed'] }) {
  const asks = useSignal<Asks | undefined>(undefined), said = useSignal<Done | undefined>(undefined), refused = useRefused();
  const send = async (key: string, option: string) => { const d = refused.told(await run({ do: 'paper', paper: 'mail', key, option })); if (d.ok) { asks.value = d.asks; said.value = d.line ? d : undefined; } return d; };
  if (!of && !asks.value && !said.value) return null;
  return (
    <section class="gutter mailed">
      {said.value?.line && <div class="mail-said" role="status"><Voice>{said.value.line}</Voice>{said.value.change && <Undo key={said.value.change} change={said.value.change} onDone={() => { said.value = undefined; }} />}</div>}
      {asks.value ? <Paper title={asks.value.title ?? ''} asks={asks.value} onAnswer={(option, key) => send(key ?? asks.value!.key, option)} /> : of?.rows.map((r) => <div key={r.key} class="mailed-row"><p class="second">{r.text}</p><Button small look="text" onClick={() => void send(r.key, r.option)}>{r.label}</Button></div>)}
      {refused.line}
    </section>
  );
}
