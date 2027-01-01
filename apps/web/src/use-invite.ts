// The code of an invite goes to the records, and what is to be said of it is said on the day.
import type { KeyBack } from '@vidura/engine';
import { arrived } from './arrival.ts';
import { cameBack, step } from './lock.ts';
import { announce } from './parts/announce.tsx';
import { go } from './router.ts';

export async function useInvite(code: string): Promise<KeyBack> {
  delete arrived.invite;
  const d = await step({ step: 'invite', code });
  if (d.line) { go({ to: 'today' }, { replace: true }); cameBack.value = [cameBack.value, d.line].filter(Boolean).join(' '); announce(d.line); }
  return d;
}
