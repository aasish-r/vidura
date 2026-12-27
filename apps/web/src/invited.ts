// An invite that was opened and not used yet (issue 145). It waits for a yes, because it is used up at once and because whoever has it reads first that Vidura is for adults and early.
// "Not now" keeps it in this device's own locked drawer, and it is offered behind the initial.
import { effect, signal } from '@preact/signals';
import { arrived } from './arrival.ts';
import { keep, read } from './keep.ts';
import { firstPage } from './first-page.ts';
import { onlyGoogle } from './google-on.ts';
import { place } from './router.ts';
import { address } from './routes.ts';

export const invited = signal<string | undefined>(undefined);
/** Its page stands in place of whatever is open, until it is answered or somebody goes on, as with a sentence in the bar. */
export const askingInvite = signal(false);

export function startInvite(use: (code: string) => unknown): void {
  const code = arrived.invite;
  if (onlyGoogle) { if (code) { delete arrived.invite; invited.value = code; void keep('invite', code); } else void inviteCode(); return; }
  if (!firstPage()) { if (code) void use(code); return; }
  if (code) { delete arrived.invite; invited.value = code; askingInvite.value = true; void keep('invite', code); }
  else void read<string>('invite').then((was) => { invited.value ??= was; });
  let at = address(place.value); effect(() => { const now = address(place.value); if (now !== at) { at = now; askingInvite.value = false; } });
}
/** The code this device was opened with, if it was not used yet. With Google as the way in it waits for that. */
export const inviteCode = async (): Promise<string | undefined> => { invited.value ??= await read<string>('invite'); return invited.value; };
/** Typed or pasted by hand, in the phone's app. On the disk before anybody goes on to Google. */
export const inviteGiven = async (code: string): Promise<void> => { invited.value = code; await keep('invite', code); };
/** This device begins records under Google. Until the key is at Google they look like records from before, and this says that they are not: it is made up for, and nothing is cleared. */
export const begins = (yes: boolean): Promise<void> => keep('google-begins', yes || undefined), begun = async (): Promise<boolean> => (await read<boolean>('google-begins')) === true;
/** It is used, or nobody can use it any more. */
export const inviteDone = (): void => { invited.value = undefined; void keep('invite', undefined); };
