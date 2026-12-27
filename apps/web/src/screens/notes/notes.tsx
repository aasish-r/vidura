// Notes, and one note. Whatever is written here is a note as it stands; it is read only when the person asks about it.
import { useSignal } from '@preact/signals';
import type { Done, Go, Out } from '@vidura/engine';
import { COPY } from '../../copy.ts';
import { run, useView } from '../../engine.ts';
import { BackBar, Page, SubWords, TopBar } from '../../parts/frame.tsx';
import { FileChip } from '../../parts/file.tsx';
import { Chevron, PlusIcon } from '../../parts/icons.tsx';
import { To } from '../../parts/link.tsx';
import { Rewrite, useRewrite } from '../../parts/rewrite.tsx';
import { ListRow, Rows } from '../../parts/rows.tsx';
import { Button, Forget, Pair, StillSaid, useRefused } from '../../parts/words.tsx';
import { leave } from '../../rewrites.ts';
import { back } from '../../router.ts';

type Item = Out<'notes'>['items'][number];
const Kept = ({ n }: { n: Item }) => (
  <li class={`row list-row note-row${n.own ? ' own' : ''}`}>
    <To place={n.go} class="row-in">
      <span class="lead">{n.day}</span>
      <span class="name" dir="auto"><b>{n.title}</b>{n.text && <span class="note one-line">{n.text}</span>}<span class="note">{n.mark}</span></span>
    </To>
  </li>
);

export function NotesScreen({ at }: { at: Extract<Go, { to: 'notes' }> }) {
  const v = useView('notes', at.filter ? { filter: at.filter } : {});
  return (
    <Page ready={!!v}>
      <TopBar />
      <h1 class="hidden" tabIndex={-1} data-lead>{COPY.allNotes}</h1>
      {v && <SubWords items={v.filters} now={at.filter ?? ''} to={(filter) => ({ to: 'notes', ...(filter ? { filter } : {}) })} />}
      {v && v.items.length > 0 && <div class="gutter notes"><Rows label={COPY.allNotes}>{v.items.map((n) => <Kept key={n.id} n={n} />)}</Rows></div>}
    </Page>
  );
}

type Note = Out<'note'>;
/** The goal or project it hangs on. A tap on another moves it there, and on the one that is on takes it off. */
function Tags({ id, tags }: { id: string; tags: NonNullable<Note['tags']> }) {
  const all = useSignal(false), refused = useRefused(), shown = all.value ? tags : tags.filter((t) => t.on);
  const hang = async (t: (typeof tags)[number]) => { all.value = false; refused.told(await run({ do: 'edit', id, set: { parent: t.on ? null : t.id } })); };
  return (
    <fieldset class="tags" aria-label={COPY.tags}>
      <span class="label" aria-hidden="true">{COPY.tags}</span>
      {shown.map((t) => <button key={t.id} type="button" class="chip" aria-pressed={t.on} onClick={() => void hang(t)}>{t.name}</button>)}
      {(all.value ? false : tags.length > shown.length) && <button type="button" class="chip add" aria-label={COPY.addTag} onClick={() => { all.value = true; }}><PlusIcon /></button>}
      {refused.line}
    </fieldset>
  );
}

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
  const still = useSignal<{ id: string; d: Done } | undefined>(undefined), forget = async () => { const d = await run({ do: 'forget', id: at.id }); if (d.ok) { leave(of); if (d.too) still.value = { id: at.id, d }; else back(); } return d; };
  if (still.value?.id === at.id) return <Page ready><BackBar /><StillSaid d={still.value.d} onForgotten={back} /></Page>;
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
      {v?.ask && !change.open && <div class="under note-under"><Button look="text" ref={change.button} onClick={change.begin}>{COPY.changeIt}</Button><Forget key={at.id} ask={v.ask} look="text" onYes={forget} /></div>}
    </Page>
  );
}
