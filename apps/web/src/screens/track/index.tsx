// Track: goals, money, body and time, and the pages of one goal and one line. Every figure and every sentence is the engine's.
import { MemoryRows } from '../notes/memory.tsx';
import { signal, useSignal } from '@preact/signals';
import { useEffect } from 'preact/hooks';
import type { Done, Drawing, Go, Out, Row } from '@vidura/engine';
import { COPY, NAMES, PAGES } from '../../copy.ts';
import { run, useView } from '../../engine.ts';
import { announce } from '../../parts/announce.tsx';
import { back } from '../../router.ts';
import { Delete, Gone } from '../../parts/delete.tsx';
import { AddLane, Bars, Chart, Lane, Lanes, LineSpark, Weeks } from '../../parts/drawing.tsx';
import { BackBar, Page, SubWords, TopBar } from '../../parts/frame.tsx';
import { Examples } from '../../parts/examples.tsx';
import { Chevron, PlusIcon } from '../../parts/icons.tsx';
import { To } from '../../parts/link.tsx';
import { MailBehind } from '../../parts/mail-behind.tsx';
import { Past } from '../../parts/past.tsx';
import { byPhone, elsewhere, mailClient } from '../../google-on.ts';
import { aboutDose, DayRow, ListRow, MarkSaid, Rows, TaskRow, useMarks } from '../../parts/rows.tsx';
import { Button, Field, Forget, Pair, StillTested, Title, Undo, useRefused, useSaid, Voice } from '../../parts/words.tsx';
import { FileChip } from '../../parts/file.tsx';
import { AppsLater, AskLater, TimeLater, WeekLater } from './begin.tsx';
import { EntryRow } from './entry.tsx';
import { Mailed } from './mailed.tsx';
import { reading } from '../../mail-said.ts';
import { handOver, offer } from '../../say/say-bar.tsx';

type Track = Out<'track'>;
type CardOf = Track['groups'][number]['cards'][number];
type PageName = NonNullable<Track['page']>;

/** What lies in an account and never moved is a row: its name, and what there is. */
const cardRow = (k: CardOf): Row => ({ id: k.id, name: k.name, go: k.go, right: k.value, ...(k.note ? { note: k.note } : {}) });
const isLane = (k: CardOf) => !!k.drawing && !k.weeks;

/** Everything that can be drawn, side by side under its goal, and the rest as rows. */
function AllLanes({ groups, frame, add }: { groups: Track['groups']; frame?: Drawing; add?: Go }) {
  const drawn = groups.map((g) => ({ ...g, cards: g.cards.filter(isLane) })).filter((g) => g.cards.length), all = drawn.flatMap((g) => g.cards), rows = groups.flatMap((g) => g.cards).filter((k) => !isLane(k) && !k.weeks);
  return (
    <>
      {(all[0]?.drawing ?? frame) && <Lanes of={(all[0]?.drawing ?? frame)!} groups={drawn.map((g) => ({ name: g.name, go: g.go, span: g.cards.length }))}>{drawn.flatMap((g) => g.cards.map((k) => <Lane key={k.id} name={k.name} value={k.value} drawing={k.drawing!} go={k.go} empty={k.empty} named={g.cards.length === 1 && g.name === k.name} />))}{add && frame && !all.length && <AddLane go={add} now={frame.now} />}</Lanes>}
      {rows.length > 0 && <Rows>{rows.map((k) => <ListRow key={k.id} row={cardRow(k)} />)}</Rows>}
    </>
  );
}

const Goals = ({ v }: { v: Track }) => <><AllLanes groups={v.groups} frame={v.frame} add={{ to: 'track', page: 'goals', add: 'goal' }} />{v.rows.length > 0 && <Rows>{v.rows.map((r) => <ListRow key={r.id} row={r} />)}</Rows>}</>;

/** Where bank mail stands, always at the same place. Fetched only where mail can be read, or where another address of ours can. */
const mailHere = !!mailClient || byPhone;
function BankMail() {
  const Its = useSignal<typeof import('./mail-card.tsx')['MailCard'] | undefined>(undefined); useEffect(() => { if (mailHere || elsewhere) void import('./mail-card.tsx').then((m) => { Its.value = m.MailCard; }).catch(() => { /* its row under "What Vidura reads" is still there */ }); }, []);
  const C = Its.value; return C ? <C hand={handOver} /> : null;
}
/** A question about a name is fetched when there is one. It stays afterwards: what came of the answer stands in it. */
const asksNames = signal<typeof import('./name-ask.tsx')['NameAsk'] | undefined>(undefined);
function NameAsk(p: { of?: Out<'line'>['name']; next?: true }) {
  useEffect(() => { if (p.of) void import('./name-ask.tsx').then((m) => { asksNames.value = m.NameAsk; }).catch(() => { /* it is asked again the next time the page is opened */ }); }, [!p.of]);
  const It = asksNames.value; return It ? <It {...p} /> : null;
}
function Money({ v }: { v: Track }) {
  const lines = v.groups.filter((g) => !g.name), drawn = lines.some((g) => g.cards.some(isLane));
  return (
    <>
      <BankMail />
      <AllLanes groups={lines} />
      {/* Where mail can be read, its card offers a statement too, and nothing asks for one a second time. */}{v.past?.ask && !mailHere && <div class="cards"><Past p={v.past} hand={handOver} /></div>}
      {!drawn && v.coming.length > 0 && <section><h2 class="label">{COPY.comingUp}</h2><Rows>{v.coming.map((r) => <ListRow key={r.id} row={r} />)}</Rows></section>}
      {(v.went || v.last || v.name) && <div class="gutter entries">
        {v.went && <section><h2 class="label">{v.went.title}</h2><Bars bars={v.went.bars} />{v.went.note && <p class="second">{v.went.note}</p>}</section>}
        {!reading.value && <NameAsk of={v.name} next />}
        {v.last && <section><h2 class="label">{v.last.title}</h2><ul role="list">{v.last.rows.map((r) => <EntryRow key={r.id} row={r} />)}</ul></section>}
      </div>}
      {v.rows.length > 0 && <Rows>{v.rows.map((r) => <ListRow key={r.id} row={r} />)}</Rows>}
    </>
  );
}

/** A small heading, and rows under it, on one white card. */
export const RowCard = ({ title, rows }: { title?: string; rows: Row[] }) => (rows.length ? <section class="card row-card">{title && <h2 class="label">{title}</h2>}<Rows>{rows.map((r) => <ListRow key={r.id} row={r.time ? { ...r, time: undefined, right: [r.time.from, r.right].filter(Boolean).join(', ') } : r} />)}</Rows></section> : null);

function Body({ v }: { v: Track }) {
  const lines = v.groups.filter((g) => !g.name), counted = lines.flatMap((g) => g.cards).filter((k) => k.weeks), rest = lines.map((g) => ({ ...g, cards: g.cards.filter((k) => !k.weeks) })).filter((g) => g.cards.length);
  return (
    <div class="cards">
      {counted.map((k) => (
        <section key={k.id} class="card counted">
          <div class="card-head"><h2><To place={k.go}>{k.name}</To></h2><span class="second">{k.value}</span></div>
          <Weeks weeks={k.weeks!} months={k.months} />
          {k.note && <p class="second">{k.note}</p>}
        </section>
      ))}
      {/* What is not connected yet is asked first. That nothing was there is told below the lanes. */}
      {v.past?.ask && <Past p={v.past} body />}
      {rest.length > 0 && <section class="card lines-card"><AllLanes groups={rest} /></section>}
      {v.labs && <section class="card lines-card labs-card" aria-label={COPY.labs}><AllLanes groups={[{ cards: v.labs.cards }]} />{v.labs.row && <Rows>{<ListRow row={v.labs.row} />}</Rows>}</section>}
      {!v.past?.ask && <Past p={v.past} body />}
      <RowCard title={COPY.medicinesToday} rows={v.medicines ?? []} />
      {v.coming.length ? <RowCard title={COPY.bodyAhead} rows={v.coming} /> : <section class="card row-card"><h2 class="label">{COPY.bodyAhead}</h2><p class="second">{COPY.noBodyAhead}</p></section>}
      {v.rows.map((r) => (r.note ? <section key={r.id} class="card row-card"><h2 class="label">{r.name}</h2><Rows><ListRow row={{ ...r, name: r.note, note: undefined }} /></Rows></section> : <RowCard key={r.id} rows={[r]} />))}
    </div>
  );
}

const Time = ({ v, without = [] }: { v: Track; without?: string[] }) => (
  <div class="cards">
    {v.groups.filter((g) => !g.name).flatMap((g) => g.cards).filter((k) => !without.includes(k.id)).map((k) => (
      <To key={k.id} place={k.go} class="card spark-card">
        <span><strong>{k.name}</strong><span class="second">{[k.value, k.note].filter(Boolean).join('. ')}</span></span>
        {k.drawing && <LineSpark drawing={k.drawing} name={k.drawing.said ?? k.name} />}
      </To>
    ))}
  </div>
);

const PARTS = { goals: Goals, money: Money, body: Body, time: Time };
export function TrackScreen({ at }: { at: Extract<Go, { to: 'track' }> }) {
  const v = useView('track', at.page ? { page: at.page } : {}), page: PageName = v?.page ?? at.page ?? 'goals', Part = PARTS[page], kept = v?.groups.filter((g) => g.name && page !== 'goals' || g.cards.some((k) => k.id.startsWith('card:'))) ?? [];
  if (at.add === 'apps') return <AppsLater />;
  if (at.add === 'week') return <WeekLater />;
  if (at.add) return <AskLater at={at} asks={v?.asks} />;
  if (v && page === 'time') return <TimeLater v={v} lines={(without) => <Time v={v} without={without} />} />;
  const none = page === 'goals' && !!v && !v.groups.length;
  return (
    <Page ready={!!v}>
      <TopBar />
      {v && <SubWords now={page} to={(k) => ({ to: 'track', page: k })} items={(v.pages ?? []).map((k) => ({ key: k, name: PAGES[k] }))} />}
      {none ? <div class="line"><Voice heading>{COPY.begin.noGoal}</Voice></div> : v?.line ? <div class="line"><Voice heading>{v.line}</Voice></div> : v && <h1 class="hidden" tabIndex={-1} data-lead>{PAGES[page]}</h1>}
      {v && (
        /* With a name of its own: when the sentence above it came or went, that one took its place, and what stood open on it was gone. */
        <div key={page} class={`track track-${page}`}>
          <Part v={{ ...v, groups: v.groups.filter((g) => !kept.includes(g)) }} />
          {kept.map((g) => <section key={g.name}><h2 class="label">{g.name}</h2><Rows>{g.cards.map((k) => <ListRow key={k.id} row={cardRow(k)} />)}</Rows></section>)}
          {page === 'goals' && v.groups.length > 0 && <To place={{ to: 'track', page, add: 'goal' }} class="track-more"><PlusIcon />{COPY.begin.goal}</To>}
        </div>
      )}
    </Page>
  );
}

/** A page whose thing was forgotten, or never was. */
export const Nothing = ({ name }: { name: string }) => <Title note={COPY.nothingHere}>{name}</Title>;

/** A goal's line, with how far it is and where it is going. */
const GoalCard = ({ k, named }: { k: CardOf; named?: boolean }) => (
  <To place={k.go} class="card goal-card">
    <span class="card-head"><strong class={named ? 'hidden' : undefined}>{k.name}</strong><span class="second">{[k.value, k.of].filter(Boolean).join(' ')}</span></span>
    {k.drawing && <LineSpark drawing={k.drawing} name={k.drawing.said ?? k.name} now />}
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
/** "About how long did it take?" One tap or Skip, and what was answered stands here with its Undo. */
function Took({ q }: { q?: Out<'goal'>['took'] }) {
  const did = useSignal<Done | undefined>(undefined), refused = useRefused();
  if (did.value) return <section class="card took"><p>{did.value.line}</p>{did.value.change && <Undo change={did.value.change} onDone={() => { did.value = undefined; }} />}</section>;
  return q ? <section class="card took"><p class="second">{q.done}</p><h2>{q.text}</h2><div class="took-ways">{q.options.map((o) => <Button key={o.minutes} small onClick={() => void run({ do: 'took', id: q.id, minutes: o.minutes }).then((d) => { refused.told(d); if (d.ok) did.value = d; })}>{o.label}</Button>)}</div><p class="second">{q.note}</p>{refused.line}</section> : null;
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
          {v.yet?.cards && <div class="cards"><section class="card goal-card empty"><p class="second">{v.yet.cards}</p></section></div>}
          <div class="cards">{v.cards.map((k) => (k.drawing?.years ? <FarGoal key={k.id} k={k} /> : <GoalCard key={k.id} k={k} named={v.cards.length === 1 && k.name === v.title} />))}</div>
          <Giving key={at.id} g={v.giving} />
          <section class="gutter listed"><h2 class="label">{COPY.toDo}</h2>{v.yet?.todo ? <p class="second">{v.yet.todo}</p> : <ul role="list" class="rows plain">{v.todo.map((r) => <TaskRow key={r.id} row={r} />)}</ul>}</section>
          <section class="gutter listed"><h2 class="label">{COPY.given}</h2>{v.yet?.given ? <p class="second">{v.yet.given}</p> : <Rows>{given.map((r) => <ListRow key={r.id} row={r} />)}</Rows>}</section>
          {v.memories && <MemoryRows of={v.memories} title={COPY.whatIRemember} />}
          <Took key={`took-${at.id}`} q={v.took} />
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
  const own = async () => { wrong.value = undefined; const text = words.value, d = await press(o.id, `own:${text}`); if (!d.ok) wrong.value = d.line; };
  return (
    <section class="card step">
      <Voice>{o.line}</Voice>
      {o.ideas.length > 0 && <ul role="list" class="plain ideas">{o.ideas.map((x) => <li key={x.key}><p class="step-is">{x.name}.</p><p class="second">{x.why}</p><Button small aria-label={`${o.take}: ${x.name}`} onClick={() => void press(o.id, x.key)}>{o.take}</Button></li>)}</ul>}
      <form class="ideas" onSubmit={(e) => { e.preventDefault(); void own(); }}><Field label={o.own.label} wrong={wrong.value} value={words.value} maxLength={120} autocomplete="off" onInput={(e) => { words.value = e.currentTarget.value; }} /><Button type="submit" small>{o.own.button}</Button></form>
      {o.rest && <Button look="text" onClick={() => void press(o.id, 'rest')}>{o.rest}</Button>}
    </section>
  );
}
/** One that is taken when it is needed: a tap says that it was taken now, and the way back stands beside it. */
function TookIt({ id, label }: { id: string; label: string }) {
  const did = useSignal<string | undefined>(undefined), busy = useSignal(false), refused = useRefused(), press = async () => { if (busy.value) return; busy.value = true; try { const d = refused.told(await run({ do: 'tick', id, done: true })); if (d.change) did.value = d.change; } finally { busy.value = false; } };
  return <div class="gutter under took-it"><Button disabled={busy.value} onClick={() => void press()}>{label}</Button>{did.value && <Undo key={did.value} change={did.value} look="text" onDone={() => { did.value = undefined; }} />}{refused.line}</div>;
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
export function LineScreen({ at }: { at: Extract<Go, { to: 'line' }> }) {
  const v = useView('line', { id: at.id }), gone = useSignal<{ id: string; d: Done } | undefined>(undefined); useMarks(at.id);
  // What was just deleted, in the place of the page, with the way back.
  if (gone.value?.id === at.id) return <Page ready><BackBar /><div class="gutter-card"><Gone page d={gone.value.d} onBack={() => { gone.value = undefined; }} /></div></Page>;
  return (
    <Page ready={!!v} look={aboutDose(v)}>
      <BackBar above={v?.parent?.name} right={v?.parent && <To place={v.parent.go}>{v.parent.name}</To>} />
      {v && !v.title && <Nothing name={NAMES.line} />}
      {v?.title && (
        <>
          <Title note={v.text}>{v.title}</Title>
          {v.mails && <div class="gutter">{v.mails.map((m, i) => <MailBehind key={`${at.id} ${i}`} of={m} />)}</div>}
          {v.note && <p class="gutter second">{v.note}</p>}
          {v.doses && <section class="gutter listed"><h2 class="label">{COPY.thisDay}</h2><ul role="list" class="rows ruled">{v.doses.map((r) => <DayRow key={r.id} row={r} marks />)}</ul><MarkSaid /></section>}
          {v.needed && <TookIt key={`${at.id} took`} id={at.id} label={v.needed} />}
          <div class="cards">
            {v.drawing && <Chart drawing={v.drawing} />}
            {v.asks?.map((r) => <section key={r.id} class="card row-card waits"><Rows><ListRow row={r} lead={<i class="dot-waits" />} /></Rows></section>)}
            <Step key={at.id} s={v.step} o={v.offer} />
          </div>
          {v.values && v.values.length > 0 && <section class="titled"><RowCard rows={v.values} /></section>}
          {v.open && <div class="gutter open-paper"><FileChip key={v.open.id} of={v.open} /></div>}
          {v.broke?.bars && <section class="gutter listed"><h2 class="label">{v.broke.title}</h2><Bars bars={v.broke.bars} /></section>}
          {v.kinds && <section class="gutter listed"><h2 class="label">{v.kindsTitle}</h2><Bars bars={v.kinds} /></section>}
          {!v.drawing && v.list.length > 0 && <section class="gutter listed"><h2 class="label">{COPY.figures}</h2><Rows>{v.list.map((x) => <ListRow key={x.when} row={{ id: x.when, name: x.when, right: x.value }} />)}</Rows></section>}
          <Hours key={`${at.id} hours`} hours={v.hours} />
          {v.testing && <StillTested line={v.testing} />}
          {v.links && <div class="gutter quiet-links"><Rows>{v.links.map((r) => <ListRow key={r.id} row={r} />)}</Rows></div>}
          <NameAsk key={`${at.id} name`} of={v.name} />
          <Mailed key={`${at.id} mailed`} of={v.mailed} />
          {v.del && <div class="gutter under note-under"><Delete key={at.id} ask="" ways={v.del} onGone={(d) => { gone.value = { id: at.id, d }; }} /></div>}
          {v.forget && <div class="gutter under note-under"><Forget key={at.id} look="text" ask={v.forget.ask} onYes={async () => { const d = await run({ do: 'forget', id: v.forget!.id }); if (d.ok) back(); return d; }} /></div>}
        </>
      )}
    </Page>
  );
}
