// The first minute, in place of an empty day: how to be addressed, then one sentence. Nothing is set up first, and nothing is guessed.
import type { Out } from '@vidura/engine';
import { arrived } from '../../arrival.ts';
import { COPY } from '../../copy.ts';
import { run, status, useView } from '../../engine.ts';
import { AppLine } from '../../parts/app-line.tsx';
import { Page } from '../../parts/frame.tsx';
import { Button, FootNote, Voice } from '../../parts/words.tsx';
import { useSignal } from '@preact/signals';
import { useEffect } from 'preact/hooks';
import { onlyGoogle } from '../../google-on.ts';
import { begun } from '../../invited.ts';
import { enoughToday } from '../../google-way.ts';
import { GoogleButton, InviteHere } from '../keys/google.tsx';
import { comingIn } from '../../lock.ts';
import { go } from '../../router.ts';
import { firstPage, STORY } from '../../first-page.ts';
import { PRIVACY } from '../../privacy.ts';
import { askingName } from '../../say/first.ts';
import { focusSay, offer } from '../../say/say-bar.tsx';
import { opens } from '../left.ts';

type Way = Out<'hello'>['ways'][number];
/** A name is typed in the say bar, where everything is typed. */
const pick = (w: Way) => {
  if (w.as !== undefined) { void run({ do: 'address', as: w.as }); return; }
  askingName.value = true;
  focusSay();
};

/** As the owner said yes to it (issue 145). A window that keeps nothing has nothing that is locked, and says that instead. */
function Ruled({ v }: { v: Out<'hello'> }) {
  return (
    <div class="first ruled-day">
      <details class="named"><summary><span class="wordmark">Vidura</span><span class="why">{COPY.story.why}</span></summary><p>{STORY.told}</p></details>
      <h1 tabIndex={-1}>{STORY.line.map((x) => <span key={x}>{x} </span>)}</h1>
      <p class="knows">{STORY.knows}</p>
      <section class="ways" aria-labelledby="ways">
        <h2 id="ways">{v.ask}</h2>
        {v.ways.map((w) => <Button key={w.label} onClick={() => pick(w)}>{w.label}</Button>)}
      </section>
      <p class="promise">{status.value?.forgets ? COPY.forgets : COPY.story.locked} {COPY.story.asks} <a href={PRIVACY}>{COPY.privacy}</a></p>
      {!onlyGoogle && opens({ to: 'enter' }) && <button type="button" class="used back-again" onClick={() => { comingIn.value = true; go({ to: 'enter' }); }}>{COPY.first.before}</button>}
    </div>
  );
}
function Hello() {
  const v = useView('hello', {});
  if (firstPage() && !onlyGoogle) return <Page ready={!!v}>{v && <Ruled v={v} />}</Page>;
  return (
    <Page ready={!!v}>
      {v && (
        <div class="first hello">
          {/* First of all, to the eye and to a screen reader: whoever comes back has read the rest before. */}
          {!onlyGoogle && opens({ to: 'enter' }) && <button type="button" class="used back-again" onClick={() => { comingIn.value = true; go({ to: 'enter' }); }}>{COPY.first.before}</button>}
          {/* Whoever came in with Google has read who this is and the small print, before the button. */}
          <Voice heading first>{onlyGoogle ? COPY.keys.google.first : v.line}</Voice>
          {!onlyGoogle && <p class="notice">{v.about} <a href={PRIVACY}>{COPY.privacy}</a></p>}
          <section class="ways" aria-labelledby="ways">
            <h2 id="ways">{v.ask}</h2>
            {v.ways.map((w) => <Button key={w.label} onClick={() => pick(w)}>{w.label}</Button>)}
          </section>
          {onlyGoogle && <p class="notice">{COPY.keys.google.key} <a href={PRIVACY}>{COPY.privacy}</a></p>}
        </div>
      )}
    </Page>
  );
}

/** What people say. A tap puts it in the bar and files nothing: it would be somebody else's tablet. */
function FirstSay() {
  const v = useView('begin', {});
  return (
    <Page ready={!!v}>
      {v && (
        <div class="first">
          <Voice heading first>{v.line}</Voice>
          <section class="people-say" aria-labelledby="say">
            <h2 id="say">{v.title}</h2>
            <ul role="list">{v.could.map((c) => <li key={c}><button type="button" onClick={() => void offer(c)}>{c}</button></li>)}</ul>
            <FootNote>{v.foot}</FootNote>
          </section>
        </div>
      )}
    </Page>
  );
}

/** Google is the one way in (issue 171): who this is, one button, and the small print. Nothing can be told to it before, because nothing would keep it. */
export function OneButton() {
  const v = useView('hello', {});
  return (
    <Page ready={!!v}>
      {v && (
        <div class="first hello one-way">
          <Voice heading first>{enoughToday() ? COPY.keys.google.enough : v.line}</Voice>
          <div class="ways">{enoughToday() ? <GoogleButton look="plain">{COPY.keys.google.another}</GoogleButton> : <GoogleButton />}<InviteHere /></div>
          {/* The link itself is kept nowhere, so it does not come back from Google with them. */}
          {arrived.group && <p class="second">{COPY.groups.first}</p>}
          <p class="notice">{COPY.keys.google.about} {status.value?.forgets && COPY.forgets} <a href={PRIVACY}>{COPY.privacy}</a></p>
          <AppLine on="first" />
        </div>
      )}
    </Page>
  );
}
export const FirstMinute = () => (status.value?.start === 'hello' ? <Hello /> : <FirstSay />);
