// The frame round a screen: the four words, the way back, and putting the page where it was left.
import { signal } from '@preact/signals';
import { type ComponentChildren, createContext } from 'preact';
import { useContext, useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { COPY, NAMES, PAGES, WORDS } from '../copy.ts';
import { status } from '../engine.ts';
import { back, cameFrom, go, place, settle } from '../router.ts';
import { address, type Place, parentOf, type Word, wordOf } from '../routes.ts';
import { beginning } from '../say/first.ts';
import { BellIcon, Chevron, PersonIcon } from './icons.tsx';
import { To } from './link.tsx';

/** From 840 px there is room for the day at the left and one other thing at the right. */
const room = matchMedia('(min-width: 840px)');
export const wide = signal(room.matches);
room.addEventListener('change', () => { wide.value = room.matches; });

const BASE = document.title;
/** Money, Body and Time are places of their own to come back to; the first page of Track is Track. */
/** What an opened page was called by its own first line, for the way back to it: "Deep work", and not "Line". Only on the screen and only until the app is closed: the window's name and the history never have it. */
const titled = new Map<string, string>(), TITLED: Partial<Record<Place['to'], true>> = { task: true, line: true, goal: true, person: true, group: true };
const backTo = (p: Place) => (TITLED[p.to] && titled.get(address(p))) || (wide.value && p.to === 'today' ? 'Week' : nameOf(p));
const nameOf = (p: Place) => (p.to === 'track' && p.page && p.page !== 'goals' ? PAGES[p.page] : NAMES[p.to]);

/** A lane that was opened far to the right is in sight again. Only its own row is moved, never the page. */
function intoRow(link: Element) {
  const row = link.closest('.lane-row');
  if (!row) return;
  const own = (link.closest('.lane') ?? link).getBoundingClientRect(), room = row.getBoundingClientRect();
  row.scrollLeft += Math.min(0, own.left - room.left) + Math.max(0, own.right - room.right);
}

/** Where a page is on its way. `coming`: it is opened and has nothing to show yet, so the one before it stands and this one is not seen. `leaving`: another one is coming. `drawn` says whether there is something on it. */
export const Standing = createContext<{ is: 'here' | 'coming' | 'leaving'; drawn(yes: boolean): void }>({ is: 'here', drawn() {} });

/** Everything a screen draws sits in a Page. `ready` turns true when its records are there.
 *  The window is called after the place, or after a `date`. That name goes into the browser's history, so nothing out of a record is ever in it. */
export function Page({ ready, date, look = '', opening, children }: { ready: boolean; date?: string; look?: string; opening?: (page: HTMLElement) => number; children: ComponentChildren }) {
  const page = useRef<HTMLDivElement>(null), { is, drawn } = useContext(Standing);
  const name = beginning.value ? COPY.first.title : date ?? nameOf(place.value);
  useLayoutEffect(() => {
    const own = page.current;
    if (!own || own.closest('.day-side')) return;                  // on a laptop the day is always there, and what was opened is beside it
    if (is !== 'leaving') drawn(ready);
    if (is !== 'here') return;                                     // its name, its place and its first line belong to the page that is seen
    document.title = `${name} · ${BASE}`;
    const own_ = TITLED[place.value.to] && ready ? own.querySelector('h1')?.textContent : undefined; if (own_) titled.set(address(place.value), own_);
    const came = ready ? settle(opening?.(own)) : undefined;
    // Someone who listens to the page hears its first line, not the bar above it. Coming back, they go on from the link they had opened.
    if (!came?.moved || document.activeElement?.closest('.say')) return;
    const link = came.link ? own.querySelector<HTMLElement>(`a[href="${came.link}"]`) : null;
    (link ?? own.querySelector<HTMLElement>('[data-lead]'))?.focus({ preventScroll: true });
    if (link) intoRow(link);
  });
  return <div class={`page-in${look}`} ref={page} aria-busy={!ready} hidden={is === 'coming'} inert={is === 'leaving'}>{children}</div>;
}

const Waiting = ({ count }: { count: number }) => (
  <To place={{ to: 'bell' }} class="bell" aria-label={count ? `Bell, ${count} waiting on you` : 'Bell, nothing waiting'} aria-current={place.value.to === 'bell' ? 'page' : undefined}>
    <BellIcon />{count > 0 && <span class="count">{count > 9 ? '9+' : count}</span>}
  </To>
);

const HOME: Record<Word, Place> = { day: { to: 'today' }, tasks: { to: 'tasks' }, track: { to: 'track' }, notes: { to: 'notes' } };

const YOU: Place = { to: 'you' };

/** On a laptop the day is always at the left, so its word there is Week. */
export function Words() {
  const s = status.value, now = wordOf(place.value), words: Word[] = ['day', 'tasks', 'track', 'notes'];
  return (
    <nav class="words" aria-label="Places">
      <span class="four">{words.map((w) => <To key={w} place={HOME[w]} aria-current={w === now ? 'page' : undefined}>{wide.value && w === 'day' ? 'Week' : WORDS[w]}</To>)}</span>
      <Waiting count={s?.bell ?? 0} />
      <To place={YOU} class="initial" aria-label="You and Vidura"><span>{s?.initial || <PersonIcon />}</span></To>
    </nav>
  );
}
export const TopBar = () => (wide.value ? null : <div class="top-bar"><Words /></div>);

/** For an opened thing. The name is where the person came from, so the arrow never surprises. */
/** `home`: not to where this was opened from, but to the day, and this page is no longer on the way back. */
export function BackBar({ right, above, home }: { right?: ComponentChildren; /** What the page belongs to, when that is what stands at the right. */ above?: string; home?: boolean }) {
  const from: Place = home ? { to: 'today' } : cameFrom.value ?? parentOf(place.value);
  // Where the arrow already leads to what the page belongs to, its name is not said twice in one row.
  const name = backTo(from), twice = above === name;
  return (
    <nav class="back-bar" aria-label="Back">
      <button type="button" onClick={home ? () => go({ to: 'today' }, { replace: true }) : back}><Chevron to="left" /><span class="one-line">{name}</span></button>
      {right && !twice && <span class="right">{right}</span>}
    </nav>
  );
}

const count = (i: { count?: number; more?: ComponentChildren }) => <>{i.count !== undefined && <span class="how-many"> {i.count}</span>}{i.more}</>;
/** Pages of one word, such as Money and Body. `chips`: the tags on the page of tasks, in one row that is pushed aside on a phone. The one that is shown is in sight. */
export function SubWords<K extends string>({ items, now, to, chips }: { chips?: true; items: { key: K; name: string; count?: number; more?: ComponentChildren }[]; now: K; to: (k: K) => Place }) {
  const row = useRef<HTMLElement>(null), [more, hides] = useState({ left: false, right: false });
  const look = () => { const r = row.current; if (!chips || !r) return; const left = r.scrollLeft > 4, right = r.scrollLeft < r.scrollWidth - r.clientWidth - 4; hides((was) => (was.left === left && was.right === right ? was : { left, right })); };
  useEffect(() => { const r = row.current, on = chips && r?.querySelector<HTMLElement>('[aria-current]'); if (r && on) r.scrollLeft = on.offsetLeft - (r.clientWidth - on.offsetWidth) / 2; look(); }, [now, chips, items.length]);
  useEffect(() => { const r = row.current; if (!chips || !r) return; const sees = new ResizeObserver(look); for (const x of [r, ...r.children]) sees.observe(x); return () => { sees.disconnect(); }; }, [chips, items.length]);
  if (items.length < 2) return null;
  const words = (
    <nav class={chips ? 'sub-words chips' : 'sub-words'} aria-label="Show" ref={row} onScroll={chips && look}>
      {items.map((i) => <To key={i.key} place={to(i.key)} replace aria-current={i.key === now ? 'page' : undefined}>{chips ? <span class="pill"><span class="one-line" dir="auto">{i.name}</span>{count(i)}</span> : <>{i.name}{count(i)}</>}</To>)}
    </nav>
  ); if (!chips) return words;
  // Where words are out of sight an arrow says so, and a tap on it pushes the row. The keyboard and a screen reader reach each word by itself.
  const push = (to: 'left' | 'right') => more[to] && <button type="button" class={`chips-more to-${to}`} tabIndex={-1} aria-hidden="true" onClick={() => row.current?.scrollBy({ left: (to === 'left' ? -0.7 : 0.7) * row.current.clientWidth })}><Chevron to={to} /></button>;
  return <div class="chips-row">{words}{push('left')}{push('right')}</div>;
}
