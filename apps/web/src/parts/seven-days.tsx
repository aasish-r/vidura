// Seven days, each as a strip of its hours: on the page of Time (#185) and for a week that is over (#187). What is empty nobody knows. Whoever listens hears each day in words.
import type { Out } from '@vidura/engine';
import { COPY } from '../copy.ts';
import { To } from './link.tsx';

type Days = Out<'timeWeek'>['week']['days'] | NonNullable<Out<'different'>['days']>;
/** The hours under a day that is drawn as a bar. */
export const Hours = () => <div class="seven-hours" aria-hidden="true">{['00', '06', '12', '18', '24'].map((h) => <span key={h}>{h}</span>)}</div>;
/** The stretches of a day. Where they were asleep the block says so, if the word has room in it. */
export const Strips = ({ parts }: { parts: { from: number; to: number; is: string }[] }) => <>{parts.map((p) => <b key={p.from} class={`is-${p.is}`} style={{ left: `${p.from * 100}%`, width: `${(p.to - p.from) * 100}%` }}>{p.is === 'asleep' && p.to - p.from > 0.18 && <span>{COPY.asleep}</span>}</b>)}</>;
export const SevenDays = ({ days }: { days: Days }) => (
  <>
    <ul role="list" class="seven-days">{days.map((d) => {
      const name = <><span aria-hidden="true">{d.name}</span><span class="hidden">{d.said}</span></>;
      return <li key={d.day}>{'go' in d ? <To place={d.go}>{name}</To> : name}<i class="seven-strip" aria-hidden="true"><Strips parts={d.parts} /></i></li>;
    })}</ul>
    <Hours />
  </>
);
