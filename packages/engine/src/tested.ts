// Vidura is still being tested, and nobody may rely on it alone for a medicine (issue 84, e). One calm line under each answer about a medicine, on its pages and on its ring.
// THE ONE SWITCH: put `TESTED` to true and the line is gone everywhere. Nothing else asks whether medicines are tested. The words are `testing` in packages/assistant (lines.ts, abroad.ts); C2 has the last word on them.
import { say, type Voice } from '@vidura/assistant/lines';

const TESTED: boolean = false;
/** The line, in the language of the sentence it stands under, or in English on a page. It carries no name and no "madam". */
export const testing = (v?: Voice): string | undefined => (TESTED ? undefined : say('testing', {}, { ...(v ?? { lang: 'en' as const }), address: '' }));
/** The same, for a view that has it or has not. */
export const stillTested = (about: boolean, v?: Voice): { testing?: string } => { const line = about ? testing(v) : undefined; return line ? { testing: line } : {}; };
