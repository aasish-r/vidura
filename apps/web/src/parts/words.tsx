// Lines, notes, buttons, cards: the small parts that every screen uses.
import type { ComponentChildren, JSX } from 'preact';
import { useState } from 'preact/hooks';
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
export const Hidden = ({ children }: { children: ComponentChildren }) => <span class="hidden">{children}</span>;
/** The person's own sentence. Never cut short. */
export const Said = ({ children }: { children: ComponentChildren }) => <p class="said" dir="auto">{children}</p>;

export const Card = ({ children, label }: { children: ComponentChildren; label?: string }) => <section class="card" aria-label={label}>{children}</section>;

type ButtonProps = { look?: 'main' | 'plain' | 'firm' | 'text'; small?: boolean; class?: string; children: ComponentChildren } & Omit<JSX.IntrinsicElements['button'], 'look' | 'small' | 'class'>;
/** `main` once on a page at most. `firm` is a plain button with a dark edge, for two ways of equal weight. */
export const Button = ({ look = 'plain', small, class: more, children, ...rest }: ButtonProps) => <button type="button" {...rest} class={['button', look, small && 'small', more].filter(Boolean).join(' ')}>{children}</button>;
export const Pair = ({ children }: { children: ComponentChildren }) => <div class="pair">{children}</div>;

/** Undo sits where the change was made. After it, the button is gone and one line says so. */
export function Undo({ change, label = COPY.undo, look = 'plain' }: { change: string; label?: string; look?: 'plain' | 'text' }) {
  const [undone, setUndone] = useState<string>();
  if (undone !== undefined) return <p class="undone" role="status">{undone}</p>;
  const undo = async () => {
    const d = await run({ do: 'undo', change });
    if (!d.ok) return;
    setUndone(d.line ?? '');
    if (d.line) announce(d.line);
  };
  return <Button look={look} small onClick={() => void undo()}>{label}</Button>;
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
export function Forget({ ask, onYes, look = 'plain' }: { ask: string; onYes: () => void; look?: 'plain' | 'text' }) {
  const [asking, setAsking] = useState(false);
  if (!asking) return <Button look={look} onClick={() => setAsking(true)}>{COPY.forgetIt}</Button>;
  return (
    <fieldset class="forget" aria-label={ask}>
      <p>{ask}</p>
      <Pair><Button look="firm" onClick={onYes}>{COPY.forgetIt}</Button><Button onClick={() => setAsking(false)}>{COPY.keepIt}</Button></Pair>
    </fieldset>
  );
}

export const Field = ({ label, ...rest }: { label: string } & JSX.IntrinsicElements['input']) => <label class="field"><span>{label}</span><input {...rest} /></label>;
