// The part of "What leaves" that goes to the people who make Vidura: one answer a week, and a line by a tap. The engine picks, words and sends;
// here it is only shown. docs/measuring/how.md has the reasons.
import { useSignal } from '@preact/signals';
import { useEffect, useState } from 'preact/hooks';
import type { Out } from '@vidura/engine';
import { COPY } from '../../copy.ts';
import { run, status } from '../../engine.ts';
import { byPhone, mailClient, onlyGoogle } from '../../google-on.ts';
import { invited } from '../../invited.ts';
import { ON as FIRST_PAGE } from '../../first-page.ts';
import { keep, read } from '../../keep.ts';
import { announce } from '../../parts/announce.tsx';
import { EARLY } from '../../privacy.ts';
import { Chevron } from '../../parts/icons.tsx';
import { ListRow, Rows } from '../../parts/rows.tsx';
import { Button, FootNote, Pair } from '../../parts/words.tsx';
import { send } from '../../say/say.ts';

type Leaves = Out<'leaves'>;

/** What goes next and can be held back, what went, and every question there is. */
export function Counted({ v }: { v: NonNullable<Leaves['counts']> }) {
  const hold = async () => { const d = await run({ do: 'holdBack' }); if (d.line) announce(d.line); };
  return (
    <>
      {v.next && <section class="gutter group counted"><h2 class="label">{COPY.makers.next}</h2><Rows><ListRow row={v.next} /></Rows><p class="second">{v.goes}</p><Button small onClick={() => void hold()}>{v.hold}</Button></section>}
      {v.went.length > 0 && <section class="gutter group counted"><h2 class="label">{COPY.makers.went}</h2><Rows>{v.went.map((r) => <ListRow key={r.id} row={r} />)}</Rows></section>}
      <details class="gutter questions"><summary>{COPY.makers.all}</summary>{v.list.map((l) => <section key={l.title}><h2>{l.title}</h2><p class="second">{l.note}</p><ul role="list">{l.rows.map((q) => <li key={q}>{q}</li>)}</ul></section>)}</details>
    </>
  );
}

/** First the words as they would go, in the same box, so that they can be changed. Then the tap that sends exactly those. `start`: words that are shown already, under an answer. */
export function TellForm({ note, max, start, done }: { note?: string; max: number; start?: string; done?: (line: string) => void }) {
  const words = useSignal(start ?? ''), shown = useSignal(start !== undefined), said = useSignal(''), busy = useSignal(false);
  const go = async (e: SubmitEvent) => {
    e.preventDefault(); if (busy.value) return; busy.value = true;
    const kind = start !== undefined || new FormData(e.currentTarget as HTMLFormElement).get('kind') ? 'wish' as const : 'word' as const;
    const d = await run({ do: 'tell', kind, words: words.value, ...(shown.value ? { sure: true as const } : {}) }).finally(() => { busy.value = false; });
    if (d.care) { send(words.value); words.value = ''; return; }
    if (d.shown !== undefined) { words.value = d.shown; shown.value = true; said.value = COPY.makers.thisGoes; } else { said.value = d.line ?? ''; if (d.ok) { words.value = ''; shown.value = false; if (done) { done(d.line ?? ''); return; } } }
    announce(said.value);
  };
  const leave = () => { shown.value = false; words.value = ''; said.value = ''; done?.(''); };
  return (
    <form class="card changing tell" onSubmit={(e) => void go(e)}>
      <label><span class="second">{shown.value ? COPY.makers.thisGoes : note}</span>
        <textarea name="words" dir="auto" rows={4} required maxLength={shown.value ? max : max * 2} autoComplete="off" value={words.value} onInput={(e) => { words.value = e.currentTarget.value; }} /></label>
      {start === undefined && <label class="tick-line"><input type="checkbox" name="kind" /> {COPY.makers.wish}</label>}
      {shown.value ? <Pair><Button type="submit" look="firm">{COPY.makers.send}</Button><Button look="firm" onClick={leave}>{COPY.makers.leave}</Button></Pair> : <Button type="submit">{COPY.makers.look}</Button>}
      {said.value && said.value !== COPY.makers.thisGoes && <p class="second">{said.value}</p>}
    </form>
  );
}
export const TellMakers = ({ v }: { v: NonNullable<Leaves['tell']> }) => <section class="gutter group makers"><h2 class="label">{v.title}</h2><TellForm note={v.note} max={v.max} /></section>;

type Explained = typeof import('./wrong.tsx')['Explained'];
/** One tap away under every answer and behind the initial: what happened, looked up on this device, and below it the line to the makers. `at`: a sentence has asked for it, so it stands open, and `of` is what it named. */
export function WentWrong({ at }: { at?: { of?: string } }) {
  const open = useSignal(!!at), [Here, came] = useState<Explained>(), [failed, fails] = useState(false), ready = !!status.value?.ready;
  useEffect(() => { let here = true; if (open.value && !Here) import('./wrong.tsx').then((m) => { if (here) came(() => m.Explained); }, () => { if (here) { fails(true); open.value = false; } }); return () => { here = false; }; }, [open.value]);
  if (!ready) return null;
  return <div class="gutter makers went-wrong">{open.value && Here ? <Here Tell={TellForm} Arrow={Chevron} google={{ byPhone, mailClient, onlyGoogle }} {...(at?.of ? { of: at.of } : {})} close={() => { open.value = false; }} /> : <Button look="text" class="quiet" onClick={() => { fails(false); open.value = true; }}>{COPY.early.wrong}</Button>}{failed && <p class="second">{COPY.notFinished}</p>}</div>;
}

/** Somebody without an invite has met no page that says whom Vidura is for. So it stands once, under the first answer, with the way to the terms, and never beside a hard moment. Somebody with an invite reads it before it is used. */
export function ForAdults({ turn }: { turn: string }) {
  const at = useSignal<string | undefined>(undefined), mine = FIRST_PAGE && (status.value?.sync ?? 'none') === 'none' && !invited.value;
  useEffect(() => { if (mine) void read<string>('for-adults').then((was) => { at.value = was ?? turn; if (!was) void keep('for-adults', turn); }); }, [turn, mine]);
  return mine && at.value === turn ? <FootNote>{COPY.story.adults} <a class="in-line whole" href={EARLY}>{COPY.story.terms}</a></FootNote> : null;
}
