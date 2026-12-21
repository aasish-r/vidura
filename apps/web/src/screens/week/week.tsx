import { COPY } from '../../copy.ts';
import { status, useView } from '../../engine.ts';
import { BackBar, Page, wide } from '../../parts/frame.tsx';
import { To } from '../../parts/link.tsx';
import { Timetable } from '../../parts/timetable.tsx';
import { Voice } from '../../parts/words.tsx';

/** The timetable. On a laptop it stands beside the day, for whichever day is open there. */
export function WeekScreen({ day = status.value?.dayAt }: { day?: string }) {
  return day ? <OneWeek day={day} /> : <Page ready={false}>{null}</Page>;
}
function OneWeek({ day }: { day: string }) {
  const v = useView('week', { day });
  return (
    <Page ready={!!v} title={v?.title}>
      {!wide.value && <BackBar right={COPY.timetable} />}
      {v && <header class="week-head"><h1 class="date" tabIndex={-1} data-lead>{v.title}</h1>{v.line && <Voice>{v.line}</Voice>}</header>}
      {v && <Timetable week={v} />}
      {v && v.noDay.count > 0 && <p class="foot"><To place={{ to: 'tasks' }}>{v.noDay.text}</To></p>}
    </Page>
  );
}
