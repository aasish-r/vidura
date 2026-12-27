import { useSignal } from '@preact/signals';
import type { Out } from '@vidura/engine';
import { COPY } from '../../copy.ts';
import { run, status, useStill } from '../../engine.ts';
import { CalendarOffer, CalendarRead } from '../../parts/calendar-line.tsx';
import { BackBar, Page, wide } from '../../parts/frame.tsx';
import { To } from '../../parts/link.tsx';
import { Timetable } from '../../parts/timetable.tsx';
import { Undo, useRefused, Voice } from '../../parts/words.tsx';
import { mondayOf } from './days.ts';

/** The timetable. `beside`: on a laptop it stands beside a day, which is then the chosen one. */
export function WeekScreen({ day = status.value?.dayAt, beside }: { day?: string; beside?: boolean }) {
  return day ? <OneWeek day={day} beside={beside} /> : <Page ready={false}>{null}</Page>;
}
function OneWeek({ day, beside }: { day: string; beside?: boolean }) {
  const still = useStill('week', { day: mondayOf(day) }), v = still?.out;
  return (
    <Page ready={!!v && !still?.old} date={v?.title}>
      {!wide.value && <BackBar right={COPY.timetable} />}
      {v && <header class="week-head"><h1 class="date" tabIndex={-1} data-lead>{v.title}</h1><CalendarRead v={v.calendar} />{v.line && <Voice>{v.line}</Voice>}</header>}
      {v && <CalendarOffer v={v.calendar} />}
      {v && <Movable key={v.days[0].day} v={v} chosen={beside ? day : undefined} />}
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
      {v.noDay.count > 0 && <p class="foot">{wide.value && matchMedia('(any-pointer: fine)').matches && `${COPY.drag} `}<To place={{ to: 'tasks' }}>{v.noDay.text}</To></p>}
    </>
  );
}
