// "Instagram is work for me": the word for an app on the phone, read here and nowhere else (#185). Only the whole name of an app that was seen on the phone counts, so no other sentence is taken for one.
import type { AppSaid, Hands } from './hands.ts';
import { fold } from '@vidura/core';

const FORMS: [RegExp, AppSaid['as']][] = [
  [/^(?:please )?(?:do not|don['’]?t|stop) count(?:ing)? (?:my |the )?(?:time (?:in|on) )?(.+)$/i, 'none'],
  [/^(.+?) (?:is (?:for )?(?:my )?work|is useful|helps me)(?: (?:for|to) me)?$/i, 'useful'], [/^i (?:need|use) (.+?) (?:for|at) (?:my )?(?:work|job|studies|school)$/i, 'useful'],
  [/^(.+?) (?:takes|eats|steals|costs me|wastes|distracts)(?: up)?(?: (?:too much of |all )?(?:my time|me|time))?$/i, 'takes'], [/^(.+?) is a distraction(?: for me)?$/i, 'takes'],
];
/** Which app, and its word. Undefined: it is some other sentence. */
export function appSaid(text: string, h: Pick<Hands, 'apps'>): (AppSaid & { name: string }) | undefined {
  const s = text.trim().replace(/\s+/g, ' ').replace(/[.!]+$/, ''); if (!h.apps || s.length > 120 || /[?？\n]/.test(s)) return undefined;
  for (const [re, as] of FORMS) { const m = re.exec(s); if (!m) continue; const of = h.apps().filter((a) => fold(a.name) === fold(m[1])); if (of.length) return { ids: of.map((a) => a.id), as, name: of[0].name }; }
  return undefined;
}
export const appLine = (x: { name: string; as: AppSaid['as'] }): string => ({ takes: `Noted. ${x.name} takes your time, on the days before too.`, useful: `Noted. ${x.name} is useful, on the days before too.`, none: `Noted. ${x.name} is not counted, on the days before either.` })[x.as];
