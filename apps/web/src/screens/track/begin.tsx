// Pages of Track that are fetched when they are opened: the one question about what was tapped (#184), and Time with what stands below it (docs/decisions/235).
import type { Go, Out } from '@vidura/engine';
import type { ComponentChildren, FunctionComponent } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { COPY } from '../../copy.ts';
import { BackBar, Page } from '../../parts/frame.tsx';

type At = Extract<Go, { to: 'track' }>;
type Asked = { at: At; asks?: Out<'track'>['asks'] };
/** A page that comes when it is opened. */
const later = <X extends object>(fetched: () => Promise<FunctionComponent<X>>) => function Later(x: X) {
  const [Here, came] = useState<FunctionComponent<X>>(), [failed, fails] = useState(false);
  useEffect(() => { let here = true; fetched().then((p) => { if (here) came(() => p); }, () => { if (here) fails(true); }); return () => { here = false; }; }, []);
  return Here ? <Here {...x} /> : <Page ready={failed}><BackBar />{failed && <p class="gutter second">{COPY.groups.notHere}</p>}</Page>;
};
const time = () => import('./time.tsx');
export const AskLater = later<Asked>(() => import('./track-ask.tsx').then((m) => m.AskScreen)), WeekLater = later<object>(() => time().then((m) => m.WeekHoursScreen)), AppsLater = later<object>(() => time().then((m) => m.AppsScreen)), TimeLater = later<{ v: Out<'track'>; lines: (without: string[]) => ComponentChildren }>(() => time().then((m) => m.TimeScreen));
