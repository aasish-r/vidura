// The form in which words are rewritten where they stand. What is typed is kept (rewrites.ts), so leaving the page costs nobody a word.
import { useSignal } from '@preact/signals';
import type { Done } from '@vidura/engine';
import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { COPY } from '../copy.ts';
import { leave, type Of, rewrite, rewrites, waiting } from '../rewrites.ts';
import { Button, Pair, useInPlace, useRefused } from './words.tsx';

/** Open because its button was pressed, or because a rewrite was left here. */
export function useRewrite(of: Of) {
  const pressed = useSignal<Of | undefined>(undefined), [, draw] = useState(0), place = useInPlace(), left = rewrites.value.has(of), turn = waiting(of);
  useLayoutEffect(() => { if (left) pressed.value = of; }, [left, of]);   // it stays open while the last letter is taken back
  return {
    open: pressed.value === of || left, button: place.button, box: place.box,
    begin() { pressed.value = of; place.opened(); },
    /** One for each rewrite that waits: when the next one comes, the form is drawn anew with it. */
    turn: `${of} ${turn}`,
    /** The page may have heard already that the words stand there, and gone on to the one behind. That one is not to be let go of as well. */
    end() { if (waiting(of) === turn) leave(of); const more = rewrites.value.has(of); pressed.value = more ? of : undefined; if (more) { place.opened(); draw((n) => n + 1); } else place.closed(); },   // drawn once more, because the next form may stand there already and only wants the focus
  };
}

/** `words`: what stands there now. `now`: how that is drawn, shown when it is no longer what this began from. */
export function Rewrite({ of, words, label, long, box, now, save, end, class: look }: { of: Of; words: string; label: string; long?: boolean; box: { current: HTMLElement | null }; now?: ComponentChildren; save: (text: string) => Promise<Done>; end: () => void; class: string }) {
  const from = useRef(rewrites.value.get(of) ?? { text: words, was: words }).current, newer = words !== from.was && words !== from.text;
  const refused = useRefused(), field = { name: 'words', dir: 'auto', required: true, defaultValue: from.text, onInput: (e: { currentTarget: { value: string } }) => { refused.clear(); rewrite(of, e.currentTarget.value, from.was); } } as const;
  const submit = async (e: SubmitEvent) => {
    e.preventDefault();
    const form = e.currentTarget as HTMLFormElement, typed = () => String(new FormData(form).get('words')), text = typed(), turn = waiting(of);
    if (text.trim() === words.trim()) { end(); return; }            // nothing was changed, so there is nothing to ask the engine
    if (!text.trim()) { refused.say(COPY.noWords); return; }
    if (!refused.told(await save(text)).ok) return;
    // Saving took a moment, and somebody has typed on: that is not saved, so the form stays open with it, begun from what stands there now.
    const since = form.isConnected ? typed() : rewrites.value.get(of)?.text ?? text;
    if (since.trim() === text.trim() || waiting(of) !== turn) { end(); return; }
    from.was = text; rewrite(of, since, text);
  };
  return (
    <>
      <form class={look} onSubmit={(e) => void submit(e)}>
        {newer && <p class="second">{COPY.changedSince}</p>}
        {long ? <label><span class="hidden">{label}</span><textarea {...field} ref={(t) => { if (t) box.current = t; }} rows={10} /></label>
          : <label class="field"><span>{label}</span><input {...field} ref={(t) => { if (t) box.current = t; }} /></label>}
        {refused.line}
        <Pair><Button type="submit" look="main">{COPY.saveIt}</Button><Button onClick={end}>{COPY.leaveIt}</Button></Pair>
      </form>
      {newer && now}
    </>
  );
}
