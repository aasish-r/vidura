// The word for the lock in this person's hand, in what the page says by itself. What the engine says has it already.
import { own, ownLock } from '@vidura/engine/client';

export const OWN = 'Capacitor' in globalThis ? ownLock(navigator.userAgent) === 'tablet' ? 'tablet' : 'finger' : ownLock(navigator.userAgent);
export const mine = (line: string): string => own(line, OWN);
