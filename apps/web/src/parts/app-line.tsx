// The one quiet line about the phone app (docs/decisions/239). What it says is fetched only where there is an app to speak of, so nobody else's opening pays for it.
import type { FunctionComponent } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { shell } from '../can-prf.ts';
import { demoAt } from '../keep.ts';

/** `beside`: at a computer, where a page says that only the phone app can do something. `day`, and `old` where it can open its records no more: in the app itself. */
export type Which = 'first' | 'you' | 'beside' | 'day' | 'old';
/** The page's own head names the newest app. apps/front/build.ts writes it there only when it is signed with the final key and lies beside the page. */
const some = demoAt === null && (shell || !!document.querySelector<HTMLMetaElement>('[name=phone-app]')?.content);
export function AppLine({ on }: { on: Which }) {
  const [Its, came] = useState<FunctionComponent<{ on: Which }>>();
  useEffect(() => { if (some) import('./the-app.tsx').then((m) => { came(() => m.TheApp); }, () => { /* then nothing is offered */ }); }, []);
  return Its ? <Its on={on} /> : null;
}
