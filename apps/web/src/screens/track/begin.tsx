// Track with nothing on it yet, and "Track something" below the lines: one question, buttons, and one question more about what was tapped (#182).
// What was typed becomes the person's own sentence, "Weight 72 kg". The device reads it alone, and it has an answer, an Undo and a place in the history like every other. Nothing is kept before it.
import type { Go, Out } from '@vidura/engine';
import type { FunctionComponent } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { COPY } from '../../copy.ts';
import { BackBar, Page } from '../../parts/frame.tsx';
import { PlusIcon } from '../../parts/icons.tsx';
import { Voice } from '../../parts/words.tsx';
import { go } from '../../router.ts';
import { offer } from '../../say/say-bar.tsx';

type At = Extract<Go, { to: 'track' }>;
export type Kind = Exclude<NonNullable<At['add']>, 'new' | 'apps'>;
export const KINDS = ['weight', 'sleep', 'spending', 'savings', 'exercise', 'headaches'] as const satisfies readonly Kind[];

/** What could be tracked, as buttons. A tap leads to one question. */
export const BeginWith = ({ at }: { at: At }) => (
  <ul role="list" class="begin-with">
    {KINDS.map((k) => <li key={k}><button type="button" class="begin-one" onClick={() => go({ ...at, add: k }, { replace: at.add === 'new' })}><PlusIcon />{COPY.begin.of[k]}</button></li>)}
    <li><button type="button" class="begin-one" onClick={() => void offer('')}><PlusIcon />{COPY.begin.of.else}</button></li>
  </ul>
);
export const Begin = ({ at }: { at: At }) => <div class="begin"><Voice heading>{COPY.begin.title}</Voice><p class="second">{COPY.begin.tap}</p><BeginWith at={at} /></div>;

/** The page of the question comes when it is opened. */
type Asked = { at: At; asks?: Out<'track'>['asks'] };
export function AskLater(x: Asked) {
  const [Here, came] = useState<FunctionComponent<Asked>>(), [failed, fails] = useState(false);
  useEffect(() => { let here = true; import('./track-ask.tsx').then((m) => { if (here) came(() => m.AskScreen); }, () => { if (here) fails(true); }); return () => { here = false; }; }, []);
  return Here ? <Here {...x} /> : <Page ready={failed}><BackBar />{failed && <p class="gutter second">{COPY.groups.notHere}</p>}</Page>;
}
