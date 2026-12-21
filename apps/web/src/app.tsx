import type { FunctionComponent } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { COPY } from './copy.ts';
import { failed, status } from './engine.ts';
import { Announcer } from './parts/announce.tsx';
import { wide, Words } from './parts/frame.tsx';
import { Button } from './parts/words.tsx';
import { over, place } from './router.ts';
import type { Place, PlaceName } from './routes.ts';
import { SayBar } from './say/say-bar.tsx';
import { draft } from './say/say.ts';
import { BellScreen } from './screens/bell/bell.tsx';
import { DayScreen, NightScreen } from './screens/day/day.tsx';
import { SaidScreen, WordsScreen } from './screens/day/said.tsx';
import { TurnScreen } from './screens/say/turn.tsx';
import { TaskScreen, TasksScreen } from './screens/tasks/tasks.tsx';
import { WeekScreen } from './screens/week/week.tsx';

type ScreenFor<K extends PlaceName> = FunctionComponent<{ at: Extract<Place, { to: K }> }>;

/** An area fetched when it is first opened, so that the first page stays small. */
function later<P extends object>(fetch: () => Promise<{ default: FunctionComponent<P> }>): FunctionComponent<P> {
  let Got: FunctionComponent<P> | undefined;
  return (props: P) => {
    const [, redraw] = useState(!!Got);
    useEffect(() => { if (!Got) void fetch().then((m) => { Got = m.default; redraw(true); }); }, []);
    return Got ? <Got {...props} /> : null;
  };
}
const Track = later(() => import('./screens/track/index.tsx'));
const Notes = later(() => import('./screens/notes/index.tsx'));
const You = later(() => import('./screens/you/index.tsx'));
const First = later(() => import('./screens/first/index.tsx'));

/** Every place and its screen. The type fails if a place in the contract has none. */
const SCREENS: { [K in PlaceName]: ScreenFor<K> } = {
  today: DayScreen, day: DayScreen, week: ({ at }) => <WeekScreen day={at.day} />, night: NightScreen, words: WordsScreen, said: SaidScreen, turn: TurnScreen, care: () => <DayScreen at={{ to: 'today' }} />,
  tasks: TasksScreen, task: TaskScreen, bell: BellScreen,
  track: Track, goal: Track, line: Track, entries: Track, haveOwe: Track, health: Track,
  notes: Notes, note: Notes,
  you: You, known: You, card: You, fact: You, used: You, sealed: You, reads: You, leaves: You, recovery: You,
};

function Screen() {
  const at = place.value;
  if (at.to === 'today' && status.value?.first) return <First at={at} />;
  if (wide.value && (at.to === 'today' || at.to === 'day')) return <WeekScreen day={at.to === 'day' ? at.day : undefined} />;
  const Here = SCREENS[at.to] as FunctionComponent<{ at: Place }>;
  return <Here at={at} />;
}

/** In place of the screens when the records are not at hand. It never looks like a new beginning. */
const CannotOpen = ({ why }: { why?: keyof typeof COPY.trouble }) => (
  <main class="cannot">
    <h1 class="voice">{why ? COPY.trouble[why] : COPY.cannotOpen}</h1>
    {why !== 'elsewhere' && <Button onClick={() => location.reload()}>{COPY.again}</Button>}
  </main>
);

export function App() {
  const at = place.value, faded = over.value && !draft.value;
  const trouble = status.value?.trouble;
  if (failed.value || trouble) return <CannotOpen why={trouble} />;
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
