// "What was different" (#187, the owner's drawing of 27 December 2026): each line beside what is usual for it, their own words from that week, and that they fell together. Never why.
// The same card stands under a week that is over and as the answer to a question. A week in which nothing stood out has none.
import type { Out } from '@vidura/engine';
import { COPY } from '../copy.ts';
import { useView } from '../engine.ts';
import { To } from './link.tsx';
import { wide } from './frame.tsx';

export function DifferentCard({ v, heading }: { v?: Out<'different'>; heading?: boolean }) {
  if (!v?.rows.length) return null;
  return (
    <section class="card different" aria-label={COPY.different}>
      {heading && <h2>{COPY.different}</h2>}
      <table>
        <thead class="hidden"><tr><th scope="col">{COPY.whatItIs}</th><th scope="col">{COPY.thatWeek}</th><th scope="col">{COPY.usual}</th></tr></thead>
        <tbody>{v.rows.map((r) => <tr key={r.id}><th scope="row">{r.name}</th><td class="is">{r.value}</td><td class="usual">{r.usual}</td></tr>)}</tbody>
      </table>
      {(v.words.length > 0 || v.foot) && <div class="their-words">
        {v.words.map((w) => <p key={w.id}>{w.intro} <To place={w.go}>“<bdi>{w.text}</bdi>”</To></p>)}
        {v.foot && <p class="together">{v.foot}</p>}
      </div>}
    </section>
  );
}
/** As an answer: the card, and the way to that week. On a laptop the week stands beside its days. */
export function DifferentAnswer({ day }: { day: string }) {
  const v = useView('different', { day });
  return <><DifferentCard v={v} /><div class="gutter open-week"><To place={wide.value ? { to: 'day', day } : { to: 'week', day }} class="button plain">{COPY.openWeek}</To></div></>;
}
