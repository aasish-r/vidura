/** Are two things of one kind, by their own names? "Meridian website" and "Website for Asha" share a word that says something. A guess at a length comes from there and from nowhere else (docs/decisions/196). */
export const sameKind = (a: string, b: string): boolean => { const words = new Set(own(a)); return own(b).some((w) => words.has(w)); };
const own = (x: string): string[] => (x.toLowerCase().normalize('NFC').match(/[\p{L}\p{M}]{4,}/gu) ?? []).filter((w) => !SMALL.has(w));
const SMALL = new Set('take make write send call help with from that this before after about work done give more some first last next week month today'.split(' '));
