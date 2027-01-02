// A look ahead: the days before something is taken on and after it. Nothing is saved until "Keep this plan", and one Undo takes all of it back.
// Every word comes from the engine, in the language of the sentence. A day is read aloud as one sentence, and its bars are for the eye alone.

import { useSignal } from '@preact/signals';
import type { Out } from '@vidura/engine';
import { useEffect, useRef } from 'preact/hooks';
import { run, useView } from '../../engine.ts';
import { announce } from '../../parts/announce.tsx';
import { COPY } from '../../copy.ts';
import { Tick } from '../../parts/icons.tsx';
import { Limits } from '../../parts/limits.tsx';
import { Button, Segmented, Undo, useRefused, Voice } from '../../parts/words.tsx';

type AheadOut = Out<'ahead'>;
type Bar = AheadOut['days']['rows'][number]['before'][number];
const Bars = ({ bars }: { bars: Bar[] }) => <span class="look-bars">{bars.map((b, i) => <i key={i} class={`is-${b.kind}${b.more ? ' more' : ''}${b.text && b.share * 150 < b.text.length * 13 + 12 ? ' tight' : ''}`} style={{ flexGrow: b.share }}>{b.text && <b>{b.text}</b>}</i>)}</span>;

/** How long it takes: one tap opens a small field, and the days are worked out anew at once. */
function Hours({ h, send }: { h: NonNullable<AheadOut['hours']>; send: (key: string) => Promise<boolean> }) {
  const open = useSignal(!!h.open), field = useRef<HTMLInputElement>(null), opener = useRef<HTMLButtonElement>(null);
  const wrong = useSignal(false), put = async (e: Event) => { e.preventDefault(); const ok = await send(`hours:${field.current!.value.trim()}`); wrong.value = !ok; if (!ok) field.current?.focus(); };
  return (
    <div class="look-hours">
      {h.text && <p>{h.text} <button type="button" class="inline" ref={opener} aria-expanded={open.value} onClick={() => { open.value = !open.value; if (open.value) requestAnimationFrame(() => field.current?.select()); }}>{h.button}</button></p>}
      {(open.value || h.open) && <form onSubmit={(e) => void put(e)}><label class="field"><span>{h.label}</span><input ref={field} type="text" inputMode="decimal" autocomplete="off" aria-invalid={wrong.value} onInput={() => { wrong.value = false; }} defaultValue={h.value ?? ''} /></label><Button small type="submit" onClick={() => { /* the form sends it */ }}>{h.set}</Button></form>}
    </div>
  );
}

/** Nobody has said when they work. What was taken for it is said, and one tap makes it theirs or opens the days and the hours. While the headline asks something it is one line. */
function Asks({ a, send }: { a: NonNullable<AheadOut['asks']>; send: (key: string) => Promise<boolean> }) {
  const open = useSignal(false), days = useSignal(a.days.filter((d) => d.on).map((d) => d.n)), from = useRef<HTMLInputElement>(null), to = useRef<HTMLInputElement>(null);
  const put = (e: Event) => { e.preventDefault(); void send(`works:${[...days.value].sort().join('.')}@${from.current!.value}-${to.current!.value}`); };
  return (
    <div class={a.yes ? 'look-asks' : 'look-asks brief'}>
      {a.yes ? <><p>{a.text}</p><div class="pair"><Button small onClick={() => void send(a.yes!.key)}>{a.yes.label}</Button><Button small aria-expanded={open.value} onClick={() => { open.value = !open.value; }}>{a.change}</Button></div></>
        : <p>{a.text} <button type="button" class="inline" aria-expanded={open.value} onClick={() => { open.value = !open.value; }}>{a.change}</button></p>}
      {open.value && (
        <form onSubmit={put}>
          <fieldset class="look-week"><legend>{a.daysName}</legend>{a.days.map((d) => { const on = days.value.includes(d.n); return <button key={d.n} type="button" aria-pressed={on} onClick={() => { days.value = on ? days.value.filter((n) => n !== d.n) : [...days.value, d.n]; }}>{d.label}</button>; })}</fieldset>
          <div class="look-times"><label class="field"><span>{a.from.label}</span><input ref={from} type="time" required defaultValue={a.from.value} /></label><label class="field"><span>{a.to.label}</span><input ref={to} type="time" required defaultValue={a.to.value} /></label></div>
          <Button small type="submit" onClick={() => { /* the form sends it */ }}>{a.set}</Button>
        </form>
      )}
    </div>
  );
}

type Moved = NonNullable<AheadOut['lines']>[number];
const Ways = ({ x, send }: { x: Moved; send: (key: string) => Promise<boolean> }) => <>{x.ways?.map((w) => <button key={w.key} type="button" class="look-way" aria-pressed={w.on} onClick={() => void send(w.key)}>{w.label}</button>)}</>;
/** One thing that moves: what it is, where it stood and where it would stand. A tap opens the rest of it, and what can be answered in the line stands in it. */
function Lines({ lines, send, over }: { lines: Moved[]; send: (key: string) => Promise<boolean>; over: boolean }) {
  const open = useSignal<string>();
  return (
    <ul role="list" class="look-lines">{lines.map((x, i) => {
      const one = !over && x.ways?.length === 1, at = open.value === x.id, again = lines[i - 1]?.area === x.area, to = (x.from || x.to) && <span class="to">{x.stays && `${x.stays} `}{x.from && <>{x.from} <span aria-hidden="true">→</span> </>}<b class={x.cost ? 'cost' : x.stays ? 'still' : undefined}>{x.to}</b></span>;
      // Heard, a line is one sentence with its area and both days. What the eye gets is for the eye alone.
      const inside = <><span class="hidden">{x.spoken}</span><span class="seen" aria-hidden="true"><small>{!again && x.areaName}</small><span class="what">{x.name}</span>{to}</span></>;
      return (
        <li key={x.id}>
          <div class="look-line">{x.more ? <button type="button" aria-expanded={at} onClick={() => { open.value = at ? undefined : x.id; }}>{inside}</button> : <p>{inside}</p>}{one && <Ways x={x} send={send} />}</div>
          {!over && !one && !!x.ways?.length && <div class="look-ways"><Ways x={x} send={send} /></div>}
          {at && <p class="more">{x.more}</p>}
        </li>
      );
    })}</ul>
  );
}
/** What is theirs to decide stands in a box of its own, right before Keep. */
const Decide = ({ x, send }: { x: Moved; send: (key: string) => Promise<boolean> }) => <fieldset class="look-decide"><legend>{x.ask}</legend><div><Ways x={x} send={send} /></div></fieldset>;

/** `own`: it stands under the sentence that opened it. Under a later one, which has a line of its own, this is no second heading of the page. `answers`: the later sentence has no line, because this headline is the answer to it. */
export function LookAhead({ turn, own, answers }: { turn: string; own: boolean; answers: boolean }) {
  const v = useView('ahead', { turn }), refused = useRefused(), said = useRef(''), box = useRef<HTMLDivElement>(null);
  useEffect(() => { const words = v?.kept?.text ?? v?.line; if (words && words !== said.current) { if (said.current || answers) announce(words); said.current = words; } }, [v?.line, v?.kept?.text]);
  // The button that was pressed is gone, and what came of it stands in its place: it gets the focus and is read for that.
  const over = !!v?.kept, was = useRef(over); useEffect(() => { if (over !== was.current) { was.current = over; if (!document.activeElement || document.activeElement === document.body) box.current?.focus(); } }, [over]);
  if (!v || v.gone) return null;
  const send = async (key: string): Promise<boolean> => { const d = await run({ do: 'choose', turn: v.turn, key }); if (d.ok) refused.clear(); else refused.told(d); return d.ok; };
  const days = v.days.rows.length > 0 && (
    <div class="look-days">
      <h2 class="hidden">{v.days.title}</h2>
      <p class="look-row look-cols" aria-hidden="true"><span /><b>{v.days.before}</b><b>{v.days.after}</b></p>
      <ol role="list">{v.days.rows.map((d) => (
        <li key={d.id} class={d.gap ? 'look-row gap' : 'look-row'}>
          <span class="hidden">{d.spoken}</span>
          <span aria-hidden="true">{d.day}</span><span aria-hidden="true"><Bars bars={d.before} /></span><span aria-hidden="true"><Bars bars={d.after} /></span>
        </li>
      ))}</ol>
      <p class="second">{v.days.note}</p>
    </div>
  );
  const rest = <>{v.hours && !v.kept && <Hours key={v.hours.value ?? ''} h={v.hours} send={send} />}{v.notes?.map((n) => <p key={n} class="second">{n}</p>)}</>;
  const end = v.kept
    ? <div class="look-kept" tabIndex={-1} ref={box}><span>{v.kept.text}</span>{v.kept.change ? <Undo key={v.kept.change} change={v.kept.change} look="text" /> : <Button look="text" small onClick={() => void send('open')}>{COPY.undo}</Button>}</div>
    : <div class="look-do" tabIndex={-1} ref={box}>
        {v.keep && <Button look="main" onClick={() => void send(v.keep!.key)}>{v.keep.label}</Button>}
        {v.leave && <Button look="text" small onClick={() => void send(v.leave!.key)}>{v.leave.label}</Button>}
      </div>;
  return (
    <div class="look-ahead" lang={v.lang}>
      <p class="look-head"><strong>{v.title}</strong><span>{v.status}</span></p>
      <Voice heading={own}>{v.line}</Voice>
      {/* Right under the question that they answer. Below "Keep this plan" nobody took them for its answers. */}
      {!v.kept && v.chips.length > 0 && <div class="look-chips">{v.chips.map((x) => <button key={x.key} type="button" aria-pressed={x.on} onClick={() => void send(x.key)}>{x.label}</button>)}</div>}
      {/* Beside what moves, and with the same weight: the way in which nothing does. A fact, and no push. */}
      {v.longer && !v.kept && (v.longer.key
        ? <button type="button" class="look-longer" aria-pressed={!!v.longer.on} onClick={() => void send(v.longer!.key!)}><span>{v.longer.text}</span><i class="pick" aria-hidden="true">{v.longer.on && <Tick />}</i></button>
        : <div class="look-longer"><p>{v.longer.text}</p>{v.longer.limits && <Limits f={v.longer.limits} />}</div>)}
      {v.asks && !v.kept && <Asks a={v.asks} send={send} />}
      {v.works && !v.kept && <div class="look-asks told"><p>{v.works.text}</p><Undo key={v.works.change} change={v.works.change} look="text" /></div>}
      {/* With lines, the lines say what moves, and the days stand beside them where there is room for both. */}
      {v.lines
        ? <div class="look-two">
            <div class="look-changes"><Lines lines={v.lines.filter((x) => !x.ask)} send={send} over={over} />{rest}</div>
            <div class="look-side">{days}{!over && v.lines.filter((x) => x.ask).map((x) => <Decide key={x.id} x={x} send={send} />)}{end}</div>
          </div>
        : <>
            {!v.kept && <Segmented name={v.ways.name} options={v.ways.options} value={v.ways.value} onPick={(k) => void send(k)} />}
            {days}
            <div class="look-changes">
              {v.changes.rows.length > 0 && <h2>{v.changes.title}</h2>}
              <ul role="list">{v.changes.rows.map((r) => <li key={r.id}><span>{r.what}</span><span class="to">{r.stays}{r.from && <>{r.from} <span aria-hidden="true">→</span><span class="hidden">, </span> </>}<b>{r.to}</b></span></li>)}</ul>
              {rest}
            </div>
            {end}
          </>}
      {refused.line}
    </div>
  );
}
