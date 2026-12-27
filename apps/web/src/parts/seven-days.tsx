// Seven days, each as a strip of its hours: on the page of Time (#185) and for a week that is over (#187). What is empty nobody knows. Whoever listens hears each day in words.
import type { Out } from '@vidura/engine';
import { To } from './link.tsx';

type Days = Out<'time'>['week']['days'] | NonNullable<Out<'different'>['days']>;
const HOURS = ['00', '06', '12', '18', '24'];
export const SevenDays = ({ days }: { days: Days }) => (
  <>
    <ul role="list" class="seven-days">{days.map((d) => {
      const name = <><span aria-hidden="true">{d.name}</span><span class="hidden">{d.said}</span></>;
      return <li key={d.day}>{'go' in d ? <To place={d.go}>{name}</To> : name}<i class="seven-strip" aria-hidden="true">{d.parts.map((p) => <b key={p.from} class={`is-${p.is}`} style={{ left: `${p.from * 100}%`, width: `${(p.to - p.from) * 100}%` }} />)}</i></li>;
    })}</ul>
    <div class="seven-hours" aria-hidden="true">{HOURS.map((h) => <span key={h}>{h}</span>)}</div>
  </>
);
