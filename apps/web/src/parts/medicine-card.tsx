// What was understood of a medicine, before anything rings, changes or stops (#192). Every fact is one line and can be tapped and put right there. "Right" files it, and until then all that rings today rings on.
import { useSignal } from '@preact/signals';
import type { Command, Turn } from '@vidura/engine';
import { useEffect, useRef } from 'preact/hooks';
import { COPY } from '../copy.ts';
import { run } from '../engine.ts';
import { Button, Field, Pair, useRefused } from './words.tsx';

type Card = NonNullable<Turn['medicines']>; type Row = Card['rows'][number]; type Stands = Row['now']; type Put = NonNullable<Extract<Command, { do: 'medicines' }>['rows']>[number]; type Fact = 'name' | 'who' | 'times' | 'days' | 'ends';
const M = COPY.medicine, day = (d: string): string => new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${d}T00:00:00Z`));
/** Monday first. 28 December 2026 is one. */
const WEEK = [1, 2, 3, 4, 5, 6, 0], dayName = (n: number, long = false): string => new Intl.DateTimeFormat(undefined, { weekday: long ? 'long' : 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(2026, 11, 27 + n)));
const says: Record<Fact, (x: Stands, today: string) => string> = {
  name: (x) => [x.name, x.dose].filter(Boolean).join(' ') || M.noName, who: (x) => x.whoName || M.mine, times: (x) => x.times.join(', ') || M.noHour,
  days: (x) => { const on = WEEK.filter((n) => x.on.includes(n)).map((n) => dayName(n)).join(', '), n = x.every; return n ? [M.each(n.n, n.unit), on].filter(Boolean).join(', ') : on || M.everyDay; },
  ends: (x, today) => [x.from > today ? M.fromDay(day(x.from)) : '', x.until ? M.untilDay(day(x.until)) : M.noEnd].filter(Boolean).join(', '),
};
/** Which fields of the engine a line of the card stands for. */
const OF: Record<Fact, string[]> = { name: ['name', 'dose'], who: ['who'], times: ['times'], days: ['days'], ends: ['from', 'until'] };

function Times({ times, set }: { times: string[]; set: (x: string[]) => void }) {
  const all = times.length ? times : [''];
  return (
    <div class="medicine-times">
      {all.map((t, i) => <div key={i}><Field label={all.length > 1 ? M.hourOf(i + 1) : M.hour} type="time" required value={t} here={!t} onChange={(e) => { set(all.map((x, k) => (k === i ? e.currentTarget.value : x))); }} />{all.length > 1 && <Button small look="text" onClick={() => { set(all.filter((_, k) => k !== i)); }}>{M.takeOut(t || M.hourOf(i + 1))}</Button>}</div>)}
      {all.every(Boolean) && all.length < 8 && <Button small onClick={() => { set([...all, '']); }}>{M.addHour}</Button>}
    </div>
  );
}
function Edit({ fact, x, people, set }: { fact: Fact; x: Stands; people: Card['people']; set: (p: Partial<Stands> & { until?: string }) => void }) {
  if (fact === 'name') return <><Field label={M.name} here value={x.name} autocomplete="off" onInput={(e) => { set({ name: e.currentTarget.value }); }} /><Field label={M.dose} value={x.dose} autocomplete="off" onInput={(e) => { set({ dose: e.currentTarget.value }); }} /></>;
  if (fact === 'who') return <fieldset class="medicine-who"><legend>{M.whose}</legend>{[{ id: '', name: M.mine }, ...people].map((p) => <label key={p.id}><input type="radio" name="whose" checked={x.who === p.id && (!!p.id || !x.whoName)} onChange={() => { set({ who: p.id, whoName: p.id ? p.name : '' }); }} /><span>{p.name}</span></label>)}</fieldset>;
  if (fact === 'times') return <Times times={x.times} set={(times) => { set({ times: times as Stands['times'] }); }} />;
  if (fact === 'days') return <fieldset class="look-week"><legend>{M.days}</legend>{WEEK.map((n) => { const all = !x.on.length, on = all || x.on.includes(n), now = all ? WEEK : x.on; return <button key={n} type="button" aria-pressed={on} aria-label={dayName(n, true)} onClick={() => { const next = on ? now.filter((k) => k !== n) : [...now, n]; if (next.length) set({ on: next.length === 7 ? [] : next }); }}>{dayName(n)}</button>; })}</fieldset>;
  return <><Pair><Field label={M.first} type="date" value={x.from} onChange={(e) => { if (e.currentTarget.value) set({ from: e.currentTarget.value as Stands['from'] }); }} /><Field label={M.last} type="date" min={x.from} value={x.until ?? ''} onChange={(e) => { set({ until: (e.currentTarget.value || undefined) as Stands['until'] }); }} /></Pair>{x.until && <Button small look="text" onClick={() => { set({ until: undefined }); }}>{M.noEnd}</Button>}</>;
}

function One({ row, x, off, today, people, set, drop }: { row: Row; x: Stands; off: boolean; today: string; people: Card['people']; set: (p: Partial<Stands>) => void; drop: (off: boolean) => void }) {
  const open = useSignal<Fact>(), seen = useSignal<Fact[]>([]), title = says.name(x, today), whose = x.whoName ? `${x.whoName}: ` : '', facts: Fact[] = row.how === 'set' || row.how === 'change' ? ['name', 'who', 'times', 'days', 'ends'] : [];
  if (off) return <section class="card medicine-card is-off" aria-label={title}><p>{M.leftOut(title)}</p><Button small onClick={() => { drop(false); }}>{M.back}</Button></section>;
  // An end and a pause are one sentence with its days. What stands there today is what stops.
  if (!facts.length) return <section class="card medicine-card" aria-label={title}><p class="label">{row.how === 'end' ? M.stops : M.pauses}</p><h2>{whose}{title}</h2><p>{row.how === 'end' ? (x.until && x.until >= today && x.until !== row.before?.until ? M.lastOn(day(x.until)) : M.stopsNow) : M.quiet(day(row.pause!.first), row.pause!.last && day(row.pause!.last))}</p><p class="second">{M.today(`${says.times(row.before!, today)}, ${M.lower(says.days(row.before!, today))}`)}</p>{row.unplaced && <p class="medicine-open">{M.unplaced(row.unplaced)}</p>}<Button small look="text" onClick={() => { drop(true); }}>{M.keepIt}</Button></section>;
  return (
    <section class="card medicine-card" aria-label={`${whose}${title}`}>
      <p class="label">{row.how === 'set' ? M.isNew : M.changes}</p>
      <ul role="list">
        {facts.map((f) => {
          const now = says[f](x, today), was = row.before && says[f](row.before, today), look = !seen.value.includes(f) && OF[f].some((k) => (row.unsure as string[]).includes(k)), miss = (f === 'times' && !x.times.some(Boolean)) || (f === 'name' && !x.name.trim());
          return (
            <li key={f} class={look || miss ? 'is-open' : was !== undefined && was !== now ? 'is-new' : ''}>
              <button type="button" aria-expanded={open.value === f} onClick={() => { open.value = open.value === f ? undefined : f; if (!seen.value.includes(f)) seen.value = [...seen.value, f]; }}><span class="second">{M.facts[f]}</span><strong>{now}</strong>{was !== undefined && was !== now && <span class="medicine-was">{M.today(was)}</span>}{miss ? <em>{M.missing}</em> : look && <em>{M.look}</em>}</button>
              {open.value === f && <div class="medicine-edit"><Edit fact={f} x={x} people={people} set={set} /></div>}
            </li>
          );
        })}
      </ul>
      {row.unplaced && <p class="medicine-open">{M.unplaced(row.unplaced)}</p>}{row.ask && <p class="voice">{row.ask}</p>}
      <Button small look="text" onClick={() => { drop(true); }}>{row.how === 'set' ? M.notThis : M.keepIt}</Button>
    </section>
  );
}

export function MedicineCard({ turn, card }: { turn: string; card: Card }) {
  // A card that was drawn anew, because something else stands on record now, begins with what the engine says.
  const mark = JSON.stringify(card.rows), start = () => Object.fromEntries(card.rows.map((r) => [r.key, r.now])), now = useSignal<Record<string, Stands>>(start()), off = useSignal<string[]>([]), busy = useSignal(false), refused = useRefused(), was = useRef(mark);
  useEffect(() => { if (was.current === mark) return; was.current = mark; now.value = start(); }, [mark]);
  const of = (r: Row): Stands => now.value[r.key] ?? r.now, on = card.rows.filter((r) => !off.value.includes(r.key)), miss = on.some((r) => (r.how === 'set' || r.how === 'change') && (!of(r).name.trim() || !of(r).times.some(Boolean)));
  const send = async (rows: Put[] | null) => { if (busy.value) return; busy.value = true; try { const d = await run({ do: 'medicines', turn, rows }); if (!d.ok) refused.told(d); } finally { busy.value = false; } };
  const right = () => send(card.rows.map((r): Put => { const x = of(r); return off.value.includes(r.key) ? { key: r.key, off: true } : r.how === 'set' || r.how === 'change' ? { key: r.key, name: x.name, dose: x.dose, who: x.who, times: x.times.filter(Boolean), on: x.on, from: x.from, until: x.until ?? null } : { key: r.key }; }));
  return (
    <div class="medicines">
      {card.rows.map((r) => <One key={r.key} row={r} x={of(r)} off={off.value.includes(r.key)} today={card.today} people={card.people} set={(p) => { refused.clear(); now.value = { ...now.value, [r.key]: { ...of(r), ...p } }; }} drop={(x) => { off.value = x ? [...off.value, r.key] : off.value.filter((k) => k !== r.key); }} />)}
      <div class="gutter-card stack">{miss && <p class="second">{M.needs}</p>}<Pair><Button look={miss || !on.length ? 'plain' : 'main'} disabled={miss || busy.value || !on.length} onClick={() => void right()}>{M.right}</Button><Button disabled={busy.value} onClick={() => void send(null)}>{M.notNow}</Button></Pair>{refused.line}</div>
    </div>
  );
}
