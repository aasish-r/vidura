// Notes, and one note. Whatever is written here is a note as it stands; it is read only when the person asks about it.
import { useSignal } from '@preact/signals';
import type { Go, Out } from '@vidura/engine';
import { COPY } from '../../copy.ts';
import { run, useView } from '../../engine.ts';
import { announce } from '../../parts/announce.tsx';
import { BackBar, Page, SubWords, TopBar } from '../../parts/frame.tsx';
import { Chevron, FileIcon, PlusIcon } from '../../parts/icons.tsx';
import { To } from '../../parts/link.tsx';
import { ListRow, Rows } from '../../parts/rows.tsx';
import { Button, Forget, Hidden, Pair } from '../../parts/words.tsx';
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
  const all = useSignal(false), shown = all.value ? tags : tags.filter((t) => t.on);
  const hang = async (t: (typeof tags)[number]) => { all.value = false; const d = await run({ do: 'edit', id, set: { parent: t.on ? null : t.id } }); if (d.line) announce(d.line); };
  return (
    <fieldset class="tags" aria-label={COPY.tags}>
      <span class="label" aria-hidden="true">{COPY.tags}</span>
      {shown.map((t) => <button key={t.id} type="button" class="chip" aria-pressed={t.on} onClick={() => void hang(t)}>{t.name}</button>)}
      {(all.value ? false : tags.length > shown.length) && <button type="button" class="chip add" aria-label={COPY.addTag} onClick={() => { all.value = true; }}><PlusIcon /></button>}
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

export function NoteScreen({ at }: { at: Extract<Go, { to: 'note' }> }) {
  const v = useView('note', { id: at.id }), changing = useSignal(false);
  const save = async (e: SubmitEvent) => {
    e.preventDefault();
    const text = String(new FormData(e.currentTarget as HTMLFormElement).get('text')), d = await run({ do: 'write', id: at.id, text });
    if (d.line) announce(d.line);
    if (d.ok) changing.value = false;
  };
  const forget = async () => { const d = await run({ do: 'forget', id: at.id }); if (d.line) announce(d.line); if (d.ok) back(); };
  return (
    <Page ready={!!v} title={v?.title || undefined}>
      <BackBar right={v?.when} />
      {v?.title && (
        <div class="gutter-card stack">
          {changing.value ? (
            <form class="card changing" onSubmit={(e) => void save(e)}>
              <label><Hidden>{COPY.theNote}</Hidden><textarea name="text" dir="auto" rows={10} required defaultValue={v.words} /></label>
              <Pair><Button type="submit" look="main">{COPY.saveIt}</Button><Button onClick={() => { changing.value = false; }}>{COPY.leaveIt}</Button></Pair>
            </form>
          ) : (
            <article class="card note-page">
              <h1 tabIndex={-1} data-lead dir="auto">{v.title}</h1>
              {v.text && v.text.split(/\n{2,}/).map((p) => <p key={p} class="long" dir="auto">{p}</p>)}
              {v.files.length > 0 && <ul class="files">{v.files.map((f) => <li key={f.id} class="file-chip"><FileIcon />{f.name}</li>)}</ul>}
            </article>
          )}
          {v.goal && <To place={v.goal.go} class="card link-card"><span><span class="label">{v.goal.kind}</span><b>{v.goal.name}</b></span><Chevron /></To>}
        </div>
      )}
      {v?.tags && <Tags id={at.id} tags={v.tags} />}
      {v?.other && <Other id={at.id} other={v.other} />}
      {v?.links && <section class="gutter group"><h2 class="label">{v.links.title}</h2><Rows>{v.links.rows.map((r) => <ListRow key={r.id} row={r} />)}</Rows></section>}
      {v?.ask && !changing.value && <div class="under note-under"><Button look="text" onClick={() => { changing.value = true; }}>{COPY.changeIt}</Button><Forget ask={v.ask} look="text" onYes={() => void forget()} /></div>}
    </Page>
  );
}
