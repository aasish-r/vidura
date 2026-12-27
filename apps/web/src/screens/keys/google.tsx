// The way in with a Google account (issue 171): its button, and the page that stands while the app speaks to Google.
import { COPY } from '../../copy.ts';
import type { How } from '../../google-flow.ts';
import { now, type Now, toGoogle } from '../../google-way.ts';
import { Button } from '../../parts/words.tsx';

const G = COPY.keys.google;
/** The one way in. Beside it nothing has to be said: what it means stands on the page about privacy. */
export const GoogleButton = ({ how = { how: 'go' }, small, look = 'main', children }: { how?: How; small?: boolean; look?: 'main' | 'plain'; children?: string }) => <Button look={look} small={small ?? false} onClick={() => { toGoogle(how); }}>{children ?? G.go}</Button>;

/** In place of every other page, from the way back until what came of it is said. */
export const GooglePage = ({ n }: { n: Now }) => (
  <main class="cannot at-google" aria-busy={n.is === 'busy'}>
    {n.is === 'busy' ? <h1 class="voice">{G.busy}</h1> : <><h1 class="voice" tabIndex={-1} ref={(h) => h?.focus()}>{n.line}</h1><Button look="main" onClick={() => { now.value = undefined; }}>{G.goOn}</Button></>}
  </main>
);
