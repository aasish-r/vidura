// "Another time": the day and the hour in one step, under the button that opened it. Today is chosen already.
import type { Command, Done, Turn } from '@vidura/engine';
import { useEffect, useRef } from 'preact/hooks';
import { COPY } from '../copy.ts';
import { status } from '../engine.ts';
import { Button, Field, Pair, useRefused } from './words.tsx';

export type Pick = NonNullable<NonNullable<Turn['question']>['pick']>;
export function PickTime({ turn, pick, choose }: { turn: string; pick: Pick; choose: (c: Extract<Command, { do: 'choose' }>) => Promise<Done> }) {
  const box = useRef<HTMLFormElement>(null), refused = useRefused(); useEffect(() => { box.current?.querySelector<HTMLInputElement>('input[type=time]')?.focus(); }, []);
  const set = async (e: Event) => {
    e.preventDefault(); const said = new FormData(e.currentTarget as HTMLFormElement), day = said.get('day');
    refused.told(await choose({ do: 'choose', turn, key: pick.key, when: { ...(day ? { day: String(day) as `${number}-${number}-${number}` } : {}), at: String(said.get('time')) } }));
  };
  const time = <Field label={COPY.time} name="time" type="time" required />;
  return (
    <form class="pick-time" ref={box} aria-label={COPY.anotherTime} onSubmit={(e) => void set(e)}>
      {pick.day ? <Pair><Field label={COPY.day} name="day" type="date" required defaultValue={pick.day} min={status.value?.dayAt} />{time}</Pair> : time}
      <Button type="submit" small>{COPY.setTime}</Button>
      {refused.line}
    </form>
  );
}
