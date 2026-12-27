// The five languages besides English and Hindi in which the help page and the way to it are written. Everything else is said in English (#183, #192).
// NOBODY WHO GREW UP WITH THESE LANGUAGES HAS READ THEM YET.

export const CLAIMED = ['es', 'pt', 'fr', 'de', 'it'] as const;
export type Claimed = (typeof CLAIMED)[number];
export const claimed = (code: string | undefined): code is Claimed => (CLAIMED as readonly string[]).includes(code ?? '');
