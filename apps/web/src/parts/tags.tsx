// The tags of a note or a task (docs/decisions/229). They are the person's own words, and one that is called like a goal links to that goal.
import { useSignal } from '@preact/signals';
import type { Out } from '@vidura/engine';
import { COPY } from '../copy.ts';
import { run } from '../engine.ts';
import { PlusIcon } from './icons.tsx';
import { Button, Field, useInPlace, useRefused } from './words.tsx';

/** What is on is pressed, and a tap takes it off. The plus opens a field for any word, with the goals and the other tags below it. */
export function Tags({ id, tags }: { id: string; tags: NonNullable<Out<'note'>['tags']> }) {
  const open = useSignal(false), refused = useRefused(), place = useInPlace(), on = tags.filter((t) => t.on), could = tags.filter((t) => !t.on);
  const put = async (name: string, to: boolean) => { const d = refused.told(await run({ do: 'tag', id, name, on: to })); if (to && (d.ok || !d.line)) { open.value = false; place.closed(); } };
  const add = (e: SubmitEvent) => { e.preventDefault(); const name = String(new FormData(e.currentTarget as HTMLFormElement).get('tag') ?? '').trim(); if (name) void put(name, true); };
  return (
    <fieldset class="tags" aria-label={COPY.tags}>
      <span class="label" aria-hidden="true">{COPY.tags}</span>
      {on.map((t) => <button key={t.name} type="button" class="chip" aria-pressed={true} onClick={() => void put(t.name, false)}>{t.name}</button>)}
      {!open.value && <button type="button" class="chip add" ref={place.button} aria-label={COPY.addTag} onClick={() => { open.value = true; place.opened(); }}><PlusIcon /></button>}
      {open.value && (
        <form class="new-tag" ref={place.box as { current: HTMLFormElement | null }} tabIndex={-1} onSubmit={add}>
          <div class="tag-field">
            <Field label={COPY.newTag} name="tag" maxLength={40} autoComplete="off" enterKeyHint="done" here />
            <Button type="submit" small>{COPY.putTag}</Button>
          </div>
          {could.length > 0 && <div class="could-tag">{could.map((t) => <button key={t.name} type="button" class="chip" aria-pressed={false} onClick={() => void put(t.name, true)}>{t.name}{t.goal && <span class="second"> {COPY.isGoal}</span>}</button>)}</div>}
        </form>
      )}
      {refused.line}
    </fieldset>
  );
}
