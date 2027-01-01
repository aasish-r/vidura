import { effect, signal } from '@preact/signals';
import type { FunctionComponent } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { COPY } from './copy.ts';
import { emptied, failed, known, status, stillHere, tookBack } from './engine.ts';
import { inShell, newerLine } from './offline.ts';
import { Announcer } from './parts/announce.tsx';
import { CannotShow, Safe, TryAgain } from './parts/cannot-show.tsx';
import { AppLine } from './parts/app-line.tsx';
import { BackBar, Page, Standing, Words, wide } from './parts/frame.tsx';
import { LoadAgain } from './parts/load-again.tsx';
import { Button, Forget } from './parts/words.tsx';
import { useLock } from './screens/keys/gate.tsx';
import { go, over, place, uncover } from './router.ts';
import { askingInvite, invited } from './invited.ts';
import type { Place, PlaceName } from './routes.ts';
import { beginning } from './say/first.ts';
import { draft } from './say/draft.ts';
import { SayBar } from './say/say-bar.tsx';
import { DayScreen, NightScreen } from './screens/day/day.tsx';
import { SaidScreen, WordsScreen } from './screens/day/said.tsx';
import { FirstMinute, SignIn } from './screens/first/first.tsx';
import { InvitePage } from './screens/first/invite.tsx';
import { AskedCard, CameBack } from './screens/keys/asked.tsx';
import { DeviceScreen, DevicesScreen } from './screens/keys/devices.tsx';
import { onlyGoogle, SHUT } from './google-on.ts';
import { groupsOn } from './groups-on.ts';
import { cameBack } from './lock.ts';
import { now } from './google-way.ts';
import { GoogleButton, GooglePage } from './screens/keys/google.tsx';
import { EnterScreen, LinkScreen } from './screens/keys/link.tsx';
import { RecoveryScreen } from './screens/keys/recovery.tsx';
import { SealedScreen } from './screens/keys/sealed.tsx';
import { forgetHere } from './screens/keys/forget-here.ts';
import { NoteScreen, NotesScreen } from './screens/notes/notes.tsx';
import { TurnScreen } from './screens/say/turn.tsx';
import { answers } from './say/say.ts';
import { who } from './signed-in.ts';
import { GoalScreen, LineScreen, TrackScreen } from './screens/track/index.tsx';
import { EntriesScreen, HaveOweScreen, HealthScreen, MedicinesScreen } from './screens/track/records.tsx';
import { TaskScreen, TasksScreen } from './screens/tasks/tasks.tsx';
import { WeekScreen } from './screens/week/week.tsx';
import { CardScreen, PersonScreen } from './screens/notes/memory.tsx';
import { LeavesScreen, ReadsScreen, UsedScreen, YouScreen } from './screens/you/you.tsx';

type ScreenFor<K extends PlaceName> = FunctionComponent<{ at: Extract<Place, { to: K }> }>;

/** Every place and its screen. It does not compile if a place in the contract has no screen and is not in the list of what is left. */
/** A page that comes when it is opened, and not with the first screen: the bell, and the pages about groups. While the switch for groups is off none of those is, and an address that names one opens the day. */
function later<M, P extends object>(from: () => Promise<M>, which: (m: M) => FunctionComponent<P>): FunctionComponent<P> {
  return (x: P) => {
    const [Here, came] = useState<FunctionComponent<P>>(), [failed, fails] = useState(false); useEffect(() => { let here = true; from().then((m) => { if (here) came(() => which(m)); }, () => { if (here) fails(true); }); return () => { here = false; }; }, []);
    return Here ? <Here {...x} /> : <Page ready={failed}><BackBar />{failed && <p class="gutter second">{COPY.groups.notHere}</p>}</Page>;
  };
}
const groups = () => import('./screens/groups/groups.tsx');
const SCREENS: { [K in PlaceName]: ScreenFor<K> } = {
  today: DayScreen, day: DayScreen, week: ({ at }) => <WeekScreen day={at.day} />, night: NightScreen, words: WordsScreen, said: SaidScreen, turn: TurnScreen, care: () => <DayScreen at={{ to: 'today' }} />,
  tasks: TasksScreen, task: TaskScreen, bell: later(() => import('./screens/bell/bell.tsx'), (m) => m.BellScreen),
  notes: NotesScreen, note: NoteScreen, you: YouScreen, person: PersonScreen, card: CardScreen, used: UsedScreen, reads: ReadsScreen, leaves: LeavesScreen,
  sealed: SealedScreen, recovery: RecoveryScreen, devices: DevicesScreen, device: DeviceScreen, link: LinkScreen, enter: EnterScreen,
  groups: later(groups, (m) => m.GroupsScreen), group: later(groups, (m) => m.GroupScreen), groupInvite: later(groups, (m) => m.GroupInviteScreen), groupOut: later(groups, (m) => m.GroupOutScreen), join: later(groups, (m) => m.JoinScreen),
  track: TrackScreen, goal: GoalScreen, line: LineScreen, entries: EntriesScreen, haveOwe: HaveOweScreen, health: HealthScreen, medicines: MedicinesScreen,
};

/** On a wide page the week stands beside every day, so choosing one is no other page.
 *  One thing's page never becomes another's: an open form or an Undo would then act on the wrong record. */
const keyOf = (at: Place) => (wide.value && (at.to === 'today' || at.to === 'day') ? 'beside the week' : 'id' in at ? `${at.to} ${at.id}${'who' in at ? ` ${at.who}` : ''}` : at.to);
/** A page that has nothing to show after this long comes all the same. */
const LONGEST = 1000;
/** What may show a number, a key or a code goes the moment it is left. */
const GOES = new Set<PlaceName>(['sealed', 'recovery', 'devices', 'device', 'link', 'enter']);
/** The page that was opened, and until it has something to show the one before it. An engine that is busy for a moment, as after the first day, left the screen empty meanwhile. */
function Screens() {
  const at = place.value, key = keyOf(at), opened = useRef({ key, n: 0 }), stands = useRef({ n: 0, at, full: false }), [, again] = useState(0);
  // Every opening is a new one, also of the page that still stands because the next has not come: it may have to ask again, or have something to put away.
  if (key !== opened.current.key) opened.current = { key, n: opened.current.n + 1 };
  const { n } = opened.current;
  // What is not drawn itself has nothing to keep.
  if (n === stands.current.n) stands.current.at = at; else if (!stands.current.full || GOES.has(stands.current.at.to)) stands.current = { n, at, full: false };
  const now = stands.current, coming = n !== now.n, swap = () => { if (opened.current.n === n && stands.current.n !== n) { stands.current = { n, at, full: false }; again((x) => x + 1); } };
  useEffect(() => { if (!coming) return; const t = setTimeout(swap, LONGEST); return () => { clearTimeout(t); }; }, [coming, n]);
  const here = { is: coming ? 'leaving' as const : 'here' as const, drawn(yes: boolean) { if (stands.current.n === now.n) stands.current.full = yes; } };
  return <>
    <Standing.Provider key={now.n} value={here}><Screen at={now.at} /></Standing.Provider>
    {coming && <Standing.Provider key={n} value={{ is: 'coming', drawn(yes) { if (yes) swap(); } }}><Screen at={at} /></Standing.Provider>}
  </>;
}
function Screen({ at }: { at: Place }) {
  if (wide.value && (at.to === 'today' || at.to === 'day')) return <WeekScreen day={at.to === 'day' ? at.day : undefined} beside />;
  const Here = SCREENS[at.to as keyof typeof SCREENS] as FunctionComponent<{ at: Place }>;
  return <Here key={keyOf(at)} at={at} />;
}

/** Whoever pressed Tab last works by keyboard, until they press something. It is known before the browser moves on, so the way is open already for the first Tab. */
const byKeys = signal(false);
window.addEventListener('keydown', (e) => { if (e.key === 'Tab') byKeys.value = true; }, true);
window.addEventListener('pointerdown', () => { byKeys.value = false; }, true);

/** A phone that is turned, or unfolded, takes the bar to its other place among the elements, and a browser lets go of a field that is moved. Whoever is writing goes on. */
function useSameField() {
  const now = wide.value, was = useRef(now), field = was.current !== now && over.value ? document.activeElement : null;
  useLayoutEffect(() => {
    was.current = now;
    if (field instanceof HTMLTextAreaElement && field !== document.activeElement) field.focus({ preventScroll: true });
  }, [now]);
}

/** This ends by itself, so there is nothing to press. */
const WAITS = new Set<string>(['elsewhere', 'forgetting', 'held']);
/** The records are not to be had here, and may come back from the locked copy. Only while an engine is there to take them: without one it may be a mistake of ours, and the records are good. */
const away = (why?: string) => !!status.value?.ready && (why === 'lost' || why === 'unreadable');

/** In place of the screens when the records are not at hand. It never looks like a new beginning. */
function CannotOpen({ why }: { why: keyof typeof COPY.trouble }) {
  const lock = useLock(true);
  return (
  <main class="cannot">
    <h1 class="voice">{why === 'newer' && inShell ? COPY.newer.app : COPY.trouble[why]}</h1>
    {why === 'newer' && <AppLine on="old" />}
    {why === 'newer' ? <LoadAgain /> : !WAITS.has(why) && <TryAgain />}
    {away(why) && (onlyGoogle ? <GoogleButton /> : <Button onClick={() => go({ to: 'enter' })}>{COPY.keys.lostHere}</Button>)}
    {why === 'unreadable' && away(why) && <Forget ask={COPY.forgetLocked} onYes={async () => { const d = await forgetHere(); if (!d.need) return d; lock.ask(forgetHere); return { ok: true }; }} />}
    {lock.gate}
  </main>
  );
}

/** Everything was forgotten. This is said on a page of its own, because the page it was asked on is gone too. */
const Emptied = ({ line }: { line: string }) => (
  <main class="cannot">
    <h1 class="voice" tabIndex={-1} ref={(h) => h?.focus()} aria-describedby={stillHere.value && 'still-here'}>{line}</h1>
    {stillHere.value && <p id="still-here">{stillHere.value}</p>}
    <Button onClick={() => location.reload()}>{COPY.beginAgain}</Button>
  </main>
);

const shut = new Set<string>([...(onlyGoogle ? SHUT : []), ...(groupsOn ? [] : ['groups', 'group', 'groupInvite', 'groupOut', 'join'])]);
effect(() => { if (shut.has(place.value.to)) go({ to: 'today' }, { replace: true }); });
export function App() {
  const at = place.value, first = beginning.value, asks = askingInvite.value && !!invited.value && at.to !== 'enter' && at.to !== 'link', open = over.value && !draft.value && !first, faded = open && !byKeys.value, laptop = wide.value && !first && !asks;
  const trouble = status.value?.trouble, Newer = newerLine.value;
  useSameField();
  if (emptied.value !== undefined) return <Emptied line={emptied.value} />;
  if (now.value) return <GooglePage n={now.value} />;
  // Records that a browser cleared, or that will not open, come back through the pages for coming in, so those open even now.
  const coming = away(trouble) && (at.to === 'enter' || at.to === 'link');
  if (failed.value || (trouble && !coming)) return <CannotOpen why={trouble ?? 'broken'} />;
  if (!known.value && at.to !== 'enter' && at.to !== 'link') return <main class="opening" aria-busy="true"><p class="wordmark">Vidura</p></main>;
  // Whoever has just come in is told so while their records open. The button again, or a day that is empty, looked as if it had not worked (issue 174).
  if (onlyGoogle && (cameBack.value ? !status.value?.ready || status.value.opening : status.value?.start && status.value.opening)) return <main class={cameBack.value ? 'cannot at-google' : 'opening'} aria-busy="true">{cameBack.value ? <h1 class="voice">{COPY.keys.google.opening}</h1> : <p class="wordmark">Vidura</p>}</main>;
  // The one button and nothing beside it, not even the bar. At whatever address somebody new comes in: a link to a group, or a page that somebody sent them.
  // Also whoever has records here and is not signed in: what they write would never reach another device (decision 240).
  if (who.value !== 'in') {
    // Numbers that somebody may need this minute wait for no account.
    if (at.to === 'turn' && answers.value.get(at.id)?.state === 'care') return <><div class="phone"><main><Safe key="care"><TurnScreen at={at} /></Safe></main></div><Announcer /></>;
    return who.value === 'opening' ? <main class="opening" aria-busy="true"><p class="wordmark">Vidura</p></main> : <><div class="phone beginning"><main><CannotShow /><Safe><SignIn why={who.value} /></Safe></main></div><Announcer /></>;
  }
  // One tree at both widths, so that turning the phone keeps the page and what is on it. By keyboard the bar comes first on a wide page and last on a phone.
  // Under a finger the page is dim behind the open examples, and nothing there can be read or pressed. By keyboard it is neither: Tab goes on to it, and the examples close.
  // `page` and `heard` stay side by side: whatever changes round them, it is then the bar that is moved and never the page.
  return (
    <>
      {wide.value && <SayBar key="bar" />}
      <div key="page" class={`${laptop ? 'laptop' : 'phone'}${first || asks ? ' beginning' : ''}${faded ? ' faded' : ''}`} inert={faded} onFocusIn={() => { if (open) uncover(); }}>
        {laptop && <header key="words"><span class="wordmark">Vidura</span><Words /></header>}
        {laptop && <section key="day" class="day-side" aria-label="The day"><Safe of={at}><DayScreen at={at.to === 'day' ? at : { to: 'today' }} /></Safe></section>}
        <main key="main">{tookBack.value && !first && !asks && <p class="undone took-back" dir="auto">{tookBack.value}</p>}<CannotShow />{asks ? <Safe key="invite"><InvitePage /></Safe> : first ? <Safe key="first"><FirstMinute /></Safe> : <><CameBack />{Newer && <Newer />}<AppLine on="day" /><AskedCard /><Safe key="screen" of={at}><Screens /></Safe></>}</main>
      </div>
      <Announcer key="heard" />
      {!wide.value && <SayBar key="bar" />}
    </>
  );
}
