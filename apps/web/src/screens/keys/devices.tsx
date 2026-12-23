// Who can open these records, and taking out what is lost.
import { useSignal } from '@preact/signals';
import type { Go } from '@vidura/engine';
import { useEffect } from 'preact/hooks';
import { COPY, NAMES } from '../../copy.ts';
import { askToKeep, promised, run, status, useView } from '../../engine.ts';
import { getReady, makePasskey, passkeys, step } from '../../lock.ts';
import { announce } from '../../parts/announce.tsx';
import { BackBar, Page } from '../../parts/frame.tsx';
import { To } from '../../parts/link.tsx';
import { LoadAgain } from '../../parts/load-again.tsx';
import { Saving } from '../../parts/saving.tsx';
import { ListRow, Rows } from '../../parts/rows.tsx';
import { Button, Card, FootNote, Pair, Title, Voice } from '../../parts/words.tsx';
import { back, go } from '../../router.ts';
import { saveAll } from '../../save.ts';
import { useLock } from './gate.tsx';
import { Mine } from './mine.tsx';

const D = COPY.keys.devices, ONE = COPY.keys.device, LOCK = COPY.keys.lock;

/** The offer to lock the records with a fingerprint. Also for the first day, under the first thing that was kept. */
/** `when`: is it still to be offered? What came of it stays on the page after that. */
export function LockOffer({ when, onDone }: { when: boolean; onDone?: () => void }) {
  const said = useSignal(''), done = useSignal(false), busy = useSignal(false), gate = useLock();
  useEffect(() => { void getReady(); }, []);
  const finish = (line: string) => { said.value = line; done.value = true; announce(line); onDone?.(); };
  const lock = async () => {
    if (busy.value) return;
    busy.value = true;
    try { const d = await makePasskey(); if (d.ok) finish(d.line ?? ''); else if (d.need) gate.ask(async () => { const e = await makePasskey(true); if (e.ok) finish(e.line ?? ''); return e; }); else { said.value = d.line ?? COPY.keys.failed; announce(said.value); } } finally { busy.value = false; }
  };
  if (done.value) return <p class="gutter second">{said.value}</p>;
  if (!when || passkeys.value === undefined) return null;
  if (!passkeys.value) return <Card><p>{LOCK.cannot}</p><To place={{ to: 'recovery' }} class="used">{LOCK.paper}</To></Card>;
  return (
    <Card>
      <p>{LOCK.line}</p>
      {said.value && <p class="second">{said.value} <To place={{ to: 'recovery' }} class="used">{LOCK.paper}</To></p>}
      {gate.gate ?? <Pair><Button look="main" small disabled={busy.value} onClick={() => void lock()}>{LOCK.yes}</Button><Button small onClick={() => finish(LOCK.no)}>{COPY.keys.notNow}</Button></Pair>}
    </Card>
  );
}

/** Everything in one file, for someone whose copy has stopped. Nobody is ever locked out of their own records. */
async function giveAll() {
  const d = await saveAll({ do: 'export' }); if (d.line) announce(d.line); return d;
}

export function DevicesScreen() {
  const v = useView('devices', {}), s = status.value, said = useSignal(''), asking = useSignal(false), lock = useLock(true);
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
      {s?.goOn && <div class="gutter"><Button look={s.stopped === 'broken' ? 'main' : 'plain'} onClick={() => void ask('goOn')}>{D.goOn}</Button></div>}
      {s?.stopped === 'copy' && <div class="gutter"><Button look="main" disabled={lock.busy} onClick={() => void renew()}>{D.renew}</Button></div>}
      {lock.gate}
      {(s?.stopped === 'fault' || asking.value) && <div class="gutter"><Button look="main" onClick={() => void ask('again')}>{D.again}</Button></div>}
      {s?.stopped && <div class="gutter"><Button disabled={lock.busy} onClick={() => void lock.open(giveAll)}>{D.all}</Button><Saving /></div>}
      <LockOffer when={!!v?.passkey && !s?.stopped} />
      {v && v.devices.length > 0 && <section class="gutter"><h2 class="label">{D.list}</h2><Rows>{v.devices.map((r) => <ListRow key={r.id} row={r} />)}</Rows></section>}
      {v && v.ways.length > 0 && <section class="gutter"><h2 class="label">{D.ways}</h2><Rows>{v.ways.map((r) => <ListRow key={r.id} row={r} />)}</Rows></section>}
      {v?.link && <div class="gutter"><Button onClick={() => go({ to: 'link' })}>{D.add}</Button></div>}
      {promised.value === false && <div class="gutter"><p class="second">{D.mayClear}</p><Button look="text" onClick={() => void askToKeep()}>{D.askIt}</Button></div>}
      {v && v.devices.length > 0 && !v.link && <FootNote>{D.lone}</FootNote>}
      {v && !v.devices.length && <div class="gutter"><Button onClick={() => go({ to: 'enter' })}>{D.enter}</Button></div>}
    </Page>
  );
}

export function DeviceScreen({ at }: { at: Extract<Go, { to: 'device' }> }) {
  const v = useView('device', { id: at.id }), lock = useLock(true), line = useSignal('');
  const out = (key?: 'goes' | 'stays') => lock.open(async () => { const d = await step({ step: 'remove', id: at.id, ...(key ? { key } : {}) }); if (d.ok) { line.value = d.line ?? ''; announce(line.value); } return d; });
  const mine = (number: string) => lock.open(async () => { const d = await step({ step: 'vouch', id: at.id, number }); if (d.ok) { line.value = d.line ?? ''; announce(line.value); } return d; });
  return (
    <Page ready={!!v}>
      <BackBar />
      {v && <Title note={[v.note, v.number].filter(Boolean).join('. ')}>{v.name}</Title>}
      {v?.guest && !line.value && <Card><Mine ask={v.guest} busy={lock.busy} onYes={mine} onNo={() => out()} /></Card>}
      {line.value ? <div class="gutter"><Voice>{line.value}</Voice></div> : v && v.is !== 'gone' && !v.guest && (v.thisOne ? <p class="gutter second">{ONE.thisOne}</p> : (
        <Card>
          <h2 class="strong">{v.is === 'device' ? ONE.lost : ONE.close}</h2>
          {v.wait && <p>{v.wait}</p>}
          {v.is === 'device' ? v.lost.map((x) => <p key={x} class="second">{x}</p>) : <p class="second">{ONE.closeNote}</p>}
          {v.key ? <><p>{v.key}</p><Pair><Button look="main" small disabled={lock.busy} onClick={() => void out('goes')}>{ONE.outBoth}</Button><Button small disabled={lock.busy} onClick={() => void out('stays')}>{ONE.outOnly}</Button></Pair><Button look="text" onClick={back}>{ONE.not}</Button></>
            : <Pair><Button look="main" small disabled={lock.busy} onClick={() => void out()}>{v.is === 'device' ? ONE.out : ONE.close}</Button><Button small onClick={back}>{v.is === 'device' ? ONE.not : COPY.keys.notNow}</Button></Pair>}
        </Card>
      ))}
      {!line.value && lock.gate}
    </Page>
  );
}
