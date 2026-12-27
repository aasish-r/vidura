// Track: goals with their lines, the medicines of today, what somebody asked to count, and the pages of one goal and one line. Every figure and every sentence is the engine's.
import { useSignal } from '@preact/signals';
import type { Done, Go, Out, Row } from '@vidura/engine';
import { COPY, NAMES } from '../../copy.ts';
import { run, useView } from '../../engine.ts';
import { announce } from '../../parts/announce.tsx';
import { Bars, Chart, Lane, Lanes, LineSpark, } from '../../parts/drawing.tsx';
import { BackBar, Page, TopBar } from '../../parts/frame.tsx';
import { Chevron } from '../../parts/icons.tsx';
import { To } from '../../parts/link.tsx';
import { back } from '../../router.ts';
import { aboutDose, DayRow, ListRow, MarkSaid, Rows, TaskRow, useMarks } from '../../parts/rows.tsx';
import { Button, Field, Forget, Pair, StillTested, Title, Undo, useRefused, useSaid, Voice } from '../../parts/words.tsx';
import { openPaper } from '../../save.ts';
import { send } from '../../say/say.ts';
import { offer } from '../../say/say-bar.tsx';

type Track = Out<'track'>;
type CardOf = Track['groups'][number]['cards'][number];

/** Three things to say where there is nothing yet. A tap puts the words in the say bar and sends nothing. */
export const Examples = ({ of }: { of: string[] }) => (of.length ? <ul role="list" class="rows ruled examples">{of.slice(0, 3).map((x) => <li key={x} class="row"><button type="button" class="row-in" onClick={() => void offer(x)}>{x}</button></li>)}</ul> : null);

/** A line with too few readings, or one balance that never moved, is a row: its name, and what there is. */
const cardRow = (k: CardOf): Row => ({ id: k.id, name: k.name, go: k.go, ...(k.tooFew ? { note: k.tooFew, right: [k.value, k.note].filter(Boolean).join(', ') } : { right: k.value, ...(k.note ? { note: k.note } : {}) }) });
const isLane = (k: CardOf) => !!k.drawing && !k.tooFew;

/** Everything that can be drawn, side by side under its goal, and the rest as rows. */
function AllLanes({ groups }: { groups: Track['groups'] }) {
  const drawn = groups.map((g) => ({ ...g, cards: g.cards.filter(isLane) })).filter((g) => g.cards.length), all = drawn.flatMap((g) => g.cards), rows = groups.flatMap((g) => g.cards).filter((k) => !isLane(k));
  return (
    <>
      {all[0]?.drawing && <Lanes of={all[0].drawing} groups={drawn.map((g) => ({ name: g.name, go: g.go, span: g.cards.length }))}>{all.map((k) => <Lane key={k.id} name={k.name} value={k.value} drawing={k.drawing!} go={k.go} />)}</Lanes>}
      {rows.length > 0 && <Rows>{rows.map((k) => <ListRow key={k.id} row={cardRow(k)} />)}</Rows>}
    </>
  );
}

/** A small heading, and rows under it, on one white card. */
export const RowCard = ({ title, rows }: { title?: string; rows: Row[] }) => (rows.length ? <section class="card row-card">{title && <h2 class="label">{title}</h2>}<Rows>{rows.map((r) => <ListRow key={r.id} row={r.time ? { ...r, time: undefined, right: [r.time.from, r.right].filter(Boolean).join(', ') } : r} />)}</Rows></section> : null);

export function TrackScreen() {
  const v = useView('track', {});
  return (
    <Page ready={!!v}>
      <TopBar />
      {v?.line ? <div class="line"><Voice heading>{v.line}</Voice></div> : v && <h1 class="hidden" tabIndex={-1} data-lead>{NAMES.track}</h1>}
      {v && (
        <div class="track track-goals">
          {!!v.medicines?.length && <div class="cards"><RowCard title={COPY.medicinesToday} rows={v.medicines} /></div>}
          <AllLanes groups={v.groups} />
          {v.rows.length > 0 && <Rows>{v.rows.map((r) => <ListRow key={r.id} row={r} />)}</Rows>}
          <Examples of={v.examples} />
        </div>
      )}
    </Page>
  );
}

/** A page whose thing was forgotten, or never was. */
export const Nothing = ({ name }: { name: string }) => <Title note={COPY.nothingHere}>{name}</Title>;

/** A goal's line, with how far it is and where it is going. */
const GoalCard = ({ k }: { k: CardOf }) => (
  <To place={k.go} class="card goal-card">
    <span class="card-head"><strong>{k.name}</strong><span class="second">{[k.value, k.of].filter(Boolean).join(' ')}</span></span>
    {k.tooFew ? <span class="second">{k.tooFew}</span> : k.drawing && <LineSpark drawing={k.drawing} name={k.drawing.said ?? k.name} now />}
    <span class="aim"><span>{k.aim}</span><Chevron /></span>
  </To>
);
/** A goal that is years away: its line stands as tall as on its own page, because a spark would hide how far it is. */
const FarGoal = ({ k }: { k: CardOf }) => (
  <section class="far-goal">
    <To place={k.go} class="far-head"><span class="second">{[k.value, k.of].filter(Boolean).join(' ')}</span><Chevron /></To>
    <Chart drawing={k.drawing!} />
  </section>
);
/** Which fund gives way when money is spent that no plan knew of. Moved here, with its Undo where the button was. */
function Giving({ g }: { g?: Out<'goal'>['giving'] }) {
  const did = useSignal<string | undefined>(undefined); if (!g) return null;
  const press = async () => { const d = await run({ do: 'edit', id: g.id, set: { givesWay: true } }); if (d.ok) { did.value = d.change; if (d.line) announce(d.line); } };
  return (
    <section class="gutter giving">
      <p class="second">{g.text}</p>
      {g.button ? <Button small onClick={() => void press()}>{g.button}</Button> : did.value && <Undo change={did.value} />}
    </section>
  );
}
export function GoalScreen({ at }: { at: Extract<Go, { to: 'goal' }> }) {
  const v = useView('goal', { id: at.id }), given = v ? [...v.given, ...v.notes] : [];
  return (
    <Page ready={!!v}>
      <BackBar right={v?.kind} />
      {v && !v.title && <Nothing name={NAMES.goal} />}
      {v?.title && (
        <>
          <Title>{v.title}</Title>
          {v.line && <div class="line under-title"><Voice>{v.line}</Voice></div>}
          <div class="cards">{v.cards.map((k) => (k.drawing?.years ? <FarGoal key={k.id} k={k} /> : <GoalCard key={k.id} k={k} />))}</div>
          <Giving key={at.id} g={v.giving} />
          {v.todo.length > 0 && <section class="gutter listed"><h2 class="label">{COPY.toDo}</h2><ul role="list" class="rows plain">{v.todo.map((r) => <TaskRow key={r.id} row={r} />)}</ul></section>}
          {given.length > 0 && <section class="gutter listed"><h2 class="label">{COPY.given}</h2><Rows>{given.map((r) => <ListRow key={r.id} row={r} />)}</Rows></section>}
        </>
      )}
    </Page>
  );
}

/** The coach's one step, with what it did. Its answer stands where the question was, with its Undo. */
function Step({ s, o }: { s?: Out<'line'>['step']; o?: Out<'line'>['offer'] }) {
  const did = useSignal<Done | undefined>(undefined);
  const press = async (id: string, key: string) => { const d = await run({ do: 'answer', id, key }); if (d.ok) did.value = d; if (d.ok && d.line) announce(d.line); return d; };
  if (did.value?.ok) return <section class="card step"><p>{did.value.line}</p>{did.value.change && <Undo change={did.value.change} />}</section>;
  return <>{s && (
    <section class="card step">
      <h2 class="label">{COPY.stepInPlay}</h2>
      <p class="step-is">{s.text}</p>
      <p class="step-moved"><span>{COPY.before} <strong>{s.before}</strong></span><span>{COPY.since} <strong class="plan">{s.since}</strong></span></p>
      <Voice>{s.line}</Voice>
      <Pair>{s.buttons.map((b, i) => <Button key={b.key} small look={i === 0 ? 'main' : 'plain'} onClick={() => void press(s.id, b.key)}>{b.label}</Button>)}</Pair>
      {s.today && <><p>{s.today.text}</p><Pair>{s.today.options.map((b) => <Button key={b.key} small onClick={() => void run({ do: 'answer', id: s.id, key: b.key }).then((d) => { if (d.line) announce(d.line); })}>{b.label}</Button>)}</Pair></>}
    </section>
  )}{o && <TryOne o={o} press={press} />}</>;
}
/** A step to try: at most two from the person's own records, each with its reason, and a field for their own words. Words that are no step but a bad moment go to the bar, where they are answered. */
function TryOne({ o, press }: { o: NonNullable<Out<'line'>['offer']>; press(id: string, key: string): Promise<Done> }) {
  const words = useSignal(''), wrong = useSignal<string | undefined>(undefined);
  const own = async () => { wrong.value = undefined; const text = words.value, d = await press(o.id, `own:${text}`); if (d.care) { words.value = ''; send(text); } else if (!d.ok) wrong.value = d.line; };
  return (
    <section class="card step">
      <Voice>{o.line}</Voice>
      {o.ideas.length > 0 && <ul role="list" class="plain ideas">{o.ideas.map((x) => <li key={x.key}><p class="step-is">{x.name}.</p><p class="second">{x.why}</p><Button small aria-label={`${o.take}: ${x.name}`} onClick={() => void press(o.id, x.key)}>{o.take}</Button></li>)}</ul>}
      <form class="ideas" onSubmit={(e) => { e.preventDefault(); void own(); }}><Field label={o.own.label} wrong={wrong.value} value={words.value} maxLength={120} autocomplete="off" onInput={(e) => { words.value = e.currentTarget.value; }} /><Button type="submit" small>{o.own.button}</Button></form>
      {o.rest && <Button look="text" onClick={() => void press(o.id, 'rest')}>{o.rest}</Button>}
    </section>
  );
}
/** What a medicine repeats by, and the quiet way to end it. What came of it stands here until the page is left, with the way back. */
function Hours({ hours = [] }: { hours?: Out<'line'>['hours'] }) {
  const did = useSignal<{ change?: string; said?: string }>({}), refused = useRefused(), { line, say } = useSaid();
  const stop = async (id: string) => { did.value = {}; const d = refused.told(await run({ do: 'stop', id })); if (d.ok) { did.value = { change: d.change, said: d.line }; if (d.line) say(d.line); } };
  if (!hours.length && !did.value.change) return null;
  return (
    <section class="gutter listed repeats">
      {hours.length > 0 && <><h2 class="label">{COPY.itsHours}</h2><ul role="list" class="rows ruled">{hours.map((h) => <li key={h.id} class="row list-row"><div class="row-in"><span class="name">{h.name}</span></div><Button look="text" aria-label={`${h.stop}: ${h.name}`} onClick={() => void stop(h.id)}>{h.stop}</Button></li>)}</ul></>}
      {did.value.said && <p class="undone" tabIndex={-1} ref={line}>{did.value.said}</p>}
      {did.value.change && <Undo key={did.value.change} change={did.value.change} look="text" onDone={() => { did.value = { change: did.value.change }; }} />}
      {refused.line}
    </section>
  );
}
/** The paper itself, as it was handed over. */
function OpenPaper({ of }: { of: { id: string; name: string } }) {
  const said = useSignal(''); return <><Button onClick={() => { void openPaper(of.id).then((x) => { said.value = x; if (x) announce(x); }); }}>{of.name}</Button>{said.value && <p class="second">{said.value}</p>}</>;
}
export function LineScreen({ at }: { at: Extract<Go, { to: 'line' }> }) {
  const v = useView('line', { id: at.id }); useMarks(at.id);
  return (
    <Page ready={!!v} look={aboutDose(v)}>
      <BackBar right={v?.parent && <To place={v.parent.go}>{v.parent.name}</To>} />
      {v && !v.title && <Nothing name={NAMES.line} />}
      {v?.title && (
        <>
          <Title note={v.text}>{v.title}</Title>
          {v.note && <p class="gutter second">{v.note}</p>}
          {v.doses && <section class="gutter listed"><h2 class="label">{COPY.thisDay}</h2><ul role="list" class="rows ruled">{v.doses.map((r) => <DayRow key={r.id} row={r} marks />)}</ul><MarkSaid /></section>}
          <div class="cards">
            {v.drawing && <Chart drawing={v.drawing} />}
            {v.asks?.map((r) => <section key={r.id} class="card row-card waits"><Rows><ListRow row={r} lead={<i class="dot-waits" />} /></Rows></section>)}
            <Step key={at.id} s={v.step} o={v.offer} />
          </div>
          {v.values && v.values.length > 0 && <section class="titled"><RowCard rows={v.values} /></section>}
          {v.open && <div class="gutter open-paper"><OpenPaper of={v.open} /></div>}
          {v.broke?.bars && <section class="gutter listed"><h2 class="label">{v.broke.title}</h2><Bars bars={v.broke.bars} /></section>}
          {v.kinds && <section class="gutter listed"><h2 class="label">{v.kindsTitle}</h2><Bars bars={v.kinds} /></section>}
          {!v.drawing && v.list.length > 0 && <section class="gutter listed"><h2 class="label">{COPY.figures}</h2><Rows>{v.list.map((x) => <ListRow key={x.when} row={{ id: x.when, name: x.when, right: x.value }} />)}</Rows></section>}
          <Hours key={`${at.id} hours`} hours={v.hours} />
          {v.forget && <div class="gutter under note-under"><Forget key={at.id} look="text" ask={v.forget.ask} onYes={async () => { const d = await run({ do: 'forget', id: v.forget!.id }); if (d.ok) back(); return d; }} /></div>}
          {v.testing && <StillTested line={v.testing} />}
        </>
      )}
    </Page>
  );
}
