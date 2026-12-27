// The word for the lock in this person's hand, in what the page says by itself. What the engine says has it already.
import { onlyGoogle } from './google-on.ts';
import { own, ownLock } from '@vidura/engine/client';

export const OWN = onlyGoogle ? 'google' : 'Capacitor' in globalThis ? ownLock(navigator.userAgent) === 'tablet' ? 'tablet' : 'finger' : ownLock(navigator.userAgent);
export const mine = (line: string): string => own(line, OWN);
