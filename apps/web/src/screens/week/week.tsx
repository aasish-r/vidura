import { useSignal } from '@preact/signals';
import type { Out } from '@vidura/engine';
import { COPY } from '../../copy.ts';
import { run, status, useView } from '../../engine.ts';
import { BackBar, Page, wide } from '../../parts/frame.tsx';
import { To } from '../../parts/link.tsx';
import { Timetable } from '../../parts/timetable.tsx';
import { Undo, useRefused, Voice } from '../../parts/words.tsx';

/** The timetable. On a laptop it stands beside the day, for whichever day is open there. */
export function WeekScreen({ day = status.value?.dayAt }: { day?: string }) {
  return day ? <OneWeek day={day} /> : <Page ready={false}>{null}</Page>;
}
function OneWeek({ day }: { day: string }) {
  const v = useView('week', { day });
  return (
    <Page ready={!!v} date={v?.title}>
      {!wide.value && <BackBar right={COPY.timetable} />}
      {v && <header class="week-head"><h1 class="date" tabIndex={-1} data-lead>{v.title}</h1>{v.line && <Voice>{v.line}</Voice>}</header>}
      {v && <Movable key={v.days[0].day} v={v} />}
    </Page>
  );
}
/** One week and what was moved in it. Another week starts afresh: an Undo never stands under a week it does not belong to. */
function Movable({ v }: { v: Out<'week'> }) {
  const moved = useSignal<{ change?: string; line?: string } | undefined>(undefined), refused = useRefused();
  const move = async (id: string, to: string, at: string) => {
    const d = refused.told(await run({ do: 'move', id, day: to, at }));
    if (d.ok) moved.value = { change: d.change, line: d.line };
  };
  return (
    <>
      <Timetable week={v} onMove={wide.value ? move : undefined} />
      {moved.value?.change && <div class="gutter undo-row">{moved.value.line && <p class="undone">{moved.value.line}</p>}<Undo key={moved.value.change} change={moved.value.change} /></div>}
      {refused.line && <div class="gutter">{refused.line}</div>}
      {v.noDay.count > 0 && <p class="foot">{wide.value && matchMedia('(any-pointer: fine)').matches && `${COPY.drag} `}<To place={{ to: 'tasks' }}>{v.noDay.text}</To></p>}
    </>
  );
}
