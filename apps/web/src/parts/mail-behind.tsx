// The mail behind a payment: the sentence of it that is kept, and the whole of it at a tap, fetched from Google for this one look and drawn as words (one-mail.ts).
import type { Asks, MailOf } from '@vidura/engine';
import { useEffect, useRef, useState } from 'preact/hooks';
import { COPY } from '../copy.ts';
import { askAndLook, canLook, close, look, looking } from '../one-mail.ts';
import { Button } from './words.tsx';

const FIRST = 5, T = COPY.one;
/** The mail itself. Every word of it is drawn as text: an address in it is no link, and nothing of it is loaded or run. */
const Whole = ({ of }: { of: MailOf }) => {
  const x = looking.value!, at = useRef<HTMLElement>(null);
  // Back from Google the page was drawn anew, so it goes to where the mail is.
  useEffect(() => { at.current?.scrollIntoView({ block: 'nearest' }); }, [x.is]);
  if (x.is === 'here') return (
    <section ref={at} class="one-mail" aria-label={T.words}>
      <header><p dir="auto"><b>{x.mail.subject}</b></p><p class="second" dir="auto">{x.mail.from}</p>{x.mail.on && <p class="second">{x.mail.on}</p>}</header>
      {x.mail.lines.slice(0, FIRST).map((l, i) => <p key={i} dir="auto">{l}</p>)}
      {x.mail.lines.length > FIRST && <details><summary>{T.rest}</summary>{x.mail.lines.slice(FIRST).map((l, i) => <p key={i} dir="auto">{l}</p>)}{x.mail.cut && <p class="second">{T.cut}</p>}</details>}
      <footer><span class="second">{T.words}</span><button type="button" class="used" onClick={close}>{T.close}</button></footer>
    </section>
  );
  return <div class="one-mail-says" role="status"><p>{x.is === 'gone' && !of.box ? T.other : T[x.is]}</p>{(x.is === 'leave' || x.is === 'no') && <Button look="firm" small onClick={() => void askAndLook(of)}>{T.ask}</Button>}{x.is === 'line' && <Button look="firm" small onClick={() => void look(of)}>{T.again}</Button>}</div>;
};
export const OpenMail = ({ of }: { of?: MailOf | null }) => {
  const [can, setCan] = useState(false); useEffect(() => { void canLook().then(setCan); }, []); if (!of?.gmail || !can) return null;
  return looking.value?.id === of.gmail ? <Whole of={of} /> : <button type="button" class="used" onClick={() => void look(of)}>{COPY.openMail}</button>;
};
export const MailBehind = ({ of }: { of?: MailOf | null }) => (of ? <div class="mail-behind">{of.words && !(looking.value?.is === 'here' && looking.value.id === of.gmail) && <p dir="auto">{COPY.mailSays(of.words)}</p>}<OpenMail of={of} /></div> : null);
/** One line of a question with its mail. The newest shows it at once, and every other when somebody asks. */
export const PaidLine = ({ text, mail, first }: { text: string; mail?: MailOf | null; first?: boolean }) => (
  <li><span dir="auto">{text}</span>{mail && (first ? <MailBehind of={mail} /> : <details class="mail-more" open={!!mail.gmail && looking.value?.id === mail.gmail}><summary>{COPY.theMail}</summary><MailBehind of={mail} /></details>)}</li>
);
/** Which mail belongs to the first line behind the tap. */
export const restFrom = (asks: Asks): number => asks.shown?.length ?? 1;
