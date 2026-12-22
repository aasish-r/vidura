// Rows: a time or a name at the left, words, and one detail at the right.
import type { Row, Strip as StripShape } from '@vidura/engine';
import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { COPY } from '../copy.ts';
import { run } from '../engine.ts';
import { opens } from '../screens/left.ts';
import { Chevron, Tick } from './icons.tsx';
import { To } from './link.tsx';
import { Hidden } from './words.tsx';

const Name = ({ row }: { row: Row }) => (
  <span class={row.strong ? 'name strong' : 'name'} dir="auto">
    {row.name}{row.note && <span class="note">{row.note}</span>}
  </span>
);
const inside = (row: Row, children: ComponentChildren) => (row.go ? <To place={row.go} class="row-in">{children}</To> : <div class="row-in">{children}</div>);

/** A row of the day. `when` stands in the time's place for a thing with a day and no hour. */
export const DayRow = ({ row, when }: { row: Row; when?: string }) => (
  <li class={`row day-row tone-${row.tone ?? 'plain'}${row.time ? '' : ' no-hour'}`}>
    {inside(row, <>
      <span class="time">{row.time ? row.time.from : when}</span>
      <Name row={row} />
      {row.right && <span class="right">{row.right}</span>}
      {row.tone === 'done' && <span class="tick"><Tick /><Hidden>{COPY.done}</Hidden></span>}
    </>)}
  </li>
);

/** Where the person is in the day. A heading, so a screen reader reaches it in one step. */
export const NowRow = ({ at }: { at: string }) => (
  <li class="now" data-now>
    <h2 class="hidden">Now, {at}</h2>
    <span class="time" aria-hidden="true">{at}</span><i /><span aria-hidden="true">{COPY.now}</span>
  </li>
);

/** Sleep closes the day at both ends. */
export function SleepBand({ parts, known = true, go }: { parts: (string | undefined)[]; known?: boolean; go?: Row['go'] }) {
  const words = parts.filter(Boolean).map((p) => <span key={p}>{p}</span>);
  const look = known ? 'band' : 'band unknown';
  return go ? <To place={go} class={look}>{words}</To> : <div class={look}>{words}</div>;
}

export const Strip = ({ strip }: { strip: StripShape }) => (
  <span class="strip" role="img" aria-label={strip.spoken}>{strip.parts.map((p, i) => <i key={i} class={`part-${p.kind}`} style={{ flexGrow: p.share }} />)}</span>
);

/** A day ahead, as a bar. */
export const StripRow = ({ row }: { row: Row & { strip: StripShape } }) => (
  <li class="row strip-row">
    {inside(row, <>
      <span class="time">{row.name}</span>
      <span class="strip-in"><Strip strip={row.strip} />{row.note && <span class="note one-line">{row.note}</span>}</span>
      <Chevron />
    </>)}
  </li>
);

/** The plain list row: a name, a second line, a value, and an arrow if it opens. */
export const ListRow = ({ row, lead }: { row: Row; lead?: ComponentChildren }) => (
  <li class={`row list-row tone-${row.tone ?? 'plain'}`}>
    {inside(row, <>
      {(lead ?? row.lead ?? row.time?.from) && <span class="lead">{lead ?? row.lead ?? row.time?.from}</span>}
      <Name row={row} />
      {row.right && <span class="right">{row.right}</span>}
      {opens(row.go) && <Chevron />}
    </>)}
  </li>
);
export const Rows = ({ children, label, look }: { children: ComponentChildren; label?: string; look?: 'ruled' | 'card' }) => <ul role="list" class={`rows ${look ?? 'ruled'}`} aria-label={label}>{children}</ul>;

/** A task: a real checkbox, then its name, then its day. The ring follows the finger at once. If the engine says no, it goes back to what the records say. */
export function TaskRow({ row, onTick }: { row: Row; onTick?: (id: string) => void }) {
  const [asked, ask] = useState<boolean>(), done = asked ?? row.tick === 'done';
  const tick = (to: boolean) => { ask(to); const back = () => { ask(undefined); }; run({ do: 'tick', id: row.id, done: to }).then(back, back); };
  return (
    <li class={`row task-row tone-${row.tone ?? 'plain'}${done ? ' ticked' : ''}${row.tick ? '' : ' held-row'}`}>
      {row.tick
        ? <label class="ring"><input type="checkbox" checked={done} aria-label={`Done: ${row.name}`} onChange={(e) => { onTick?.(row.id); tick(e.currentTarget.checked); }} /><i>{done && <Tick />}</i></label>
        : <span class="ring held"><i /></span>}
      {inside(row, <><Name row={row} />{row.right && <span class="right">{row.right}</span>}</>)}
    </li>
  );
}

export const GroupHead = ({ name, kind, go }: { name: string; kind?: string; go?: Row['go'] }) => (
  <div class="group-head"><h2>{go ? <To place={go}>{name}</To> : name}</h2>{kind && <span>{kind}</span>}</div>
);

/** What is known about a thing: a label and a value, one under the other. */
export const Facts = ({ facts, source }: { facts: { label: string; value: string }[]; source?: ComponentChildren }) => (
  <section class="card facts">
    <dl>{facts.map((f) => <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}</dl>
    {source && <p class="note">{source}</p>}
  </section>
);
