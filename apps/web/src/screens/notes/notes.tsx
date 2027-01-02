// Notes, and one note. What is said on the bar goes to the AI, which tells an order from a note; what is written in the note itself is read only when the person asks about it.
import { useSignal } from '@preact/signals';
import { useRef } from 'preact/hooks';
import type { Done, Go, Out } from '@vidura/engine';
import { COPY } from '../../copy.ts';
import { run, useView } from '../../engine.ts';
import { DeletableRow, Delete, type Deleting, Gone, useWent } from '../../parts/delete.tsx';
import { Examples } from '../../parts/examples.tsx';
import { BackBar, Page, SubWords, TopBar } from '../../parts/frame.tsx';
import { FileChip } from '../../parts/file.tsx';
import { Chevron } from '../../parts/icons.tsx';
import { To } from '../../parts/link.tsx';
import { Rewrite, useRewrite } from '../../parts/rewrite.tsx';
import { ListRow, Rows } from '../../parts/rows.tsx';
import { Tags } from '../../parts/tags.tsx';
import { Button, Pair } from '../../parts/words.tsx';
import { Group, Memory, MemoryList } from './memory.tsx';
import { leave } from '../../rewrites.ts';
import { withGone } from '../tasks/ticked.ts';

type Item = Out<'notes'>['items'][number];
const Kept = ({ n, by }: { n: Item; by: Deleting }) => (
  <DeletableRow id={n.id} name={n.title} ways={n.del} by={by} class={`row list-row note-row`}>
    <To place={n.go} class="row-in">
      <span class="lead">{n.day}</span>
      <span class="name" dir="auto"><b>{n.title}</b>{n.text && <span class="note one-line">{n.text}</span>}<span class="note">{n.mark}</span></span>
    </To>
  </DeletableRow>
);

export function NotesScreen({ at }: { at: Extract<Go, { to: 'notes' }> }) {
  const v = useView('notes', at.filter ? { filter: at.filter } : {}), { by, stays } = useWent(at.filter ?? ''), kept = useRef<{ filter?: string; items: Item[] }>({ items: [] });
  const items = v ? withGone(kept.current.filter === at.filter ? kept.current.items : [], v.items, stays) : []; if (v) kept.current = { filter: at.filter, items };
  return (
    <Page ready={!!v}>
      <TopBar />
      <h1 class="hidden" tabIndex={-1} data-lead>{COPY.allNotes}</h1>
      {v && <SubWords items={v.filters} now={at.filter ?? ''} to={(filter) => ({ to: 'notes', ...(filter ? { filter } : {}) })} />}
      {v?.kept && <Group rows={[v.kept]} />}
      {items.length > 0 && <div class="gutter notes"><Rows label={COPY.allNotes}>{items.map((n) => <Kept key={n.id} n={n} by={by} />)}</Rows></div>}
      {v && (v.memories || v.more || v.line) && <MemoryList v={v} filter={at.filter ?? ''} />}
      {v?.example && !items.length && <div class="gutter"><Examples of={[v.example]} /></div>}
    </Page>
  );
}

type Note = Out<'note'>;
/** Two devices wrote different words. The newer stand above; these are the others, behind one line. */
const Other = ({ id, other }: { id: string; other: NonNullable<Note['other']> }) => (
  <details class="gutter other">
    <summary>{other.from}</summary>
    <p class="long" dir="auto">{other.text}</p>
    <Pair>{other.buttons.map((b) => <Button key={b.key} small onClick={() => void run({ do: 'answer', id, key: b.key })}>{b.label}</Button>)}</Pair>
  </details>
);

/** `changed`: it stands under a form that holds other words of it. */
const Written = ({ v, changed }: { v: Note; changed?: true }) => (
  <article class="card note-page">
    {changed ? <h2 dir="auto">{v.title}</h2> : <h1 tabIndex={-1} data-lead dir="auto">{v.title}</h1>}
    {v.text?.split(/\n{2,}/).map((p) => <p key={p} class="long" dir="auto">{p}</p>)}
    {v.files.length > 0 && <ul role="list" class="files">{v.files.map((f) => <li key={f.id}><FileChip of={f} /></li>)}</ul>}
  </article>
);

export function NoteScreen({ at }: { at: Extract<Go, { to: 'note' }> }) {
  const v = useView('note', { id: at.id }), of = `note:${at.id}` as const, change = useRewrite(of);
  const gone = useSignal<{ id: string; d: Done } | undefined>(undefined);
  if (gone.value?.id === at.id) return <Page ready><BackBar /><div class="gutter-card"><Gone page d={gone.value.d} onBack={() => { gone.value = undefined; }} /></div></Page>;
  if (v?.memory) return <Page ready><BackBar right={v.when} /><Memory key={at.id} id={at.id} v={v} page onGone={(d) => { gone.value = { id: at.id, d }; }} /></Page>;
  return (
    <Page ready={!!v}>
      <BackBar right={v?.when} />
      {v?.title && (
        <div class="gutter-card stack">
          {change.open ? (
            <>
              <h1 class="hidden" tabIndex={-1} data-lead>{COPY.theNote}</h1>
              <Rewrite key={change.turn} of={of} class="card changing" long label={COPY.theNote} words={v.words ?? ''} box={change.box} now={<Written v={v} changed />} save={(text) => run({ do: 'write', id: at.id, text })} end={change.end} />
            </>
          ) : <Written v={v} />}
          {v.goal && <To place={v.goal.go} class="card link-card"><span><span class="label">{v.goal.kind}</span><b>{v.goal.name}</b></span><Chevron /></To>}
        </div>
      )}
      {v?.tags && <Tags id={at.id} tags={v.tags} />}
      {v?.other && <Other id={at.id} other={v.other} />}
      {v?.links && <section class="gutter group"><h2 class="label">{v.links.title}</h2><Rows>{v.links.rows.map((r) => <ListRow key={r.id} row={r} />)}</Rows></section>}
      {v?.del && !change.open && <div class="under note-under"><Button look="text" ref={change.button} onClick={change.begin}>{COPY.changeIt}</Button><Delete key={at.id} ask={v.del[0].ask ?? ''} ways={v.del} onGone={(d) => { leave(of); gone.value = { id: at.id, d }; }} /></div>}
    </Page>
  );
}
