// Lines, notes, buttons, cards: the small parts that every screen uses.
import type { ComponentChildren, JSX } from 'preact';
import { useId, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { Done } from '@vidura/engine';
import { COPY } from '../copy.ts';
import { run } from '../engine.ts';
import { announce } from './announce.tsx';

/** Vidura speaking. A page without another title makes it the heading. */
export const Voice = ({ children, heading, first }: { children: ComponentChildren; heading?: boolean; first?: boolean }) => {
  const look = first ? 'voice voice-first' : 'voice';
  return heading ? <h1 class={look} tabIndex={-1} data-lead>{children}</h1> : <p class={look}>{children}</p>;
};
/** The name of an opened thing, with a line under it. */
export const Title = ({ children, note }: { children: ComponentChildren; note?: ComponentChildren }) => (
  <header class="title"><h1 tabIndex={-1} data-lead>{children}</h1>{note && <p>{note}</p>}</header>
);
export const FootNote = ({ children }: { children: ComponentChildren }) => <p class="foot">{children}</p>;
/** Medicines are still being tested: said once under an answer, and on the page of a medicine. */
export const StillTested = ({ line }: { line: string }) => <p class="foot about-dose still-tested">{line}</p>;
export const Hidden = ({ children }: { children: ComponentChildren }) => <span class="hidden">{children}</span>;
/** The person's own sentence. Never cut short. */
export const Said = ({ children }: { children: ComponentChildren }) => <p class="said" dir="auto">{children}</p>;

export const Card = ({ children, label }: { children: ComponentChildren; label?: string }) => <section class="card" aria-label={label}>{children}</section>;

type ButtonProps = { look?: 'main' | 'plain' | 'firm' | 'text'; small?: boolean; class?: string; children: ComponentChildren } & Omit<JSX.IntrinsicElements['button'], 'look' | 'small' | 'class'>;
/** `main` once on a page at most. `firm` is a plain button with a dark edge, for two ways of equal weight. */
export const Button = ({ look = 'plain', small, class: more, children, ...rest }: ButtonProps) => <button type="button" {...rest} class={['button', look, small && 'small', more].filter(Boolean).join(' ')}>{children}</button>;
/** `beside`: they stay in one row, however large the text. For a yes and a no of few words, so that nobody sees the one without the other. */
export const Pair = ({ children, beside }: { children: ComponentChildren; beside?: true }) => <div class={beside ? 'pair beside' : 'pair'}>{children}</div>;

const nobodyHasFocus = () => !document.activeElement || document.activeElement === document.body;
/** What came of a press, told once. Where the pressed button is gone, the line that took its place gets the focus and is read for that. Otherwise it is announced. */
export function useSaid() {
  const line = useRef<HTMLParagraphElement>(null);
  return { line, say(words: string) { requestAnimationFrame(() => { if (line.current && nobodyHasFocus()) line.current.focus(); else announce(words); }); } };
}

/** What was refused, and why, under the button that was pressed. */
export function useRefused() {
  const [why, setWhy] = useState('');
  const say = (words: string) => { setWhy(words); announce(words); };
  return {
    say, clear: () => setWhy(''), line: why ? <p class="second refused">{why}</p> : null,
    told(d: Done): Done { if (!d.ok) say(d.line ?? COPY.keys.failed); else { setWhy(''); if (d.line) announce(d.line); } return d; },
  };
}

/** A form or a question that opens where its button was. After a press the focus goes to it, and to the button again when it closes. Never when the page is first drawn. */
export function useInPlace() {
  const button = useRef<HTMLButtonElement>(null), box = useRef<HTMLElement | null>(null), pressed = useRef<'open' | 'shut' | undefined>(undefined);
  useLayoutEffect(() => {
    if (!pressed.current) return;
    const to = pressed.current === 'open' ? box.current : button.current ?? document.querySelector<HTMLElement>('main [data-lead]');
    pressed.current = undefined;
    to?.focus();
    if (to instanceof HTMLTextAreaElement || to instanceof HTMLInputElement) to.setSelectionRange(to.value.length, to.value.length);
  });
  return { button, box, opened() { pressed.current = 'open'; }, closed() { pressed.current = 'shut'; } };
}

/** What is worth knowing and nobody has to read first. */
export const Why = ({ children }: { children: ComponentChildren }) => <details class="why"><summary>{COPY.keys.why}</summary>{children}</details>;

/** Undo sits where the change was made. After it, the button is gone and one line says so. */
export function Undo({ change, label = COPY.undo, look = 'plain', onDone }: { change: string; label?: string; look?: 'plain' | 'text'; onDone?: () => void }) {
  const [undone, setUndone] = useState<string>(), refused = useRefused(), { line, say } = useSaid();
  if (undone !== undefined) return <p class="undone" tabIndex={-1} ref={line}>{undone}</p>;
  const undo = async () => {
    const d = await run({ do: 'undo', change });
    if (!d.ok) { refused.told(d); return; }
    const words = d.line ?? COPY.undone;
    setUndone(words); say(words); onDone?.();
  };
  return <><Button look={look} small onClick={() => void undo()}>{label}</Button>{refused.line}</>;
}

/** One of a few. Real radio buttons, so arrow keys work. */
export function Segmented<K extends string>({ name, options, value, onPick }: { name: string; options: { key: K; label: string }[]; value: K; onPick: (k: K) => void }) {
  return (
    <fieldset class="segmented">
      <legend class="hidden">{name}</legend>
      {options.map((o) => (
        <label key={o.key}><input type="radio" name={name} checked={o.key === value} onChange={() => onPick(o.key)} /><span>{o.label}</span></label>
      ))}
    </fieldset>
  );
}

/** The one question that comes before the act, because nothing brings it back. Asked where the button was, once. */
export function Forget({ ask, onYes, look = 'plain' }: { ask: string; onYes: () => Promise<Done>; look?: 'plain' | 'text' }) {
  const [asking, setAsking] = useState(false), refused = useRefused(), { button, box, opened, closed } = useInPlace();
  if (!asking) return <Button look={look} ref={button} onClick={() => { setAsking(true); opened(); }}>{COPY.forgetIt}</Button>;
  return (
    <fieldset class="forget" aria-label={ask} tabIndex={-1} ref={box as { current: HTMLFieldSetElement | null }}>
      <p>{ask}</p>
      <Pair><Button look="firm" onClick={() => void onYes().then(refused.told)}>{COPY.forgetIt}</Button><Button onClick={() => { setAsking(false); refused.clear(); closed(); }}>{COPY.keepIt}</Button></Pair>
      {refused.line}
    </fieldset>
  );
}

/** It is forgotten, and the sentence it came from still stands: that is said where the thing was, with one button to forget it as well. */
export function StillSaid({ d, onForgotten }: { d: Done; onForgotten: () => void }) {
  const head = useRef<HTMLHeadingElement>(null); useLayoutEffect(() => { head.current?.focus(); }, []);           // it took the place of the button that was pressed, and is read for that
  const refused = useRefused(), too = async () => { for (const id of d.too!.ids) { const x = await run({ do: 'forget', id }); if (!x.ok) { refused.told(x); return; } } onForgotten(); };
  return <div class="gutter-card stack"><h1 class="voice" ref={head} tabIndex={-1} data-lead>{d.line}</h1><Button onClick={() => void too()}>{d.too!.label}</Button>{refused.line}</div>;
}

/** `wrong`: why what was typed was refused. It stands under the field, and the field is where the person is then. */
/** `here`: a tap opened it, so the cursor stands in it. */
export function Field({ label, wrong, here, ...rest }: { label: string; wrong?: string; here?: boolean } & JSX.IntrinsicElements['input']) {
  const id = useId(), input = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => { if (here) input.current?.focus(); }, []);
  useLayoutEffect(() => {
    if (!wrong) return;
    if (document.activeElement === input.current) announce(wrong); else input.current?.focus();   // coming to a field reads what is said about it
  }, [wrong]);
  return (
    <>
      <label class="field"><span>{label}</span><input {...rest} ref={input} aria-invalid={wrong ? true : undefined} aria-describedby={wrong ? id : undefined} /></label>
      {wrong && <p class="second" id={id}>{wrong}</p>}
    </>
  );
}
