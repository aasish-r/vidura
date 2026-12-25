// The say bar. It is on every page, stays through every move, and sits on the keyboard when there is one.
import { effect, signal, useSignal } from '@preact/signals';
import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import { COPY } from '../copy.ts';
import { keep, read } from '../keep.ts';
import { languageName, languageNames } from '../language-name.ts';
import { useView } from '../engine.ts';
import { announce } from '../parts/announce.tsx';
import { wide } from '../parts/frame.tsx';
import { ClipIcon, MicIcon, PaperIcon, SendIcon, StopIcon } from '../parts/icons.tsx';
import { asks, offering } from '../parts/offer.tsx';
import { allowRinging, askedToSpeak, wantsToRing } from '../phone.ts';
import { cover, over, place, uncover } from '../router.ts';
import { add, draft, hearing, listen, settle, stop, write } from './draft.ts';
import { askingName, beginning } from './first.ts';
import { hand, moveOn, takes } from './hand.ts';
import { HandedList } from './handed.tsx';
import { asGo, bar, sendDraft } from './say.ts';
import { cannotHear, fetchSpeech, keyboardMayHear, listenFor, type Trouble, useKeyboard, whoIsHeard } from './speech.ts';

const box = { current: null as HTMLTextAreaElement | null };
export const focusSay = () => box.current?.focus();
/** Puts words in the bar, ready to be changed, under what the person has there already. Nothing is ever sent by itself. Answers once they are kept. */
export function offer(words: string, by: 'example' | 'shared' = 'example'): Promise<void> {
  const kept = add(words, by === 'example'), b = box.current;
  // The caret goes to the end now and not a frame later, when somebody may have put it elsewhere.
  if (b) { b.value = draft.value; b.focus(); b.setSelectionRange(b.value.length, b.value.length); }
  return kept;
}

const hour = (at: number) => new Intl.DateTimeFormat(navigator.language, { hour: 'numeric', minute: '2-digit' }).format(at);
const TROUBLE: Record<Exclude<Trouble, 'other'> | 'ready' | 'silent', string> = { silent: COPY.noRing, ready: COPY.canHear, refused: COPY.noMicrophone, none: COPY.noSpeech, failed: COPY.notHeard, fetch: COPY.couldHear, fetching: COPY.getSpeech };

function CouldSay({ could, choose }: { could: string[]; choose: () => void }) {
  return (
    <div class="sheet">
      <h2 id="could">{COPY.youCouldSay}</h2>
      <ul role="list" aria-labelledby="could">{could.map((c) => <li key={c}><button type="button" onClick={() => void offer(c)}>{c}</button></li>)}</ul>
      <button type="button" class="hand-over" onClick={choose}><PaperIcon />{COPY.handOver}</button>
    </div>
  );
}

/** What is said where our own microphone cannot hear. Where a keyboard comes up on the glass, that one may. */
const onGlass = matchMedia('(pointer: coarse)');
const noHearing = () => (!onGlass.matches ? COPY.noSpeech : keyboardMayHear(navigator) ? COPY.keyboardMay : COPY.eitherScript);
/** Whose the keyboard's microphone is, is said once on this device, before the voice goes. */
const MAKER = 'told:maker';
const makerTold = signal(false);
/** "Use the keyboard" was the answer, for this first language. It is asked once, and another first language is another question. */
const KEYBOARD = 'told:keyboard';

export function SayBar() {
  const here = asGo(place.value);
  const offers = useView('couldSay', { here });
  const trouble = useSignal<Trouble | 'ready' | 'silent' | undefined>(undefined);
  const whole = useRef<HTMLElement>(null), area = useRef<HTMLTextAreaElement>(null), files = useRef<HTMLInputElement>(null);
  const text = draft.value, first = beginning.value;
  // In the first minute the page itself says what one could say, and stays in sight.
  const hint = first === 'hello' ? askingName.value ? COPY.first.yourName : COPY.ask : offers?.hint ?? COPY.ask, open = over.value && !text && !first;

  useEffect(() => { box.current = area.current; bar.held = () => !wide.peek() && document.activeElement === area.current; return () => { box.current = null; bar.held = () => false; }; }, []);
  // Grows with the words, to five lines, and then scrolls.
  const fit = () => {
    const a = area.current; if (!a) return;                                 // measured once more while the page changes under it
    a.style.height = 'auto';
    a.style.height = `${a.scrollHeight + a.offsetHeight - a.clientHeight}px`;
  };
  useLayoutEffect(fit, [text, hint]);
  // Measured again when the fonts arrive and when the window or the text changes size.
  useEffect(() => {
    let wideAt = 0;
    const seen = new ResizeObserver(([e]) => { if (e.contentRect.width !== wideAt) { wideAt = e.contentRect.width; requestAnimationFrame(() => { if (area.current) fit(); }); } });
    seen.observe(area.current!);
    void document.fonts.ready.then(() => { if (area.current) fit(); });
    return () => seen.disconnect();
  }, []);
  // The page keeps as much room at its end as the bar takes. The open sheet lies over the page, so it does not count.
  useEffect(() => {
    const e = whole.current!, root = document.documentElement;
    const seen = new ResizeObserver(() => {
      if (!e.classList.contains('open')) root.style.setProperty('--say', `${Math.ceil(e.offsetHeight - (Number.parseFloat(getComputedStyle(root).getPropertyValue('--safe')) || 0))}px`);
    });
    seen.observe(e, { box: 'border-box' });
    return () => seen.disconnect();
  }, []);
  useEffect(moveOn, [place.value]);
  // Let go of in the same moment in which the sheet closes. Once the page is painted, somebody may have pressed the bar again, and their letters would fall beside it.
  useEffect(() => effect(() => { if (!over.value && !wide.peek()) area.current?.blur(); }), []);

  const say = () => { trouble.value = undefined; sendDraft(); if (!wide.value) area.current?.blur(); };
  const speak = () => {
    if (hearing.value) { stop(); return; }
    trouble.value = undefined;
    if (cannotHear()) tell('none');                                 // in the tap itself. It is tried all the same, because a language may have come since
    listen((why) => { if (why === 'other') { void another(); return; } if (!why && trouble.value === 'none') trouble.value = undefined; if (why && why !== trouble.value) tell(why); });
  };
  // Their first language is not heard here, and another one of theirs is. Nobody has listened, and they say what they want.
  const ears = useSignal<{ deaf: string; heard: string[] } | undefined>(undefined);
  const another = async () => {
    const [who, chosen] = await Promise.all([whoIsHeard(), read<string>(KEYBOARD)]);
    if (!who?.heard.length || chosen === who.deaf) { useKeyboard(); if (trouble.value !== 'none') tell('none'); return; }
    ears.value = who; tell('other');
  };
  const listenInstead = async () => { const { heard } = ears.value!; trouble.value = undefined; whole.current?.querySelector<HTMLElement>('.speak')?.focus(); await listenFor(heard); void keep(KEYBOARD, undefined); speak(); };
  const typeInstead = () => { void keep(KEYBOARD, ears.value!.deaf); useKeyboard(); tell('none'); if (!onGlass.matches) area.current?.focus(); };
  const maker = useSignal(false), calm = useRef(false);
  useEffect(() => { void read(MAKER).then((yes) => { if (yes) makerTold.value = true; }); }, []);
  const heardNames = () => languageNames(ears.value!.heard, 'conjunction');
  const words = (what: Trouble | 'ready' | 'silent') => (what === 'none' ? noHearing() : what === 'other' ? COPY.otherEar.cannot(languageName(ears.value!.deaf)) : TROUBLE[what]);
  const tell = (what: Trouble | 'ready' | 'silent') => {
    trouble.value = what; maker.value = what === 'none' && words(what) === COPY.keyboardMay && !makerTold.value;
    announce(maker.value ? `${words(what)} ${COPY.itsMaker}` : what === 'other' ? `${words(what)} ${COPY.otherEar.listen(heardNames())}. ${COPY.otherEar.keyboard}.` : words(what));
    if (maker.value) { makerTold.value = true; void keep(MAKER, true); }
    if (what !== 'none' || !onGlass.matches || document.activeElement?.closest('main')) return;
    // The caret goes into the bar, so that the keyboard opens. No sheet over it: what was just said has to be read.
    calm.current = true; area.current?.focus(); calm.current = false;
  };
  const ring = async () => { if (await allowRinging() !== 'yes') tell('silent'); };
  /** The language is fetched after a yes, because it may cost the person's data. */
  const get = async () => { tell('fetching'); tell(await fetchSpeech() ? 'ready' : 'none'); };
  useEffect(() => { if (askedToSpeak.value) { askedToSpeak.value = false; if (!hearing.value) speak(); } }, [askedToSpeak.value]);
  // Apple's dictation writes over its own words and never says when it has done with them. Half a second of quiet is the sign.
  const quiet = useRef(0), rested = (composing: boolean) => { clearTimeout(quiet.current); if (!composing) quiet.current = window.setTimeout(settle, 500); };
  // An iPhone's keyboard says "Shift" with its Enter whenever its next letter would be a large one, and nobody pressed it. Only a Shift that went down by itself, on real keys, asks for a new line.
  const shift = useRef(false), typed = (e: InputEvent) => { if (!shift.current && /^insert(LineBreak|Paragraph)$/.test(e.inputType)) { e.preventDefault(); say(); } };
  const keys = (e: KeyboardEvent) => {
    if (e.key === 'Shift') shift.current = true; else if (!e.shiftKey) shift.current = false;
    // The Enter that accepts a word is not the one that sends. Safari may call it over by then, and tells it only by the old number 229.
    // A phone's keyboard underlines the last word until it is left, and its own Send comes as a plain Enter, number 13, over that word.
    if (e.key === 'Enter' && !shift.current) { e.preventDefault(); if (e.keyCode === 13 || (!e.isComposing && e.keyCode !== 229)) say(); }
    if (e.key === 'Escape') { e.stopPropagation(); if (over.value) uncover(); area.current?.blur(); }
  };

  return (
    <>
      {open && <button type="button" class="scrim" tabIndex={-1} aria-hidden="true" onClick={() => { area.current?.blur(); uncover(); }} />}
      <search ref={whole} class={`say${open ? ' open' : ''}`}>
        {open && offers && <CouldSay could={offers.could} choose={() => files.current?.click()} />}
        <HandedList />
        <input ref={files} type="file" hidden multiple accept={takes} aria-label={COPY.handOver} onChange={(e) => { const f = e.currentTarget; if (f.files?.length) hand([...f.files]); f.value = ''; if (over.value) uncover(); }} />
        {!trouble.value && wantsToRing.value && !asks.value && offering.value !== 'ring' && <p class="trouble">{COPY.toRing(hour(wantsToRing.value))} <button type="button" onClick={ring}>{COPY.allow}</button></p>}
        {trouble.value && !(trouble.value === 'none' && text) && <p class="trouble">{words(trouble.value)}{maker.value && <><br />{COPY.itsMaker}</>}{trouble.value === 'fetch' && <> <button type="button" onClick={get}>{COPY.fetchIt}</button></>}{trouble.value === 'other' && <span class="pick"><button type="button" onClick={() => void listenInstead()}>{COPY.otherEar.listen(heardNames())}</button> <button type="button" onClick={typeInstead}>{COPY.otherEar.keyboard}</button></span>}</p>}
        <form onSubmit={(e) => { e.preventDefault(); say(); }}>
          {(here?.to === 'notes' || here?.to === 'note') && <button type="button" class="clip" aria-label={COPY.handOver} onClick={() => files.current?.click()}><ClipIcon /></button>}
          <textarea ref={area} rows={1} value={text} placeholder={hint} aria-label={hint === COPY.ask ? hint : `${hint}. ${COPY.ask}`} enterkeyhint="send" autoComplete="off" dir="auto"
            onInput={(e) => { write(e.currentTarget.value); rested(e.isComposing); }} onCompositionEnd={() => rested(false)} onBlur={() => { shift.current = false; settle(); }} onFocus={() => { if (!calm.current) cover(); }} onClick={cover} onKeyDown={keys} onBeforeInput={typed} />
          {text && !hearing.value
            ? <button type="submit" class="speak" aria-label={COPY.send}><SendIcon /></button>
            // No aria-pressed: the name says already which of the two it is. And the button that sends is this same one with another name, which iOS then went on calling a switch: "Send, off".
            : <button type="button" class="speak" aria-label={hearing.value ? COPY.stop : COPY.speak} onClick={speak}>{hearing.value ? <StopIcon /> : <MicIcon />}</button>}
        </form>
      </search>
    </>
  );
}

// PROBE, for one run
{ const o = document.createElement('p'); o.id = 'probe'; o.style.cssText = 'position:fixed;top:60px;left:0;right:0;z-index:99;background:#fff;font:12px monospace'; const all: string[] = [];
  for (const t of ['keydown', 'keypress', 'keyup', 'beforeinput', 'input', 'compositionstart', 'compositionend']) window.addEventListener(t, (e) => { const k = e as KeyboardEvent, i = e as InputEvent; all.push(`${t}:${k.key ?? ''}/${k.keyCode ?? ''}/${k.shiftKey ?? ''}/${k.isComposing ?? ''}/${i.inputType ?? ''}/${JSON.stringify(i.data ?? '')}/${e.cancelable}`); o.textContent = `PROBE ${all.slice(-12).join(' ; ')}`; if (!o.isConnected) document.body.append(o); setTimeout(() => { o.textContent = `PROBE ${all.slice(-12).join(' ; ')} ; stopped ${e.defaultPrevented}`; }); }, true); }
