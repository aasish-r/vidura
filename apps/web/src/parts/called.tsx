// What one's own names for somebody in a group are, and the form to change them: on the page of the group, and on the page of that person. Several stand with commas between them, and nobody else ever sees one.
import { useSignal } from '@preact/signals';
import type { Out } from '@vidura/engine';
import { COPY } from '../copy.ts';
import { run } from '../engine.ts';
import { Chevron } from './icons.tsx';
import { Button, Field, useRefused } from './words.tsx';
import type { ComponentChildren } from 'preact';

export function CalledForm({ group, who, as, onKept, children }: { group: string; who: string; as: string; onKept: () => void; children?: ComponentChildren }) {
  const refused = useRefused();
  const keep = async (e: SubmitEvent) => { e.preventDefault(); const said = String(new FormData(e.currentTarget as HTMLFormElement).get('as')).trim(); if (refused.told(await run({ do: 'personName', group, who, as: said })).ok) onKept(); };
  return <><form class="keys-form group-one" onSubmit={(e) => void keep(e)}><Field label={COPY.callThem} name="as" maxLength={200} autocomplete="off" defaultValue={as} /><p class="second">{COPY.callNote}</p><Button type="submit" small look="main">{COPY.saveIt}</Button>{children}</form>{refused.line}</>;
}
type In = NonNullable<Out<'person'>['called']>[number];
/** Who somebody is in one group: "Divya in Family". */
export function CalledIn({ of }: { of: In }) {
  const open = useSignal(false);
  return <li class="row list-row"><button type="button" class="row-in" aria-expanded={open.value} onClick={() => { open.value = !open.value; }}><span class="name" dir="auto">{COPY.inGroup(of.name, of.title)}<span class="note">{COPY.youSay(of.as)}</span></span><Chevron /></button>{open.value && <CalledForm group={of.group} who={of.who} as={of.as} onKept={() => { open.value = false; }} />}</li>;
}
