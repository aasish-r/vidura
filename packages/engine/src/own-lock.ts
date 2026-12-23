// What somebody's own lock is called on the device in their hand. Not everybody has a fingerprint: on many iPhones it is the face, and on many laptops a PIN.
// This is the one place for it. A line writes {lock}, {Lock}, {mine} or {it}, and nothing else in the product says which part of the body or what number it is.
// In a list that every device shows alike it is "your device's lock", because the device that reads it may be of another kind than the one that made it.
export type OwnLock = 'finger' | 'face' | 'computer';
const WORDS: Record<OwnLock, { lock: string; mine: string; it: string }> = {
  finger: { lock: 'your fingerprint', mine: 'my fingerprint', it: 'the fingerprint' },
  face: { lock: 'your face or fingerprint', mine: 'my face or fingerprint', it: 'your face or fingerprint' },
  computer: { lock: 'this computer’s lock', mine: 'this computer’s lock', it: 'its PIN' },
};
/** By what the browser says it runs on. An iPad says that it is a Mac, and both are Apple's. */
export const ownLock = (ua: string): OwnLock => (/Android/.test(ua) ? 'finger' : /iPhone|iPad|iPod|Macintosh/.test(ua) ? 'face' : 'computer');
/** The same words for a line that is filled in where all of Vidura's are. */
export const lockWords = (kind: OwnLock = 'finger'): { lock: string; it: string } => ({ lock: WORDS[kind].lock, it: WORDS[kind].it });
/** `kind`: left out where nobody has said. Then it is a phone with a reader, as in the drawings. */
export const own = (line: string, kind: OwnLock = 'finger'): string => {
  const w = WORDS[kind]; return line.replace(/\{(lock|Lock|mine|it)\}/g, (_, k: string) => (k === 'Lock' ? w.lock.charAt(0).toUpperCase() + w.lock.slice(1) : w[k as 'lock' | 'mine' | 'it']));
};
