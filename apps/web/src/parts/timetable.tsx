// The week, seven days side by side. For a screen reader it is seven lists, one day at a time.
// With large text the grid cannot hold its words, so the same week is a list of days, each with its bar.
import type { Out } from '@vidura/engine';
import { useEffect, useRef } from 'preact/hooks';
import { choose, reach } from '../screens/week/choose.ts';
import { COPY } from '../copy.ts';
import { plus } from '../screens/week/days.ts';
import { clockAt, layOut, NIGHT_LINE } from './blocks.ts';
import { wide } from './frame.tsx';
import { lift } from './lift.ts';
import { To } from './link.tsx';
import { aboutDose, StripRow } from './rows.tsx';
import { Hidden } from './words.tsx';

type Week = Out<'week'>;
type Day = Week['days'][number];
type Block = Day['blocks'][number];
export type OnMove = (id: string, day: string, at: string) => void;

const isSleep = (b: Block) => b.kind === 'sleep' || b.kind === 'sleepAhead';
/** What is yours to move: what is planned, and what went by without a tick, because that is what somebody puts on another day. Work hours, sleep, what already happened and a dose whose hour is over stay where they are. */
export const movable = (b: Block) => (b.kind === 'planned' || b.kind === 'new' || (b.kind === 'unmarked' && !b.dose)) && b.go?.to === 'task';
const minutes = (n: number) => `calc(${n} * var(--minute))`;

/** Its link lies behind the whole column. A browser that may drag it takes hold of it when a block is pulled quickly, and the block stays where it was. */
function Column({ day, now, week, chosen, onMove }: { day: Day; now?: number; week: Week; chosen?: string; onMove?: OnMove }) {
  const sleeps = day.blocks.filter(isSleep), rest = layOut(day.blocks.filter((b) => !isSleep(b))).map((p) => (p.block.daily && !wide.value ? { ...p, named: false } : p));   // on a phone a name that is the same every evening would only be cut: the outline is enough, and the day has the name
  const pick = (b: Block) => (onMove && movable(b) ? (e: PointerEvent) => lift(e, b, week.minutes, (days, at) => {
    onMove(b.id, week.days[week.days.indexOf(day) + days].day, clockAt(week.from, at));
  }) : undefined);
  return (
    <section class={`day-column${day.isToday ? ' is-today' : ''}${day.day === chosen ? ' chosen' : ''}`}>
      <h2 data-day={day.day}><To place={day.go} {...picks(day.day, chosen)} draggable={false}><span class="letters" aria-hidden="true">{day.label}</span><Hidden>{day.name}{day.isToday && ', today'}</Hidden></To></h2>
      {day.whole && <ul role="list" class="whole-day">{day.whole.map((w) => <li key={w.id}>{w.go ? <To place={w.go}>{w.name}</To> : <span>{w.name}</span>}</li>)}</ul>}
      <ul role="list" class="day-hours">
        {sleeps.map((b) => (
          <li key={b.id} class={`block ${b.kind}${b.at === 0 && day.shortNight ? ' short-night' : ''}${b.at === 0 ? ' first' : ' last'}`} style={{ top: minutes(b.at), height: minutes(b.minutes) }}>
            {b.at === 0 && b.minutes >= NIGHT_LINE && <span aria-hidden="true">{b.name.replace(/m$/, '')}</span>}<Hidden>{b.name}</Hidden>
          </li>
        ))}
        {rest.map(({ block: b, at, tall, lane, lanes, named, lines }) => (
          <li key={b.id} class={`block ${b.kind}${b.daily ? ' daily' : ''}${b.theirs ? ' theirs' : ''}${b.open ? ' open' : ''}${lanes > 1 ? ' beside' : ''}${aboutDose(b)}${onMove && movable(b) ? ' movable' : ''}`} onPointerDown={pick(b)} onDragStart={(e) => e.preventDefault()} style={{ top: minutes(at), height: minutes(tall), left: `${(lane / lanes) * 100}%`, width: `${100 / lanes}%`, '--tall': minutes(tall), '--lines': lines }}>
            <Hidden>{b.time}, </Hidden>
            {b.go ? <To place={b.go}>{named ? <span class="name block-name">{b.name}</span> : <Hidden>{b.name}</Hidden>}</To> : <span class={named ? 'name block-name' : 'hidden'}>{b.name}</span>}
            {b.kind === 'done' && <Hidden>, done</Hidden>}{b.kind === 'unmarked' && <Hidden>, not marked</Hidden>}{b.kind === 'new' && <Hidden>, new</Hidden>}{b.daily && <Hidden>, every day</Hidden>}{b.theirs && <Hidden>, {COPY.inCalendar}</Hidden>}
          </li>
        ))}
        {now !== undefined && <li class="week-now" aria-hidden="true" style={{ top: minutes(now) }} />}
      </ul>
    </section>
  );
}

/** The arrow keys go from day to day, and on into the next week. */
const step = (day: string) => (e: KeyboardEvent) => {
  const n = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!n || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
  e.preventDefault(); choose(plus(day, n), { focus: true });
};
/** Beside a day, a press chooses the day that stands there, and nothing else on the page changes. */
const picks = (day: string, chosen?: string) => (chosen ? { open: () => { choose(day); }, onKeyDown: step(day), ...(day === chosen ? { 'aria-current': 'page' as const } : {}) } : {});
/** `onMove`: blocks can be dragged with a mouse. `chosen`: the day that stands beside the week. */
export function Timetable({ week, chosen, onMove }: { week: Week; chosen?: string; onMove?: OnMove }) {
  const all = useRef<HTMLDivElement>(null), to = reach.value;
  // Not before that day stands there: going back puts the focus where it was, and this comes after it.
  useEffect(() => { const a = to && to === chosen && [...all.current!.querySelectorAll<HTMLElement>(`[data-day="${to}"] a[href]`)].find((x) => x.checkVisibility()); if (a) { reach.value = undefined; a.focus({ preventScroll: true }); } }, [to, chosen, week]);
  return (
    <div class="week-days" ref={all}>
      <div class="timetable" style={{ '--minutes': week.minutes, '--whole': Math.max(0, ...week.days.map((d) => d.whole?.length ?? 0)) }}>
        <div class="hours" aria-hidden="true">{week.hours.map((h) => <span key={h.at} style={{ top: minutes(h.at) }}>{h.label}</span>)}</div>
        {week.days.map((d) => <Column key={d.day} day={d} week={week} chosen={chosen} onMove={onMove} now={week.now?.day === d.day ? week.now.at : undefined} />)}
      </div>
      <ul role="list" class="rows plain week-list">
        {week.days.map((d) => <StripRow key={d.day} {...picks(d.day, chosen)} row={{ id: d.day, name: d.name, note: d.shortNight, go: d.go, strip: d.strip }} />)}
      </ul>
    </div>
  );
}
