// What Vidura knows, as notes with the tag Memory (docs/decisions/260): the list, one of them opened, the page of a person, and the card that goes with every answer.
import { useSignal } from '@preact/signals';
import type { Done, Go, Out, Row } from '@vidura/engine';
import type { ComponentChildren } from 'preact';
import { COPY } from '../../copy.ts';
import { run, useView } from '../../engine.ts';
import { CalledIn } from '../../parts/called.tsx';
import { Delete, Gone } from '../../parts/delete.tsx';
import { BackBar, Page, wide } from '../../parts/frame.tsx';
import { Chevron, SearchIcon } from '../../parts/icons.tsx';
import { To } from '../../parts/link.tsx';
import { Rewrite, useRewrite } from '../../parts/rewrite.tsx';
import { ListRow, Rows } from '../../parts/rows.tsx';
import { Tags } from '../../parts/tags.tsx';
import { Button, FootNote, Forget, Pair, Title, useRefused } from '../../parts/words.tsx';
import { leave } from '../../rewrites.ts';
import { go } from '../../router.ts';

type Note = Out<'note'>;
type Some = NonNullable<Out<'notes'>['memories']>;
export const Group = ({ title, rows }: { title?: string; rows: Row[] }) => (rows.length ? <section class="gutter group">{title && <h2 class="label">{title}</h2>}<Rows label={title ? undefined : COPY.memories}>{rows.map((r) => <ListRow key={r.id} row={r} />)}</Rows></section> : null);

/** The first few, and a button for the rest. `open`: on a laptop a row opens beside the list. */
export function MemoryRows({ of, title, open, now }: { of: Some; title?: string; open?: (id: string) => void; now?: string }) {
  const whole = useSignal(false), rows = whole.value ? of.rows : of.rows.slice(0, of.few);
  return (
    <section class="gutter group">
      {title && <h2 class="label">{title}</h2>}
      <Rows label={title ? undefined : COPY.memories}>{rows.map((r) => (open && r.go?.to === 'note'
        ? <li key={r.id} class="row list-row"><To place={r.go} class="row-in" open={() => { open(r.id); }} aria-current={r.id === now ? 'page' : undefined}><span class="name" dir="auto">{r.name}{r.note && <span class="note">{r.note}</span>}</span><Chevron /></To></li>
        : <ListRow key={r.id} row={r} />))}</Rows>
      {of.all && !whole.value && <Button look="text" onClick={() => { whole.value = true; }}>{of.all}</Button>}
    </section>
  );
}

function Found({ words }: { words: string }) {
  const v = useView('find', { words, within: 'known' });
  return v ? <>{v.groups.map((g) => <Group key={g.title} rows={g.rows} />)}<p class="foot" role="status">{v.line}</p></> : null;
}
/** Under the tag Memory, and under any other tag that one of them carries. */
export function MemoryList({ v, filter }: { v: Out<'notes'>; filter: string }) {
  const all = filter === 'tag:memory', beside = wide.value && all && !!v.memories, first = v.memories?.rows.find((r) => r.go?.to === 'note')?.id, chosen = useSignal<string | undefined>(undefined), gone = useSignal<Done | undefined>(undefined), words = useSignal(''), looking = words.value.trim().length > 1, now = chosen.value && v.memories?.rows.some((r) => r.id === chosen.value) ? chosen.value : first;
  const list = (
    <>
      {v.line && <p class="gutter second list-line">{v.line}</p>}
      {all && v.memories && v.memories.rows.length > v.memories.few && <search class="gutter find"><label class="find-box"><SearchIcon /><input type="search" aria-label={COPY.searchKnown} placeholder={COPY.searchKnown} autoComplete="off" onInput={(e) => { words.value = e.currentTarget.value; }} /></label></search>}
      {looking ? <Found words={words.value.trim()} /> : <>{v.memories && <MemoryRows key={filter} of={v.memories} title={all || filter.startsWith('memory:') ? undefined : COPY.whatIRemember} {...(beside ? { open: (id: string) => { gone.value = undefined; chosen.value = id; }, now } : {})} />}
      {v.more && <Group rows={v.more} />}
      {v.places && <section class="gutter group"><h2 class="label">{COPY.places}</h2><Rows>{v.places.map((p) => <li key={p.id} class="row list-row"><span class="row-in">{p.name}</span><Forget ask={p.ask} look="text" onYes={() => run({ do: 'forget', id: p.id })} /></li>)}</Rows></section>}</>}
    </>
  );
  return beside && (now || gone.value) ? <div class="two-columns"><div>{list}</div><div>{gone.value ? <div class="gutter-card"><Gone d={gone.value} onBack={() => { gone.value = undefined; }} /></div> : <Beside key={now} id={now!} onGone={(d) => { gone.value = d; }} />}</div></div> : list;
}
function Beside({ id, onGone }: { id: string; onGone: (d: Done) => void }) { const v = useView('note', { id }); return v?.memory ? <Memory id={id} v={v} onGone={onGone} /> : null; }

/** One of them. Where it is from stands in the middle of the page. `page`: it is a page of its own, and its words are the heading. */
/** `onGone`: it was deleted or called wrong. What is said then, with its Undo, stands where the memory stood: whoever draws it keeps that, because the memory itself is not there any more. */
export function Memory({ id, v, page, onGone }: { id: string; v: Note; page?: true; onGone: (d: Done) => void }) {
  const m = v.memory!, of = `note:${id}` as const, change = useRewrite(of), refused = useRefused(), H = page ? 'h1' as const : 'h2' as const;
  // The corrected line is a new one, and the page goes to it. The old one stays as what was before.
  const correct = async (name: string) => { const d = await run({ do: 'edit', id, set: { name } }); if (d.go && page) go(d.go, { replace: true }); return d; };
  const say = async (how: 'right' | 'wrong' | 'quiet' | 'loud') => { const d = refused.told(await run({ do: 'memory', id, how })); if (d.ok && how === 'wrong') onGone(d); };
  const body = (
    <article class="card note-page memory-page">
      <H {...(page ? { tabIndex: -1, 'data-lead': true } : {})} dir="auto">{v.title}</H>
      {v.text && <p class="long" dir="auto">{v.text}</p>}
      <p class="second">{m.source}</p>
      {m.from.length > 0 && <Rows label={m.source}>{m.from.map((r) => <ListRow key={r.id} row={r} />)}</Rows>}
      {m.ended && <p class="second">{m.ended}</p>}
    </article>
  );
  const ways = (
    <>
      <div class="gutter-card stack memory-ways">
        {m.judge && <Pair beside><Button onClick={() => void say('right')}>{COPY.right}</Button><Button onClick={() => void say('wrong')}>{COPY.wrong}</Button></Pair>}
        {m.quiet !== undefined && <Button onClick={() => void say(m.quiet ? 'loud' : 'quiet')}>{m.quiet ? COPY.bringUp : COPY.dontBringUp}</Button>}
        {refused.line}
      </div>
      {v.tags && <Tags id={id} tags={v.tags} />}
      {change.open && v.words !== undefined
        ? <Rewrite key={change.turn} of={of} class="gutter-card stack correcting" label={COPY.theLine} words={v.words} box={change.box} save={correct} end={change.end} />
        : <div class="under note-under">{v.words !== undefined && <Button look="text" ref={change.button} onClick={change.begin}>{COPY.changeIt}</Button>}{v.del && <Delete key={id} ask={v.del[0].ask ?? ''} ways={v.del} onGone={(d) => { leave(of); onGone(d); }} />}{m.card !== undefined && <Button look="text" onClick={() => void run({ do: 'always', id, on: !m.card }).then(refused.told)}>{m.card ? COPY.offCard : COPY.putOnCard}</Button>}</div>}
      {m.foot && <FootNote>{m.foot}</FootNote>}
      <Group title={COPY.beforeThat} rows={m.before} />
      <Group title={COPY.whereUsed} rows={m.usedIn} />
    </>
  );
  return page ? <div class="two-columns"><div class="gutter-card">{body}</div><div>{ways}</div></div> : <><div class="gutter-card">{body}</div>{ways}</>;
}

const Half = ({ title, rows, children }: { title: string; rows: Row[]; children?: ComponentChildren }) => (rows.length || children ? <section class="gutter group"><h2 class="label">{title}</h2>{rows.length > 0 && <Rows>{rows.map((r) => <ListRow key={r.id} row={r} />)}</Rows>}{children}</section> : null);
/** Everything that carries the tag of one person. */
export function PersonScreen({ at }: { at: Extract<Go, { to: 'person' }> }) {
  const v = useView('person', { id: at.id });
  return (
    <Page ready={!!v}>
      <BackBar />
      {v?.title && <Title note={v.note}>{v.title}</Title>}
      {v?.title && (
        <div class="two-columns">
          <div>{v.called && <section class="gutter group"><h2 class="label">{COPY.inGroups}</h2><Rows>{v.called.map((x) => <CalledIn key={`${x.group}${x.who}`} of={x} />)}</Rows></section>}{v.memories && <MemoryRows of={v.memories} title={COPY.whatIRemember} />}<Group rows={v.more} /></div>
          <div><Half title={COPY.yourNotes} rows={v.notes} /><Half title={COPY.coming} rows={v.coming} /></div>
        </div>
      )}
    </Page>
  );
}

export function CardScreen() {
  const v = useView('card', {});
  return (
    <Page ready={!!v}>
      <BackBar />
      {v && <Title note={v.line}>Always with Vidura</Title>}
      {v && v.rows.length > 0 && <div class="card"><ul role="list" class="rows ruled in-card">{v.rows.map((r) => <li key={r.id} class="row list-row"><To place={r.go!} class="row-in"><span class="name" dir="auto">{r.name}</span></To></li>)}</ul></div>}
      {v && <FootNote>{v.foot}</FootNote>}
    </Page>
  );
}
