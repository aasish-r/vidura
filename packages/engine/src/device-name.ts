// What a device is called on a page.
import { L } from './lines.ts';

/** The name of a device, as it is shown. Whoever is in may write one, so it is short, and at most two signs of a number stand in it, in any script: the six that somebody is asked for never do. */
export const deviceName = (name: string | undefined): string => { let left = 2; return (name ?? '').replace(/\p{N}/gu, (n) => (left-- > 0 ? n : '')).replace(/\s+/g, ' ').trim().slice(0, 24).trim() || L.keys.aDevice; };
