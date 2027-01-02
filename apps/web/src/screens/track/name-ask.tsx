// "What is Sharma Stores?": one question about everybody who is paid under one name, on the page of money and on the page of each of its payments. What came of the answer stands in its place, with its Undo, and the next name comes below it, or only when somebody asks for it.
import type { Done, Out } from '@vidura/engine';
import { useSignal } from '@preact/signals';
import { useRef } from 'preact/hooks';
import { COPY } from '../../copy.ts';
import { run } from '../../engine.ts';
import { AskedAbout } from '../../parts/asked-about.tsx';
import { Button, Undo, useRefused, Voice } from '../../parts/words.tsx';

/** `next`: on the page of money, where another name may come after this one. It is there also without a question: what came of the last answer stands in it. */
export function NameAsk({ of, next }: { of?: Out<'line'>['name']; next?: true }) {
  const did = useSignal<Done | undefined>(undefined), rests = useSignal(false), anew = useSignal(false), single = useSignal(false), refused = useRefused(), said = useRef<HTMLDivElement>(null);
  /** The next name stands where this one stood, so a second tap of an impatient finger must not answer it. */
  const busy = useSignal(false);
  const answer = async (option: string) => {
    if (busy.value) return; busy.value = true; setTimeout(() => { busy.value = false; }, 600);
    const d = refused.told(await run({ do: 'paper', paper: 'names', key: of!.asks.key, option })); if (!d.ok) return;
    did.value = d; anew.value = false; rests.value = option === 'skip'; requestAnimationFrame(() => said.current?.focus({ preventScroll: true }));
  };
  const open = !!of && !rests.value && (!of.now || anew.value); if (!of && !did.value) return null;
  return (
    <section class={next ? 'name-ask' : 'name-ask gutter'} aria-label={open ? of.asks.title : undefined}>
      {did.value?.line && <div class="name-said" tabIndex={-1} ref={said}><Voice>{did.value.line}</Voice>{did.value.change && !rests.value && <Undo key={did.value.change} change={did.value.change} label={COPY.undoSorting} onDone={() => { did.value = undefined; }} />}</div>}
      {rests.value && next && of && <Button small look="text" onClick={() => { rests.value = false; did.value = undefined; }}>{COPY.nextName}</Button>}
      {of?.now && !anew.value && !did.value && <div class="name-said"><p class="second">{of.now.text}</p><Button small look="text" onClick={() => { anew.value = true; }}>{of.now.label}</Button></div>}
      {open && <><h2 class="name-what" dir="auto">{of.asks.title}</h2>{!single.value && <><p dir="auto">{of.asks.text}</p><AskedAbout asks={of.asks} /></>}<p class="second">{single.value ? of.one!.note : of.asks.note}</p>
        {of.one && <label class="name-one"><input type="checkbox" checked={single.value} onChange={(e) => { single.value = e.currentTarget.checked; }} /><span>{of.one.label}</span></label>}
        <div class="name-ways">{of.asks.options.filter((o) => !single.value || !o.key.includes(':') || o.key.startsWith('line:')).map((o) => <Button key={o.key} small disabled={busy.value} onClick={() => void answer(`${single.value ? of.one!.before : ''}${o.key}`)}>{o.label}</Button>)}</div>
        {of.skip && <div class="name-foot"><p class="second">{of.skip.note}</p> <Button small look="text" disabled={busy.value} onClick={() => void answer('skip')}>{of.skip.label}</Button></div>}</>}
      {refused.line}
    </section>
  );
}
