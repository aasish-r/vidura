// Lines. What was lived is drawn whole, and only a person's own path to their own target goes on past now, dashed.
// Days with no reading are a gap. In a lane time runs down, as it does in the day; a spark is the same line lying flat.
import type { Drawing } from '@vidura/engine';
import { Hidden } from './words.tsx';

type Point = { x: number; y: number };
const pin = (n: number) => +(n * 100).toFixed(2);
const down = (p: Point): [number, number] => [pin(p.y), pin(p.x)];
const along = (p: Point): [number, number] => [pin(p.x), pin(1 - p.y)];
const path = (points: Point[], turn: (p: Point) => [number, number]) => `M${points.map((p) => turn(p).join(' ')).join('L')}`;

function Strokes({ d, turn }: { d: Drawing; turn: (p: Point) => [number, number] }) {
  return (
    <svg class="strokes" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
      {d.lived.map((stroke, i) => <path key={i} class="lived" d={path(stroke, turn)} />)}
      {d.path && <path class="ahead" d={path(d.path, turn)} />}
    </svg>
  );
}
const at = ([left, top]: [number, number]) => ({ left: `${left}%`, top: `${top}%` });

/** One tall lane. `said` is the whole line in a sentence, for someone who cannot see it. */
export function Lane({ name, value, drawing: d, said }: { name: string; value: string; drawing: Drawing; said: string }) {
  const here = d.lived.at(-1)?.at(-1);
  return (
    <figure class="lane">
      <figcaption><strong>{name}</strong><span>{value}</span><Hidden>{said}</Hidden></figcaption>
      <div class="lane-box">
        <Strokes d={d} turn={down} />
        <i class="lane-now" style={{ top: `${pin(d.now)}%` }} />
        {here && <i class="dot" style={at(down(here))} />}
        {d.target && <i class="dot goal" style={at(down(d.target))} />}
        {d.target && <span class={d.target.y > 0.5 ? 'goal-text left' : 'goal-text'} aria-hidden="true" style={at(down(d.target))}>{d.target.text}</span>}
      </div>
      {d.marks.length > 0 && <ul class="hidden">{d.marks.map((m) => <li key={m.text}>{m.text}</li>)}</ul>}
    </figure>
  );
}

/** Lanes side by side share one now. More than fit scroll sideways while the months stay. */
export const Lanes = ({ scale, now, children }: { scale: { x: number; text: string }[]; now: { x: number; text: string }; children: preact.ComponentChildren }) => (
  <div class="lanes">
    <div class="lane-scale" aria-hidden="true"><div>{scale.map((s) => <span key={s.text} style={{ top: `${pin(s.x)}%` }}>{s.text}</span>)}<span class="is-now" style={{ top: `${pin(now.x)}%` }}>{now.text}</span></div></div>
    {/* biome-ignore lint/a11y/noNoninteractiveTabindex: a stretch that scrolls sideways must be reachable by keyboard */}
    <section class="lane-row" tabIndex={0} aria-label="Lines">{children}</section>
  </div>
);

export const LineSpark = ({ drawing: d, name }: { drawing: Drawing; name: string }) => {
  const here = d.lived.at(-1)?.at(-1);
  return <div class="spark" role="img" aria-label={name}><Strokes d={d} turn={along} />{here && <i class="dot" style={at(along(here))} />}{d.target && <i class="dot goal" style={at(along(d.target))} />}</div>;
};

/** Named bars. `share` undefined means nobody knows: then there is no bar at all, because an empty one would say none. */
export const Bars = ({ bars }: { bars: { label: string; share?: number; text: string }[] }) => (
  <ul class="bars">{bars.map((b) => <li key={b.label}><span>{b.label}</span>{b.share === undefined ? <i class="no-bar" /> : <i class="bar"><b style={{ width: `${pin(b.share)}%` }} /></i>}<span class="right">{b.text}</span></li>)}</ul>
);

/** Shares of one whole, with a dashed part for what was not seen. */
export const ShareBar = ({ shares, said }: { shares: { share: number; seen: boolean }[]; said: string }) => (
  <div class="share-bar" role="img" aria-label={said}>{shares.filter((s) => s.share >= 0.02).map((s, i) => <i key={i} class={s.seen ? `share-${Math.min(i + 1, 5)}` : 'unseen'} style={{ flexGrow: s.share }} />)}</div>
);
