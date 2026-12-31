import { useSignal } from '@preact/signals';
import type { Out } from '@vidura/engine';
import { useEffect, useRef } from 'preact/hooks';
import { COPY } from '../../copy.ts';
import { run, status, useStill } from '../../engine.ts';
import { announce } from '../../parts/announce.tsx';
import { CalendarOffer, CalendarRead } from '../../parts/calendar-line.tsx';
import { DifferentCard } from '../../parts/different.tsx';
import { BackBar, Page, wide } from '../../parts/frame.tsx';
import { Chevron } from '../../parts/icons.tsx';
import { To } from '../../parts/link.tsx';
import { SevenDays } from '../../parts/seven-days.tsx';
import { movable, Timetable } from '../../parts/timetable.tsx';
import { Undo, useRefused, Voice } from '../../parts/words.tsx';
import { go } from '../../router.ts';
import { choose } from './choose.ts';
import { mondayOf, plus } from './days.ts';

/** The timetable. `beside`: on a laptop it stands beside a day, which is then the chosen one. */
export function WeekScreen({ day = status.value?.dayAt, beside }: { day?: string; beside?: boolean }) {
  return day ? <OneWeek day={day} beside={beside} /> : <Page ready={false}>{null}</Page>;
}
function OneWeek({ day, beside }: { day: string; beside?: boolean }) {
  const still = useStill('week', { day: mondayOf(day) }), what = useStill('different', { day: still?.out.days[0].day ?? mondayOf(day) }), turned = useRef(false), stood = useRef<{ v: Out<'week'>; d?: Out<'different'> } | undefined>(undefined);
  // On a phone the days of a week that is over come with what was different in it. Until they are there the week before stands whole, and never one week's days under another's name.
  const past = !!still?.out.days[6].past && !wide.value, held = past && what?.old && stood.current; if (still && !held) stood.current = { v: still.out, ...(what && !what.old ? { d: what.out } : {}) };
  const { v, d } = still && stood.current ? stood.current : {}, over = past && !!d?.days;
  // Another week is no other page: the arrow that was pressed stays under the finger, and whoever listens hears which week it is. Beside a day, that day is said already.
  const turn = (n: number) => { const to = plus(day, 7 * n); if (beside) choose(to); else { turned.current = true; go({ to: 'week', day: to }, { still: true, replace: true }); } };
  useEffect(() => { if (turned.current && v && !still?.old && !held) { turned.current = false; announce(v.title); } }, [v?.title, still?.old, held]);
  return (
    <Page ready={!!v && !still?.old && !held && (!past || !!d?.days)} date={v?.title}>
      {!wide.value && <BackBar right={COPY.timetable} />}
      {v && <header class="week-head"><h1 class="date" tabIndex={-1} data-lead>{v.title}</h1><CalendarRead v={v.calendar} />
        <div class="other-weeks"><button type="button" aria-label={COPY.weekBefore} onClick={() => { turn(-1); }}><Chevron to="left" /></button><button type="button" aria-label={COPY.weekAfter} onClick={() => { turn(1); }}><Chevron /></button></div>
        {(d?.line ?? v.line) && <Voice>{d?.line ?? v.line}</Voice>}</header>}
      {v && <CalendarOffer v={v.calendar} />}
      {over && d.days && <section class="card week-days past-days"><SevenDays days={d.days} /></section>}
      {v && !over && <Movable key={v.days[0].day} v={v} chosen={beside ? day : undefined} />}
      {v && <DifferentCard v={d} heading />}
    </Page>
  );
}
/** One week and what was moved in it. Another week starts afresh: an Undo never stands under a week it does not belong to. */
function Movable({ v, chosen }: { v: Out<'week'>; chosen?: string }) {
  const moved = useSignal<{ change?: string; line?: string } | undefined>(undefined), refused = useRefused();
  const move = async (id: string, to: string, at: string) => {
    const d = refused.told(await run({ do: 'move', id, day: to, at }));
    if (d.ok) moved.value = { change: d.change, line: d.line };
  };
  return (
    <>
      <Timetable week={v} chosen={chosen} onMove={wide.value ? move : undefined} />
      {moved.value?.change && <div class="gutter undo-row">{moved.value.line && <p class="undone">{moved.value.line}</p>}<Undo key={moved.value.change} change={moved.value.change} /></div>}
      {refused.line && <div class="gutter">{refused.line}</div>}
      {/* What has no day is on Tasks and under the day. Here stands only what has one (the owner, 31 December). */}
      {wide.value && matchMedia('(any-pointer: fine)').matches && v.days.some((d) => d.blocks.some(movable)) && <p class="foot">{COPY.drag}</p>}
    </>
  );
}
