// An invite that was opened and not used yet (issue 145). It waits for a yes, because it is used up at once and because whoever has it reads first that Vidura is for adults and early.
// "Not now" keeps it in this device's own locked drawer, and it is offered behind the initial.
import { effect, signal } from '@preact/signals';
import { status } from './engine.ts';
import { arrived } from './arrival.ts';
import { keep, read } from './keep.ts';
import { ON as FIRST_PAGE } from './first-page.ts';
import { onlyGoogle } from './google-on.ts';
import { place } from './router.ts';
import { address } from './routes.ts';

export const invited = signal<string | undefined>(undefined);
/** Its page stands in place of whatever is open, until it is answered or somebody goes on, as with a sentence in the bar. */
export const askingInvite = signal(false);

/** `away`: this load only carries an answer of Google's, and the page is loaded afresh right after. */
export function startInvite(use: (code: string) => Promise<{ ok: boolean; used?: true }>, away = false): void {
  const code = arrived.invite;
  if (onlyGoogle && !away) {
    // Whoever has records needs no invite to come in, but the link may open something more for them, such as help with choices. An ordinary one opens nothing and is not used up by the question.
    // While records that were begun here still wait for their key at Google, the code belongs to that.
    let busy = false; effect(() => { const c = invited.value; if (!c || busy || (status.value?.sync ?? 'none') === 'none') return; busy = true; void begun().then(async (x) => { if (!x && (await use(c)).ok) inviteDone(); }).catch(() => { /* it stays, for the next opening */ }).finally(() => { busy = false; }); });
  }
  if (onlyGoogle) { if (code) { delete arrived.invite; invited.value = code; void keep('invite', code); } else void inviteCode(); return; }
  if (!FIRST_PAGE) { if (code) void use(code); return; }
  if (code) { delete arrived.invite; invited.value = code; askingInvite.value = true; void keep('invite', code); }
  else void read<string>('invite').then((was) => { invited.value ??= was; });
  let at = address(place.value); effect(() => { const now = address(place.value); if (now !== at) { at = now; askingInvite.value = false; } });
}
/** The code this device was opened with, if it was not used yet. With Google as the way in it waits for that. */
export const inviteCode = async (): Promise<string | undefined> => { invited.value ??= await read<string>('invite'); return invited.value; };
/** Typed or pasted by hand, in the phone's app. On the disk before anybody goes on to Google. */
export const inviteGiven = async (code: string): Promise<void> => { invited.value = code; await keep('invite', code); };
/** This device begins records under Google, and in which folder: the same word lies there. The key may not have come to Google yet, and this says that it is still to be put there. */
export const begins = (as: string | false): Promise<void> => keep('google-begins', as || undefined), begun = async (): Promise<string | boolean> => (await read<string | boolean>('google-begins')) ?? false;
/** It is used, or nobody can use it any more. */
export const inviteDone = (): void => { invited.value = undefined; void keep('invite', undefined); };
