// The week, seven days side by side. For a screen reader it is seven lists, one day at a time.
// With large text the grid cannot hold its words, so the same week is a list of days, each with its bar.
import type { Out } from '@vidura/engine';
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
/** What is planned and is yours to move. Work hours, sleep and what already happened stay where they are. */
const movable = (b: Block) => (b.kind === 'planned' || b.kind === 'new') && b.go?.to === 'task';
const minutes = (n: number) => `calc(${n} * var(--minute))`;

function Column({ day, now, week, onMove }: { day: Day; now?: number; week: Week; onMove?: OnMove }) {
  const sleeps = day.blocks.filter(isSleep), rest = layOut(day.blocks.filter((b) => !isSleep(b))).map((p) => (p.block.daily && !wide.value ? { ...p, named: false } : p));   // on a phone a name that is the same every evening would only be cut: the outline is enough, and the day has the name
  const pick = (b: Block) => (onMove && movable(b) ? (e: PointerEvent) => lift(e, b, week.minutes, (days, at) => {
    onMove(b.id, week.days[week.days.indexOf(day) + days].day, clockAt(week.from, at));
  }) : undefined);
  return (
    <section class={`day-column${day.isToday ? ' is-today' : ''}`}>
      <h2><To place={day.go}><span aria-hidden="true">{day.label}</span><Hidden>{day.name}{day.isToday && ', today'}</Hidden></To></h2>
      <ul role="list">
        {sleeps.map((b) => (
          <li key={b.id} class={`block ${b.kind}${b.at === 0 && day.shortNight ? ' short-night' : ''}${b.at === 0 ? ' first' : ' last'}`} style={{ top: minutes(b.at), height: minutes(b.minutes) }}>
            {b.at === 0 && b.minutes >= NIGHT_LINE && <span aria-hidden="true">{b.name.replace(/m$/, '')}</span>}<Hidden>{b.name}</Hidden>
          </li>
        ))}
        {rest.map(({ block: b, at, tall, lane, lanes, named, lines }) => (
          <li key={b.id} class={`block ${b.kind}${b.daily ? ' daily' : ''}${aboutDose(b)}${onMove && movable(b) ? ' movable' : ''}`} onPointerDown={pick(b)} onDragStart={(e) => e.preventDefault()} style={{ top: minutes(at), height: minutes(tall), left: `${(lane / lanes) * 100}%`, width: `${100 / lanes}%`, '--tall': minutes(tall), '--lines': lines }}>
            <Hidden>{b.time}, </Hidden>
            {b.go ? <To place={b.go}>{named ? <span class="name block-name">{b.name}</span> : <Hidden>{b.name}</Hidden>}</To> : <span class={named ? 'name block-name' : 'hidden'}>{b.name}</span>}
            {b.kind === 'done' && <Hidden>, done</Hidden>}{b.kind === 'unmarked' && <Hidden>, not marked</Hidden>}{b.kind === 'new' && <Hidden>, new</Hidden>}{b.daily && <Hidden>, every day</Hidden>}
          </li>
        ))}
        {now !== undefined && <li class="week-now" aria-hidden="true" style={{ top: minutes(now) }} />}
      </ul>
    </section>
  );
}

/** `onMove`: blocks can be dragged with a mouse. */
export function Timetable({ week, onMove }: { week: Week; onMove?: OnMove }) {
  return (
    <>
      <div class="timetable" style={{ '--minutes': week.minutes }}>
        <div class="hours" aria-hidden="true">{week.hours.map((h) => <span key={h.at} style={{ top: minutes(h.at) }}>{h.label}</span>)}</div>
        {week.days.map((d) => <Column key={d.day} day={d} week={week} onMove={onMove} now={week.now?.day === d.day ? week.now.at : undefined} />)}
      </div>
      <ul role="list" class="rows plain week-list">
        {week.days.map((d) => <StripRow key={d.day} row={{ id: d.day, name: d.name, note: d.shortNight, go: d.go, strip: d.strip }} />)}
      </ul>
    </>
  );
}
