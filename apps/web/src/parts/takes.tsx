// "How long will it take?" beside an answer (docs/decisions/234): a few taps, a free entry, or Skip. It holds up nothing, and what was answered stands here with its Undo.
import { useSignal } from '@preact/signals';
import type { Done, Turn } from '@vidura/engine';
import { run } from '../engine.ts';
import { announce } from './announce.tsx';
import { Button, Field, Undo, useRefused } from './words.tsx';

type Ask = NonNullable<Turn['takes']>;
/** `waits`: something is offered on this page. One question at a time, so this one is not drawn beside it. */
export function Takes({ q, waits }: { q?: Ask; waits: boolean }) {
  const did = useSignal<{ d: Done; name: string } | undefined>(undefined), refused = useRefused();
  const send = async (ask: Ask, minutes: number) => { const d = refused.told(await run({ do: 'takes', id: ask.id, minutes, ...(ask.plan ? { plan: ask.plan } : {}) })); if (d.ok) { did.value = { d, name: ask.name }; if (d.line) announce(d.line); } };
  const own = (e: SubmitEvent, ask: Ask) => { e.preventDefault(); const form = e.currentTarget as HTMLFormElement, n = Math.round(Number(new FormData(form).get('minutes'))); if (n > 0) { form.reset(); void send(ask, n); } };
  if (!did.value && (!q || waits)) return null;
  return (
    <section class="card takes" aria-label={q?.text ?? did.value?.name}>
      {did.value && <div class="takes-did"><p><strong dir="auto">{did.value.name}</strong> {did.value.d.line}</p>{did.value.d.change && <Undo key={did.value.d.change} change={did.value.d.change} look="text" onDone={() => { did.value = undefined; }} />}</div>}
      {q && !waits && (
        <>
          <p><strong dir="auto">{q.name}</strong> <span class="second">{q.text}</span></p>
          <div class="takes-ways">{q.options.map((o) => <Button key={o.minutes} small look={o.minutes ? 'plain' : 'text'} onClick={() => void send(q, o.minutes)}>{o.label}</Button>)}</div>
          <form onSubmit={(e) => own(e, q)}><Field label={q.other} name="minutes" type="number" min={1} max={6000} inputMode="numeric" enterKeyHint="done" required /><Button type="submit" small>{q.set}</Button></form>
        </>
      )}
      {refused.line}
    </section>
  );
}
