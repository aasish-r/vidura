// The tags of a note, a memory or a task (docs/decisions/230, 260). A word of their own, or whom or what it names. One that is on leads there; the plus opens what puts one on or takes it off.
import { useSignal } from '@preact/signals';
import type { Out } from '@vidura/engine';
import { COPY } from '../copy.ts';
import { run } from '../engine.ts';
import { PlusIcon } from './icons.tsx';
import { To } from './link.tsx';
import { Button, Field, useInPlace, useRefused } from './words.tsx';

type Tag = NonNullable<Out<'note'>['tags']>[number];
const isWhat = (t: Tag): string => t.note ?? (t.project ? COPY.isProject : t.goal ? COPY.isGoal : t.person ? COPY.isPerson : '');

export function Tags({ id, tags }: { id: string; tags: Tag[] }) {
  const open = useSignal(false), which = useSignal<{ id: string; name: string; note?: string }[]>([]), refused = useRefused(), place = useInPlace(), on = tags.filter((t) => t.on), could = tags.filter((t) => !t.on);
  const put = async (name: string, to: boolean, of?: string) => {
    const d = await run({ do: 'tag', id, name, on: to, ...(of ? { of } : {}) }); which.value = d.which ?? []; refused.told(d);
    if (to && (d.ok || !d.line)) { open.value = false; place.closed(); }
  };
  const add = (e: SubmitEvent) => { e.preventDefault(); const name = String(new FormData(e.currentTarget as HTMLFormElement).get('tag') ?? '').trim(); if (name) void put(name, true); };
  const more = (t: { note?: string }, what = t.note) => what && <span class="second"> {what}</span>;
  return (
    <fieldset class="tags" aria-label={COPY.tags}>
      <span class="label" aria-hidden="true">{COPY.tags}</span>
      {on.map((t) => (open.value && !t.fixed
        ? <button key={t.of ?? t.name} type="button" class="chip" aria-pressed={true} aria-label={`${COPY.takeOff}: ${t.name}`} onClick={() => void put(t.name, false, t.of)}>{t.name}<span aria-hidden="true"> ×</span></button>
        : t.go ? <To key={t.of ?? t.name} place={t.go} class="chip on">{t.name}{more(t)}</To> : <span key={t.of ?? t.name} class="chip on">{t.name}</span>))}
      {!open.value && <button type="button" class="chip add" ref={place.button} aria-label={COPY.addTag} onClick={() => { open.value = true; }}><PlusIcon /></button>}
      {open.value && (
        <form class="new-tag" onSubmit={add}>
          <div class="tag-field">
            <Field label={COPY.newTag} name="tag" maxLength={40} autoComplete="off" enterKeyHint="done" here />
            <Button type="submit" small>{COPY.putTag}</Button>
          </div>
          {refused.line}
          {which.value.length > 0
            ? <div class="could-tag">{which.value.map((x) => <button key={x.id} type="button" class="chip" aria-pressed={false} onClick={() => void put(x.name, true, x.id)}>{x.name}{more(x)}</button>)}</div>
            : could.length > 0 && <div class="could-tag">{could.map((t) => <button key={t.of ?? t.name} type="button" class="chip" aria-pressed={false} onClick={() => void put(t.name, true, t.of)}>{t.name}{more(t, isWhat(t))}</button>)}</div>}
          <Button look="text" small onClick={() => { open.value = false; which.value = []; refused.clear(); place.closed(); }}>{COPY.finish}</Button>
        </form>
      )}
      {!open.value && refused.line}
    </fieldset>
  );
}
