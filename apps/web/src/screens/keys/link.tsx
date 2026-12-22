// Coming in: a second device beside the first with the same six digits on both, or a new one with a passkey or the key on paper.
import { signal, useSignal } from '@preact/signals';
import type { KeyBack } from '@vidura/engine';
import { useEffect, useMemo } from 'preact/hooks';
import { arrived } from '../../arrival.ts';
import { COPY, NAMES } from '../../copy.ts';
import { afresh, client, enterBy, google, toGoogle } from '../../google.ts';
import { cameBack, comingIn, getReady, passkeys, step, touch } from '../../lock.ts';
import { status } from '../../engine.ts';
import { turnedAway } from '../../offline.ts';
import { mine } from '../../own.ts';
import { announce } from '../../parts/announce.tsx';
import { BackBar, Page } from '../../parts/frame.tsx';
import { LoadAgain } from '../../parts/load-again.tsx';
import { Button, Card, Field, Pair, Title, Voice, Why } from '../../parts/words.tsx';
import { qr } from '../../qr.ts';
import { go } from '../../router.ts';
import { copyText } from '../../save.ts';
import { LockOffer } from './devices.tsx';
import { useLock } from './gate.tsx';

const K = COPY.keys.link, E = COPY.keys.enter;

/** In, and everything is here: straight to the day, which says so. Whatever is not as it should be is said on the page itself. */
const toDay = (d: KeyBack): boolean => { if (!d.ok || !d.whole) return false; go({ to: 'today' }, { replace: true }); cameBack.value = { to: 'today', line: d.line ?? '' }; return true; };

/** An invite was opened. What went wrong with it is said on the page for coming in, because that is what is left to do. */
const inviteSaid = signal(''), usedUp = signal(false);
/** On the page with the code somebody said that they have a key on paper. */
const withPaper = signal(false);
export async function useInvite(code: string) {
  delete arrived.invite;
  const d = await step({ step: 'invite', code });
  if (!d.line) return;
  inviteSaid.value = d.line; usedUp.value = !!d.used; announce(d.line);
  go({ to: 'enter' });
}

const Code = ({ link }: { link: string }) => {
  const { size, path } = useMemo(() => qr(link), [link]);
  return <svg class="code" role="img" aria-label={K.code} viewBox={`0 0 ${size} ${size}`} shape-rendering="crispEdges"><path d={path} /></svg>;
};

export function LinkScreen() {
  const at = useSignal<KeyBack | undefined>(undefined), line = useSignal(''), copied = useSignal<boolean | undefined>(undefined), busy = useSignal(false), leaves = useSignal(''), here = useSignal(true), lone = useSignal(false), lock = useLock(true);
  /** The other device's code, or one of our own, which has a `link` to show. Its secret stays in this page's memory and is used once. */
  const code = useSignal<{ secret: string; link?: string } | undefined>(undefined);
  /** Both devices wait for each other here, for ten minutes. Answers at once when the lock has to be opened before anyone is let in. */
  const wait = async () => {
    const d = await step({ step: 'link', secret: code.value!.secret });
    if (here.value && !d.need) {
      if (d.ok) { at.value = d; if (d.digits) announce(`${d.side === 'old' ? K.oldAsks : K.newAsks} ${d.digits.replace(/\D/g, '').split('').join(' ')}`); }   // one by one, so that they are read as digits
      else if (d.line) { line.value = d.line; lone.value = !!d.lone; announce(d.line); }
    }
    return d;
  };
  const start = async () => {
    line.value = ''; leaves.value = ''; lone.value = false; at.value = undefined; copied.value = undefined;
    if (arrived.link) { code.value = { secret: arrived.link }; delete arrived.link; }
    else { const made = await step({ step: 'code' }); if (!made.secret) { line.value = made.line ?? COPY.keys.failed; announce(line.value); return; } code.value = { secret: made.secret, link: made.link }; }
    if ((await wait()).need) lock.ask(wait);
  };
  /** There is a way in now. The other device still waits with the same code, so nothing is scanned twice. */
  const goOn = async () => { line.value = ''; lone.value = false; if ((await wait()).need) lock.ask(wait); };
  useEffect(() => { here.value = true; void start(); return () => { here.value = false; void step({ step: 'no' }); }; }, []);
  const say = async (yes: boolean) => {
    if (busy.value) return;
    busy.value = true;
    try { const d = await step({ step: yes ? 'yes' : 'no' }); if (toDay(d)) { announce(d.line ?? ''); return; } leaves.value = d.me ?? ''; line.value = d.line ?? COPY.keys.failed; announce(line.value); at.value = undefined; } finally { busy.value = false; }
  };
  const copy = async () => { copied.value = await copyText(code.value?.link ?? ''); announce(copied.value ? COPY.keys.recovery.copied : K.notCopied); };
  const old = at.value?.side === 'old';
  return (
    <Page ready>
      <BackBar />
      <Title>{NAMES.link}</Title>
      {line.value && lone.value ? <><LockOffer when first={code.value?.secret} onDone={(how) => { if (how === 'taken') void goOn(); }} /></> : line.value ? (
        <div class="gutter keys-form"><Voice>{line.value}</Voice>{turnedAway.value && <LoadAgain />}<Pair><Button small onClick={() => go({ to: 'today' }, { replace: true })}>{K.done}</Button>{leaves.value ? <Button small onClick={() => go({ to: 'device', id: leaves.value })}>{COPY.keys.device.leave}</Button> : <Button small onClick={() => void start()}>{K.again}</Button>}</Pair></div>
      ) : at.value?.digits ? (
        <Card>
          <p>{old ? K.oldAsks : K.newAsks}</p>
          <p class="digits" data-digits>{at.value.digits}</p>
          <Pair><Button look="main" small disabled={busy.value} onClick={() => void say(true)}>{K.yes}</Button><Button small onClick={() => void say(false)}>{K.no}</Button></Pair>
          {old && <Why><p>{K.oldWhy}</p></Why>}
          {busy.value && <p class="second" role="status">{K.waiting}</p>}
        </Card>
      ) : code.value?.link && !lock.gate ? (
        <Card>
          <h2 class="strong">{K.show}</h2>
          <Code link={code.value.link} />
          <Button look="text" onClick={() => void copy()}>{copied.value ? COPY.keys.recovery.copied : K.copy}</Button>
          {copied.value === false && <p class="second">{K.notCopied}</p>}
          <Why><p>{K.how}</p></Why>
        </Card>
      ) : !lock.gate && <p class="gutter second" role="status">{K.waiting}</p>}
      {status.value?.sync === 'none' && code.value?.link && !at.value && !line.value && <div class="gutter"><Button look="text" onClick={() => { withPaper.value = true; go({ to: 'enter' }, { replace: true }); }}>{K.paper}</Button></div>}
      {lock.gate}
    </Page>
  );
}

export function EnterScreen() {
  const typed = useSignal(''), wrong = useSignal(''), line = useSignal(''), busy = useSignal(false), inside = useSignal(false), byPaper = useSignal(false), tried = useSignal(false), yours = useSignal('');
  /** `paper`: a key was typed, so what is wrong with it stands at its field. */
  const come = async (how: () => Promise<KeyBack>, paper = false) => {
    if (busy.value) return;
    busy.value = true; line.value = ''; wrong.value = '';
    try {
      const d = await how(), said = d.line ?? (d.ok ? '' : COPY.keys.failed);
      if (toDay(d)) { announce(said); return; }
      if (d.ok) { inside.value = true; typed.value = ''; }
      if (paper && !d.ok) wrong.value = said; else { line.value = said; if (said) announce(said); }
    } finally { busy.value = false; tried.value = true; }
  };
  /** Whose they are is asked before this device is let in or anything is written. */
  const ended = (d: KeyBack) => { afresh(d.ok && d.whole ? 'today' : 'enter', d.line ?? COPY.keys.failed); };
  const areMine = async (yes: boolean) => { if (busy.value) return; busy.value = true; ended(yes ? await step({ step: 'accountYes' }) : await step({ step: 'no' })); };
  const finger = () => come(() => touch((a) => ({ step: 'enter', with: a })));
  useEffect(() => {
    const tapped = comingIn.value; comingIn.value = false; byPaper.value = withPaper.value; withPaper.value = false;
    const said = google.back; delete google.back;
    if (said) { busy.value = true; void getReady().then(() => enterBy(step, said)).then((d) => { if (d.yours) { yours.value = d.yours; busy.value = false; announce(d.yours); } else ended(d); }); return; }
    // Straight from the tap that led here: the finger, or, where there is none, the code for a device that is in already.
    void getReady().then(() => { if (!tapped) return; if (passkeys.value) void finger(); else go({ to: 'link' }, { replace: true }); });
    return () => { typed.value = ''; inviteSaid.value = ''; usedUp.value = false; };
  }, []);
  /** Somebody taps the link of their invite again: one thing to do first, and the other ways once that did not work. */
  const all = !usedUp.value || tried.value || !passkeys.value;
  return (
    <Page ready={passkeys.value !== undefined}>
      <BackBar />
      <Title>{NAMES.enter}</Title>
      {busy.value && client && <p class="gutter second" role="status">{COPY.keys.google.wait}</p>}
      {(line.value || inviteSaid.value) && <div class="gutter keys-form"><Voice>{line.value || inviteSaid.value}</Voice>{turnedAway.value && <LoadAgain />}</div>}
      {yours.value ? <Card><Voice>{yours.value}</Voice><Pair><Button look="main" small disabled={busy.value} onClick={() => void areMine(true)}>{COPY.keys.google.these}</Button><Button small disabled={busy.value} onClick={() => void areMine(false)}>{COPY.keys.google.notThese}</Button></Pair></Card> : inside.value ? <div class="gutter"><Button look="main" onClick={() => go({ to: 'today' }, { replace: true })}>{K.done}</Button></div> : passkeys.value !== undefined && (   // not before it is known what stands here: a line that comes late would push the button away from under the finger
        <>
          <Card>
            <div class="keys-form">
              {passkeys.value ? <Button look="main" disabled={busy.value} onClick={() => void finger()}>{mine(E.passkey)}</Button> : <p class="second">{mine(E.cannot)}</p>}
              {all && client && <Button disabled={busy.value} onClick={() => void toGoogle('enter')}>{COPY.keys.google.enter}</Button>}
              {all && <Button look={passkeys.value ? undefined : 'main'} onClick={() => go({ to: 'link' })}>{E.other}</Button>}
              {all && (byPaper.value ? (
                <form class="keys-form" onSubmit={(e) => { e.preventDefault(); void come(() => step({ step: 'enter', paper: typed.value }), true); }}>
                  <Field label={E.paper} here wrong={wrong.value} value={typed.value} autocomplete="off" autocapitalize="characters" spellcheck={false} onInput={(e) => { typed.value = e.currentTarget.value; wrong.value = ''; }} />
                  <Button type="submit" disabled={busy.value || !typed.value.trim()}>{E.open}</Button>
                </form>
              ) : <Button look="text" onClick={() => { byPaper.value = true; }}>{E.byPaper}</Button>)}
              <Why>{usedUp.value && <p>{E.usedWhy}</p>}<p>{E.note}</p></Why>
            </div>
          </Card>
        </>
      )}
    </Page>
  );
}
