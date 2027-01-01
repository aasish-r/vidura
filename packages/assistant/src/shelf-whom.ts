// How somebody is called in an answer about a group: "your sister", "Neha". Nobody has told Vidura who is a woman or a man, so it says "she" only where their own word did ("my sister"), and a name stays a name.
const SHE = new Set(['sister', 'mother', 'mom', 'mum', 'wife', 'daughter', 'aunt', 'aunty', 'auntie', 'niece', 'grandmother', 'grandma', 'girlfriend']), HE = new Set(['brother', 'father', 'dad', 'husband', 'son', 'uncle', 'nephew', 'grandfather', 'grandpa', 'boyfriend']), THEY = new Set(['cousin', 'partner', 'friend', 'flatmate', 'roommate', 'neighbour', 'neighbor', 'colleague', 'spouse', 'child', 'parent']);
/** `as`: without "my", as it is kept. `who`: in the middle of a sentence. `they`: at its beginning, the second time. `whom`: after "Invite". */
export interface Whom { as: string; who: string; they: string; whom: string }
export function called(name: string): Whom {
  const as = name.trim().replace(/^(?:my|our|the)\s+/i, ''), words = as.toLowerCase().split(/[^\p{L}\p{M}]+/u), is = words.findLast((w) => SHE.has(w) || HE.has(w) || THEY.has(w)); if (!is) return { as, who: as, they: as.replace(/^\p{Ll}/u, (c) => c.toUpperCase()), whom: as };
  const who = `your ${as.replace(/^\p{Lu}(?=\p{Ll})/u, (c) => c.toLowerCase())}`; return { as, who, ...(SHE.has(is) ? { they: 'She', whom: 'her' } : HE.has(is) ? { they: 'He', whom: 'him' } : { they: `Your${who.slice(4)}`, whom: who }) };
}
