// The frame round a screen: the four words, the way back, and putting the page where it was left.
import { signal } from '@preact/signals';
import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { NAMES, PAGES, WORDS } from '../copy.ts';
import { status } from '../engine.ts';
import { back, cameFrom, place, settle } from '../router.ts';
import { type Place, parentOf, type Word, wordOf } from '../routes.ts';
import { opens } from '../screens/left.ts';
import { BellIcon, Chevron, PersonIcon } from './icons.tsx';
import { To } from './link.tsx';

/** From 840 px there is room for the day at the left and one other thing at the right. */
const room = matchMedia('(min-width: 840px)');
export const wide = signal(room.matches);
room.addEventListener('change', () => { wide.value = room.matches; });

const BASE = document.title;
let moved = false;                                                 // whether anyone has gone anywhere yet

/** Everything a screen draws sits in a Page. `ready` turns true when its records are there. */
export function Page({ ready, title, opening, children }: { ready: boolean; title?: string; opening?: (page: HTMLElement) => number; children: ComponentChildren }) {
  const page = useRef<HTMLDivElement>(null), here = useRef<Place | undefined>(undefined);
  const at = place.value;
  useLayoutEffect(() => {
    document.title = `${title ?? NAMES[at.to]} · ${BASE}`;
    if (!ready || here.current === at || !page.current) return;
    const byMove = moved;
    here.current = at;
    moved = true;
    settle(opening?.(page.current) ?? 0);
    // Someone who listens to the page hears its first line, not the bar above it. Not at the start, when nobody moved.
    if (byMove && !document.activeElement?.closest('.say')) page.current.querySelector<HTMLElement>('[data-lead]')?.focus({ preventScroll: true });
  });
  return <div class="page-in" ref={page} aria-busy={!ready}>{children}</div>;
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
      <span class="four">{words.filter((w) => opens(HOME[w])).map((w) => <To key={w} place={HOME[w]} aria-current={w === now ? 'page' : undefined}>{wide.value && w === 'day' ? 'Week' : WORDS[w]}</To>)}</span>
      <Waiting count={s?.bell ?? 0} />
      {opens(YOU) && <To place={YOU} class="initial" aria-label="You and Vidura"><span>{s?.initial || <PersonIcon />}</span></To>}
    </nav>
  );
}
export const TopBar = () => (wide.value ? null : <div class="top-bar"><Words /></div>);

/** Money, Body and Time are places of their own to come back to; the first page of Track is Track. */
const nameOf = (p: Place) => (p.to === 'track' && p.page && p.page !== 'goals' ? PAGES[p.page] : NAMES[p.to]);
/** For an opened thing. The name is where the person came from, so the arrow never surprises. */
export function BackBar({ right }: { right?: ComponentChildren }) {
  const from = cameFrom.value ?? parentOf(place.value);
  return (
    <nav class="back-bar" aria-label="Back">
      <button type="button" onClick={back}><Chevron to="left" /><span>{nameOf(from)}</span></button>
      {right && <span class="right">{right}</span>}
    </nav>
  );
}

/** Pages of one word, such as Work and Personal. */
export function SubWords<K extends string>({ items, now, to }: { items: { key: K; name: string; count?: number }[]; now: K; to: (k: K) => Place }) {
  if (items.length < 2) return null;
  return (
    <nav class="sub-words" aria-label="Show">
      {items.map((i) => <To key={i.key} place={to(i.key)} replace aria-current={i.key === now ? 'page' : undefined}>{i.name}{i.count !== undefined && <span class="how-many"> {i.count}</span>}</To>)}
    </nav>
  );
}
