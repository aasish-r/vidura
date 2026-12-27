// The pages of a lab's values, for whoever has them on record: a paper that was read, or a line. Nobody else fetches them, and no opening pays for them.
import { pages as atHand } from '#lab-pages';
import type { Ctx } from '../views/types.ts';
import { isLabLine, valuesOf } from './lab-records.ts';

type Pages = typeof import('./lab.ts');
let here: Pages | undefined = atHand, coming: Promise<void> | undefined; const load = (): Promise<Pages> => import('./lab.ts'); let how = load;
/** Told once they are here: values can come from another device while a page is open. */
export const onLabs = new Set<() => void>();
const has = (c: Ctx): boolean => c.s.things('line').some(isLabLine) || c.s.things('file').some((t) => t.page === 'body' && valuesOf(c, t.id).length > 0);
const VIEWS = new Set<string>(['track', 'line', 'health']);
/** Does this page need them, and are they not here? */
export const labsLack = (view: string, c: Ctx): boolean => !here && VIEWS.has(view) && has(c);
export const labsCome = (): Promise<void> => coming ??= how().then((m) => { here = m; for (const f of onLabs) f(); }).finally(() => { coming = undefined; });
/** The pages, or nothing: then nobody has values of a lab here, or they are on their way and what is open is drawn again. */
export const labPages = (c: Ctx): Pages | undefined => { if (!here && has(c)) labsCome().catch(() => { /* the next page asks again, and says when it does not come */ }); return here; };
/** For the tests, as `setFurther`. */
export function setLabs(on: boolean, by = load): void { here = on ? atHand : undefined; how = by; }
