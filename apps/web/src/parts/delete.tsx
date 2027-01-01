// "Delete" (docs/decisions/243): done at once, said in one line where it stood, with Undo. Only something that repeats asks first, and only which: this one, or all.
import { useSignal } from '@preact/signals';
import type { Done } from '@vidura/engine';
import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { COPY } from '../copy.ts';
import { run } from '../engine.ts';
import { announce } from './announce.tsx';
import { BinIcon, LaterIcon } from './icons.tsx';
import { Button, Pair, useInPlace, useRefused } from './words.tsx';

type Way = { id: string; label: string; ask?: string };
type Refused = ReturnType<typeof useRefused>;
const send = async (id: string, refused: Refused, onGone: (d: Done) => void, going?: () => void) => { going?.(); const d = await run({ do: 'delete', id }); if (d.ok) { refused.clear(); onGone(d); } else refused.told(d); };

/** Which of them, asked where the button was. */
function Which({ ask, ways, refused, box, onPick, onKeep }: { ask: string; ways: Way[]; refused: Refused; box: { current: HTMLElement | null }; onPick: (id: string) => void; onKeep: () => void }) {
  return (
    <fieldset class="forget which" aria-label={ask} tabIndex={-1} ref={box as { current: HTMLFieldSetElement | null }}>
      <p>{ask}</p>
      <Pair>{ways.map((w) => <Button key={w.id} small look="firm" onClick={() => { onPick(w.id); }}>{w.label}</Button>)}<Button small onClick={onKeep}>{COPY.keepIt}</Button></Pair>
      {refused.line}
    </fieldset>
  );
}

export type Later = { key: 'hour' | 'evening' | 'tomorrow' | 'start' | 'another'; label: string };
const putOff = async (id: string, to: Exclude<Later['key'], 'another'>, refused: Refused, onDone: (d: Done) => void, going?: () => void) => { going?.(); const d = await run({ do: 'snooze', id, to }); if (d.ok) { refused.clear(); onDone(d); } else refused.told(d); };
/** Snooze: until when, asked where the button was. What it did is said in the same place, with Undo. */
export function Until<K extends string = Later['key']>({ ways, ask = COPY.snoozeTill, refused, box, onPick, onKeep }: { ways: { key: K; label: string }[]; ask?: string; refused: Refused; box: { current: HTMLElement | null }; onPick: (key: K) => void; onKeep: () => void }) {
  return (
    <fieldset class="forget which until" aria-label={ask} tabIndex={-1} ref={box as { current: HTMLFieldSetElement | null }}>
      <p>{ask}</p>
      <Pair>{ways.map((w) => <Button key={w.key} small onClick={() => { onPick(w.key); }}>{w.label}</Button>)}<Button small look="text" onClick={onKeep}>{COPY.leaveIt}</Button></Pair>
      {refused.line}
    </fieldset>
  );
}

/** What was deleted or put off, in the place where it stood: the line, the way back, and what came from it, if that still stands. `page`: nothing else is left on the page, so the line is its heading. */
export function Gone({ d, page, onBack }: { d: Done; page?: boolean; onBack: () => void }) {
  const said = useRef<HTMLElement>(null), too = useSignal<Done | undefined>(undefined), refused = useRefused(), line = too.value?.line ?? d.line, Line = page ? 'h1' as const : 'p' as const;
  // It took the place of the button that was pressed, and is read for that.
  useLayoutEffect(() => { said.current?.focus(); }, [line]);
  // One Undo for all that went here, the last first.
  const undo = async () => { for (const change of [too.value?.change, d.change]) if (change) { const x = await run({ do: 'undo', change }); if (!x.ok) { refused.told(x); return; } if (x.line) announce(x.line); if (change === too.value?.change) too.value = undefined; } announce(COPY.undone); onBack(); };
  const more = async () => { const x = refused.told(await run({ do: 'delete', id: '', also: d.too!.ids })); if (x.ok) too.value = x; };
  return (
    <div class="gone">
      <Line class={page ? 'voice' : 'undone'} tabIndex={-1} ref={said as never} {...(page ? { 'data-lead': true } : {})} dir="auto">{line}</Line>
      <span class="gone-ways">{d.change && <Button look={page ? 'plain' : 'text'} small onClick={() => void undo()}>{COPY.undo}</Button>}{d.too && !too.value && <Button look="text" small onClick={() => void more()}>{d.too.label}</Button>}</span>
      {refused.line}
    </div>
  );
}

/** On the page of the thing itself. */
export function Delete({ ways, ask, onGone }: { ways: Way[]; ask: string; onGone: (d: Done) => void }) {
  const asking = useSignal(false), refused = useRefused(), place = useInPlace();
  if (asking.value) return <Which ask={ask} ways={ways} refused={refused} box={place.box} onPick={(id) => void send(id, refused, onGone)} onKeep={() => { asking.value = false; refused.clear(); place.closed(); }} />;
  return <><Button look="text" class="del" ref={place.button} onClick={() => { if (ways.length === 1 && !ways[0].ask) void send(ways[0].id, refused, onGone); else { asking.value = true; place.opened(); } }}><BinIcon />{COPY.del}</Button>{refused.line}</>;
}

/** What was deleted on a list since the page was opened, by the id of its row. */
export type Went = ReadonlyMap<string, Done>;
export interface Deleting { ask: string; went: Went; put: (id: string, d?: Done) => void; /** Called at the press. */ going: (id: string) => void }
/** For a list that keeps the place of what was deleted on it. `stays`: the engine draws its list without the row before the answer is here, so its place is kept from the press on. `under`: the filter. Under another one none of it is said. */
export function useWent(under: string, ask = ''): { by: Deleting; stays: { has(id: string): boolean } } {
  const went = useSignal<Went>(new Map()), going = useRef(new Set<string>()), at = useRef(under); if (at.current !== under) { at.current = under; going.current = new Set(); went.value = new Map(); }
  return { stays: going.current, by: { ask, went: went.value, going: (id) => { going.current.add(id); }, put: (id, d) => { const next = new Map(went.value); if (d) next.set(id, d); else { next.delete(id); going.current.delete(id); } went.value = next; } } };
}
/** A row of a list that can be deleted where it stands. The same small bin stands at the end of every such row, on a phone and on a laptop, for a finger, a mouse and a keyboard. Whoever listens hears "Delete" and the name. */
export function DeletableRow({ id, name, ways, class: look, by, later, another, children }: { id: string; name: string; ways?: Way[]; /** It can be put off from here. */ later?: Later[]; /** To where it is given another day. */ another?: () => void; class: string; by?: Deleting; children: ComponentChildren }) {
  const asking = useSignal<false | 'delete' | 'snooze'>(false), refused = useRefused(), place = useInPlace(), clock = useInPlace(), row = useRef<HTMLLIElement>(null), d = by?.went.get(id), was = useRef(false);
  // Undone: the focus goes to the row that is there again, and a keyboard does not begin at the top.
  useLayoutEffect(() => { if (was.current && !d) row.current?.querySelector<HTMLElement>('a[href]')?.focus({ preventScroll: true }); was.current = !!d; }, [!!d]);
  if (!by || (!ways && !later && !d)) return <li class={look}>{children}</li>;
  const going = () => { by.going(id); }, gone = (x: Done) => { asking.value = false; by.put(id, x); };
  if (d) return <li class="row gone-row" ref={row}><Gone d={d} onBack={() => { by.put(id); }} /></li>;
  if (asking.value === 'snooze' && later) return <li class="row gone-row" ref={row}><p class="second" dir="auto">{name}</p><Until ways={later} refused={refused} box={clock.box} onPick={(key) => { if (key === 'another') another?.(); else void putOff(id, key, refused, gone, going); }} onKeep={() => { asking.value = false; refused.clear(); clock.closed(); }} /></li>;
  if (asking.value && ways) return <li class="row gone-row" ref={row}><p class="second" dir="auto">{name}</p><Which ask={ways[0].ask ?? by.ask} ways={ways} refused={refused} box={place.box} onPick={(x) => void send(x, refused, gone, going)} onKeep={() => { asking.value = false; refused.clear(); place.closed(); }} /></li>;
  return (
    <li class={`${look} can-del`} ref={row}>
      <div class="row-face">{children}</div>
      {later && <button type="button" class="row-del row-later" ref={clock.button} aria-label={`${COPY.snooze}: ${name}`} title={COPY.snooze} onClick={() => { asking.value = 'snooze'; clock.opened(); }}><LaterIcon /></button>}
      {ways && <button type="button" class="row-del" ref={place.button} aria-label={`${COPY.del}: ${name}`} title={COPY.del} onClick={() => { if (ways.length === 1 && !ways[0].ask) void send(ways[0].id, refused, gone, going); else { asking.value = 'delete'; place.opened(); } }}><BinIcon /></button>}
      {refused.line}
    </li>
  );
}
