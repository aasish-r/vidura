// Track with nothing on it yet, and "Track something" below the lines: one question, buttons, and one question more about what was tapped (#182).
// What was typed becomes the person's own sentence, "Weight 72 kg". The device reads it alone, and it has an answer, an Undo and a place in the history like every other. Nothing is kept before it.
import { useSignal } from '@preact/signals';
import type { Go, Out } from '@vidura/engine';
import { COPY } from '../../copy.ts';
import { BackBar, Page } from '../../parts/frame.tsx';
import { PlusIcon } from '../../parts/icons.tsx';
import { Button, Field, Voice } from '../../parts/words.tsx';
import { back, go } from '../../router.ts';
import { offer } from '../../say/say-bar.tsx';
import { send } from '../../say/say.ts';

type At = Extract<Go, { to: 'track' }>;
type Kind = Exclude<NonNullable<At['add']>, 'new'>;
const B = COPY.begin, KINDS = ['weight', 'sleep', 'spending', 'savings', 'exercise', 'headaches'] as const satisfies readonly Kind[];

/** What could be tracked, as buttons. A tap leads to one question. */
export const BeginWith = ({ at }: { at: At }) => (
  <ul role="list" class="begin-with">
    {KINDS.map((k) => <li key={k}><button type="button" class="begin-one" onClick={() => go({ ...at, add: k }, { replace: at.add === 'new' })}><PlusIcon />{B.of[k]}</button></li>)}
    <li><button type="button" class="begin-one" onClick={() => void offer('')}><PlusIcon />{B.of.else}</button></li>
  </ul>
);
const Begin = ({ at }: { at: At }) => <div class="begin"><Voice heading>{B.title}</Voice><p class="second">{B.tap}</p><BeginWith at={at} /></div>;

export function BeginScreen({ at, asks }: { at: At; asks?: Out<'track'>['asks'] }) {
  const of = KINDS.find((k) => k === at.add);
  return <Page ready={!!asks}><BackBar />{asks && (of ? <Question key={of} of={of} at={at} asks={asks} /> : <Begin at={at} />)}</Page>;
}

/** "72,5" and "60,000": a comma before one or two figures at the end is a point. Anything that is no plain figure above nothing is asked again. */
export function figure(typed: string): string | undefined {
  const s = typed.trim().replace(/\s/g, '').replace(/^(\d+),(\d{1,2})$/, '$1.$2').replace(/,(?=\d{2,3}(?:\D|$))/g, '');
  return /^\d{1,9}(?:\.\d{1,2})?$/.test(s) && Number(s) > 0 ? s : undefined;
}
/** What it is for, in a few plain words, so that it stays one thing in one sentence. */
export const few = (typed: string): string | undefined => { const s = typed.trim().replace(/\s+/g, ' ').replace(/^(?:a|an|the|my|for) /i, ''); return /^[\p{L}\p{M}][\p{L}\p{M}\d '’-]{1,39}$/u.test(s) ? s : undefined; };

function Question({ of, at, asks }: { of: Kind; at: At; asks: Out<'track'>['asks'] }) {
  const n = useSignal(''), what = useSignal(''), wrong = useSignal<{ n?: string; what?: string }>({});
  const say = (words: string) => send(words, at, false, true);
  const needs = (such: string, x?: string) => { const sum = figure(n.value), word = x === undefined ? '' : few(what.value); wrong.value = { ...(x !== undefined && !word ? { what: B.word.replace('{x}', x) } : {}), ...(sum ? {} : { n: B.figure.replace('{n}', such) }) }; return sum && word !== undefined ? { sum, word } : undefined; };
  const keep = (e: Event) => {
    e.preventDefault(); const money = of === 'spending' ? needs('400', 'lunch') : of === 'savings' ? needs('60000', 'trip') : needs(of === 'weight' ? (asks.weight === 'lb' ? '160' : '72') : '7'); if (!money) return;
    if (of === 'sleep' && Number(money.sum) > 24) { wrong.value = { n: B.figure.replace('{n}', '7') }; return; }
    say(of === 'weight' ? `Weight ${money.sum} ${asks.weight}` : of === 'sleep' ? `Slept ${money.sum} hours` : of === 'spending' ? `Paid ${money.sum} for ${money.word}` : `Save ${money.sum} for ${money.word}`);
  };
  const sum = (label: string, unit: string, before = false) => <div class={before ? 'begin-sum before' : 'begin-sum'}><Field label={label} here={of === 'weight' || of === 'sleep'} name="figure" value={n.value} {...(wrong.value.n ? { wrong: wrong.value.n } : {})} inputMode="decimal" autocomplete="off" onInput={(e) => { n.value = e.currentTarget.value; }} /><span class="unit" aria-hidden="true">{unit}</span></div>;
  const { ask, why } = B[of], word = (label: string) => <Field label={label} here name="what" value={what.value} {...(wrong.value.what ? { wrong: wrong.value.what } : {})} autocomplete="off" maxLength={40} onInput={(e) => { what.value = e.currentTarget.value; }} />;
  return (
    <div class="begin">
      <Voice heading>{ask}</Voice>
      <p class="second">{why} {B.until}</p>
      {of === 'exercise' ? <ul role="list" class="begin-with">{B.exercise.ways.map((x) => <li key={x}><Button onClick={() => say(`Count my ${x.toLowerCase()}`)}>{x}</Button></li>)}</ul>
        : of === 'headaches' ? <ul role="list" class="begin-with">{(['today', 'yesterday', 'before'] as const).map((x) => <li key={x}><Button onClick={() => say(x === 'before' ? 'Count my headaches' : `Count my headaches, the last one ${x}`)}>{B.headaches[x]}</Button></li>)}</ul>
        : <form class="begin-form" onSubmit={keep} noValidate>
            {of === 'spending' ? <>{word(B.spending.what)}{sum(B.spending.sum, asks.money, true)}</> : of === 'savings' ? <>{word(B.savings.what)}{sum(B.savings.sum, asks.money, true)}</> : sum(of === 'weight' ? `${B.of.weight}, ${asks.weight}` : `${B.of.sleep}, ${B.sleep.hours}`, of === 'weight' ? asks.weight : B.sleep.hours)}
            <Button type="submit" look="main">{B.keep}</Button>
          </form>}
      <Button look="text" class="near" onClick={back}>{B.later}</Button>
    </div>
  );
}
