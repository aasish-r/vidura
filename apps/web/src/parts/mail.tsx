// Bank mail as the person meets it: connecting, reading, a stop and its reason. One source for its row under "What Vidura reads" and for its card on the page of money. Fetched where either is offered.
import type { Asks, Out } from '@vidura/engine';
import { signal, useSignal } from '@preact/signals';
import { useEffect } from 'preact/hooks';
import { COPY } from '../copy.ts';
import { run } from '../engine.ts';
import { byPhone } from '../google-on.ts';
import { after, type From, toGoogle, yearByPhone } from '../mail.ts';
import { M } from '../mail-copy.ts';
import { came, far, reading } from '../mail-said.ts';
import { askPhone, lookAgain, phone, rowState } from '../phone.ts';
import { To } from './link.tsx';
import { Button, Pair, Undo, useRefused, Voice } from './words.tsx';

export type MailNow = Out<'reads'>['rows'][number];
// What came of a reading, from the page before this one.
after();
/** The phone is reading the year before, and for that the app has to stay open. */
const inYear = signal(false);
/** An account waited for its answer when this was last drawn. What came of the reading said so, and is old once it is answered. */
let waited = '';

/** What can be done with it, and how it stands. `from`: where the person is, and comes back to after Google's page. */
export function useMail(r: MailNow, from: From) {
  // The phone asks Google itself as soon as mail is switched on, reads by itself from then on, and gives the leave back when it is switched off.
  const is = byPhone && r.on ? rowState('mail')?.is : undefined, unknown = is === 'cannot', shut = byPhone && r.on && (is === 'ask' || is === 'no');
  const asking = useSignal(false), left = useSignal<Asks | undefined>(undefined), refused = useRefused();
  useEffect(() => { if (waited && !r.waits && came.value?.line.includes(waited)) came.value = undefined; waited = r.waits ?? ''; }, [!!r.waits]);
  const read = async () => { came.value = undefined; if (!byPhone) { await toGoogle('read', from); return; } if (shut) { asking.value = false; await askPhone('mail'); return; } if (r.on) { reading.value = true; try { await lookAgain(true); } finally { reading.value = false; } return; } refused.told(await run({ do: 'connect', source: 'mail', on: true })); asking.value = false; }, end = async () => { if (!byPhone) await toGoogle('stop', from); };
  const stop = async () => { came.value = undefined; const d = refused.told(await run({ do: 'connect', source: 'mail', on: false })); if (!d.ok) return; left.value = d.asks; if (!d.asks) await end(); };
  const settle = async (option: string) => { const d = refused.told(await run({ do: 'paper', paper: left.value!.paper, key: left.value!.key, option })); left.value = undefined; if (d.ok) await end(); return d; };
  const year = async () => { if (!byPhone) { await toGoogle('year', from); return; } const p = await phone; came.value = undefined; inYear.value = reading.value = true; try { const d = await yearByPhone(run, (since) => p.sources.past?.(since) ?? Promise.resolve({})); came.value = { line: d.line ?? M.failed, ...(d.change ? { change: d.change } : {}) }; } catch { came.value = { line: M.failed }; } finally { inYear.value = reading.value = false; } };
  // A page that reads counts each mail. The phone says how far it is with each piece that it keeps, and nothing is said in between.
  const now = byPhone ? (inYear.value ? undefined : r.far) : far.value;
  return { is, unknown, shut, asking, left, refused, read, stop, settle, year, busy: reading.value, far: now, line: byPhone ? (inYear.value ? M.busyYear : M.busyPhone(now)) : M.busy(now) };
}

/** What Google will show is said before its page opens, and no is as easy as yes. */
export const MailAsks = ({ yes, no }: { yes: () => void; no: () => void }) => <div class="mail-asks"><h2>{M.next}</h2><p>{M.warns}</p><p>{M.wide}</p><p>{M.keeps}</p><p>{M.without}</p><Pair><Button look="firm" onClick={yes}>{M.on}</Button><Button look="firm" onClick={no}>{M.no}</Button></Pair></div>;
/** What came of the last reading, with its Undo. */
export const MailSaid = () => (came.value ? <div class="mail-said" role="status"><Voice>{came.value.line}</Voice>{came.value.change && <Undo key={came.value.change} change={came.value.change} label={COPY.undoMail} />}{came.value.revoke && <a class="used" href="https://myaccount.google.com/connections" rel="noreferrer">{M.atGoogle}</a>}</div> : null);
/** Accounts that the mails were the first to tell of. Each leads to its page, where "Not mine" stands. */
export const MailMade = ({ of }: { of?: MailNow['made'] }) => (of ? <div class="mailed-row"><p class="second">{of.text}</p>{of.accounts.map((x) => <To key={x.id} place={{ to: 'line', id: x.id }} class="used">{x.name}</To>)}</div> : null);
/** A bank is missing, and what helps, the first way first. */
export const MailMissing = ({ of }: { of: NonNullable<MailNow['missing']> }) => <div class="mail-missing">{!came.value?.line.includes(of.line) && <Voice>{of.line}</Voice>}<p>{of.ways[0].text}</p>{of.ways.length > 1 && <details><summary>{M.more}</summary>{of.ways.slice(1).map((w) => <p key={w.key}>{w.text}</p>)}</details>}</div>;
