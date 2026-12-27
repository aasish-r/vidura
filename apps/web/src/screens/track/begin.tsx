// "Track something" and "Add yours" on Track: one question, and it comes when it is asked for (#184).
import type { Go, Out } from '@vidura/engine';
import type { FunctionComponent } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { COPY } from '../../copy.ts';
import { BackBar, Page } from '../../parts/frame.tsx';

type At = Extract<Go, { to: 'track' }>;
/** The page of the question comes when it is opened. */
type Asked = { at: At; asks?: Out<'track'>['asks'] };
export function AskLater(x: Asked) {
  const [Here, came] = useState<FunctionComponent<Asked>>(), [failed, fails] = useState(false);
  useEffect(() => { let here = true; import('./track-ask.tsx').then((m) => { if (here) came(() => m.AskScreen); }, () => { if (here) fails(true); }); return () => { here = false; }; }, []);
  return Here ? <Here {...x} /> : <Page ready={failed}><BackBar />{failed && <p class="gutter second">{COPY.groups.notHere}</p>}</Page>;
}
