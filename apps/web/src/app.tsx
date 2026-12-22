import type { FunctionComponent } from 'preact';
import { COPY } from './copy.ts';
import { emptied, failed, status, stillHere } from './engine.ts';
import { inShell } from './offline.ts';
import { Announcer } from './parts/announce.tsx';
import { Words, wide } from './parts/frame.tsx';
import { LoadAgain } from './parts/load-again.tsx';
import { Button } from './parts/words.tsx';
import { go, over, place } from './router.ts';
import type { Place, PlaceName } from './routes.ts';
import { beginning } from './say/first.ts';
import { draft } from './say/say.ts';
import { SayBar } from './say/say-bar.tsx';
import { BellScreen } from './screens/bell/bell.tsx';
import { DayScreen, NightScreen } from './screens/day/day.tsx';
import { SaidScreen, WordsScreen } from './screens/day/said.tsx';
import { FirstMinute } from './screens/first/first.tsx';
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
  return <Here at={at} />;
}

/** In place of the screens when the records are not at hand. It never looks like a new beginning. */
const CannotOpen = ({ why }: { why: keyof typeof COPY.trouble }) => (
  <main class="cannot">
    <h1 class="voice">{why === 'newer' && inShell ? COPY.newer.app : COPY.trouble[why]}</h1>
    {why === 'newer' ? <LoadAgain /> : why !== 'elsewhere' && <Button onClick={() => location.reload()}>{COPY.again}</Button>}
    {why === 'lost' && <Button onClick={() => go({ to: 'enter' })}>{COPY.keys.lostHere}</Button>}
  </main>
);

/** Everything was forgotten. This is said on a page of its own, because the page it was asked on is gone too. */
const Emptied = ({ line }: { line: string }) => (
  <main class="cannot">
    <h1 class="voice" tabIndex={-1} ref={(h) => h?.focus()} aria-describedby={stillHere.value && 'still-here'}>{line}</h1>
    {stillHere.value && <p id="still-here">{stillHere.value}</p>}
    <Button onClick={() => location.reload()}>{COPY.beginAgain}</Button>
  </main>
);

export function App() {
  const at = place.value, first = beginning.value, faded = over.value && !draft.value && !first;
  const trouble = status.value?.trouble;
  if (emptied.value !== undefined) return <Emptied line={emptied.value} />;
  // Records that a browser cleared come back through the pages for coming in, so those open even now.
  const coming = trouble === 'lost' && (at.to === 'enter' || at.to === 'link');
  if (failed.value || (trouble && !coming)) return <CannotOpen why={trouble ?? 'broken'} />;
  if (first) return <><main class="phone beginning"><FirstMinute /></main><SayBar /><Announcer /></>;
  if (!wide.value) return <><main class={faded ? 'phone faded' : 'phone'} inert={faded}><Screen /></main><SayBar /><Announcer /></>;
  const day: Place = at.to === 'day' ? at : { to: 'today' };
  return (
    <>
      <SayBar />
      <div class={faded ? 'laptop faded' : 'laptop'} inert={faded}>
        <header><span class="wordmark">Vidura</span><Words /></header>
        <section class="day-side" aria-label="The day"><DayScreen at={day} /></section>
        <main><Screen /></main>
      </div>
      <Announcer />
    </>
  );
}
