// Waiting on you: what needs an answer, and nothing else.
import { signal } from '@preact/signals';
import type { Asks, Line, Out } from '@vidura/engine';
import { COPY } from '../../copy.ts';
import { run, status, useView } from '../../engine.ts';
import { announce } from '../../parts/announce.tsx';
import { BackBar, Page } from '../../parts/frame.tsx';
import { Futures } from '../../parts/futures.tsx';
import { EnvelopeIcon } from '../../parts/icons.tsx';
import { To } from '../../parts/link.tsx';
import { Paper } from '../../parts/paper.tsx';
import { ListRow, Rows } from '../../parts/rows.tsx';
import { Button, Pair, Title, Undo, useRefused, Voice } from '../../parts/words.tsx';

type Question = Out<'bell'>['questions'][number]; type Told = NonNullable<Out<'bell'>['told']>['rows'][number];
/** Several devices on one day: how many, and behind it which. */
const CameIn = ({ row, rows }: { row: Told; rows: NonNullable<Told['rows']> }) => (
  <li class="row list-row came-in"><details><summary class="row-in"><span class="name">{row.name}<span class="note">{row.note}</span></span><span class="right">{row.right}</span></summary><Rows>{rows.map((r) => <ListRow key={r.id} row={r} />)}</Rows></details></li>
);
const answer = (id: string, key: string) => run({ do: 'answer', id, key });

/** One dot for each answer, once there are ten. A miss is hollow, so it is not told by colour alone. */
const Guess = ({ g }: { g: NonNullable<NonNullable<Question['decided']>['guess']> }) => (
  <div class="guess">
    <p class="sealed-note"><EnvelopeIcon />{COPY.guessWas}</p>
    <p class="guessed">{g.text}</p>
    {g.right && <div class="dots" aria-hidden="true">{g.right.map((right, i) => <i key={i} class={right ? '' : 'miss'} />)}</div>}
    {g.note && <p class="second">{g.note}</p>}
  </div>
);

/** Taken off the bell while the app is open: what it was, with its Undo. The thing itself stays where it was. */
const gone = signal<{ change: string; title: string }[]>([]);
function Dismiss({ of, title }: { of: string; title: string }) {
  const refused = useRefused(), off = async () => { const d = refused.told(await run({ do: 'dismiss', key: of })); if (d.change) { gone.value = [{ change: d.change, title }, ...gone.value]; announce(`${COPY.dismissed}: ${title}`); document.querySelector<HTMLElement>('main [data-lead]')?.focus({ preventScroll: true }); } };
  return <><Button small look="text" aria-label={`${COPY.dismiss}: ${title}`} onClick={() => void off()}>{COPY.dismiss}</Button>{refused.line}</>;
}
const Asked = ({ q }: { q: Question }) => {
  const refused = useRefused();
  return (
  <section class="card question">
    <header>{q.when && <p class="cost strong">{q.when}</p>}<h2>{q.title}</h2></header>
    {q.note && <p class="second">{q.note}</p>}
    <Futures futures={q.futures} onChoose={(key) => void answer(q.id, key).then(refused.told)} between={q.guess && <p class="sealed-note"><EnvelopeIcon />{q.guess}</p>} />
    {q.off && <Dismiss of={q.off} title={q.title} />}
    {refused.line}
  </section>
  );
};

/** Papers answered while the app is open. The question is gone from the records then, so what became of it is kept here, with its Undo. */
const filed = signal<{ change: string; title: string; line?: Line }[]>([]);
const settle = async (title: string, { paper, key: own }: Asks, option: string, key = own) => {
  const d = await run({ do: 'paper', paper, key, option });
  if (d.change) filed.value = [{ change: d.change, title, line: d.line }, ...filed.value];
  if (d.line) announce(d.line);
  return d;
};

const Decided = ({ q, d }: { q: Question; d: NonNullable<Question['decided']> }) => {
  const refused = useRefused();
  return (
  <section class="card question">
    <header class="with-undo"><div><p class="plan strong">{d.by ?? COPY.decided}</p><h2>{q.title}</h2></div><Undo change={d.change} /></header>
    {d.guess && <Guess g={d.guess} />}
    {d.offer && <Voice>{d.offer.line}</Voice>}
    {d.offer && <Pair>{d.offer.options.map((o, i) => <Button key={o.key} look={i === 0 ? 'main' : 'plain'} small onClick={() => void answer(d.offer!.id, o.key).then(refused.told)}>{o.label}</Button>)}</Pair>}
    {refused.line}
  </section>
  );
};

/** One line about this device. One that has to be read has its button here too, because on a wide screen the day is not where they look. */
function Told({ notice: { text, go, tap } }: { notice: NonNullable<Out<'bell'>['notice']> }) {
  const refused = useRefused(); return (
    <div class="gutter"><p class="second notice">{go ? <To place={go}>{text}</To> : text}</p>
      {tap && <Pair><Button small onClick={() => void run({ do: 'choose', turn: tap.turn, key: tap.key }).then((d) => { refused.told(d); })}>{tap.label}</Button></Pair>}{refused.line}</div>
  );
}
export function BellScreen() {
  const v = useView('bell', {});
  return (
    <Page ready={!!v}>
      <BackBar right={status.value?.moment} />
      {v && <Title note={v.line}>Waiting on you</Title>}
      {v?.notice && <Told notice={v.notice} />}
      {v?.told && <section class="gutter"><h2 class="label">{COPY.keys.told}</h2><Rows>{v.told.rows.map((r) => (r.rows ? <CameIn key={r.id} row={r} rows={r.rows} /> : <ListRow key={r.id} row={r} />))}</Rows><p class="second">{v.told.foot}</p></section>}
      <div class="bell-list">
        {v?.questions.map((q) => (q.decided ? <Decided key={q.id} q={q} d={q.decided} /> : q.asks ? <Paper key={q.id} title={q.title} asks={q.asks} onAnswer={(option, key) => settle(q.title, q.asks!, option, key)} /> : <Asked key={q.id} q={q} />))}
        {filed.value.map((f) => (
          <section key={f.change} class="card question">
            <header class="with-undo"><div><p class="plan strong">{COPY.decided}</p><h2>{f.title}</h2></div><Undo change={f.change} /></header>
            {f.line && <p class="second">{f.line}</p>}
          </section>
        ))}
        {v && v.tasks.length > 0 && <ul role="list" class="rows apart">{v.tasks.map((r) => <ListRow key={r.id} row={r} end={r.off && <Dismiss of={r.off} title={r.name} />} />)}</ul>}
        {gone.value.map((g) => <div key={g.change} class="gutter dismissed"><p class="second">{COPY.dismissed}: {g.title}</p><Undo change={g.change} look="text" onDone={() => { gone.value = gone.value.filter((x) => x !== g); }} /></div>)}
      </div>
    </Page>
  );
}
