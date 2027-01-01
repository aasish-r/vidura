// What was understood of a medicine, before anything rings, changes or stops (#192). Every fact is one line and can be tapped and put right there. "Right" files it, and until then all that rings today rings on.
import { useSignal } from '@preact/signals';
import type { Command, Turn } from '@vidura/engine';
import { useEffect, useRef } from 'preact/hooks';
import { run } from '../engine.ts';
import { MEDICINE } from '../medicine-copy.ts';
import { Button, Field, Pair, useRefused } from './words.tsx';

type Card = NonNullable<Turn['medicines']>; type Row = Card['rows'][number]; type Stands = Row['now']; type Put = NonNullable<Extract<Command, { do: 'medicines' }>['rows']>[number]; type Fact = 'name' | 'who' | 'times' | 'days' | 'ends';
const FACTS: Fact[] = ['name', 'who', 'times', 'days', 'ends'];
const M = MEDICINE, day = (d: string): string => new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${d}T00:00:00Z`));
/** Monday first. 28 December 2026 is one. */
const WEEK = [1, 2, 3, 4, 5, 6, 0], dayName = (n: number): string => new Intl.DateTimeFormat(undefined, { weekday: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(2026, 11, 27 + n)));
const says: Record<Fact, (x: Stands, today: string) => string> = {
  name: (x) => [x.name, x.dose].filter(Boolean).join(', ') || M.noName, who: (x) => x.whoName || M.mine, times: (x) => x.times.join(', ') || (x.needed ? M.needed : M.noHour),
  days: (x) => { const on = WEEK.filter((n) => x.on.includes(n)).map((n) => dayName(n)).join(', '), n = x.every; return n ? [M.each(n.n, n.unit), on].filter(Boolean).join(', ') : on || M.everyDay; },
  ends: (x, today) => [x.from > today ? M.fromDay(day(x.from)) : '', x.until ? M.untilDay(day(x.until)) : M.noEnd].filter(Boolean).join(', '),
};
/** Which fields of the engine a line of the card stands for. */
const OF: Record<Fact, string[]> = { name: ['name', 'dose'], who: ['who'], times: ['times'], days: ['days'], ends: ['from', 'until'] };

function Times({ times, set }: { times: string[]; set: (x: string[]) => void }) {
  const all = times.length ? times : [''];
  return (
    <div class="medicine-times">
      {all.map((t, i) => <div key={i}><Field label={all.length > 1 ? M.hourOf(i + 1) : M.hour} type="time" required value={t} here={!t && all.length > 1} onChange={(e) => { set(all.map((x, k) => (k === i ? e.currentTarget.value : x))); }} />{all.length > 1 && <Button small look="text" onClick={() => { set(all.filter((_, k) => k !== i)); }}>{M.takeOut(t || M.hourOf(i + 1))}</Button>}</div>)}
      {all.every(Boolean) && all.length < 8 && <Button small onClick={() => { set([...all, '']); }}>{M.addHour}</Button>}
    </div>
  );
}
function Edit({ fact, x, people, set }: { fact: Fact; x: Stands; people: Card['people']; set: (p: Partial<Stands> & { until?: string }) => void }) {
  if (fact === 'name') return <><Field label={M.name} here value={x.name} autocomplete="off" onInput={(e) => { set({ name: e.currentTarget.value }); }} /><Field label={M.dose} value={x.dose} autocomplete="off" onInput={(e) => { set({ dose: e.currentTarget.value }); }} /></>;
  if (fact === 'who') return <fieldset class="medicine-who"><legend>{M.whose}</legend>{[{ id: '', name: M.mine }, ...people].map((p) => <label key={p.id}><input type="radio" name="whose" checked={x.who === p.id && (!!p.id || !x.whoName)} onChange={() => { set({ who: p.id, whoName: p.id ? p.name : '' }); }} /><span>{p.name}</span></label>)}</fieldset>;
  if (fact === 'times') return <Times times={x.times} set={(times) => { set({ times: times as Stands['times'], ...(times.some(Boolean) ? { needed: undefined } : {}) }); }} />;
  if (fact === 'days') return <fieldset class="look-week"><legend>{M.days}</legend>{WEEK.map((n) => { const all = !x.on.length, on = all || x.on.includes(n), now = all ? WEEK : x.on; return <button key={n} type="button" aria-pressed={on} onClick={() => { const next = on ? now.filter((k) => k !== n) : [...now, n]; if (next.length) set({ on: next.length === 7 ? [] : next }); }}>{dayName(n)}</button>; })}</fieldset>;
  return <><Pair><Field label={M.first} type="date" value={x.from} onChange={(e) => { if (e.currentTarget.value) set({ from: e.currentTarget.value as Stands['from'] }); }} /><Field label={M.last} type="date" min={x.from} value={x.until ?? ''} onChange={(e) => { set({ until: (e.currentTarget.value || undefined) as Stands['until'] }); }} /></Pair>{x.until && <Button small look="text" onClick={() => { set({ until: undefined }); }}>{M.noEnd}</Button>}</>;
}

/** What a row says while it is shut: whose, what, when. Only what differs from "mine, every day, no last day" is named beside the hours. */
/** On one day and never again: then it is said so, and no day of the week beside it. */
const oneDay = (x: Stands, today: string): string | undefined => { const from = x.from > today ? x.from : today; return !x.every && x.until && x.until === from ? (from === today ? M.today : day(from)) : undefined; };
const inShort = (x: Stands, today: string, set = false): string => set && oneDay(x, today) && x.times.length ? M.once(oneDay(x, today)!, x.times) : x.needed && !x.times.length ? M.needed : [says.times(x, today), ...(oneDay(x, today) ? [] : [M.lower(says.days(x, today))]), ...(x.until && (x.from > today ? x.from : today) === x.until ? [M.onlyOn(day(x.until))] : [x.from > today ? M.fromDay(day(x.from)) : '', x.until ? M.untilDay(day(x.until)) : ''])].filter(Boolean).join(', ');
function One({ row, x, off, today, people, set, drop }: { row: Row; x: Stands; off: boolean; today: string; people: Card['people']; set: (p: Partial<Stands>) => void; drop: (off: boolean) => void }) {
  const all = useSignal(false), only = oneDay(x, today), fact = useSignal<Fact>(), seen = useSignal<Fact[]>([]), sets = row.how === 'set' || row.how === 'change', title = [x.whoName, says.name(x, today)].filter(Boolean).join(': '), { before } = row;
  const lost = (f: Fact): boolean => (f === 'times' && !x.needed && !x.times.some(Boolean)) || (f === 'name' && !x.name.trim()), unsure = (f: Fact): boolean => OF[f].some((k) => (row.unsure as string[]).includes(k));
  // Open by itself is only what is missing or not sure, and it stays while it is being seen to. A tap on the line opens all five.
  const facts = sets ? FACTS.filter((f) => (!x.needed || f === 'name' || f === 'who' || f === 'times') && (all.value || unsure(f) || lost(f) || (f === 'times' && !row.now.needed && !row.now.times.length)) || (f === 'name' && !row.now.name)) : [];
  if (off) return <li class="medicine-one is-off"><p>{M.leftOut(title)}</p><Button small look="text" onClick={() => { drop(false); }}>{M.back}</Button></li>;
  // Another hour, amount or day, and a last day for it: afterwards it is as before. The engine files it so (`forNow`).
  const back = row.how === 'change' && !!before && !!x.until && (before.until ?? '9') > x.until && (!!before.next || (['name', 'who', 'times', 'days'] as const).some((f) => says[f](before, today) !== says[f](x, today)));
  const stop = row.how === 'end' ? (x.until && x.until >= today && x.until !== before?.until ? M.lastOn(day(x.until)) : '') : row.pause && [M.quiet(day(row.pause.first), row.pause.last && day(row.pause.last)), row.pause.at?.length ? M.onlyAt(row.pause.at.join(', ')) : ''].filter(Boolean).join(' '), now = inShort(x, today, row.how === 'set');
  // Of what stands today only what becomes different: its name, whose, its hours, its days, its end.
  const was = before && (sets ? FACTS.filter((f) => says[f](before, today) !== says[f](x, today) && !(back && f === 'ends')).map((f) => (f === 'days' || f === 'ends' ? M.lower(says[f](before, today)) : says[f](before, today))).join(', ') : inShort(before, today));
  return (
    <li class="medicine-one">
      <button type="button" class="medicine-line" aria-expanded={all.value} onClick={() => { all.value = !all.value; if (!all.value) fact.value = undefined; }}>
        <span><strong>{title}</strong> <span>{sets ? <>· {now}</> : row.how === 'end' ? M.stops : M.pauses}</span></span>
        {sets && was && <span class="second">{back ? M.again(was, day(x.until!)) : M.untilNow(was)}</span>}
        {!sets && <span class="second">{[stop, M.untilNow(was!)].filter(Boolean).join(' ')}</span>}
      </button>
      {facts.length > 0 && <ul role="list">{facts.map((f) => {
        const look = unsure(f) && !seen.value.includes(f), miss = lost(f), then = before && says[f](before, today), is = only && f === 'days' ? M.onceOnly : only && f === 'ends' ? M.onlyOn(only) : says[f](x, today), open = fact.value === f;
        // No hour was said: the field for it stands there at once, in one line, and not behind a tap.
        if (f === 'times' && !row.now.needed && !row.now.times.length && !all.value) return <li key={f} class={miss ? 'medicine-hour is-open' : 'medicine-hour'}><Field label={M.facts.times} type="time" required value={x.times[0] ?? ''} onChange={(e) => { set({ times: (e.currentTarget.value ? [e.currentTarget.value] : []) as Stands['times'] }); }} /></li>;
        return (
          <li key={f} class={look || miss ? 'is-open' : ''}>
            <button type="button" aria-expanded={open} onClick={() => { fact.value = open ? undefined : f; if (!seen.value.includes(f)) seen.value = [...seen.value, f]; }}><span class="second">{M.facts[f]}</span><strong>{is}</strong>{then !== undefined && then !== is && <span class="medicine-was">{M.untilNow(then)}</span>}{look && <em>{M.look}</em>}</button>
            {open && <div class="medicine-edit"><Edit fact={f} x={x} people={people} set={set} /></div>}
          </li>
        );
      })}</ul>}
      {row.unplaced && <p class="medicine-open">{M.unplaced(row.unplaced)}</p>}{row.ask && <p class="medicine-open">{row.ask}</p>}
      {all.value && <Button small look="text" onClick={() => { drop(true); }}>{row.how === 'set' ? M.notThis : M.keepIt}</Button>}
    </li>
  );
}

export function MedicineCard({ turn, card }: { turn: string; card: Card }) {
  // A card that was drawn anew, because something else stands on record now, begins with what the engine says.
  const mark = JSON.stringify(card.rows), start = () => Object.fromEntries(card.rows.map((r) => [r.key, r.now])), now = useSignal<Record<string, Stands>>(start()), off = useSignal<string[]>([]), busy = useSignal(false), refused = useRefused(), was = useRef(mark);
  useEffect(() => { if (was.current === mark) return; was.current = mark; now.value = start(); }, [mark]);
  const of = (r: Row): Stands => now.value[r.key] ?? r.now, on = card.rows.filter((r) => !off.value.includes(r.key)), miss = on.some((r) => (r.how === 'set' || r.how === 'change') && (!of(r).name.trim() || (!of(r).needed && !of(r).times.some(Boolean))));
  const send = async (rows: Put[] | null) => { if (busy.value) return; busy.value = true; try { const d = await run({ do: 'medicines', turn, rows }); if (!d.ok) refused.told(d); } finally { busy.value = false; } };
  const right = () => send(card.rows.map((r): Put => { const x = of(r); return off.value.includes(r.key) ? { key: r.key, off: true } : r.how === 'set' || r.how === 'change' ? { key: r.key, name: x.name, dose: x.dose, who: x.who, times: x.times.filter(Boolean), on: x.on, from: x.from, until: x.until ?? null } : { key: r.key }; }));
  return (
    <div class="medicines">
      <ul role="list" class="card medicine-card">
        {card.rows.map((r) => <One key={r.key} row={r} x={of(r)} off={off.value.includes(r.key)} today={card.today} people={card.people} set={(p) => { refused.clear(); now.value = { ...now.value, [r.key]: { ...of(r), ...p } }; }} drop={(x) => { off.value = x ? [...off.value, r.key] : off.value.filter((k) => k !== r.key); }} />)}
      </ul>
      <div class="gutter-card stack">{miss && <p class="second">{M.needs}</p>}<Pair><Button look={miss || !on.length ? 'plain' : 'main'} disabled={miss || busy.value || !on.length} onClick={() => void right()}>{M.right}</Button><Button disabled={busy.value} onClick={() => void send(null)}>{M.notNow}</Button></Pair>{refused.line}</div>
    </div>
  );
}
