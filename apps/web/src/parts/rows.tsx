// Rows: a time or a name at the left, words, and one detail at the right.
import type { Row, Strip as StripShape } from '@vidura/engine';
import type { ComponentChildren } from 'preact';
import { signal } from '@preact/signals';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { COPY } from '../copy.ts';
import { run } from '../engine.ts';
import { go } from '../router.ts';
import { Chevron, Tick } from './icons.tsx';
import { FileChip } from './file.tsx';
import { wide } from './frame.tsx';
import { To } from './link.tsx';
import { announce } from './announce.tsx';
import { DeletableRow, type Deleting } from './delete.tsx';
import { Button, Hidden, useRefused } from './words.tsx';

const Name = ({ row }: { row: Row }) => (
  <span class={row.strong ? 'name strong' : 'name'} dir="auto">
    {row.name}{row.note && <span class="note">{row.note}</span>}
  </span>
);
/** An invitation that nobody has answered. What it is called was written by whoever sent it, so it is only there after a tap, as plain text. */
const Invitation = ({ row }: { row: Row }) => (
  <details class="name invitation">
    <summary>{row.name}{row.note && <span class="note">{row.note}</span>}</summary>
    <p dir="auto">{row.under}</p>
  </details>
);
/** What a row's link does and says, where that is more than going there. */
type Pressed = { open?: () => void; onKeyDown?: (e: KeyboardEvent) => void; 'aria-current'?: 'page' };
const inside = (row: Row, children: ComponentChildren, more: Pressed = {}) => (row.go ? <To place={row.go} class="row-in" {...more}>{children}</To> : <div class="row-in">{children}</div>);

/** What was marked last on this page: its Undo stands where its control stood, also when the row has moved to what is done. `tall`: and takes the room it took, or a page at its end would slide away under the finger. */
const last = signal<{ id: string; change?: string; focus?: boolean; inMain?: boolean; line?: string; tall?: number; waits?: true }>();
/** What the engine said of it, where a page has room for a line. */
export const MarkSaid = () => (last.value?.line ? <p class="undone">{last.value.line}</p> : null);
export const useMarks = (page: string) => useEffect(() => () => { last.value = undefined; }, [page]);
/** The page has settled and the row stands among what is done, where a tap takes it back: its Undo goes. */
export const markRests = () => { last.value = undefined; };
const marking = (row: Row): boolean => row.tick === 'open' || !!row.mark || (last.value?.id === row.id && (!!last.value.change || !!last.value.waits));

/** Which tablet and which hour a press is about, in full. Two buttons that only say "Taken" cannot be told apart. */
const markOf = (row: Row): string => `${row.mark}: ${[row.name, [row.note, row.time?.from].filter(Boolean).join(' ')].filter(Boolean).join(', ')}`;
/** What a row about a medicine carries: its words are drawn as plainly as any on the page (look/parts.css). */
export const aboutDose = (x: { dose?: true } | undefined): string => (x?.dose ? ' about-dose' : '');

/** Marks one row where it stands: "Taken" and its name for a tablet, the ring of Tasks for the rest. It is never part of the row's link. */
function Mark({ row }: { row: Row }) {
  const box = useRef<HTMLSpanElement>(null), refused = useRefused(), busy = useRef(false), own = last.value?.id === row.id ? last.value : undefined, change = own?.change;
  // The pressed control is gone, so the focus goes to what took its place, and a keyboard or a screen reader does not begin again at the top. A picture drawn before the answer came is left alone: its control goes.
  useEffect(() => { const now = last.peek(); if (now?.id !== row.id || !now.focus || now.change !== change || !box.current?.firstChild || !!box.current.closest('main') !== now.inMain) return; now.focus = false; if (!document.activeElement?.matches('textarea, input:not([type=checkbox])')) box.current?.querySelector<HTMLElement>('button, input')?.focus({ preventScroll: true }); });
  const press = async (what: Parameters<typeof run>[0], said: string, undo: boolean) => {
    if (busy.current) return; busy.current = true;
    const inMain = !!box.current?.closest('main'), before = last.peek(), tall = box.current?.offsetHeight; last.value = { ...(before?.id === row.id ? before : { id: row.id }), ...(tall ? { tall } : {}), waits: true };   // the row may be drawn as done before its Undo is known, and must not shrink between the two
    const d = await run(what); busy.current = false;     // on a laptop the same row may stand beside the page as well
    if (!d.ok) { if (last.peek()?.id === row.id) last.value = before; refused.told(d); return; }
    refused.clear(); last.value = { id: row.id, focus: true, inMain, ...(tall ? { tall } : {}), ...(undo && d.change ? { change: d.change } : {}), ...(undo && d.line ? { line: d.line } : {}) }; announce(d.line ?? said);
  };
  const mark = (done: boolean) => void press({ do: 'tick', id: row.id, done }, `${row.name}: ${done ? (row.mark ? COPY.taken : COPY.done) : COPY.undone}`, done);
  return (
    <span class="mark" ref={box} style={(change || own?.waits) && own?.tall ? { minHeight: `${own.tall}px` } : undefined}>
      {change ? <Button key="undo" look="text" aria-label={`${COPY.undo}: ${row.name}`} onClick={() => void press({ do: 'undo', change }, COPY.undone, false)}>{COPY.undo}</Button>
        : row.mark ? <Button key="mark" small look={row.tick === 'open' && row.tone !== 'plan' ? 'plain' : 'text'} onClick={() => mark(row.tick === 'open')}>{markOf(row)}</Button>
        : row.tick === 'open' && <label key="ring" class="ring"><input type="checkbox" checked={false} aria-label={`Done: ${row.name}`} onChange={() => mark(true)} /><i /></label>}
      {refused.line}
    </span>
  );
}

/** A row of the day. `when` stands in the time's place for a thing with a day and no hour. */
export const DayRow = ({ row, when, marks, by }: { row: Row; when?: string; marks?: boolean; by?: Deleting }) => (
  <DeletableRow id={row.id} name={row.name} ways={row.del} later={row.snooze} another={() => { if (row.go) go(row.go); }} by={by} class={`row day-row tone-${row.tone ?? 'plain'}${row.time ? '' : ' no-hour'}${marks && marking(row) ? ' marks' : ''}${aboutDose(row)}`}>
    {inside(row, <>
      <span class={when === COPY.anyTime && !row.time ? 'time any' : 'time'}>{row.time ? row.time.from : when}</span>
      {row.under ? <Invitation row={row} /> : <Name row={row} />}
      {row.tone === 'theirs' && <Hidden>, {COPY.inCalendar}</Hidden>}
      {row.right && <span class="right">{row.right}</span>}
      {row.tone === 'done' && !(marks && marking(row)) && <span class="tick"><Tick /><Hidden>{COPY.done}</Hidden></span>}
    </>)}
    {marks && marking(row) && <Mark row={row} />}
  </DeletableRow>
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
export const StripRow = ({ row, ...pressed }: { row: Row & { strip: StripShape } } & Pressed) => (
  <li class={`row strip-row${pressed['aria-current'] ? ' chosen' : ''}`} data-day={row.id}>
    {inside(row, <>
      <span class="time">{row.name}</span>
      <span class="strip-in"><Strip strip={row.strip} />{row.note && <span class="note one-line">{row.note}</span>}</span>
      <Chevron />
    </>, pressed)}
  </li>
);

/** The plain list row: a name, a second line, a value, and an arrow if it opens. */
export const ListRow = ({ row, lead, end }: { row: Row; lead?: ComponentChildren; /** A button of its own beside the row. */ end?: ComponentChildren }) => (
  <li class={`row list-row tone-${row.tone ?? 'plain'}${aboutDose(row)}${end ? ' with-end' : ''}`}>
    {row.opens && !row.go ? <FileChip of={row} plain /> : inside(row, <>
      {(lead ?? row.lead ?? row.time?.from) && <span class="lead">{lead ?? row.lead ?? row.time?.from}</span>}
      <Name row={row} />
      {row.right && <span class="right">{row.right}</span>}
      {row.go && <Chevron />}
    </>)}
    {end}
  </li>
);
export const Rows = ({ children, label, look }: { children: ComponentChildren; label?: string; look?: 'ruled' | 'card' }) => <ul role="list" class={`rows ${look ?? 'ruled'}`} aria-label={label}>{children}</ul>;

/** Who came and who went. Several devices on one day are one row: how many, and behind it which. */
export const Told = ({ rows, end }: { rows: (Row & { rows?: Row[]; off?: string[] })[]; end?: (r: Row & { off?: string[] }) => ComponentChildren }) => <section class="gutter"><h2 class="label">{COPY.keys.told}</h2><Rows>{rows.map((r) => (r.rows ? (
  <li key={r.id} class={`row list-row came-in${end ? ' with-end' : ''}`}><details><summary class="row-in"><Name row={r} /><span class="right">{r.right}</span></summary><Rows>{r.rows.map((x) => <ListRow key={x.id} row={x} />)}</Rows></details>{end?.(r)}</li>
) : <ListRow key={r.id} row={r} end={end?.(r)} />))}</Rows></section>;

/** A task: a real checkbox, then its name, then its day. The ring follows the finger at once. If the engine says no, it goes back to what the records say. */
/** A phone has room for one tag beside the name, and says how many more there are. A laptop shows them all. */
const RowTags = ({ tags }: { tags: string[] }) => { const shown = wide.value ? tags : tags.slice(0, 1), over = tags.length - shown.length; return <span class="row-tags">{shown.map((t) => <span key={t} class="one-line" dir="auto">{t}</span>)}{over > 0 && <span>+{over}</span>}</span>; };
export function TaskRow({ row, onTick, by }: { row: Row; onTick?: (id: string) => void; by?: Deleting }) {
  const [asked, ask] = useState<boolean>(), done = asked ?? row.tick === 'done', undo = last.value?.id === row.id ? last.value.change : undefined, way = useRef<HTMLButtonElement>(null);
  // The ring says what was tapped last until the page has settled, or the row stands for another turn. Given back with the answer, it showed an older state for a moment, and a quick second tap was lost.
  const taps = useRef(0); useLayoutEffect(() => { taps.current++; ask(undefined); }, [row.of]);
  // The box that was pressed is gone, so the focus goes to the way back.
  useEffect(() => { const now = last.peek(); if (undo && now?.focus) { now.focus = false; way.current?.focus({ preventScroll: true }); } }, [undo]);
  // Something that repeats is marked for the very turn that the row names, and the row then shows the next one. So its Undo stands at its end.
  const tick = (to: boolean) => { const n = ++taps.current; ask(to); const back = () => { if (n === taps.current) ask(undefined); }; run({ do: 'tick', id: row.of ?? row.id, done: to }).then((d) => { if (d.ok) setTimeout(back, 600); else back(); if (row.of && d.ok && d.change) { last.value = { id: row.id, change: d.change, focus: true }; announce(d.line ?? `${row.name}: ${row.mark ? COPY.taken : COPY.done}`); } }, back); };
  const takeBack = (change: string) => void run({ do: 'undo', change }).then((d) => { if (d.ok) { last.value = undefined; ask(undefined); announce(COPY.undone); } });
  return (
    <DeletableRow id={row.id} name={row.name} ways={row.del} later={done ? undefined : row.snooze} another={() => { if (row.go) go(row.go); }} by={by} class={`row task-row tone-${row.tone ?? 'plain'}${done ? ' ticked' : ''}${row.tick ? '' : ' held-row'}${aboutDose(row)}`}>
      {row.tick
        ? <label class="ring"><input type="checkbox" checked={done} aria-label={`${row.mark ?? 'Done'}: ${row.name}${row.mark ? `, ${row.right}` : ''}`} onChange={(e) => { onTick?.(row.id); tick(e.currentTarget.checked); }} /><i>{done && <Tick />}</i></label>
        : <span class="ring held"><i /></span>}
      {inside(row, <><Name row={row} />{row.tags ? <span class="row-end"><RowTags tags={row.tags} />{row.right && <span class="right">{row.right}</span>}</span> : row.right && <span class="right">{row.right}</span>}</>)}
      {undo && <Button look="text" ref={way} aria-label={`${COPY.undo}: ${row.name}`} onClick={() => takeBack(undo)}>{COPY.undo}</Button>}
    </DeletableRow>
  );
}

export const GroupHead = ({ name, kind }: { name: string; kind?: string }) => (
  <div class="group-head"><h2>{name}</h2>{kind && <span>{kind}</span>}</div>
);

/** What is known about a thing: a label and a value, one under the other. */
export const Facts = ({ facts, source }: { facts: { label: string; value: string }[]; source?: ComponentChildren }) => (
  <section class="card facts">
    <dl>{facts.map((f) => <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}</dl>
    {source && <p class="note">{source}</p>}
  </section>
);
