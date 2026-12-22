// The form in which words are rewritten where they stand. What is typed is kept (rewrites.ts), so leaving the page costs nobody a word.
import { useSignal } from '@preact/signals';
import type { Done } from '@vidura/engine';
import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { COPY } from '../copy.ts';
import { leave, type Of, rewrite, rewrites } from '../rewrites.ts';
import { Button, Pair, useInPlace, useRefused } from './words.tsx';

/** Open because its button was pressed, or because a rewrite was left here. */
export function useRewrite(of: Of) {
  const pressed = useSignal<Of | undefined>(undefined), place = useInPlace(), left = rewrites.value.has(of);
  useLayoutEffect(() => { if (left) pressed.value = of; }, [left, of]);   // it stays open while the last letter is taken back
  return {
    open: pressed.value === of || left, button: place.button, box: place.box,
    begin() { pressed.value = of; place.opened(); },
    end() { leave(of); pressed.value = undefined; place.closed(); },
  };
}

/** `words`: what stands there now. `now`: how that is drawn, shown when it is no longer what this began from. */
export function Rewrite({ of, words, label, long, box, now, save, end, class: look }: { of: Of; words: string; label: string; long?: boolean; box: { current: HTMLElement | null }; now?: ComponentChildren; save: (text: string) => Promise<Done>; end: () => void; class: string }) {
  const from = useRef(rewrites.value.get(of) ?? { text: words, was: words }).current, newer = words !== from.was && words !== from.text;
  const refused = useRefused(), field = { name: 'words', dir: 'auto', required: true, defaultValue: from.text, onInput: (e: { currentTarget: { value: string } }) => { refused.clear(); rewrite(of, e.currentTarget.value, from.was); } } as const;
  const submit = async (e: SubmitEvent) => {
    e.preventDefault();
    const text = String(new FormData(e.currentTarget as HTMLFormElement).get('words'));
    if (text.trim() === words.trim()) { end(); return; }            // nothing was changed, so there is nothing to ask the engine
    if (!text.trim()) { refused.say(COPY.noWords); return; }
    if (refused.told(await save(text)).ok) end();
  };
  return (
    <>
      <form class={look} onSubmit={(e) => void submit(e)}>
        {newer && <p class="second">{COPY.changedSince}</p>}
        {long ? <label><span class="hidden">{label}</span><textarea {...field} ref={(t) => { box.current = t; }} rows={10} /></label>
          : <label class="field"><span>{label}</span><input {...field} ref={(t) => { box.current = t; }} /></label>}
        {refused.line}
        <Pair><Button type="submit" look="main">{COPY.saveIt}</Button><Button onClick={end}>{COPY.leaveIt}</Button></Pair>
      </form>
      {newer && now}
    </>
  );
}
