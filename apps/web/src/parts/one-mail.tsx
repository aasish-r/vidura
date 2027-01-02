// A mail that somebody looks at, in the browser and in the phone's app. It lives in this signal and nowhere else: not in the records, not in storage, not in the address, and no question to the AI has it.
// With the button for it and the sheet it is drawn on. Fetched only where a mail stands: the first page has no room for it (docs/decisions/170).
import type { MailOf } from '@vidura/engine';
import type { OneMail } from '@vidura/money/gmail';
import { signal } from '@preact/signals';
import type { RefObject } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { byPhone, mailClient } from '../google-on.ts';
import { M } from '../mail-copy.ts';
import { toOne } from '../mail.ts';
import { phone } from '../phone.ts';
import { Button } from './words.tsx';

/** Why there is no mail. */
const NOTS = ['leave', 'no', 'gone', 'line', 'empty', 'cannot'] as const;
type Not = (typeof NOTS)[number];
export type Look = { id: string } & ({ is: 'here'; mail: OneMail } | { is: 'asks' | Not });
export const looking = signal<Look | undefined>(undefined);
/** Can this device fetch one? An app from before this cannot, and there is no button. */
export const canLook = async (): Promise<boolean> => !!mailClient || (byPhone && !!(await phone).sources.look);
let lets: ((now: boolean) => void) | undefined;
/** In a browser the page is then loaded afresh, because only that takes its right to speak to Gmail away. `now`: they closed it. Otherwise the question was answered or the page was left, and it waits until nobody touches anything. */
export const close = (now = true): void => { looking.value = undefined; const f = lets; lets = undefined; f?.(now); };

const made = async (id: string, status: number, body: unknown): Promise<Look> => {
  const mail = status === 200 ? (await import('@vidura/money/gmail')).oneMail(body, id) : undefined; return mail ? { id, is: 'here', mail } : { id, is: status === 200 ? 'empty' : status === 404 ? 'gone' : status === 401 || status === 403 ? 'leave' : 'line' };
};
/** Closed, or another one was opened meanwhile: then it is not shown. */
const show = (x: Look): void => { if (looking.value?.id === x.id) looking.value = x; };
/** The page that came back from Google. false: there is no mail to show, and why is said by the page after this one. */
export async function fromPage(id: string, status: number, body: unknown, go: (now: boolean) => void): Promise<boolean> { const x = await made(id, status, body); if (x.is !== 'here' || looking.value?.id !== id) { if (x.is !== 'here' && x.is !== 'asks') notOpened(id, x.is); return false; } lets = go; looking.value = x; return true; }

/** A tap on "Open the mail". */
export async function look(of: MailOf): Promise<void> {
  const id = of.gmail!; looking.value = { id, is: 'asks' };
  if (!byPhone) { await toOne({ id, hash: location.hash || '#/', quiet: true, ...(of.box ? { box: of.box } : {}) }); return; }
  try { const a = await (await phone).sources.look!(id); show(a.leave ? { id, is: a.leave === 'cannot' ? 'cannot' : 'leave' } : await made(id, a.status ?? 0, a.body === undefined ? undefined : JSON.parse(a.body) as unknown)); } catch { show({ id, is: 'line' }); }
}
/** Google's page, and then the mail by itself. */
export async function askAndLook(of: MailOf): Promise<void> {
  if (!byPhone) { await toOne({ id: of.gmail!, hash: location.hash || '#/', ...(of.box ? { box: of.box } : {}) }); return; }
  const a = await (await phone).sources.ask(['mail']); if (a.mail === 'yes') await look(of); else show({ id: of.gmail!, is: a.mail === 'cannot' ? 'cannot' : 'no' });
}

const NOT = 'mail-not-opened';
/** In a browser what stood in the way is said by a page that is loaded afresh. Only the number of the mail and one word go along, and for one page. */
export const notOpened = (id: string, is: Not): void => { try { sessionStorage.setItem(NOT, `${is} ${id}`); } catch { /* then it is not said */ } };
try { const [is, id] = (sessionStorage.getItem(NOT) ?? '').split(' '), not = NOTS.find((x) => x === is); sessionStorage.removeItem(NOT); if (not && id) looking.value = { id, is: not }; } catch { /* nothing to say */ }

const FIRST = 5, T = M.one;
/** The mail itself. Every word of it is drawn as text: an address in it is no link, and nothing of it is loaded or run. */
const Whole = ({ of }: { of: MailOf }) => {
  const x = looking.value!, at = useRef<HTMLElement>(null);
  // Back from Google the page was drawn anew, so it goes to where the mail is. Where it lies in something that is folded, that opens.
  useEffect(() => { for (let d = at.current?.closest('details'); d; d = d.parentElement?.closest('details')) d.open = true; at.current?.scrollIntoView({ block: 'nearest' }); }, [x.is]);
  useEffect(() => () => { if (looking.value?.id === of.gmail && looking.value?.is === 'here') close(false); }, []);
  if (x.is === 'here') return (
    <section ref={at} class="one-mail" aria-label={T.words}>
      <header><p dir="auto"><b>{x.mail.subject}</b></p><p class="second" dir="auto">{x.mail.from}</p>{x.mail.on && <p class="second">{x.mail.on}</p>}</header>
      {x.mail.lines.slice(0, FIRST).map((l, i) => <p key={i} dir="auto">{l}</p>)}
      {x.mail.lines.length > FIRST && <details><summary>{T.rest}</summary>{x.mail.lines.slice(FIRST).map((l, i) => <p key={i} dir="auto">{l}</p>)}{x.mail.cut && <p class="second">{T.cut}</p>}</details>}
      <footer><span class="second">{T.words}</span><button type="button" class="used" onClick={() => close()}>{T.close}</button></footer>
    </section>
  );
  return <div ref={at as RefObject<HTMLDivElement>} class="one-mail-says" role="status"><p>{x.is === 'gone' && !of.box ? T.other : T[x.is]}</p>{(x.is === 'leave' || x.is === 'no') && <Button look="firm" small onClick={() => void askAndLook(of)}>{T.ask}</Button>}{x.is === 'line' && <Button look="firm" small onClick={() => void look(of)}>{T.again}</Button>}</div>;
};
export const OpenMail = ({ of }: { of?: MailOf | null }) => {
  const [can, setCan] = useState(false); useEffect(() => { void canLook().then(setCan); }, []); if (!of?.gmail || !can) return null;
  return looking.value?.id === of.gmail ? <Whole of={of} /> : <button type="button" class="used" onClick={() => void look(of)}>{M.openMail}</button>;
};
