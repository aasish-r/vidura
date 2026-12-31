// The one question about what was tapped on Track (#184). It is fetched when somebody asks for it.
// What was typed becomes the person's own sentence, "Weight 72 kg", with its fields beside it. So nobody has to read it, the AI included, and it has an answer, an Undo and a place in the history like every other. Nothing is kept before it.
import { useSignal } from '@preact/signals';
import type { Go, Out, Typed } from '@vidura/engine';
import { COPY } from '../../copy.ts';
import { BackBar, Page } from '../../parts/frame.tsx';
import { Button, Field, Voice } from '../../parts/words.tsx';
import { PlusIcon } from '../../parts/icons.tsx';
import { back, go } from '../../router.ts';
import { offer } from '../../say/say-bar.tsx';
import { send } from '../../say/say.ts';

type At = Extract<Go, { to: 'track' }>;
type Kind = Exclude<NonNullable<At['add']>, 'new' | 'goal' | 'apps' | 'week'>;
const KINDS = ['weight', 'sleep', 'spending', 'savings', 'exercise', 'headaches'] as const satisfies readonly Kind[];
const B = {
    title: 'What would you like to keep an eye on?', goal: 'What do you want to reach?', tap: 'Tap one, and I ask you the rest.',
    of: { weight: 'Weight', sleep: 'Sleep', spending: 'Spending', savings: 'Savings', exercise: 'Exercise', headaches: 'Headaches', else: 'Something else' },
    keep: 'Keep', later: 'I do not know it now', until: 'Nothing is kept until you answer.', figure: 'I need a figure here, such as {n}.', word: 'I need a word here, such as “{x}”.',
    weight: { ask: 'What do you weigh today?', why: 'That is the first point of your line.' }, sleep: { ask: 'How long did you sleep last night?', why: 'That is the first night of your line.', hours: 'hours' },
    spending: { ask: 'What did you last spend money on?', why: 'I add up what you tell me, month by month.', what: 'What it was for', sum: 'How much' }, savings: { ask: 'What are you saving for?', why: 'I draw how far you are, each time you tell me what you put aside.', what: 'For what', sum: 'How much you need', by: 'By when', open: 'No day yet' },
    exercise: { ask: 'What do you do?', why: 'I count it each time you tell me.', ways: ['Walks', 'Runs', 'Gym visits', 'Yoga', 'Swims', 'Bike rides'] }, headaches: { ask: 'When was the last one?', why: 'I count them as you tell me.', today: 'Today', yesterday: 'Yesterday', before: 'Before that' },
} as const;

/** What could be tracked, or reached, as buttons. A tap leads to one question. */
const Begin = ({ at }: { at: At }) => {
  const goal = at.add === 'goal';
  return (
    <div class="begin">
      <Voice heading>{goal ? B.goal : B.title}</Voice><p class="second">{B.tap}</p>
      <ul role="list" class="begin-with">
        {(goal ? (['savings'] as const) : KINDS).map((k) => <li key={k}><button type="button" class="begin-one" onClick={() => go({ ...at, add: k }, { replace: true })}><PlusIcon />{B.of[k]}</button></li>)}
        <li><button type="button" class="begin-one" onClick={() => void offer('')}><PlusIcon />{B.of.else}</button></li>
      </ul>
    </div>
  );
};
export function AskScreen({ at, asks }: { at: At; asks?: Out<'track'>['asks'] }) {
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
  const n = useSignal(''), what = useSignal(''), by = useSignal(''), wrong = useSignal<{ n?: string; what?: string }>({});
  const say = (words: string, typed: Typed) => send(words, at, false, true, typed);
  const needs = (such: string, x?: string) => { const sum = figure(n.value), word = x === undefined ? '' : few(what.value); wrong.value = { ...(x !== undefined && !word ? { what: B.word.replace('{x}', x) } : {}), ...(sum ? {} : { n: B.figure.replace('{n}', such) }) }; return sum && word !== undefined ? { sum, word } : undefined; };
  const keep = (e: Event) => {
    e.preventDefault(); const money = of === 'spending' ? needs('400', 'lunch') : of === 'savings' ? needs('60000', 'trip') : needs(of === 'weight' ? (asks.weight === 'lb' ? '160' : '72') : '7'); if (!money) return;
    if (of === 'sleep' && Number(money.sum) > 24) { wrong.value = { n: B.figure.replace('{n}', '7') }; return; }
    const { sum, word } = money, n = Number(sum), month = asks.months.indexOf(by.value) + 1;
    if (of === 'weight') say(`Weight ${sum} ${asks.weight}`, { is: 'weight', n, unit: asks.weight });
    else if (of === 'sleep') say(`Slept ${sum} hours`, { is: 'sleep', n, unit: 'hours' });
    else if (of === 'spending') say(`Paid ${sum} for ${word}`, { is: 'spending', what: word, sum });
    else say(`Save ${sum} for ${word}${by.value && ` by ${by.value}`}`, { is: 'savings', what: word, sum, ...(month ? { by: month } : {}) });
  };
  const sum = (label: string, unit: string, before = false) => <div class={before ? 'begin-sum before' : 'begin-sum'}><Field label={label} {...(of === 'weight' || of === 'sleep' ? { 'data-lead': true } : {})} name="figure" value={n.value} {...(wrong.value.n ? { wrong: wrong.value.n } : {})} inputMode="decimal" autocomplete="off" onInput={(e) => { n.value = e.currentTarget.value; }} /><span class="unit" aria-hidden="true">{unit}</span></div>;
  const { ask, why } = B[of], word = (label: string) => <Field label={label} data-lead name="what" value={what.value} {...(wrong.value.what ? { wrong: wrong.value.what } : {})} autocomplete="off" maxLength={40} onInput={(e) => { what.value = e.currentTarget.value; }} />;
  return (
    <div class="begin">
      {/* Where something is typed the field is where one arrives, and it is heard with the question. Elsewhere it is the question itself. */}
      {of === 'exercise' || of === 'headaches' ? <Voice heading>{ask}</Voice> : <h1 class="voice" id="asked">{ask}</h1>}
      <p class="second">{why} {B.until}</p>
      {of === 'exercise' ? <ul role="list" class="begin-with">{B.exercise.ways.map((x) => <li key={x}><Button onClick={() => say(`Count my ${x.toLowerCase()}`, { is: 'count', what: x })}>{x}</Button></li>)}</ul>
        : of === 'headaches' ? <ul role="list" class="begin-with">{(['today', 'yesterday', 'before'] as const).map((x) => <li key={x}><Button onClick={() => say(x === 'before' ? 'Count my headaches' : `Count my headaches, the last one ${x}`, { is: 'count', what: B.of.headaches, ...(x === 'before' ? {} : { last: x }) })}>{B.headaches[x]}</Button></li>)}</ul>
        : <form class="begin-form" aria-labelledby="asked" onSubmit={keep} noValidate>
            {of === 'spending' ? <>{word(B.spending.what)}{sum(B.spending.sum, asks.money, true)}</> : of === 'savings' ? <>{word(B.savings.what)}{sum(B.savings.sum, asks.money, true)}<label class="field"><span>{B.savings.by}</span><select name="by" value={by.value} onChange={(e) => { by.value = e.currentTarget.value; }}><option value="">{B.savings.open}</option>{asks.months.map((m) => <option key={m} value={m}>{m}</option>)}</select></label></> : sum(of === 'weight' ? `${B.of.weight}, ${asks.weight}` : `${B.of.sleep}, ${B.sleep.hours}`, of === 'weight' ? asks.weight : B.sleep.hours)}
            <Button type="submit" look="main">{B.keep}</Button>
          </form>}
      <Button look="text" class="near" onClick={back}>{B.later}</Button>
    </div>
  );
}
