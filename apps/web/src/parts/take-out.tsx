// The way out of all that one source brought, in its row under "What Vidura reads" and on no other page (the owner, 1 January 2027).
import { signal } from '@preact/signals';
import type { Out } from '@vidura/engine';
import { run, useView } from '../engine.ts';
import { Undo, useRefused, useSaid, Voice } from './words.tsx';

export type Source = Out<'reads'>['rows'][number];
type Brought = Out<'brought'>['rows'][number];
/** What was just taken out, by its source. Kept beside the rows, because the row itself can go with what it held, and its Undo must not. */
const gone = signal<{ x: Brought; line: string; change: string }[]>([]);
/** The list is opened anew: what was said there before is over. */
export const forgetGone = () => { gone.value = []; };

/** The rows, and one more for a source that has none here although what it brought is. */
export function useBrought(rows: Source[] | undefined): Source[] {
  const here = useView('brought', {})?.rows ?? [], all = rows ?? [], without = [...here, ...gone.value.map((g) => g.x)].filter((x, i, xs) => !all.some((r) => r.source === x.source) && xs.findIndex((y) => y.source === x.source) === i), at = all.findIndex((r) => r.source === 'files');
  const more = without.map((x): Source => ({ source: x.source, name: x.name, note: x.note, on: false, came: false, can: false })); return at < 0 ? [...all, ...more] : [...all.slice(0, at), ...more, ...all.slice(at)];
}
/** `onOut`: what stood above it about the last reading is over. */
export function TakeOut({ of, onOut }: { of: Source['source']; onOut?: () => void }) {
  const x = useView('brought', {})?.rows.find((r) => r.source === of), was = gone.value.find((g) => g.x.source === of), refused = useRefused(), { line, say } = useSaid();
  const without = () => gone.value.filter((g) => g.x.source !== of), out = async () => { const d = refused.told(await run({ do: 'takeOut', of: x!.of })); if (d.ok && d.line && d.change) { gone.value = [...without(), { x: x!, line: d.line, change: d.change }]; onOut?.(); say(d.line); } };
  // Something new that came in since stands below what was said, with its own way out.
  return <>
    {was && <div class="mail-said"><Voice><span tabIndex={-1} ref={line}>{was.line}</span></Voice><Undo key={was.change} change={was.change} onDone={() => { gone.value = without(); }} /></div>}
    {x && <div class="ways took-in"><span class="second">{x.line}</span><button type="button" class="used" onClick={() => void out()}>{x.label}</button>{refused.line}</div>}
  </>;
}
