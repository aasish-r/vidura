// Vidura is still being tested, and nobody may rely on it alone for a medicine (issue 84, e). One calm line under each answer about a medicine and on its pages. Never on a ring: one that has come cannot warn of one that does not, and nobody should learn to look past what rings (the lead, 23 December).
// THE ONE SWITCH: put `TESTED` to true and the line is gone everywhere. Nothing else asks whether medicines are tested. The words are `testing` and `usualAlarm` in packages/assistant (lines.ts, abroad.ts); C2 has the last word on them.
import { say, type Voice } from '@vidura/assistant/lines';

const TESTED: boolean = false;
/** The line, in the language of the sentence it stands under, or in English on a page. It carries no name and no "madam". `first`: the first medicine was just set up, and the usual alarm is what a person has if ours does not come. */
export function stillTested(about: boolean, v?: Voice, first = false): { testing?: string } {
  if (TESTED || !about) return {}; const own: Voice = { ...(v ?? { lang: 'en' as const }), address: '' };
  return { testing: first ? `${say('testing', {}, own)} ${say('usualAlarm', {}, own)}` : say('testing', {}, own) };
}
