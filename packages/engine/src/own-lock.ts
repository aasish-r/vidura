// What somebody's own lock is called on the device in their hand. Not everybody has a fingerprint: on many iPhones it is the face, and on many laptops a PIN.
// This is the one place for it. A line writes {lock}, {Lock}, {mine}, {it}, {known} or {Who}, and nothing else in the product says which part of the body or what number it is.
// In a list that every device shows alike it is "your device's lock", because the device that reads it may be of another kind than the one that made it.
export type OwnLock = 'finger' | 'tablet' | 'face' | 'computer' | 'google';
/** `known` and `Who`: it is what people do every day, and the device does the checking. A bank's leaflet says never to give a fingerprint to a page (#1, the week of the simulated people). */
const WORDS: Record<OwnLock, { lock: string; mine: string; it: string; known: string; Who: string }> = {
  finger: { lock: 'your fingerprint', mine: 'my fingerprint', it: 'the fingerprint', known: 'unlock your phone', Who: 'Your phone' },
  tablet: { lock: 'your fingerprint', mine: 'my fingerprint', it: 'the fingerprint', known: 'unlock your tablet', Who: 'Your tablet' },
  face: { lock: 'your face or fingerprint', mine: 'my face or fingerprint', it: 'your face or fingerprint', known: 'unlock this device', Who: 'The device' },
  computer: { lock: 'this computer’s lock', mine: 'this computer’s lock', it: 'its PIN', known: 'sign in to it', Who: 'The computer' },
  google: { lock: 'your Google account', mine: 'my Google account', it: 'your Google account', known: 'sign in elsewhere', Who: 'Google' },
};
/** By what the browser says it runs on. An iPad says that it is a Mac, and both are Apple's. */
export const ownLock = (ua: string): OwnLock => (/Android/.test(ua) ? /Mobile/.test(ua) ? 'finger' : 'tablet' : /iPhone|iPad|iPod|Macintosh/.test(ua) ? 'face' : 'computer');
/** The same words for a line that is filled in where all of Vidura's are. */
export const lockWords = (kind: OwnLock = 'finger'): { lock: string; known: string; Who: string } => { const { lock, known, Who } = WORDS[kind]; return { lock, known, Who }; };
/** `kind`: left out where nobody has said. Then it is a phone with a reader, as in the drawings. */
export const own = (line: string, kind: OwnLock = 'finger'): string => {
  const w = WORDS[kind]; return line.replace(/\{(lock|Lock|mine|it|known|Who)\}/g, (_, k: string) => (k === 'Lock' ? w.lock.charAt(0).toUpperCase() + w.lock.slice(1) : w[k as 'lock' | 'mine' | 'it' | 'known' | 'Who']));
};
