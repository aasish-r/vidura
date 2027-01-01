// The page's side of letting somebody into a group. A link and six digits are for the eyes once: they stand in a page's memory, not in the address or the history. One exception (decision 244): whoever is not signed in
// goes to Google first, and the page is loaded anew on the way. Then the link waits in this device's locked drawer, for ten minutes and no longer, also where the link itself is good for a day: whoever needs longer opens it once more from the message. It is taken out when it is read, and an old one at the next start.
import type { GroupBack, GroupStep } from '@vidura/engine';
import { arrived } from './arrival.ts';
import { COPY } from './copy.ts';
import { engine } from './engine.ts';
import { keep, read } from './keep.ts';
import { joins } from './lock.ts';

export const step = async (s: GroupStep): Promise<GroupBack> => (await engine).groups(s).catch((): GroupBack => ({ ok: false, line: COPY.keys.moved }));
/** The address that a link begins with. */
export const base = (): string => joins()?.base ?? location.origin;
/** The link this window was opened with. */
const NAME = 'group-link', GOOD = 600_000;
/** What was read and not answered yet. Only in this page's memory, and no longer than a link is good: whoever looks at something else first and comes back finds the invitation again. */
let unanswered: { link: string; at: number } | undefined;
/** `opened` does not take it away yet: a page that is drawn twice while the records open would lose it. `linkRead` takes it off the device, once it stands there, and `linkOver` forgets it: they joined, said no, or it led nowhere. */
export const opened = async (): Promise<string | undefined> => arrived.group ?? (unanswered && Date.now() - unanswered.at < GOOD ? unanswered.link : undefined) ?? await waited(), linkRead = async (link: string): Promise<void> => { unanswered = { link, at: unanswered?.link === link ? unanswered.at : Date.now() }; delete arrived.group; await keep(NAME, undefined); }, linkOver = (): void => { unanswered = undefined; };
/** Before somebody goes to Google. */
export const linkWaits = async (): Promise<void> => { if (arrived.group) await keep(NAME, { link: arrived.group, at: Date.now() }); };
/** The link that waited. One that is too old is thrown away: the other phone does not wait for it any more. */
export async function waited(): Promise<string | undefined> {
  const was = await read<{ link: string; at: number }>(NAME), age = was ? Date.now() - was.at : 0, good = !!was && age >= 0 && age < GOOD; if (was && !good) await keep(NAME, undefined); return good ? was.link : undefined;
}
