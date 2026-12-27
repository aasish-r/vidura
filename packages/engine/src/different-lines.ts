// What is said beside "What was different" (#187). What fell together, and never why: no reason, no odds, no advice.
import { upper } from './format.ts';

const list = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : xs[0]);
/** "Deep work" within a sentence is "deep work"; "10K" and "YouTube" stay as they are. */
const inside = (name: string) => (/^\p{Lu}\p{Ll}*(?: |$)/u.test(name) ? name.charAt(0).toLowerCase() + name.slice(1) : name);
export const D = {
  spending: 'Spending', took: 'Took your time', noData: 'no data', usually: (n: string) => `usually ${n}`, aDay: (n: string) => `${n} a day`,
  nights: (more: boolean) => (more ? 'long nights' : 'short nights'), spent: (more: boolean) => (more ? 'more spending' : 'less spending'), inApps: (more: boolean) => (more ? 'more time in apps' : 'less time in apps'),
  other: (name: string, more: boolean, many: boolean) => `${more ? 'more' : many ? 'fewer' : 'less'} ${inside(name)}`,
  fell: (what: string[]) => (what.length > 1 ? `${upper(list(what))} fell into one week.` : `The week had ${what[0]} than usual.`.replace('long nights than', 'longer nights than').replace('short nights than', 'shorter nights than')),
  wrote: (day: string) => `You wrote on ${day}:`, together: 'They fell together. Why, only you know.',
  standsOut: (week: string) => `The week of ${week} stands out.`,
};
