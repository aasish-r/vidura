// The first minute, in place of an empty day: how to be addressed, then one sentence. Nothing is set up first, and nothing is guessed.
import type { Out } from '@vidura/engine';
import { arrived } from '../../arrival.ts';
import { COPY } from '../../copy.ts';
import { run, status, useView } from '../../engine.ts';
import { AppLine } from '../../parts/app-line.tsx';
import { Page } from '../../parts/frame.tsx';
import { Button, FootNote, Forget, Voice } from '../../parts/words.tsx';
import { useSignal } from '@preact/signals';
import { useEffect } from 'preact/hooks';
import { livesAt, onlyGoogle } from '../../google-on.ts';
import { begun } from '../../invited.ts';
import { enoughToday } from '../../google-way.ts';
import { useLock } from '../keys/gate.tsx';
import { GoogleButton } from '../keys/google.tsx';
import { forgetHere } from '../keys/forget-here.ts';
import type { Outside } from '../../signed-in.ts';
import { comingIn } from '../../lock.ts';
import { go } from '../../router.ts';
import { ON as FIRST_PAGE, STORY } from '../../first-page.ts';
import { PRIVACY, TERMS } from '../../privacy.ts';
import { askingName } from '../../say/first.ts';
import { focusSay, offer } from '../../say/say-bar.tsx';

const G = COPY.keys.google;
type Way = Out<'hello'>['ways'][number];
/** A name is typed in the say bar, where everything is typed. */
const pick = (w: Way) => {
  if (w.as !== undefined) { void run({ do: 'address', as: w.as }); return; }
  askingName.value = true;
  focusSay();
};

/** The one that asks for a name stays chosen while the bar below waits for it: nothing else beside the finger had changed. */
const WayButton = ({ w }: { w: Way }) => { const waits = w.as === undefined && askingName.value; return <Button look={waits ? 'main' : 'plain'} {...(w.as === undefined ? { 'aria-pressed': waits } : {})} onClick={() => pick(w)}>{w.label}</Button>; };

/** As the owner said yes to it (issue 145). A window that keeps nothing has nothing that is locked, and says that instead. */
function Ruled({ v }: { v: Out<'hello'> }) {
  return (
    <div class="first ruled-day">
      <details class="named"><summary><span class="wordmark">Vidura</span><span class="why">{COPY.story.why}</span></summary><p>{STORY.told}</p></details>
      <h1 tabIndex={-1}>{STORY.line.map((x) => <span key={x}>{x} </span>)}</h1>
      <p class="knows">{STORY.knows}</p>
      <section class="ways" aria-labelledby="ways">
        <h2 id="ways">{v.ask}</h2>
        {v.ways.map((w) => <WayButton key={w.label} w={w} />)}
      </section>
      <p class="promise">{status.value?.forgets ? COPY.forgets : COPY.story.locked} {COPY.story.asks} <a href={PRIVACY}>{COPY.privacy}</a></p>
      {!onlyGoogle && <button type="button" class="used back-again" onClick={() => { comingIn.value = true; go({ to: 'enter' }); }}>{COPY.first.before}</button>}
    </div>
  );
}
function Hello() {
  const v = useView('hello', {});
  if (FIRST_PAGE && !onlyGoogle) return <Page ready={!!v}>{v && <Ruled v={v} />}</Page>;
  return (
    <Page ready={!!v}>
      {v && (
        <div class="first hello">
          {/* First of all, to the eye and to a screen reader: whoever comes back has read the rest before. */}
          {!onlyGoogle && <button type="button" class="used back-again" onClick={() => { comingIn.value = true; go({ to: 'enter' }); }}>{COPY.first.before}</button>}
          {/* Whoever came in with Google has read who this is and the small print, before the button. */}
          <Voice heading first>{onlyGoogle ? COPY.keys.google.first : v.line}</Voice>
          {!onlyGoogle && <p class="notice">{v.about} <a href={PRIVACY}>{COPY.privacy}</a></p>}
          <section class="ways" aria-labelledby="ways">
            <h2 id="ways">{v.ask}</h2>
            {v.ways.map((w) => <WayButton key={w.label} w={w} />)}
          </section>
          {onlyGoogle && <p class="notice">{COPY.keys.google.key} <a href={PRIVACY}>{COPY.privacy}</a></p>}
          {onlyGoogle && <p class="notice">{COPY.keys.google.before}</p>}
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

/** Everything was forgotten from another device, and this one may begin anew. Of its own, because asking for the lock makes a key on the device, and nobody who only looks at the page with the button gets one. */
function Anew() {
  const lock = useLock(true);
  return <><p class="second">{G.anew}</p><Forget ask={G.forgetHere} onYes={async () => { const d = await forgetHere(); if (!d.need) return d; lock.ask(forgetHere); return { ok: true }; }} />{lock.gate}</>;
}
/** The two small links at the foot of a first page. Google asks for the one to privacy where people sign in. */
export const Foot = () => <p class="notice foot-links"><a href={PRIVACY}>{COPY.story.short}</a> <a href={TERMS}>{COPY.story.terms}</a></p>;
/** Google is the one way in (issue 171): who this is, one button, a word on privacy, and two links. What it is not and for whom stands in the terms and at the question about the AI (the owner, 1 January 2027). Nothing can be told to it before, because nothing would keep it.
 *  Whoever has records here already reads that they are here and what becomes of them, and whoever was in reads why they are not any more (decision 240). */
export function SignIn({ why }: { why: Outside }) {
  if (livesAt) return <Page ready><div class="first hello one-way"><h1 class="the-line" tabIndex={-1}>{STORY.line.map((x) => <span key={x}>{x} </span>)}</h1><p class="second">{STORY.knows}</p><p>{G.livesAt}<a class="used" href={livesAt}>{new URL(livesAt).host}</a>.</p></div></Page>;
  return <SignInHere why={why} />;
}
function SignInHere({ why }: { why: Outside }) {
  const v = useView('hello', {}), s = status.value, enough = enoughToday(), here = why === 'none' && !s?.start;
  return (
    <Page ready={!!v}>
      {v && (
        <div class="first hello one-way">
          {/* The owner's line stands here too (31 December 2026). Whoever was in and is not any more reads why, and nothing before it. */}
          {why === 'none' ? <><h1 class="the-line" tabIndex={-1}>{STORY.line.map((x) => <span key={x}>{x} </span>)}</h1><Voice>{enough ? G.enough : v.line}</Voice>{!enough && <><p class="second">{STORY.knows}</p><section class="said-like" aria-labelledby="like"><h2 id="like">{STORY.like}</h2><ul role="list">{STORY.say.map((x) => <li key={x}>“{x}”</li>)}</ul></section></>}</> : <Voice heading first>{enough ? G.enough : why === 'key' ? G.keyGone : s?.copy ?? ''}</Voice>}
          {(here || why === 'removed') && <p class="second">{here ? G.here : G.backIn}</p>}
          <div class="ways">{enough ? <GoogleButton look="plain">{G.another}</GoogleButton> : <GoogleButton />}</div>
          {why === 'forgotten' && <Anew />}
          {arrived.group && <p class="second">{COPY.groups.first}</p>}
          {s?.forgets && <p class="second">{COPY.forgets}</p>}
          {why === 'none' && <p class="second trust"><strong>{STORY.trust[0]}</strong> {STORY.trust[1]}</p>}
          <AppLine on="first" />
          <Foot />
        </div>
      )}
    </Page>
  );
}
export const FirstMinute = () => (status.value?.start === 'hello' ? <Hello /> : <FirstSay />);
