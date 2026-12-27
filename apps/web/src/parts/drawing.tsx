// Lines. What was lived is drawn whole, and only a person's own path to their own target goes on past now, dashed.
// Days with no reading are a gap. In a lane time runs down, as it does in the day; a spark is the same line lying flat.
import type { Drawing, Out } from '@vidura/engine';
import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { COPY } from '../copy.ts';
import type { Place } from '../routes.ts';
import { wide } from './frame.tsx';
import { PlusIcon } from './icons.tsx';
import { To } from './link.tsx';
import { Hidden } from './words.tsx';

type Card = Out<'track'>['groups'][number]['cards'][number];
type Bar = NonNullable<Card['bars']>[number];
type Point = { x: number; y: number };
const pin = (n: number) => +(n * 100).toFixed(2);
const down = (p: Point): [number, number] => [pin(p.y), pin(p.x)];
const along = (p: Point): [number, number] => [pin(p.x), pin(1 - p.y)];
/** One reading by itself is a dot: a stroke of no length, with round ends. */
const path = (points: Point[], turn: (p: Point) => [number, number]) => `M${points.map((p) => turn(p).join(' ')).join('L')}${points.length === 1 ? 'h0.01' : ''}`;

/** The lab's own range, behind the line. It is a plain band: no colour of it says good or bad, and it has its words in the list that is read out. */
const Band = ({ d }: { d: Drawing }) => (d.band ? <i class="lab-band" aria-hidden="true" style={{ left: `${pin(d.band.from)}%`, right: `${pin(1 - d.band.to)}%` }} /> : null);
function Strokes({ d, turn }: { d: Drawing; turn: (p: Point) => [number, number] }) {
  return (
    <svg class="strokes" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
      {d.lived.map((stroke, i) => <path key={i} class="lived" d={path(stroke, turn)} />)}
      {d.path && <path class="ahead" d={path(d.path, turn)} />}
    </svg>
  );
}
const at = ([left, top]: [number, number]) => ({ left: `${left}%`, top: `${top}%` });
const last = (d: Drawing) => d.lived.at(-1)?.at(-1);

/** Payments that have a day, below now, on a guide that is not a path. */
function Below({ d }: { d: Drawing }) {
  // One that falls on "now" itself would cover the line's own end. It is in the list that is read out.
  const marks = d.path ? [] : d.marks.filter((m) => m.ahead && m.x > d.now + 0.03), y = last(d)?.y;
  if (!marks.length || y === undefined) return null;
  return (
    <div class="below" aria-hidden="true">
      <i class="guide" style={{ left: `${pin(y)}%`, top: `${pin(d.now)}%`, bottom: 0 }} />
      {marks.map((m) => <span key={m.text} class="due" style={at(down({ x: m.x, y }))}><i class="dot ring-dot" /><span>{m.name}</span></span>)}
    </div>
  );
}
/** Days that begin something and have no height. The ones ahead are only what is usual. */
function Blocks({ d }: { d: Drawing }) {
  const ahead = d.blocks?.find((b) => b.ahead);
  return <div aria-hidden="true">{d.blocks?.map((b) => <i key={b.x} class={b.ahead ? 'day-block usual' : 'day-block'} style={{ top: `${pin(b.x)}%` }} />)}{ahead && <span class="usual-text" style={{ top: `${pin(ahead.x)}%` }}>{d.ends?.[0]}</span>}</div>;
}
function Goal({ d }: { d: Drawing }) {
  const t = d.target;
  if (!t) return null;
  if (wide.value) return <Beside t={t} />;
  return <Under t={t} />;
}
type Target = NonNullable<Drawing['target']>;
const Under = ({ t }: { t: Target }) => <span class={t.x > 0.92 ? 'goal-text under over' : 'goal-text under'} style={{ top: `${pin(t.x)}%` }}><b>{t.amount ?? t.text}</b>{t.day}</span>;
/** On a wide page it stands on one line at the left of its point. Where the lane is too narrow for that, as with six of them, it stands under it as on a phone, and nothing is cut. */
function Beside({ t }: { t: Target }) {
  const line = useRef<HTMLSpanElement>(null), [tight, setTight] = useState(false);
  useLayoutEffect(() => {
    const e = line.current, lane = e?.closest<HTMLElement>('.lane-box'); if (!e || !lane) return;
    const look = () => { const own = e.getBoundingClientRect(), box = lane.getBoundingClientRect(); setTight(own.left < box.left + 2 || own.right > box.right - 2); };
    look();
    const seen = new ResizeObserver(look); seen.observe(lane); seen.observe(e);
    return () => seen.disconnect();
  }, [t]);
  return <><span ref={line} class="goal-measure" aria-hidden="true" style={at(down(t))}>{t.text}</span>{tight ? <Under t={t} /> : <span class="goal-text left" style={at(down(t))}>{t.text}</span>}</>;
}

/** One tall lane, which opens its line. `said` is the whole line in a sentence, for someone who cannot see it. */
export function Lane({ name, value, drawing: d, said = d.said, go, empty, named }: { name: string; value: string; drawing: Drawing; said?: string; go?: Place; empty?: boolean; /** The same name stands right above it: it is heard, and not written twice. */ named?: boolean }) {
  const here = last(d), words = <><strong class={named ? 'hidden' : undefined}>{name}</strong><span>{value}</span><Hidden>. {said}</Hidden></>;
  return (
    <figure class={empty ? 'lane empty' : 'lane'}>
      <figcaption>{go ? <To place={go}>{words}</To> : words}</figcaption>
      <div class="lane-box">
        {d.band && <div class="lane-in"><Band d={d} /></div>}
        <i class="lane-now" style={{ top: `${pin(d.now)}%` }} />
        {d.blocks && <Blocks d={d} />}
        <div class="lane-in">
          <Strokes d={d} turn={down} />
          <Below d={d} />
          {here && <i class="dot" style={at(down(here))} />}
          {d.target && <i class="dot goal" style={at(down(d.target))} />}
          {wide.value && <Goal d={d} />}
        </div>
        {d.gaps?.map((g) => <span key={g.from} class="no-data" aria-hidden="true" style={{ top: `${pin((g.from + g.to) / 2)}%` }}>{g.text}</span>)}
        {!wide.value && <Goal d={d} />}
        {d.path && d.ends && <span class="ends" aria-hidden="true">{d.ends.map((e) => <span key={e}>{e}</span>)}</span>}
      </div>
      {d.marks.length > 0 && <ul role="list" class="hidden">{d.marks.map((m) => <li key={m.text}>{m.text}</li>)}</ul>}
    </figure>
  );
}

/** A lane that belongs to nobody yet. It only keeps the frame, and nothing is read out for it. */
export const EmptyLane = ({ now }: { now: number }) => <div class="lane blank" aria-hidden="true"><span class="lane-head" /><div class="lane-box"><i class="lane-now" style={{ top: `${pin(now)}%` }} /></div></div>;
/** The lane where the person's own line will stand. */
export const AddLane = ({ go }: { go: Place }) => <div class="lane-yours"><To place={go} class="lane-add"><span class="lane-plus"><PlusIcon /></span><span>{COPY.begin.yours}</span></To></div>;

/** The months beside a drawing. One that would lie on "Now", on its line or on the month after it steps aside; "Now" never does. */
function Months({ d, name, now }: { d: Drawing; name?: string; now?: ComponentChildren }) {
  const box = useRef<HTMLDivElement>(null), [aside, setAside] = useState('');
  useLayoutEffect(() => {
    const e = box.current;
    if (!e) return;
    const place = () => {
      const tall = e.clientHeight, high = Number.parseFloat(getComputedStyle(e).lineHeight), line = d.now * tall, gone: number[] = [];
      let next = Number.POSITIVE_INFINITY;
      for (const [i, m] of [...d.months.entries()].reverse()) {
        const top = m.x * tall;
        if ((top < line + 1 && top + high > line - high - 2) || top + high > next) gone.push(i);
        else next = top;
      }
      setAside(gone.map((i) => d.months[i].text).join());
    };
    place();
    // The names are watched as well, because larger text needs more room in the same drawing.
    const seen = new ResizeObserver(place);
    for (const x of [e, ...e.children]) seen.observe(x);
    return () => seen.disconnect();
  }, [d]);
  return <div ref={box} class={name} aria-hidden="true">{d.months.map((m) => <span key={m.text} class={aside.split(',').includes(m.text) ? 'aside' : undefined} style={{ top: `${pin(m.x)}%` }}>{m.text}</span>)}{now}</div>;
}

/** Lanes side by side share one now and one row of months, taken from any of them. More than fit scroll sideways while the months stay. */
export function Lanes({ of, groups, children }: { of: Drawing; groups?: { name?: string; go?: Place; span: number }[]; children: ComponentChildren }) {
  const named = groups?.some((g) => g.name);
  return (
    <div class="lanes">
      <div class="lane-scale" aria-hidden="true"><Months d={of} now={<><span class="is-now" style={{ top: `${pin(of.now)}%` }}>Now</span><i class="lane-now" style={{ top: `${pin(of.now)}%` }} /></>} /></div>
      <section class={named ? 'lane-row grouped' : 'lane-row'} aria-label={COPY.lines}>
        {named && groups?.map((g) => <h2 key={g.name} class="lane-group" style={{ gridColumn: `span ${g.span}` }}>{g.go ? <To place={g.go}>{g.name}</To> : g.name}</h2>)}
        {children}
      </section>
    </div>
  );
}

/** Lying flat it is as wide as what there is to show: from its first day to its target, or to now. */
function flat(d: Drawing): Drawing {
  const points = [...d.lived.flat(), ...(d.path ?? []), ...(d.target ? [d.target] : [])].map((p) => p.x), from = Math.min(...points, d.now), wide = Math.max(...points, d.now) - from || 1;
  const x = <P extends { x: number }>(p: P): P => ({ ...p, x: (p.x - from) / wide });
  return { ...d, now: (d.now - from) / wide, lived: d.lived.map((s) => s.map(x)), ...(d.path ? { path: d.path.map(x) } : {}), ...(d.target ? { target: x(d.target) } : {}) };
}
export const LineSpark = ({ drawing, name, now }: { drawing: Drawing; name: string; now?: boolean }) => {
  const d = flat(drawing), here = last(d);
  return <div class={now ? 'spark tall' : 'spark'} role="img" aria-label={name}>{now && <i class="spark-now" style={{ left: `${pin(d.now)}%` }} />}<Strokes d={d} turn={along} />{here && <i class="dot" style={at(along(here))} />}{d.target && <i class="dot goal" style={at(along(d.target))} />}</div>;
};

/** Where the line and its notes stand across the chart, in parts of a hundred. track.css has the same three. */
const LEFT_AT = 8, ACROSS = 39.5, NOTES_AT = 56.5;
/** A line on its own page: the same lane, wider, with what happened to it written beside it. Words that would touch are moved apart, and a thin line leads to each. */
export function Chart({ drawing: d }: { drawing: Drawing }) {
  const box = useRef<HTMLDivElement>(null), list = useRef<HTMLUListElement>(null), [tops, setTops] = useState<number[]>([]);
  const here = last(d), noted = d.marks.length > 0, near = d.marks.some((m) => m.x > d.now - 0.1 && m.x < d.now + 0.01);
  useLayoutEffect(() => {
    const place = () => {
      const tall = box.current?.clientHeight ?? 0, items = [...(list.current?.children ?? [])] as HTMLElement[], high = items.map((i) => i.offsetHeight), out: number[] = [];
      for (const [i, m] of d.marks.entries()) out.push(Math.max(m.x * tall - 8, i ? out[i - 1] + high[i - 1] + 2 : 4));
      // What is past stays above "now" if there is room for it there.
      for (let i = out.length - 1, end = tall - 4; i >= 0; i--) { if (!d.marks[i].ahead) end = Math.min(end, d.now * tall - 3); out[i] = Math.max(0, Math.min(out[i], end - high[i])); end = out[i] - 2; }
      for (let i = 1; i < out.length; i++) out[i] = Math.max(out[i], out[i - 1] + high[i - 1]);
      setTops((was) => (was.length === out.length && was.every((x, i) => Math.abs(x - out[i]) < 0.5) ? was : out));
    };
    place();
    const seen = new ResizeObserver(place);
    if (box.current) seen.observe(box.current);
    void document.fonts.ready.then(place);
    return () => seen.disconnect();
  }, [d]);
  return (
    <figure class={`chart${noted ? ' noted' : d.target ? ' aimed' : ''}`}>
      <figcaption class="hidden">{d.said}</figcaption>
      <div class="chart-box" ref={box}>
        {d.band && <div class="chart-in"><Band d={d} /></div>}
        {(!noted || d.years) && <Months d={d} name="chart-scale" />}
        <i class="lane-now" style={{ top: `${pin(d.now)}%` }} /><span class={near || !noted ? 'now-text left' : 'now-text'} aria-hidden="true" style={{ top: `${pin(d.now)}%` }}>Now</span>
        {d.blocks && <Blocks d={d} />}
        {noted && <svg class="leaders" aria-hidden="true">{d.marks.map((m, i) => tops[i] !== undefined && m.y !== undefined && <line key={m.text} x1={`${LEFT_AT + m.y * ACROSS}%`} y1={`${pin(m.x)}%`} x2={`${NOTES_AT - 1.5}%`} y2={tops[i] + 8} />)}</svg>}
        <div class="chart-in">
          {d.target && <><i class="guide" style={{ left: `${pin(d.target.y)}%`, top: '20px', height: `calc(${pin(d.target.x)}% - 20px)` }} /><span class="guide-text" aria-hidden="true" style={{ left: `${pin(d.target.y)}%` }}>{d.target.value}</span></>}
          <Strokes d={d} turn={down} />
          {d.marks.map((m) => m.y !== undefined && <i key={m.text} class={m.ahead || m.plan ? 'dot goal small' : 'dot ring-dot past'} style={at(down({ x: m.x, y: m.y }))} />)}
          {here && <i class="dot" style={at(down(here))} />}
          {d.target && <><i class="dot goal" style={at(down(d.target))} /><span class="goal-text" aria-hidden="true" style={at(down(d.target))}>{d.target.full ?? d.target.text}</span></>}
        </div>
        {d.gaps?.map((g) => <span key={g.from} class="no-data" aria-hidden="true" style={{ top: `${pin((g.from + g.to) / 2)}%` }}>{g.text}</span>)}
      </div>
      {noted && <ul role="list" class="chart-notes" ref={list}>{d.marks.map((m, i) => (
        <li key={m.text} class={[m.ahead && 'to-come', m.strong && 'in-play', (m.note || m.plan || (m.name?.length ?? 0) > 20) && 'stacked'].filter(Boolean).join(' ')} style={{ top: `${tops[i] ?? pin(m.x)}px` }}><span>{m.when}</span><span class="between"> · </span><span>{m.name}</span>{m.note && <span>{m.note}</span>}</li>
      ))}</ul>}
    </figure>
  );
}

/** Named bars. `share` undefined means nobody knows: then there is no bar at all, because an empty one would say none. */
export const Bars = ({ bars }: { bars: { label: string; share?: number; text: string }[] }) => (
  <ul role="list" class="bars">{bars.map((b) => <li key={b.label}><span>{b.label}</span>{b.share === undefined ? <i class="no-bar" /> : <i class="bar"><b style={{ width: `${pin(b.share)}%` }} /></i>}<span class="right">{b.text}</span></li>)}</ul>
);

const shade = (b: { unseen?: true }, i: number) => (b.unseen ? 'unseen' : `share-${Math.min(i + 1, 5)}`);
/** Shares of one whole, with a dashed part for what was not seen, and the same parts by name under it. One that is too thin to see is still in the list. */
export const ShareBar = ({ shares }: { shares: Bar[] }) => {
  const all = shares.reduce((n, s) => n + s.share, 0);
  return (
    <>
      <div class="share-bar" aria-hidden="true">{shares.map((s, i) => s.share >= all * 0.02 && <i key={s.label} class={shade(s, i)} style={{ flexGrow: s.share }} />)}</div>
      <ul role="list" class="shares">{shares.map((s, i) => <li key={s.label}><i class={shade(s, i)} /><span>{s.label}</span><span class="right">{s.text}</span></li>)}</ul>
    </>
  );
};

/** Twelve weeks of something that is counted. An empty square is a week with none noted; before the first one there is no square at all. */
export const Weeks = ({ weeks, months = [] }: { weeks: NonNullable<Card['weeks']>; months?: string[] }) => (
  <div class="weeks" role="img" aria-label={`${COPY.lastWeeks}. ${weeks.map((w) => w.text).join('. ')}.`}>
    <div>{weeks.map((w) => <i key={w.text} class={w.is} />)}</div>
    <p aria-hidden="true">{months.map((m) => <span key={m}>{m}</span>)}</p>
  </div>
);
