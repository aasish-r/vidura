// One day: dark sleep at both ends, and "now" between what happened and what is planned.

import { useSignal } from '@preact/signals';
import type { Go, Out, Row } from '@vidura/engine';
import type { FunctionComponent } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { COPY } from '../../copy.ts';
import { run, status, useStill, useView } from '../../engine.ts';
import { Page, TopBar, wide } from '../../parts/frame.tsx';
import { CalendarOffer, CalendarRead } from '../../parts/calendar-line.tsx';
import { Chevron } from '../../parts/icons.tsx';
import { To } from '../../parts/link.tsx';
import { MakeTask, MayGo, NoRing } from '../../parts/leave.tsx';
import { announce } from '../../parts/announce.tsx';
import { OfferCard, useAsks } from '../../parts/offer.tsx';
import { useWent } from '../../parts/delete.tsx';
import { DayRow, ListRow, NowRow, Rows, SleepBand, StripRow, useMarks } from '../../parts/rows.tsx';
import { Button, Pair, Said, useRefused, Voice } from '../../parts/words.tsx';
import { go, place } from '../../router.ts';
import type { Place } from '../../routes.ts';
import { send } from '../../say/say.ts';
import { offer } from '../../say/say-bar.tsx';
import { withGone } from '../tasks/ticked.ts';
import { toToday } from '../week/choose.ts';

type Day = Out<'day'>;

/** Under today, folded to the next day until it is opened. A day opens on a tap; the timetable shows them all. */
function RestOfWeek({ rest, day, calendar }: { rest: NonNullable<Day['rest']>; day: string; calendar: Day['calendar'] }) {
  const open = useSignal(kept.open), head = useRef<HTMLDivElement>(null);
  const unfold = () => {
    kept.open = open.value = true;
    requestAnimationFrame(() => document.querySelector('[data-now]')?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }));
  };
  const shown = open.value ? rest.rows : rest.rows.slice(0, 1), next = rest.next;
  return (
    <section class="rest" ref={head} aria-labelledby="rest">
      <div class="rest-head">
        <h2 id="rest">{COPY.restOfWeek}</h2>
        {open.value
          ? <To place={{ to: 'week', day }}>{COPY.timetable} <Chevron /></To>
          : <button type="button" aria-expanded="false" onClick={unfold}>{rest.text} <Chevron to="down" /></button>}
      </div>
      <CalendarRead v={calendar} /><CalendarOffer v={calendar} />
      <ul role="list" class="rows plain">{shown.map((r) => <StripRow key={r.id} row={r} />)}</ul>
      {open.value && next && (
        <div class="next-week">
          <p>{next.name}<span class="note">{next.text}</span></p>
          {next.button && <Button look="text" class="place-them" onClick={() => next.say && send(next.say)}>{next.button} <Chevron /></Button>}
        </div>
      )}
    </section>
  );
}
/** Folded or not is remembered while the app is open, so coming back finds the page as it was. */
const kept = { open: false };

/** One question, its buttons, and why one of them could not be followed here. */
const HourAsked = ({ q }: { q: NonNullable<Day['asks']>[number] }) => { const refused = useRefused(), press = (key: string) => { if (key === 'look') go({ to: 'turn', id: q.id }); else void (q.stays ? run({ do: 'choose', turn: q.id, key }).then((d) => { if (d.ok && d.line) announce(d.line); return d; }) : answerHour(q.id, key, q.notice)).then((d) => { if (!d.ok && d.line) refused.say(d.line); }); }; return (
  <div><p class="label" dir="auto">{q.said}</p><Voice>{q.text}</Voice><Pair>{q.options.map((o) => <Button key={o.key} small onClick={() => press(o.key)}>{o.label}</Button>)}</Pair>{refused.line}</div>
); };
/** What waits for an answer stands on top of today until it has one. With the card of a medicine nothing counts as taken or missed before that. */
const Asks = ({ asks }: { asks: NonNullable<Day['asks']> }) => { useAsks(); return (
  <section class="gutter-card asks about-dose" aria-label={COPY.asksYou}>
    {asks.map((q) => <HourAsked key={q.id} q={q} />)}
    {asks.some((q) => q.mayRing) && <NoRing />}
  </section>
); };
/** The answer has its page, with what was done and its Undo: a dose that begins tomorrow is nowhere on today. */
const answerHour = async (turn: string, key: string, notice?: true) => { const d = await run({ do: 'choose', turn, key }); if (d.ok && d.line) announce(d.line); if (d.ok) go(notice ? { to: 'bell' } : { to: 'turn', id: turn }); return d; };

/** The card of a focus, and its offer. Fetched for whoever has one, so that no opening pays for it. */
type FocusOf = Pick<Day, 'focus' | 'begin'>;
function FocusLater(x: FocusOf) {
  const [Here, came] = useState<FunctionComponent<FocusOf>>(); useEffect(() => { let here = true; void import('./focus.tsx').then((m) => { if (here) came(() => m.FocusParts); }, () => { /* the line above it says what runs, and the next opening asks again */ }); return () => { here = false; }; }, []);
  return Here ? <Here {...x} /> : null;
}

/** The first day has no band for a night that Vidura did not see. A week with nothing in it is not drawn. */
export function DayBody({ v, day, head = true }: { v: Day; day: string; head?: boolean }) {
  const slept = v.sleptBefore, { by, stays } = useWent(day, v.whichDel), was = useRef<Pick<Day, 'above' | 'today' | 'below'> & { putOff: Row[] }>({ above: [], today: [], putOff: [], below: [] }); useMarks(day);
  // What was deleted here keeps its place until the day is opened again.
  const all = { above: withGone(was.current.above, v.above, stays), today: withGone(was.current.today, v.today, stays), putOff: withGone(was.current.putOff, v.putOff ?? [], stays), below: withGone(was.current.below, v.below, stays) }; was.current = all;
  return (
    <>
      {head && <DayHead v={v} />}
      {v.doubts?.map((d) => <section key={d.id} class="card stack doubt" aria-label={d.line}><Voice>{d.line}</Voice><p class="second">{d.at}. {d.note}</p><To place={d.go} class="button firm small">{d.show}</To></section>)}
      {v.agree && <MayGo words={v.agree} />}
      {v.asks && <Asks asks={v.asks} />}
      {(v.focus || (v.begin && !v.asks && !v.doubts)) && <FocusLater focus={v.focus} begin={v.focus ? undefined : v.begin} />}
      {head && v.isToday && !v.doubts && <OfferCard />}
      <div class="day">
        {head && slept && <SleepBand parts={[slept.text, slept.up]} known={slept.known} go={slept.go} />}
        <ol role="list" class="rows plain">
          {all.above.map((r) => <DayRow key={r.id} row={r} marks by={by} />)}
          {v.now && <NowRow at={v.now} />}
          {v.waiting?.map((w) => <li key={w.id} class="unread"><Said>{w.text}</Said><p class="label">{w.note}</p>{w.held && <MakeTask turn={w.id} />}</li>)}
          {all.today.map((r) => <DayRow key={r.id} row={r} when={v.isToday ? COPY.today : COPY.anyTime} marks by={by} />)}
          {all.putOff.map((r) => <DayRow key={r.id} row={r} when={COPY.anyTime} marks by={by} />)}
          {all.below.map((r) => <DayRow key={r.id} row={r} marks by={by} />)}
        </ol>
        {!head && v.empty && <Voice>{v.empty}</Voice>}
        {v.sleepAfter && <SleepBand parts={[v.sleepAfter.text, v.sleepAfter.note]} />}
        {v.could && <p class="for-day"><span>{COPY.say} </span><button type="button" onClick={() => void offer(v.could!)}>{v.could}</button></p>}
        {v.words && <Rows><ListRow row={{ id: 'words', name: COPY.allYouSaid, go: v.words }} /></Rows>}
        {/* On a laptop the week stands beside the day, and has the line itself. */}
        {!wide.value && (v.rest?.rows.some((r) => r.note) ? <RestOfWeek rest={v.rest} day={day} calendar={v.calendar} /> : <><CalendarRead v={v.calendar} /><CalendarOffer v={v.calendar} /></>)}
      </div>
    </>
  );
}

/** The date stays under the bar while the day scrolls; Vidura's line goes with the page. */
export const DayHead = ({ v }: { v: Day }) => (
  <>
    <h1 class="date" tabIndex={-1} data-lead><span class="which">{v.title}{v.away && `, ${v.away}`}</span></h1>
    {!v.isToday && <div class="gutter to-today"><To place={{ to: 'today' }} open={() => { toToday(); }}>{COPY.toToday}</To></div>}
    {status.value?.forgets && v.isToday && <p class="foot">{COPY.forgets}</p>}
    {(v.line ?? v.empty) && <div class="day-line"><Voice>{v.line ?? v.empty}</Voice></div>}
    {v.offer && <div class="gutter day-offer"><To place={v.offer.go} class="button plain small">{v.offer.label}</To></div>}
    {v.loose && <div class="gutter"><Rows>{v.loose.map((r) => <ListRow key={r.id} row={r} />)}</Rows></div>}
  </>
);

/** A long morning is scrolled away, so that now stands a third of the way down. A short one is left whole. */
const atNow = (page: HTMLElement) => {
  const now = page.querySelector('[data-now]')?.getBoundingClientRect().top;
  return now !== undefined && now > innerHeight / 2 ? now + scrollY - innerHeight / 3 : 0;
};

export function DayScreen({ at }: { at: Extract<Place, { to: 'today' | 'day' }> }) {
  const day = at.to === 'day' ? at.day : status.value?.dayAt;
  return day ? <OneDay day={day} /> : <Page ready={false}><TopBar />{null}</Page>;
}
/** Until the chosen day is there the one before it stands, and then it changes with one short movement, from the side where it lies in the week (look/wide.css). */
function OneDay({ day }: { day: string }) {
  const still = useStill('day', { day }), v = still?.out, shown = still?.input.day, stands = useRef<{ day: string; way?: 'later' | 'earlier' } | undefined>(undefined), was = stands.current;
  if (shown && was?.day !== shown) stands.current = { day: shown, ...(was ? { way: shown > was.day ? 'later' : 'earlier' } : {}) };
  const way = stands.current?.way;
  // Whoever listens hears which day stands there now, and what it says. On a phone the new page is read from its first line.
  useEffect(() => { if (wide.value && way && v && (place.value.to === 'day' || place.value.to === 'today')) announce([`${v.title}, ${v.away ?? COPY.today}.`, v.line ?? v.empty ?? ''].join(' ').trim()); }, [shown]);
  return <Page ready={!!v && !still?.old} date={v?.title} opening={wide.value ? undefined : atNow}><TopBar />{v && shown && (wide.value ? <div key={shown} class={`one-day ${way ?? ''}`}><DayBody v={v} day={shown} /></div> : <DayBody key={shown} v={v} day={shown} />)}</Page>;
}

/** How a day closed, and the morning that opens under it. */
export function NightScreen({ at }: { at: Extract<Go, { to: 'night' }> }) {
  const night = useView('night', { day: at.day });
  return <Page ready={!!night} date={night?.title}><TopBar />{night && <Closed night={night} />}</Page>;
}
function Closed({ night }: { night: Out<'night'> }) {
  const v = useView('day', { day: night.next });
  // On a laptop today stands at the left already, with the night before it, and is not drawn twice.
  const shown = wide.value && night.next === status.value?.dayAt, slept = shown ? undefined : v?.sleptBefore, Name = shown ? 'h1' as const : 'h2' as const;
  return (
    <>
      <div class={shown ? 'day closed alone' : 'day closed'}>
        {night.last && <ol role="list" class="rows plain"><DayRow row={night.last} /></ol>}
        {(night.parts.length > 0 || night.words) && (
          <section class="card note-card" aria-labelledby="closed">
            <Name id="closed" {...(shown ? { tabIndex: -1, 'data-lead': true } : {})}>{night.title}</Name>
            {night.parts.map((p) => <div key={p.key} class={`part about-${p.key}`}><h3>{p.label}</h3><p>{p.text}</p></div>)}
            {night.words && (
              <To place={night.words.go} class="part own-words">
                <span class="own-head"><span>{COPY.yourWords}</span><span>{COPY.allYouSaid} <Chevron /></span></span>
                <p dir="auto">{night.words.text}</p>
              </To>
            )}
          </section>
        )}
        {slept && <SleepBand parts={[slept.out, slept.text, slept.up]} known={slept.known} />}
      </div>
      {v && !shown && <DayHead v={v} />}
      {v && !shown && <DayBody v={v} day={night.next} head={false} />}
    </>
  );
}
