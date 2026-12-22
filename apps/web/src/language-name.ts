// A language by its name: in the language of the page, or in its own.
export const own = (tag: string) => tag.split('-')[0];
export const languageName = (tag: string, by = 'en') => { try { return new Intl.DisplayNames([by], { type: 'language' }).of(own(tag)) ?? tag; } catch { return tag; } };
export const languageNames = (tags: string[], type: 'conjunction' | 'disjunction') => new Intl.ListFormat('en', { type }).format(tags.map((t) => languageName(t)));
/** Whether one of these tags is that language, from whatever country. */
export const knows = (list: string[], tag: string) => list.some((x) => own(x) === own(tag));
