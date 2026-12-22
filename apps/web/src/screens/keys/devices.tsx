// Who can open these records, and taking out what is lost.
import { useSignal } from '@preact/signals';
import type { Done, Go, KeyBack, Out } from '@vidura/engine';
import { useEffect } from 'preact/hooks';
import { COPY, NAMES } from '../../copy.ts';
import { askToKeep, promised, run, status, useView } from '../../engine.ts';
import { addWay, afresh, client, google, toGoogle } from '../../google.ts';
import { getReady, makePasskey, passkeys, step } from '../../lock.ts';
import { mine } from '../../own.ts';
import { announce } from '../../parts/announce.tsx';
import { BackBar, Page } from '../../parts/frame.tsx';
import { To } from '../../parts/link.tsx';
import { LoadAgain } from '../../parts/load-again.tsx';
import { Saving } from '../../parts/saving.tsx';
import { ListRow, Rows } from '../../parts/rows.tsx';
import { Button, Card, FootNote, Pair, Title, Undo, Voice, Why } from '../../parts/words.tsx';
import { back, go } from '../../router.ts';
import { saveAll } from '../../save.ts';
import { useLock } from './gate.tsx';

const D = COPY.keys.devices, ONE = COPY.keys.device, LOCK = COPY.keys.lock;

/** The offer to lock the records with a fingerprint. Also for the first day, under the first thing that was kept. */
/** `when`: is it still to be offered? What came of it stays on the page after that. */
/** `first`: another device waits for it with this code, so it says no more than that, and the same touch lets that device in. */
export function LockOffer({ when, first, onDone }: { when: boolean; first?: string; onDone?: (how: 'taken' | 'no') => void }) {
  const said = useSignal(''), done = useSignal<KeyBack | undefined>(undefined), busy = useSignal(false), gate = useLock();
  useEffect(() => { void getReady(); }, []);
  const finish = (d: KeyBack, how: 'taken' | 'no' = 'taken') => { said.value = d.line ?? ''; done.value = d; announce(said.value); onDone?.(how); };
  const lock = async () => {
    if (busy.value) return;
    busy.value = true;
    try { const d = await makePasskey(undefined, first); if (d.ok) finish(d); else if (d.need) gate.ask(async () => { const e = await makePasskey(true, first); if (e.ok) finish(e); return e; }); else { said.value = d.line ?? COPY.keys.failed; announce(said.value); } } finally { busy.value = false; }
  };
  if (done.value) return <div class="gutter keys-form"><p class="second">{said.value}</p>{done.value.stays && <To place={{ to: 'recovery' }} class="used">{LOCK.paper}</To>}</div>;
  if (!when || passkeys.value === undefined) return null;
  if (!passkeys.value) return <Card><p>{mine(LOCK.cannot)}</p><To place={{ to: 'recovery' }} class="used">{LOCK.paper}</To></Card>;
  return (
    <Card>
      {first ? <Voice>{mine(LOCK.first)}</Voice> : <p>{mine(LOCK.line)}</p>}
      {said.value && <p class="second">{said.value} <To place={{ to: 'recovery' }} class="used">{LOCK.paper}</To></p>}
      {gate.gate ?? <Pair><Button look="main" small disabled={busy.value} onClick={() => void lock()}>{LOCK.yes}</Button><Button small onClick={() => finish({ ok: true, line: LOCK.no }, 'no')}>{COPY.keys.notNow}</Button></Pair>}
      {first && <Why><p>{mine(LOCK.firstWhy)}</p><To place={{ to: 'recovery' }} class="used">{LOCK.paper}</To></Why>}
    </Card>
  );
}

/** A Google account as a second way in. What it means stands there before anybody goes. */
function GoogleOffer({ lock }: { lock: ReturnType<typeof useLock> }) {
  const open = useSignal(false), waits = useSignal(false), G = COPY.keys.google;
  useEffect(() => {
    const said = google.back; delete google.back; if (!said) return;
    waits.value = true;
    void (async () => {
      const { back: d, again } = await addWay(step, said); waits.value = false; const end = (x: KeyBack) => { afresh('devices', x.line ?? COPY.keys.failed); return x; };
      if (d.need && again) lock.ask(async () => { const e = await again(); if (!e.need) end(e); return e; }); else end(d);
    })();
  }, []);
  if (waits.value) return <p class="gutter second" role="status">{G.wait}</p>;
  if (!open.value) return <div class="gutter"><Button look="text" onClick={() => { open.value = true; }}>{G.add}</Button></div>;
  return (
    <Card label={G.title}>
      <h2 class="strong">{G.title}</h2>
      {G.about.map((p) => <p key={p} class="second">{p}</p>)}
      <Pair><Button look="main" small onClick={() => void toGoogle('add')}>{G.yes}</Button><Button small onClick={() => { open.value = false; }}>{COPY.keys.notNow}</Button></Pair>
    </Card>
  );
}

/** Everything in one file, for someone whose copy has stopped. Nobody is ever locked out of their own records. */
async function giveAll() {
  const said = await saveAll({ do: 'export' }); if (said) announce(said);
}

export function DevicesScreen() {
  const v = useView('devices', {}), s = status.value, said = useSignal(''), asking = useSignal(false), lock = useLock(true), atGoogle = useSignal(!!google.back);
  const renew = () => lock.open(async () => { const d = await step({ step: 'renew' }); if (d.ok) { said.value = d.line ?? ''; announce(said.value); } return d; });
  // While it looks again nothing is stopped. The button stays, or whoever uses a keyboard would lose their place.
  const ask = async (what: 'goOn' | 'again') => { asking.value = what === 'again'; const d = await step({ step: what }); asking.value = false; said.value = d.line ?? ''; if (said.value) announce(said.value); };
  return (
    <Page ready={!!v}>
      <BackBar />
      {/* From the status, which is always of now. A view is first drawn as it was seen last, and this sentence may not be old. */}
      {v && <Title note={s?.copy ?? v.copy}>{NAMES.devices}</Title>}
      {v?.line && <div class="gutter"><Voice>{v.line}</Voice></div>}
      {s?.stopped === 'update' && <div class="gutter"><LoadAgain /></div>}
      {said.value && <p class="gutter second">{said.value}</p>}
      {s?.stopped === 'broken' && <div class="gutter"><Button look="main" onClick={() => void ask('goOn')}>{D.goOn}</Button></div>}
      {s?.stopped === 'copy' && <div class="gutter"><Button look="main" disabled={lock.busy} onClick={() => void renew()}>{D.renew}</Button></div>}
      {lock.gate}
      {(s?.stopped === 'fault' || asking.value) && <div class="gutter"><Button look="main" onClick={() => void ask('again')}>{D.again}</Button></div>}
      {s?.stopped && <div class="gutter"><Button onClick={() => void giveAll()}>{D.all}</Button><Saving /></div>}
      <LockOffer when={!!v?.passkey && !s?.stopped} />
      {v && v.devices.length > 0 && <section class="gutter"><h2 class="label">{D.list}</h2><Rows>{v.devices.map((r) => <ListRow key={r.id} row={r} />)}</Rows></section>}
      {v && v.ways.length > 0 && <section class="gutter"><h2 class="label">{D.ways}</h2><Rows>{v.ways.map((r) => <ListRow key={r.id} row={r} />)}</Rows></section>}
      {client && (atGoogle.value || (v?.account && !s?.stopped)) && <GoogleOffer lock={lock} />}
      {v?.link && <div class="gutter"><Button onClick={() => go({ to: 'link' })}>{D.add}</Button></div>}
      {promised.value === false && <div class="gutter"><p class="second">{D.mayClear}</p><Button look="text" onClick={() => void askToKeep()}>{D.askIt}</Button></div>}
      {v && v.devices.length > 0 && !v.link && <FootNote>{mine(D.lone)}</FootNote>}
      {v && !v.devices.length && <div class="gutter"><Button onClick={() => go({ to: 'enter' })}>{D.enter}</Button></div>}
    </Page>
  );
}

/** What was changed from there, and one button for all of it. It stays when that device is shut out. */
function Changed({ of, onDone }: { of: NonNullable<Out<'device'>['changed']>; onDone: (d: Done) => void }) {
  const busy = useSignal(false);
  const all = async () => { if (busy.value) return; busy.value = true; try { const d = await run({ do: 'takeBack' }); onDone(d); announce(d.line ?? COPY.keys.failed); } finally { busy.value = false; } };
  return (
    <section class="gutter">
      <h2 class="label">{of.title}</h2>
      <Rows>{of.rows.map((r) => <ListRow key={r.id} row={r} />)}</Rows>
      {of.more && <p class="second">{of.more}</p>}
      {of.elsewhere && <p class="second">{of.elsewhere}</p>}
      {of.can && <Button look="main" disabled={busy.value} onClick={() => void all()}>{ONE.takeBack}</Button>}
    </section>
  );
}

export function DeviceScreen({ at }: { at: Extract<Go, { to: 'device' }> }) {
  const v = useView('device', { id: at.id }), lock = useLock(true), line = useSignal(''), left = useSignal(''), files = useSignal(false), leaving = useSignal(false), took = useSignal<Done | undefined>(undefined);
  /** Needs no lock: whoever closes it opens nothing, and nothing goes that is not elsewhere. */
  const leave = async () => { leaving.value = true; try { const d = await run({ do: 'leaveHere', ...(files.value ? { without: true as const } : {}) }); if (!d.ok) { files.value = !!d.files; left.value = d.line ?? COPY.keys.failed; announce(left.value); } } finally { leaving.value = false; } };
  const out = () => lock.open(async () => { const d = await step({ step: 'remove', id: at.id }); if (d.ok) { line.value = d.line ?? ''; announce(line.value); } return d; });
  return (
    <Page ready={!!v}>
      <BackBar />
      {v && <Title note={v.note}>{v.name}</Title>}
      {line.value ? <div class="gutter"><Voice>{line.value}</Voice></div> : v && v.is !== 'gone' && (v.thisOne ? (
        <Card>
          <p>{ONE.thisOne}</p><p class="second">{ONE.leaveNote}</p>
          <Pair><Button small disabled={leaving.value} onClick={() => void leave()}>{files.value ? ONE.leaveWithout : ONE.leave}</Button><Button small onClick={back}>{COPY.keys.notNow}</Button></Pair>
          {left.value && <p class="second">{left.value}</p>}
        </Card>
      ) : (
        <Card>
          <h2 class="strong">{v.is === 'device' ? ONE.lost : ONE.close}</h2>
          {v.is === 'device' ? v.lost.map((x) => <p key={x} class="second">{x}</p>) : <p class="second">{v.is === 'account' ? ONE.closeGoogle : ONE.closeNote}</p>}
          <Pair><Button look="main" small disabled={lock.busy} onClick={() => void out()}>{v.is === 'device' ? ONE.out : ONE.close}</Button><Button small onClick={back}>{v.is === 'device' ? ONE.not : COPY.keys.notNow}</Button></Pair>
        </Card>
      ))}
      {!line.value && lock.gate}
      {took.value && <div class="gutter keys-form"><Voice>{took.value.line ?? COPY.keys.failed}</Voice>{took.value.change && <Undo change={took.value.change} />}</div>}
      {v?.changed && <Changed of={v.changed} onDone={(d) => { took.value = d; }} />}
    </Page>
  );
}
