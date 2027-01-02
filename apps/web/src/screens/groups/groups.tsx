// The groups somebody shares something with (issue 169, docs/decisions/212): the list, one group, letting somebody in, coming in, taking somebody out, and what is shared among the tasks.
// Every word about a group is the engine's. What another person wrote is drawn as plain text, never as a link.
import { useSignal } from '@preact/signals';
import type { Go, GroupAsks, GroupBack, GroupFace, GroupFrom, GroupPoint, GroupRow, GroupStep, Out } from '@vidura/engine';
import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useRef } from 'preact/hooks';
import { COPY } from '../../copy.ts';
import { run, status, useView } from '../../engine.ts';
import { base, linkOver, linkRead, opened, step } from '../../groups.ts';
import { announce } from '../../parts/announce.tsx';
import { BackBar, Page } from '../../parts/frame.tsx';
import { Chevron, CrossIcon, Tick } from '../../parts/icons.tsx';
import { To } from '../../parts/link.tsx';
import { Rows } from '../../parts/rows.tsx';
import { Button, Card, Field, FootNote, Pair, Title, Undo, useInPlace, useRefused, Voice } from '../../parts/words.tsx';
import { MOST, qr } from '../../qr.ts';
import { back, go } from '../../router.ts';
import { copyText } from '../../save.ts';
import { offer as put } from '../../say/say-bar.tsx';
import '../../look/groups.css';
import { getReady, passkeys } from '../../lock.ts';
import { useLock } from '../keys/gate.tsx';
import { G } from './words.ts';

type On<T> = Exclude<T, { off: true } | { gone: string }>;
const isOn = <T extends object>(v: T | undefined): v is On<T> => !!v && !('off' in v && v.off) && !('gone' in v && v.gone);
const goneOf = (v: object | undefined): string | undefined => (v && 'gone' in v ? v.gone as string | undefined : undefined);
/** What needs the lock waits the moment until it is known which one this device has. Tapped before that, it would ask for it on a card, although one touch is enough. */
const unready = () => passkeys.value === undefined;
/** A page that has nothing to show any more says why. While the switch is off there is no such page. */
const Gone = ({ v }: { v: object | undefined }) => (goneOf(v) ? <div class="line"><Voice heading>{goneOf(v)}</Voice></div> : null);

/** Three letters at the most, and how many more there are. The names stand beside them. */
const Faces = ({ of }: { of: GroupFace }) => { const all = of.people.filter((p) => !p.me); return <span class="faces" aria-hidden="true">{all.slice(0, 3).map((p) => <i key={p.id}>{p.letter}</i>)}{all.length > 3 && <span>+{all.length - 3}</span>}</span>; };
/** "N · S · V", as a head has room for. Read out, it is their names. */
const Letters = ({ of }: { of: GroupFace }) => { const all = of.people.filter((p) => !p.me); return <span><span aria-hidden="true">{all.map((p) => p.letter).join(' · ')}</span><span class="hidden">{of.who}</span></span>; };

/** What was done last on this page, with the way back. It stands above the lists, because the row itself has gone to another place. */
interface Did { change?: string; line: string }
const DidLine = ({ did }: { did: Did | undefined }) => (did ? <div class="gutter group-did"><p class="undone" dir="auto">{did.line}</p>{did.change && <Undo key={did.change} change={did.change} look="text" />}</div> : null);

/** One thing. The ring ticks it; its name opens what else can be done with it. `short`: among the tasks, where who wrote it has no room. */
function Shared({ r, short, over, onDid }: { r: GroupRow; short?: boolean; over?: boolean; onDid: (d: Did) => void }) {
  const open = useSignal(false), editing = useSignal(false), asking = useSignal(false), busy = useRef(false), refused = useRefused(), place = useInPlace();
  const tap = async (how: 'done' | 'open' | 'take' | 'give' | 'forget' | 'edit', said: string, set?: { name: string; text: string }) => {
    if (busy.current) return; busy.current = true;
    try { const d = refused.told(await run({ do: 'shared', group: r.group, id: r.id, how, ...(set ? { set } : {}) })); if (!d.ok) return; const line = d.line ?? said; if (!d.line) announce(line); open.value = false; editing.value = false; onDid({ line, ...(d.change ? { change: d.change } : {}) }); } finally { busy.current = false; }
  };
  const put = (e: SubmitEvent) => { e.preventDefault(); const f = new FormData(e.currentTarget as HTMLFormElement); void tap('edit', G.changed(String(f.get('name'))), { name: String(f.get('name')), text: String(f.get('text') ?? '') }); };
  const words = <span class="name" dir="auto">{r.name}{r.text && !short && <span class="note body">{r.text}</span>}{!short && <span class="note">{r.note}</span>}</span>;
  return (
    <li class={`row list-row used-row shared-row${r.tick === 'done' ? ' tone-done' : ''}`}>
      <div class="shared-in">
        {r.tick && (over ? <span class="ring held"><i>{r.tick === 'done' && <Tick />}</i></span> : <label class="ring"><input type="checkbox" checked={r.tick === 'done'} aria-label={G.isDone(r.name)} onChange={(e) => { e.currentTarget.checked = r.tick === 'done'; void tap(r.tick === 'done' ? 'open' : 'done', r.tick === 'done' ? G.openAgain(r.name) : G.isDone(r.name)); }} /><i>{r.tick === 'done' && <Tick />}</i></label>)}
        {over ? <div class="row-in">{words}{r.right && <span class="right">{r.right}</span>}</div>
          : <button type="button" class="row-in" aria-expanded={open.value} onClick={() => { open.value = !open.value; editing.value = false; asking.value = false; }}>{words}{r.right && <span class="right">{r.right}</span>}</button>}
      </div>
      {r.also && <div class="shared-also"><p class="second">{G.twice}</p>{r.also.map((x, i) => <p key={i} dir="auto">{x}</p>)}</div>}
      {open.value && !editing.value && !asking.value && (
        <div class="ways">
          {short && <p class="second" dir="auto">{r.note}{r.text ? `. ${r.text}` : ''}</p>}
          {r.take && <Button small onClick={() => void tap(r.take!.how, r.take!.how === 'take' ? G.took(r.name) : G.gave(r.name))}>{r.take.label}</Button>}
          <Button look="text" ref={place.button} onClick={() => { editing.value = true; place.opened(); }}>{G.edit}</Button>
          <Button look="text" onClick={() => { asking.value = true; place.opened(); }}>{COPY.del}</Button>
        </div>
      )}
      {editing.value && (
        <form class="keys-form shared-edit" aria-label={G.edit} tabIndex={-1} ref={place.box as { current: HTMLFormElement | null }} onSubmit={put}>
          <Field label={G.what} name="name" required maxLength={200} defaultValue={r.name} />
          <label class="field"><span>{G.more}</span><textarea name="text" rows={3} maxLength={2000} defaultValue={r.text ?? ''} /></label>
          <Pair><Button type="submit" small look="main">{G.keep}</Button><Button small onClick={() => { editing.value = false; place.closed(); }}>{COPY.keys.notNow}</Button></Pair>
        </form>
      )}
      {asking.value && (
        <fieldset class="forget" aria-label={G.forgetAsk} tabIndex={-1} ref={place.box as { current: HTMLFieldSetElement | null }}>
          <p>{G.forgetAsk}</p><Pair><Button look="firm" onClick={() => void tap('forget', G.forgot(r.name))}>{COPY.del}</Button><Button onClick={() => { asking.value = false; place.closed(); }}>{COPY.keepIt}</Button></Pair>
        </fieldset>
      )}
      {refused.line}
    </li>
  );
}
const List = ({ rows, ...more }: { rows: GroupRow[]; short?: boolean; over?: boolean; onDid: (d: Did) => void }) => <ul role="list" class="rows plain">{rows.map((r) => <Shared key={r.id} r={r} {...more} />)}</ul>;

/** Marks that say yes and no by their shape, and not by a colour alone. */
const Points = ({ of }: { of: { title: string; rows: GroupPoint[] } }) => (
  <Card label={of.title}>
    <h2 class="strong">{of.title}</h2>
    <ul role="list" class="rows ruled points">{of.rows.map((p) => <li key={p.text} class="row"><span class={p.yes ? 'plan' : 'second'}>{p.yes ? <Tick /> : <CrossIcon />}</span><span class="name">{p.text}{p.note && <span class="note" dir="auto">{p.note}</span>}</span></li>)}</ul>
  </Card>
);
/** Copying has stopped in this group alone. The same words and the same two ways as for one's own records. */
function Stuck({ group, v }: { group: string; v: { line: string; goOn?: string; again: string } }) {
  const busy = useSignal(false), said = useSignal(''), ask = async (what: 'goOn' | 'again') => { if (busy.value) return; busy.value = true; try { said.value = (await step({ step: what, id: group })).line ?? ''; if (said.value) announce(said.value); } finally { busy.value = false; } };
  return <section data-stuck><div class="line" role="status"><Voice>{said.value || v.line}</Voice></div><div class="gutter-card stack">{v.goOn && <Button look="main" disabled={busy.value} onClick={() => void ask('goOn')}>{v.goOn}</Button>}<Button disabled={busy.value} onClick={() => void ask('again')}>{v.again}</Button></div></section>;
}
/** Two buttons, one under the other, as wide as the page. */
const Two = ({ yes, no, busy, onYes, onNo }: { yes: string; no: string; busy?: boolean; onYes: () => void; onNo: () => void }) => <div class="gutter-card stack"><Button look="main" disabled={busy ?? false} onClick={onYes}>{yes}</Button><Button onClick={onNo}>{no}</Button></div>;

/** A step that may ask for the lock, where hours may lie between the link and the yes. It is tried first: whoever opened the lock a moment ago is not asked again. */
const locked = async (open: ReturnType<typeof useLock>['open'], s: GroupStep, then: (d: GroupBack) => void): Promise<void> => { const d = await step(s); if (d.need) await open(async () => { const e = await step(s); if (!e.need) then(e); return e.need ? e : { ok: true }; }); else then(d); };
/** The same six digits stand on both phones. They are read out one by one. */
function Digits({ d, busy, waits, gate, onYes, onNo }: { d: NonNullable<GroupBack['digits']>; busy: boolean; waits: string; gate?: ComponentChildren; onYes: () => void; onNo: () => void }) {
  const all = d.digits.replace(/\D/g, ''); useEffect(() => { announce(`${d.title} ${all.split('').join(' ')}`); }, [all]);
  return (
    <>
      <Title note={d.lead}>{d.title}</Title>
      <Card><p class="same-six" data-digits><span aria-hidden="true">{all.slice(0, 3)} {all.slice(3)}</span><span class="hidden">{all.split('').join(' ')}</span></p></Card>
      <Two yes={d.yes} no={d.no} busy={busy} onYes={onYes} onNo={onNo} />
      {gate}
      {busy ? <p class="gutter second" role="status">{waits}</p> : <FootNote>{d.foot}</FootNote>}
    </>
  );
}

/** The six digits of a link that waits for a day: behind a small button, for whoever wants to be sure. They come when both phones were open once more, and not before. */
function Check({ label, group, onNo }: { label: string; group?: string; onNo: () => void }) {
  const open = useSignal(false), got = useSignal<GroupBack['check']>(undefined), here = useRef(true), place = useInPlace(); useEffect(() => { here.current = true; return () => { here.current = false; }; }, []);
  const show = () => { open.value = true; place.opened(); void step({ step: 'check', ...(group ? { id: group } : {}) }).then((d) => { if (here.current && d.check) { got.value = d.check; announce(d.check.digits.split('').join(' ')); } }); };
  if (!open.value) return <div class="gutter"><Button look="text" ref={place.button} onClick={show}>{label}</Button></div>;
  const c = got.value;
  return (
    <Card label={label}><div class="stack" tabIndex={-1} ref={place.box as { current: HTMLDivElement | null }}>
      <h2 class="strong" dir="auto">{label}</h2>
      {c ? <><p class="same-six" data-digits><span aria-hidden="true">{c.digits.slice(0, 3)} {c.digits.slice(3)}</span><span class="hidden">{c.digits.split('').join(' ')}</span></p><p class="second" dir="auto">{c.how}</p><p class="second" dir="auto">{c.same}</p><Button small onClick={onNo}>{c.differ}</Button></> : <p class="second" role="status">{G.notYet}</p>}
    </div></Card>
  );
}
/** Somebody opened the link: one tap lets them in. The tap says whom it was shown for. In the first moment a tap is passed over, because the finger may have been on its way to what stood there before. */
function Asks({ a, busy, onYes, onNo }: { a: GroupAsks; busy: boolean; onYes: (of: string) => void; onNo: () => void }) {
  const since = useRef(0); useEffect(() => { since.current = performance.now(); announce(a.title); }, [a.of]);
  const meant = (then: () => void) => () => { if (since.current && performance.now() - since.current > 700) then(); };
  return <><Title note={a.note}><span dir="auto">{a.title}</span></Title>{a.alike && <div class="line" role="status"><Voice>{a.alike}</Voice></div>}<Two yes={a.yes} no={a.no} busy={busy} onYes={meant(() => onYes(a.of))} onNo={meant(onNo)} /><FootNote>{a.noNote}</FootNote></>;
}

/** Their own name as the records have it. It is not asked for twice. */
const known = (you: Out<'you'> | undefined): string => (you && you.name !== 'You' ? you.name : '');

/** One of the others: a tap opens what this person calls them, and the way to take them out. */
function Other({ group, p }: { group: string; p: GroupFace['people'][number] }) {
  const open = useSignal(false), refused = useRefused();
  const keep = async (e: SubmitEvent) => { e.preventDefault(); const as = String(new FormData(e.currentTarget as HTMLFormElement).get('as')).trim(); if (refused.told(await run({ do: 'personName', group, who: p.id, as })).ok) open.value = false; };
  return (
    <li class="row list-row group-row">
      <button type="button" class="row-in" aria-expanded={open.value} onClick={() => { open.value = !open.value; }}><span class="faces" aria-hidden="true"><i>{p.letter}</i></span><span class="name" dir="auto">{p.name}{p.own && <span class="note">{G.theyAre(p.own)}</span>}</span><Chevron /></button>
      {open.value && <form class="keys-form group-one" onSubmit={(e) => void keep(e)}><Field label={G.callThem} name="as" maxLength={80} autocomplete="off" defaultValue={p.own ? p.name : ''} /><p class="second">{G.onlyYou}</p><Button type="submit" small look="main">{COPY.saveIt}</Button><To place={{ to: 'groupOut', id: group, who: p.id }} class="used">{G.takeOut(p.name)}</To></form>}
      {refused.line}
    </li>
  );
}

export function GroupsScreen() {
  const v = useView('groups', {}), making = useSignal(false), busy = useSignal(false), lock = useLock(true), place = useInPlace(), you = useView('you', {});
  const make = (e: SubmitEvent) => {
    e.preventDefault(); if (busy.value) return; const f = new FormData(e.currentTarget as HTMLFormElement), name = String(f.get('name')), from = String(f.get('from')); busy.value = true;
    void lock.open(async () => { const d = await step({ step: 'make', name, from }); if (d.ok) { making.value = false; go({ to: 'group', id: d.id! }); } return d; }).finally(() => { busy.value = false; });
  };
  return (
    <Page ready={!!v}>
      <BackBar />
      {isOn(v) && <>
        <Title note={v.line}>{COPY.groups.title}</Title>
        {v.rows.length > 0 && <section class="gutter"><Rows>{v.rows.map((g) => <li key={g.id} class="row list-row group-row"><To place={{ to: 'group', id: g.id }} class="row-in"><Faces of={g} /><span class="name" dir="auto">{g.name}<span class="note">{g.over ?? g.who}</span></span><Chevron /></To></li>)}</Rows></section>}
        {v.coming && <section class="gutter"><Rows>{v.coming.map((x) => <li key={x.id} class="row list-row group-row"><To place={{ to: 'join', on: x.id }} class="row-in"><span class="name" dir="auto">{x.name}<span class="note">{x.note}</span></span><Chevron /></To></li>)}</Rows></section>}
        {v.make && !making.value && <div class="gutter-card stack"><Button ref={place.button} onClick={() => { making.value = true; place.opened(); }}>{v.make}</Button></div>}
        {making.value && <Card label={v.make}>
          <form class="keys-form" tabIndex={-1} ref={place.box as { current: HTMLFormElement | null }} onSubmit={make}>
            <Field label={G.nameOf} name="name" required maxLength={80} autocomplete="off" />
            {known(you) ? <><input type="hidden" name="from" value={known(you)} /><p class="second">{G.seenAs(known(you))}</p></> : <><Field label={G.from} name="from" maxLength={80} autocomplete="given-name" /><p class="second">{G.noName}</p></>}
            <Pair><Button type="submit" small look="main" disabled={busy.value || unready()}>{G.makeIt}</Button><Button small onClick={() => { making.value = false; place.closed(); }}>{COPY.keys.notNow}</Button></Pair>
          </form>
        </Card>}
        {lock.gate}
        <FootNote>{v.foot}</FootNote>
        <div class="gutter"><To place={{ to: 'join' }} class="used">{G.haveLink}</To></div>
      </>}
    </Page>
  );
}

export function GroupScreen({ at }: { at: Extract<Go, { to: 'group' }> }) {
  const v = useView('group', { id: at.id }), did = useSignal<Did | undefined>(undefined), calling = useSignal(false), refused = useRefused(), place = useInPlace(), onDid = (d: Did) => { did.value = d; };
  if (!isOn(v)) return <Page ready={!!v}><BackBar /><Gone v={v} /></Page>;
  const { face } = v, over = !!face.over, me = face.people.find((p) => p.me);
  const call = async (e: SubmitEvent) => { e.preventDefault(); const as = String(new FormData(e.currentTarget as HTMLFormElement).get('as')).trim(); if (refused.told(await run({ do: 'groupName', group: at.id, as })).ok) { calling.value = false; place.closed(); } };
  return (
    <Page ready>
      <BackBar right={status.value?.moment} />
      <Title note={face.who}><span dir="auto">{face.name}</span></Title>
      {face.over && <div class="line"><Voice>{face.over}</Voice></div>}
      <DidLine did={did.value} />
      {v.rows.length > 0 && <section class="gutter shared-list"><List rows={v.rows} over={over} onDid={onDid} /></section>}
      {!v.rows.length && !over && <section class="gutter people-say works" aria-label={G.nothing}><p class="second">{G.nothing}</p><button type="button" onClick={() => void put(G.example(face.name))}>“{G.example(face.name)}”</button></section>}
      {v.stuck && <Stuck group={at.id} v={v.stuck} />}
      {v.waits && <p class="gutter second" role="status">{v.waits}</p>}
      {v.foot && <FootNote>{v.foot}</FootNote>}
      {v.done.length > 0 && <details class="gutter shared-done"><summary>{G.doneOf(v.done.length)}</summary><List rows={v.done} over={over} onDid={onDid} /></details>}
      <section class="gutter group"><h2 class="label">{G.people}</h2><Rows>{face.people.map((p) => (p.me || over
        ? <li key={p.id} class="row list-row group-row"><div class="row-in"><span class="faces" aria-hidden="true"><i>{p.letter}</i></span><span class="name" dir="auto">{p.name}{p.me && <span class="note">{G.you}</span>}</span></div></li>
        : <Other key={p.id} group={at.id} p={p} />))}</Rows></section>
      {v.came && <div class="gutter group-did"><p class="undone" dir="auto">{v.came.line}</p><To place={{ to: 'groupOut', id: at.id, who: v.came.who }} class="used">{v.came.out}</To></div>}
      {v.invited && <div class="line" role="status"><Voice>{v.invited}</Voice></div>}
      <div class="gutter-card stack">
        {v.invite && <Button onClick={() => go({ to: 'groupInvite', id: at.id })}>{v.invite}</Button>}
        {v.letGo && <Button onClick={() => void run({ do: 'letGo', group: at.id }).then((d) => { if (refused.told(d).ok) go({ to: 'groups' }, { replace: true }); })}>{v.letGo}</Button>}
      </div>
      {!over && (calling.value ? (
        <form class="gutter keys-form" tabIndex={-1} ref={place.box as { current: HTMLFormElement | null }} onSubmit={(e) => void call(e)}>
          <Field label={G.callIt} name="as" maxLength={80} autocomplete="off" defaultValue={face.called ?? ''} /><p class="second">{G.onlyYou}</p>
          <Pair><Button type="submit" small look="main">{COPY.saveIt}</Button><Button small onClick={() => { calling.value = false; place.closed(); }}>{COPY.keys.notNow}</Button></Pair>
        </form>
      ) : <div class="gutter"><Button look="text" ref={place.button} onClick={() => { calling.value = true; place.opened(); }}>{face.called ? G.called(face.called) : G.callIt}</Button></div>)}
      {v.leave && me && <div class="gutter"><To place={{ to: 'groupOut', id: at.id, who: me.id }} class="used">{v.leave}</To></div>}
      {refused.line && <div class="gutter">{refused.line}</div>}
    </Page>
  );
}

const Code = ({ link }: { link: string }) => { const { size, path } = useMemo(() => qr(link), [link]); return <svg class="code" role="img" aria-label={G.code} viewBox={`0 0 ${size} ${size}`} shape-rendering="crispEdges"><path d={path} /></svg>; };

export function GroupInviteScreen({ at }: { at: Extract<Go, { to: 'groupInvite' }> }) {
  const v = useView('groupInvite', { id: at.id, ...(at.turn ? { turn: at.turn } : {}) }), link = useSignal(''), digits = useSignal<GroupBack['digits']>(undefined), line = useSignal(''), out = useSignal<GroupBack['out']>(undefined), busy = useSignal(false), sent = useSignal(''), here = useRef(true), lock = useLock(true);
  const ends = (d: GroupBack) => { link.value = ''; digits.value = undefined; out.value = d.out; line.value = d.line ?? COPY.keys.failed; announce(line.value); };
  const start = (anew = false) => {
    line.value = ''; out.value = undefined; sent.value = ''; digits.value = undefined; link.value = '';
    return lock.open(async () => {
      const d = await step({ step: 'invite', id: at.id, base: base(), ...(at.turn ? { turn: at.turn } : {}), ...(anew ? { anew: true as const } : {}) }); if (!here.current || d.need) return d; if (!d.ok) { ends(d); return { ok: true }; } link.value = d.link!;
      void step({ step: 'came' }).then((c) => { if (!here.current || link.value !== d.link) return; if (c.digits) digits.value = c.digits; else ends(c); }); return d;
    });
  };
  // Whoever leaves the page takes the link back: nobody comes in by it afterwards. One that waits for a day goes on waiting.
  useEffect(() => { here.current = true; void getReady().then(() => { if (here.current) void start(); }); return () => { here.current = false; link.value = ''; void step({ step: 'stop' }); }; }, []);
  const send = async () => {
    const url = link.value; if (navigator.share) try { await navigator.share({ url }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; }
    sent.value = await copyText(url) ? G.copied : COPY.keys.notCopied; announce(sent.value);
  };
  const say = async (yes: boolean) => { if (busy.value) return; busy.value = true; try { await locked(lock.open, { step: yes ? 'same' : 'no' }, ends); } finally { busy.value = false; } };
  /** The one tap. Nothing comes back where both phones have to be open once more: then the page itself says so. */
  const letIn = async (of: string) => { if (busy.value) return; busy.value = true; try { await locked(lock.open, { step: 'letIn', id: at.id, of }, (d) => { if (here.current && (d.line || !d.ok)) ends(d); }); } finally { busy.value = false; } };
  const refuse = async () => { if (busy.value) return; busy.value = true; try { const d = await step({ step: 'no', id: at.id }); if (here.current) ends(d); } finally { busy.value = false; } };
  const back_ = async () => { if (busy.value) return; busy.value = true; try { ends(await step({ step: 'takeBack', id: at.id })); } finally { busy.value = false; } };
  if (!isOn(v)) return <Page ready={!!v}><BackBar /><Gone v={v} /></Page>;
  return (
    <Page ready>
      <BackBar />
      {digits.value ? <Digits d={digits.value} busy={busy.value} waits={G.waitsOther} onYes={() => void say(true)} onNo={() => void say(false)} gate={lock.gate} />
        : line.value ? <><div class="line"><Voice heading>{line.value}</Voice></div><div class="gutter-card stack"><Button look="main" onClick={() => go({ to: 'group', id: at.id }, { replace: true })}>{COPY.keys.done}</Button>{out.value && <Button onClick={() => go({ to: 'groupOut', id: at.id, who: out.value!.who })}>{out.value.label}</Button>}<Button onClick={() => void start()}>{G.another}</Button></div></>
        : v.waits?.asks ? <><Asks a={v.waits.asks} busy={busy.value} onYes={(of) => void letIn(of)} onNo={() => void refuse()} />{lock.gate}<Check label={v.waits.check!} group={at.id} onNo={() => void refuse()} /></>
        : <>
          <Title note={v.lead}>{v.title}</Title>
          {v.isFor && <div class="gutter-card"><p class="second" dir="auto">{v.isFor}</p></div>}
          {v.waits && <div class="line" role="status"><Voice>{v.waits.line}</Voice></div>}
          {v.waits?.answered ? null : link.value ? <Card label={v.send}>{new TextEncoder().encode(link.value).length <= MOST && <Code link={link.value} />}<div class="stack"><Button onClick={() => void send()}>{v.send}</Button></div>{sent.value && <p class="second">{sent.value}</p>}</Card> : !lock.gate && <p class="gutter second" role="status">{G.making}</p>}
          {v.waits && (link.value || v.waits.answered) && <div class="gutter-card stack"><Button disabled={busy.value} onClick={() => void back_()}>{v.waits.back}</Button>{!v.waits.answered && <Button look="text" disabled={busy.value} onClick={() => void start(true)}>{v.waits.anew}</Button>}</div>}
          {lock.gate}
          {!v.waits?.answered && <><FootNote>{v.foot}</FootNote><Points of={v.points} /></>}
        </>}
    </Page>
  );
}

export function JoinScreen({ at }: { at: Extract<Go, { to: 'join' }> }) {
  const waits = useSignal<GroupBack['waits']>(undefined), offer = useSignal<GroupBack['offer']>(undefined), digits = useSignal<GroupBack['digits']>(undefined), line = useSignal(''), typed = useSignal(''), wrong = useSignal(''), name = useSignal(''), busy = useSignal(false), here = useRef(true), link = useRef(''), lock = useLock(true), you = useView('you', {});
  const read = async (words: string) => { const d = await step({ step: 'read', link: words.trim() }); if (!here.current) return; if (d.offer) { link.current = words.trim(); offer.value = d.offer; wrong.value = ''; typed.value = ''; } else wrong.value = d.line ?? COPY.keys.failed; };
  const enters = (d: GroupBack) => { linkOver(); if (d.line) announce(d.line); go({ to: 'group', id: d.id! }, { replace: true }); };
  /** They said yes. They are in when the other side lets them in: at once, or tomorrow. */
  const meets = (w: NonNullable<GroupBack['waits']>) => { waits.value = w; announce(w.line); void step({ step: 'came' }).then((c) => { if (!here.current || waits.value !== w) return; if (c.ok && c.id) enters(c); else ends(c); }); };
  useEffect(() => { here.current = true; if (at.on) { void step({ step: 'back', id: at.on }).then((d) => { if (!here.current) return; if (d.waits) meets(d.waits); else if (d.ok && d.id) enters(d); else ends(d); }); return () => { here.current = false; void step({ step: 'stop' }); }; } void opened().then((was) => was && here.current ? read(was).then(() => { if (!here.current) return; void linkRead(was); if (wrong.value) { linkOver(); line.value = wrong.value; announce(line.value); } }) : undefined); return () => { here.current = false; link.current = ''; void step({ step: 'stop' }); }; }, []);
  useEffect(() => { if (!name.value && you && you.name !== 'You') name.value = you.name; }, [you]);
  const ends = (d: GroupBack) => { linkOver(); digits.value = undefined; waits.value = undefined; offer.value = undefined; link.current = ''; line.value = d.line ?? COPY.keys.failed; announce(line.value); };
  const join = async () => { if (busy.value) return; if (offer.value?.mustName && !name.value.trim()) { wrong.value = offer.value.mustName; announce(wrong.value); return; } busy.value = true; try { await lock.open(async () => { const d = await step({ step: 'join', link: link.current, from: name.value }); if (!here.current || d.need) return d; if (d.ok) { linkOver(); if (d.waits) meets(d.waits); else if (d.id) enters(d); else digits.value = d.digits; } else ends(d); return { ok: true }; }); } finally { busy.value = false; } };
  const say = async (yes: boolean) => { if (busy.value) return; busy.value = true; try { await locked(lock.open, { step: yes ? 'same' : 'no' }, (d) => { if (!here.current) return; if (yes && d.ok && d.id) { if (d.line) announce(d.line); go({ to: 'group', id: d.id }, { replace: true }); } else ends(d); }); } finally { busy.value = false; } };
  const o = offer.value;
  return (
    <Page ready>
      <BackBar />
      {digits.value ? <Digits d={digits.value} busy={busy.value} waits={G.waitsOther} onYes={() => void say(true)} onNo={() => void say(false)} gate={lock.gate} />
        : line.value ? <><div class="line"><Voice heading>{line.value}</Voice></div><div class="gutter-card stack"><Button look="main" onClick={() => go({ to: 'groups' }, { replace: true })}>{COPY.keys.done}</Button></div></>
        : waits.value ? <><Title><span dir="auto">{waits.value.title}</span></Title><div class="line" role="status"><Voice>{waits.value.line}</Voice></div><div class="gutter-card stack"><Button look="main" onClick={() => go({ to: 'groups' }, { replace: true })}>{COPY.keys.done}</Button><Button disabled={busy.value} onClick={() => void say(false)}>{waits.value.no}</Button></div><Check label={waits.value.check} onNo={() => void say(false)} /></>
        : o ? <>
          <Title note={o.lead}><span dir="auto">{o.title}</span></Title>
          <Points of={o.points} />
          <FootNote>{o.model}</FootNote>
          {known(you) ? <p class="gutter second" dir="auto">{G.seenAs(known(you))}{o.sees && ` ${o.sees}`}</p> : <div class="gutter-card stack"><Field label={o.name} maxLength={80} autocomplete="given-name" value={name.value} wrong={wrong.value} onInput={(e) => { name.value = e.currentTarget.value; wrong.value = ''; }} /><p class="second" dir="auto">{o.sees ?? G.noName}</p></div>}
          <Two yes={o.yes} no={o.no} busy={busy.value || unready()} onYes={() => void join()} onNo={() => { linkOver(); back(); }} />
          {busy.value && !lock.gate && <p class="gutter second" role="status">{G.looks}</p>}
          {lock.gate}
          <FootNote>{o.foot}</FootNote>
        </> : <>
          <Title note={G.linkHow}>{G.haveLink}</Title>
          <form class="gutter-card keys-form" onSubmit={(e) => { e.preventDefault(); void read(typed.value); }}><Field label={G.link} inputMode="url" autocomplete="off" autocapitalize="off" spellcheck={false} value={typed.value} wrong={wrong.value} onInput={(e) => { typed.value = e.currentTarget.value; wrong.value = ''; }} /><Button type="submit" look="main" disabled={!typed.value.trim()}>{COPY.keys.gate.open}</Button></form>
        </>}
    </Page>
  );
}

export function GroupOutScreen({ at }: { at: Extract<Go, { to: 'groupOut' }> }) {
  const v = useView('groupOut', { id: at.id, who: at.who }), line = useSignal(''), busy = useSignal(false), lock = useLock(true);
  const yes = async (me: boolean) => { if (busy.value) return; busy.value = true; try { await lock.open(async () => { const d = await step(me ? { step: 'leave', id: at.id } : { step: 'takeOut', id: at.id, who: at.who }); if (d.ok) { line.value = d.line ?? COPY.done; announce(line.value); } return d; }); } finally { busy.value = false; } };
  // The person is out of the list by now, so the page has nothing left to ask. What came of it stands there first.
  if (line.value) return <Page ready><BackBar /><div class="line"><Voice heading>{line.value}</Voice></div><div class="gutter-card stack"><Button look="main" onClick={() => go({ to: 'group', id: at.id }, { replace: true })}>{COPY.keys.done}</Button></div></Page>;
  if (!isOn(v)) return <Page ready={!!v}><BackBar /><Gone v={v} /></Page>;
  return (
    <Page ready>
      <BackBar />
      <Title note={v.lead}><span dir="auto">{v.title}</span></Title>
      <Points of={v.points} />
      <FootNote>{v.foot}</FootNote>
      <Two yes={v.yes} no={v.no} busy={busy.value || unready()} onYes={() => void yes(!!v.me)} onNo={back} />
      {lock.gate}
    </Page>
  );
}

/** Under Tasks, beside one's own: what is open in the groups, one after the other. */
export function SharedTasks({ v }: { v: On<Out<'shared'>> }) {
  const did = useSignal<Did | undefined>(undefined);
  return (
    <>
      <DidLine did={did.value} />
      <div class="gutter groups shared-groups">{v.groups.map((g) => <section key={g.face.id}><div class="group-head"><h2 dir="auto"><To place={{ to: 'group', id: g.face.id }}>{g.face.name}</To></h2><Letters of={g.face} /></div><List rows={g.rows} short onDid={(d) => { did.value = d; }} /></section>)}</div>
      <FootNote>{v.foot}</FootNote>
      <div class="gutter"><To place={{ to: 'groups' }} class="used">{COPY.groups.title}</To></div>
    </>
  );
}

/** Under an answer that comes from a group: which one, who wrote it, and the words. */
export const FromGroups = ({ from }: { from: GroupFrom[] }) => <>{from.map((f, i) => (
  <div key={`${f.group} ${i}`}>
    <Card label={f.title}><h2 class="strong" dir="auto">{f.title}</h2><div class="from-group"><span class="faces" aria-hidden="true"><i>{f.letter}</i></span><div><blockquote dir="auto">{f.words}</blockquote><p class="note">{f.note}</p></div></div></Card>
    <FootNote>{f.foot}</FootNote>
  </div>
))}</>;

/** Under "Milk is on the family's list": the list itself, short, with the way to all of it. */
export function GroupCard({ id }: { id: string }) {
  const v = useView('group', { id }), did = useSignal<Did | undefined>(undefined); if (!isOn(v)) return null;
  return <Card label={v.face.name}><div class="card-head"><h2 class="strong" dir="auto"><To place={{ to: 'group', id }}>{v.face.name}</To></h2><Letters of={v.face} /></div><List rows={v.rows.slice(0, 5)} over={!!v.face.over} onDid={(d) => { did.value = d; }} />{did.value && <DidLine did={did.value} />}{v.foot && <p class="second">{v.foot}</p>}</Card>;
}
