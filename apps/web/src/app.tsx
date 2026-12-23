import { signal } from '@preact/signals';
import type { FunctionComponent } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { COPY } from './copy.ts';
import { emptied, failed, known, run, status, stillHere, tookBack } from './engine.ts';
import { inShell } from './offline.ts';
import { Announcer } from './parts/announce.tsx';
import { CannotShow, Safe, TryAgain } from './parts/cannot-show.tsx';
import { Words, wide } from './parts/frame.tsx';
import { LoadAgain } from './parts/load-again.tsx';
import { Button, Forget } from './parts/words.tsx';
import { useLock } from './screens/keys/gate.tsx';
import { go, over, place, uncover } from './router.ts';
import type { Place, PlaceName } from './routes.ts';
import { beginning } from './say/first.ts';
import { draft } from './say/draft.ts';
import { SayBar } from './say/say-bar.tsx';
import { BellScreen } from './screens/bell/bell.tsx';
import { DayScreen, NightScreen } from './screens/day/day.tsx';
import { SaidScreen, WordsScreen } from './screens/day/said.tsx';
import { FirstMinute } from './screens/first/first.tsx';
import { AskedCard, CameBack } from './screens/keys/asked.tsx';
import { DeviceScreen, DevicesScreen } from './screens/keys/devices.tsx';
import { EnterScreen, LinkScreen } from './screens/keys/link.tsx';
import { RecoveryScreen } from './screens/keys/recovery.tsx';
import { SealedScreen } from './screens/keys/sealed.tsx';
import type { Left } from './screens/left.ts';
import { NoteScreen, NotesScreen } from './screens/notes/notes.tsx';
import { TurnScreen } from './screens/say/turn.tsx';
import { GoalScreen, LineScreen, TrackScreen } from './screens/track/index.tsx';
import { EntriesScreen, HaveOweScreen, HealthScreen } from './screens/track/records.tsx';
import { TaskScreen, TasksScreen } from './screens/tasks/tasks.tsx';
import { WeekScreen } from './screens/week/week.tsx';
import { CardScreen, FactScreen, KnownScreen } from './screens/you/known.tsx';
import { LeavesScreen, ReadsScreen, UsedScreen, YouScreen } from './screens/you/you.tsx';

type ScreenFor<K extends PlaceName> = FunctionComponent<{ at: Extract<Place, { to: K }> }>;

/** Every place and its screen. It does not compile if a place in the contract has no screen and is not in the list of what is left. */
const SCREENS: { [K in Exclude<PlaceName, Left>]: ScreenFor<K> } = {
  today: DayScreen, day: DayScreen, week: ({ at }) => <WeekScreen day={at.day} />, night: NightScreen, words: WordsScreen, said: SaidScreen, turn: TurnScreen, care: () => <DayScreen at={{ to: 'today' }} />,
  tasks: TasksScreen, task: TaskScreen, bell: BellScreen,
  notes: NotesScreen, note: NoteScreen, you: YouScreen, known: KnownScreen, card: CardScreen, fact: FactScreen, used: UsedScreen, reads: ReadsScreen, leaves: LeavesScreen,
  sealed: SealedScreen, recovery: RecoveryScreen, devices: DevicesScreen, device: DeviceScreen, link: LinkScreen, enter: EnterScreen,
  track: TrackScreen, goal: GoalScreen, line: LineScreen, entries: EntriesScreen, haveOwe: HaveOweScreen, health: HealthScreen,
};

function Screen() {
  const at = place.value;
  if (wide.value && (at.to === 'today' || at.to === 'day')) return <WeekScreen day={at.to === 'day' ? at.day : undefined} />;
  const Here = SCREENS[at.to as keyof typeof SCREENS] as FunctionComponent<{ at: Place }>;
  // One thing's page never becomes another's: an open form or an Undo would then act on the wrong record.
  return <Here key={'id' in at ? `${at.to} ${at.id}` : at.to} at={at} />;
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

/** The box on that page is the second question already. A phone asks for its own lock then. */
const forgetHere = async () => { const d = await run({ do: 'forgetEverything', sure: true }); return d.again ? run({ do: 'forgetEverything', sure: true, again: true }) : d; };
/** In place of the screens when the records are not at hand. It never looks like a new beginning. */
function CannotOpen({ why }: { why: keyof typeof COPY.trouble }) {
  const lock = useLock(true);
  return (
  <main class="cannot">
    <h1 class="voice">{why === 'newer' && inShell ? COPY.newer.app : COPY.trouble[why]}</h1>
    {why === 'newer' ? <LoadAgain /> : !WAITS.has(why) && <TryAgain />}
    {away(why) && <Button onClick={() => go({ to: 'enter' })}>{COPY.keys.lostHere}</Button>}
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

export function App() {
  const at = place.value, first = beginning.value, open = over.value && !draft.value && !first, faded = open && !byKeys.value, laptop = wide.value && !first;
  const trouble = status.value?.trouble;
  useSameField();
  if (emptied.value !== undefined) return <Emptied line={emptied.value} />;
  // Records that a browser cleared, or that will not open, come back through the pages for coming in, so those open even now.
  const coming = away(trouble) && (at.to === 'enter' || at.to === 'link');
  if (failed.value || (trouble && !coming)) return <CannotOpen why={trouble ?? 'broken'} />;
  if (!known.value && at.to !== 'enter' && at.to !== 'link') return <main class="opening" aria-busy="true"><p class="wordmark">Vidura</p></main>;
  // One tree at both widths, so that turning the phone keeps the page and what is on it. By keyboard the bar comes first on a wide page and last on a phone.
  // Under a finger the page is dim behind the open examples, and nothing there can be read or pressed. By keyboard it is neither: Tab goes on to it, and the examples close.
  // `page` and `heard` stay side by side: whatever changes round them, it is then the bar that is moved and never the page.
  return (
    <>
      {wide.value && <SayBar key="bar" />}
      <div key="page" class={`${laptop ? 'laptop' : 'phone'}${first ? ' beginning' : ''}${faded ? ' faded' : ''}`} inert={faded} onFocusIn={() => { if (open) uncover(); }}>
        {laptop && <header key="words"><span class="wordmark">Vidura</span><Words /></header>}
        {laptop && <section key="day" class="day-side" aria-label="The day"><Safe of={at}><DayScreen at={at.to === 'day' ? at : { to: 'today' }} /></Safe></section>}
        <main key="main">{tookBack.value && !first && <p class="undone took-back" dir="auto">{tookBack.value}</p>}<CannotShow />{first ? <Safe key="first"><FirstMinute /></Safe> : <><CameBack /><AskedCard /><Safe key="screen" of={at}><Screen /></Safe></>}</main>
      </div>
      <Announcer key="heard" />
      {!wide.value && <SayBar key="bar" />}
    </>
  );
}
