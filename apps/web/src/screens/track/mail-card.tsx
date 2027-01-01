// Where bank mail stands, on the page of money (the owner, 1 January 2027): what it brings and how to connect it, how far a reading is, why it stopped, and when it was last read. Always at the same place.
// What is done and said is the same as in the row under "What Vidura reads" (parts/mail.tsx). A statement stands beside it as the other way.
import { useSignal } from '@preact/signals';
import { useRef } from 'preact/hooks';
import { COPY } from '../../copy.ts';
import { engine, run, useView } from '../../engine.ts';
import { byPhone, elsewhere, mailSite } from '../../google-on.ts';
import { M } from '../../mail-copy.ts';
import { came } from '../../mail-said.ts';
import { To } from '../../parts/link.tsx';
import { MailAsks, MailMade, MailMissing, type MailNow, MailSaid, useMail } from '../../parts/mail.tsx';
import { AskedAbout } from '../../parts/asked-about.tsx';
import { Button, useRefused, Voice } from '../../parts/words.tsx';
import { cannotMail } from '../../phone.ts';

const T = M.money;
/** `hand`: opens the window in which a file is chosen. */
export function MailCard({ hand }: { hand: () => void }) {
  const r = useView('reads', {})?.rows.find((x) => x.source === 'mail');
  // Google comes back to one address and no other. At any other of ours there is one line that leads there.
  if (elsewhere) return <section class="card mail-card"><p class="second">{COPY.mailElsewhere}<a class="used" href={`${elsewhere}/#/track/money`}>{new URL(elsewhere).host}</a>.</p></section>;
  return r ? <Now r={r} hand={hand} /> : null;
}
function Now({ r, hand }: { r: MailNow; hand: () => void }) {
  const m = useMail(r, 'money'), cannot = useSignal(false), looks = useSignal(false), box = useRef<HTMLElement>(null);
  /** What was pressed is gone, so the cursor stands at what took its place. */
  const here = () => { requestAnimationFrame(() => box.current?.focus({ preventScroll: true })); };
  // Nobody is led to Google from an app that Google will turn away.
  const begin = async () => { if (byPhone) { looks.value = true; cannot.value = await cannotMail(); looks.value = false; } m.asking.value = !cannot.value; here(); };
  // A no is a no to being asked, and not to mail: one line stays. It is no change of the person's records that Ctrl+Z should bring back, as with every offer.
  const no = async () => { m.asking.value = false; if (r.fresh) { const e = await engine; await e.run({ do: 'offered', key: 'mail', how: 'no' }); await e.run({ do: 'offered', key: 'statement', how: 'no' }); } here(); };
  const paper = <Button small look="text" onClick={hand}>{T.paper}</Button>, said = came.value?.line ?? '';
  const inside = () => {
    if (m.asking.value && (!r.on || m.shut)) return <MailAsks yes={() => void m.read()} no={() => void no()} />;
    if (m.busy) return <><h2>{T.name}</h2><p class="second">{m.line}</p>{m.far?.of ? <progress max={m.far.of} value={m.far.read} aria-label={T.far} /> : null}{/* While it reads, nothing on this card may be in the way: the bell has the question. */}{r.waits && <Waits r={{ ...r, asks: undefined }} />}</>;
    if (m.unknown || cannot.value) return <><h2>{T.cannot}</h2><Voice>{M.unknown}</Voice><div class="ways">{mailSite && <a class="button plain small" href={`${mailSite}/#/track/money`} rel="noreferrer">{T.open(new URL(mailSite).host)}</a>}{paper}</div></>;
    if (!r.on && r.fresh && !said) return <><h2>{T.title}</h2><p class="second">{T.brings}</p><div class="ways"><Button small look="main" disabled={looks.value} onClick={() => void begin()}>{T.read}</Button>{paper}<Button small look="text" onClick={() => void no()}>{M.no}</Button></div></>;
    if (!r.on) return <><MailSaid />{!said && <p class="second">{T.off}</p>}<div class="ways"><Button small disabled={looks.value} onClick={() => void begin()}>{COPY.connect}</Button>{paper}</div></>;
    // The phone has not said yet whether it may read, and until then nothing is offered that may lead nowhere.
    const waiting = byPhone && !m.is, why = said ? '' : m.is === 'failed' ? T.failed : r.offer ?? r.stopped;
    return (
      <>
        <h2>{T.name}</h2><p class="second">{r.note}</p>
        <MailSaid />{why && <div class="mail-said"><Voice>{why}</Voice></div>}
        {r.waits && <Waits r={r} />}
        <MailMade of={r.made} />
        {r.news && !said.includes(r.news) && <div class="mail-said"><Voice>{r.news}</Voice></div>}
        {r.nothing && <p class="second">{r.nothing}</p>}
        {r.missing && <MailMissing of={r.missing} />}
        {!waiting && <div class="ways">{m.shut ? <Button small disabled={looks.value} onClick={() => void begin()}>{COPY.connect}</Button> : <Button small onClick={() => void m.read()}>{r.stopped ? T.goOn : M.again}</Button>}{r.older && !m.shut && <Button small look="text" onClick={() => void m.year()}>{M.year}</Button>}{r.missing && paper}</div>}
      </>
    );
  };
  return <section class="card mail-card" tabIndex={-1} ref={box} aria-label={T.name}>{inside()}{m.refused.line}</section>;
}
/** Payments wait for a word about their account. So the question stands here, where they are missed, as it does under the bell. */
function Waits({ r }: { r: MailNow }) {
  const refused = useRefused(), asks = r.asks; if (!asks) return <div><p class="second">{r.waits}</p><To place={{ to: 'bell' }} class="used">{T.bell}</To></div>;
  const answer = async (option: string) => { const d = refused.told(await run({ do: 'paper', paper: asks.paper, key: asks.key, option })); if (d.ok) came.value = undefined; };
  return <div class="mail-asks"><h3>{r.waits}</h3><p>{asks.text}</p><AskedAbout asks={asks} /><div class="stack">{asks.options.map((o) => <Button key={o.key} look="firm" onClick={() => void answer(o.key)}>{o.label}</Button>)}</div>{asks.note && <p>{asks.note}</p>}{refused.line}</div>;
}
