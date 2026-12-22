// Waiting on you: what needs an answer, and nothing else.
import type { Out } from '@vidura/engine';
import { COPY } from '../../copy.ts';
import { run, status, useView } from '../../engine.ts';
import { announce } from '../../parts/announce.tsx';
import { BackBar, Page } from '../../parts/frame.tsx';
import { Futures } from '../../parts/futures.tsx';
import { EnvelopeIcon } from '../../parts/icons.tsx';
import { ListRow } from '../../parts/rows.tsx';
import { Button, Pair, Title, Undo, Voice } from '../../parts/words.tsx';

type Question = Out<'bell'>['questions'][number];
const answer = async (id: string, key: string) => {
  const d = await run({ do: 'answer', id, key });
  if (d.line) announce(d.line);
};

/** One dot for each answer, once there are ten. A miss is hollow, so it is not told by colour alone. */
const Guess = ({ g }: { g: NonNullable<NonNullable<Question['decided']>['guess']> }) => (
  <div class="guess">
    <p class="sealed-note"><EnvelopeIcon />{COPY.guessWas}</p>
    <p class="guessed">{g.text}</p>
    {g.right && <div class="dots" aria-hidden="true">{g.right.map((right, i) => <i key={i} class={right ? '' : 'miss'} />)}</div>}
    {g.note && <p class="second">{g.note}</p>}
  </div>
);

const Asked = ({ q }: { q: Question }) => (
  <section class="card question">
    <header>{q.when && <p class="cost strong">{q.when}</p>}<h2>{q.title}</h2></header>
    <Futures futures={q.futures} onChoose={(key) => void answer(q.id, key)} between={q.guess && <p class="sealed-note"><EnvelopeIcon />{q.guess}</p>} />
  </section>
);

const Decided = ({ q, d }: { q: Question; d: NonNullable<Question['decided']> }) => (
  <section class="card question">
    <header class="with-undo"><div><p class="plan strong">{COPY.decided}</p><h2>{q.title}</h2></div><Undo change={d.change} /></header>
    {d.guess && <Guess g={d.guess} />}
    {d.offer && <Voice>{d.offer.line}</Voice>}
    {d.offer && <Pair>{d.offer.options.map((o, i) => <Button key={o.key} look={i === 0 ? 'main' : 'plain'} small onClick={() => void answer(d.offer!.id, o.key)}>{o.label}</Button>)}</Pair>}
  </section>
);

export function BellScreen() {
  const v = useView('bell', {});
  return (
    <Page ready={!!v}>
      <BackBar right={status.value?.moment} />
      {v && <Title note={v.line}>Waiting on you</Title>}
      <div class="bell-list">
        {v?.questions.map((q) => (q.decided ? <Decided key={q.id} q={q} d={q.decided} /> : <Asked key={q.id} q={q} />))}
        {v && v.tasks.length > 0 && <ul class="rows apart">{v.tasks.map((r) => <ListRow key={r.id} row={r} />)}</ul>}
      </div>
    </Page>
  );
}
