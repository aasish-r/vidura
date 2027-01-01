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
import { CameIn, ListRow, Rows } from '../../parts/rows.tsx';
import { Button, Pair, Title, Undo, useRefused, Voice } from '../../parts/words.tsx';

type Question = Out<'bell'>['questions'][number];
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

/** Papers answered while the app is open. The question is gone from the records then, so what became of it is kept here, with its Undo. */
type Filed = { change: string; title: string; line?: Line };
const filed = signal<Filed[]>([]);
/** Taken off the bell while the app is open: what it was, with one Undo for all that went in one press. What it was about stays as it was. `cards`: answered papers, which stand on this page alone. */
type Gone = { id: string; title: string; change?: string; cards: Filed[] };
const gone = signal<Gone[]>([]);
/** The same button at everything that stands here, and "Clear all" on top. Only what this page has drawn is named, so nothing goes that came in a moment ago and that nobody has seen. */
function Off({ keys, cards = [], title, label = COPY.dismiss, all }: { keys: string[]; cards?: Filed[]; title: string; label?: string; all?: true }) {
  const refused = useRefused(), off = async () => {
    const d = keys.length ? refused.told(await run({ do: 'dismiss', keys })) : { ok: true, change: undefined }; if (!d.ok) return;
    filed.value = filed.value.filter((x) => !cards.includes(x)); gone.value = [{ id: d.change ?? cards[0].change, title, ...(d.change ? { change: d.change } : {}), cards }, ...gone.value]; announce(`${COPY.dismissed}: ${title}`); document.querySelector<HTMLElement>('main [data-lead]')?.focus({ preventScroll: true });
  };
  return <><Button small look={all ? 'plain' : 'text'} {...(all ? {} : { 'aria-label': `${label}: ${title}` })} class="off" onClick={() => void off()}>{label}</Button>{refused.line}</>;
}
const GoneLine = ({ g }: { g: Gone }) => {
  const back = () => { gone.value = gone.value.filter((x) => x !== g); filed.value = [...g.cards, ...filed.value]; };
  return <div class="gutter dismissed"><p class="second">{COPY.dismissed}: {g.title}</p>{g.change ? <Undo change={g.change} look="text" onDone={back} /> : <Button small look="text" onClick={() => { back(); announce(COPY.undone); }}>{COPY.undo}</Button>}</div>;
};
const Asked = ({ q }: { q: Question }) => {
  const refused = useRefused();
  return (
  <section class="card question">
    <header>{q.when && <p class="cost strong">{q.when}</p>}<h2>{q.title}</h2></header>
    {q.note && <p class="second">{q.note}</p>}
    <Futures futures={q.futures} onChoose={(key) => void answer(q.id, key).then(refused.told)} between={q.guess && <p class="sealed-note"><EnvelopeIcon />{q.guess}</p>} />
    {q.off && <Off keys={q.off} title={q.title} />}
    {refused.line}
  </section>
  );
};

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
    {q.off && <Off keys={q.off} title={q.title} />}
    {refused.line}
  </section>
  );
};

/** One line about this device. One that has to be read has its button here too, because on a wide screen the day is not where they look. */
function Told({ notice: { text, go, tap, off } }: { notice: NonNullable<Out<'bell'>['notice']> }) {
  const refused = useRefused(); return (
    <div class="gutter"><p class="second notice">{go ? <To place={go}>{text}</To> : text}</p>
      {tap && <Pair><Button small onClick={() => void run({ do: 'choose', turn: tap.turn, key: tap.key }).then((d) => { refused.told(d); })}>{tap.label}</Button></Pair>}<Off keys={off} title={text} />{refused.line}</div>
  );
}
const Card = ({ q }: { q: Question }) => (q.decided ? <Decided q={q} d={q.decided} /> : q.asks ? <Paper title={q.title} asks={q.asks} onAnswer={(option, key) => settle(q.title, q.asks!, option, key)} end={q.off && <Off keys={q.off} title={q.title} />} /> : <Asked q={q} />);

export function BellScreen() {
  const v = useView('bell', {}), cards = filed.value, each = [v?.notice?.off, ...v?.told?.rows.map((r) => r.off) ?? [], ...v?.questions.map((q) => q.off) ?? [], ...v?.tasks.map((r) => r.off) ?? []].filter((x) => !!x), n = each.length + cards.length;
  return (
    <Page ready={!!v}>
      <BackBar right={status.value?.moment} />
      {v && <Title note={v.line}>Waiting on you</Title>}
      {n > 1 && <div class="gutter clear-all"><Off all keys={each.flat()} cards={cards} title={COPY.things(n)} label={COPY.clearAll} /></div>}
      {v?.notice && <Told notice={v.notice} />}
      {v?.told && <section class="gutter"><h2 class="label">{COPY.keys.told}</h2><Rows>{v.told.rows.map((r) => { const end = r.off && <Off keys={r.off} title={r.name} />; return r.rows ? <CameIn key={r.id} row={r} rows={r.rows} end={end} /> : <ListRow key={r.id} row={r} end={end} />; })}</Rows><p class="second">{v.told.foot}</p></section>}
      <div class="bell-list">
        {v?.questions.map((q) => <Card key={q.id} q={q} />)}
        {cards.map((f) => (
          <section key={f.change} class="card question">
            <header class="with-undo"><div><p class="plan strong">{COPY.decided}</p><h2>{f.title}</h2></div><Undo change={f.change} /></header>
            {f.line && <p class="second">{f.line}</p>}
            <Off keys={[]} cards={[f]} title={f.title} />
          </section>
        ))}
        {v && v.tasks.length > 0 && <ul role="list" class="rows apart">{v.tasks.map((r) => <ListRow key={r.id} row={r} end={r.off && <Off keys={r.off} title={r.name} />} />)}</ul>}
        {gone.value.map((g) => <GoneLine key={g.id} g={g} />)}
      </div>
      {v && (v.notice || v.told || v.questions.length > 0) && <p class="foot">{COPY.offOnly}{v.told && ` ${COPY.offKeys}`}</p>}
      {v?.away && <details class="gutter put-away"><summary>{COPY.stillOpen(v.away.length)}</summary><div class="bell-list">{v.away.map((q) => <Card key={q.id} q={q} />)}</div></details>}
    </Page>
  );
}
