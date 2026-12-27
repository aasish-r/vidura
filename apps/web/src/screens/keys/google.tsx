// The way in with a Google account (issue 171): its button, and the page that stands while the app speaks to Google.
import { useSignal } from '@preact/signals';
import { useEffect } from 'preact/hooks';
import { COPY } from '../../copy.ts';
import { status } from '../../engine.ts';
import type { How } from '../../google-flow.ts';
import { now, type Now, theseOnes, toGoogle } from '../../google-way.ts';
import { getReady, step, touch } from '../../lock.ts';
import { announce } from '../../parts/announce.tsx';
import { Button, Field, Voice } from '../../parts/words.tsx';

const G = COPY.keys.google;
/** The one way in. Beside it nothing has to be said: what it means stands on the page about privacy. */
export const GoogleButton = ({ how = { how: 'go' }, small, look = 'main', children }: { how?: How; small?: boolean; look?: 'main' | 'plain'; children?: string }) => <Button look={look} small={small ?? false} onClick={() => { toGoogle(how); }}>{children ?? G.go}</Button>;

/** Records from before Google have a lock of their own. It stands behind the new key this once, and is not asked for again. */
function Before({ n }: { n: Extract<Now, { is: 'lock' }> }) {
  const typed = useSignal(''), line = useSignal(''), busy = useSignal(false), paper = status.value?.lock === 'paper';
  useEffect(() => { void getReady(); }, []);
  const on = async (open: () => Promise<{ ok: boolean; line?: string }>) => {
    if (busy.value) return; busy.value = true; line.value = '';
    try { const d = await open(), e = d.ok ? await n.go() : d; if (!e.ok) { line.value = e.line ?? COPY.keys.failed; announce(line.value); } } finally { busy.value = false; }
  };
  return (
    <form class="keys-form" onSubmit={(e) => { e.preventDefault(); void on(() => step({ step: 'finger', paper: typed.value })); }}>
      <Voice heading>{G.before}</Voice>
      {!paper && <Button look="main" disabled={busy.value} onClick={() => void on(() => touch((a) => ({ step: 'finger', with: a }), undefined, true))}>{G.goOn}</Button>}
      {/* Only for somebody who has no other lock, or whose lock did not open. */}
      {(paper || line.value) && <>
        <Field label={COPY.keys.gate.paperOnly} value={typed.value} autocomplete="off" autocapitalize="characters" spellcheck={false} onInput={(e) => { typed.value = e.currentTarget.value; }} />
        <Button type="submit" small disabled={busy.value || !typed.value.trim()}>{COPY.keys.gate.open}</Button>
      </>}
      {line.value && <p class="second">{line.value}</p>}
    </form>
  );
}
/** In place of every other page, from the way back until what came of it is said. */
export function GooglePage({ n }: { n: Now }) {
  return (
    <main class="cannot at-google" aria-busy={n.is === 'busy'}>
      {n.is === 'busy' ? <h1 class="voice">{G.busy}</h1> : n.is === 'lock' ? <Before n={n} /> : <>
        <h1 class="voice" tabIndex={-1} ref={(h) => h?.focus()}>{n.line}</h1>
        {n.is === 'other' ? <><Button look="main" onClick={() => { theseOnes(true); }}>{G.these}</Button><Button onClick={() => { theseOnes(false); }}>{G.leave}</Button></>
          : <Button look="main" onClick={() => { now.value = undefined; }}>{G.goOn}</Button>}
      </>}
    </main>
  );
}
