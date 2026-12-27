// The door for Android's small engine (docs/decisions/223): may somebody be left alone with these words? The rule is the app's own, so there is one list and not two.
import './news-helpers.ts';
import { dangerAlone } from '@vidura/assistant';

(globalThis as unknown as Record<'alone', (said: string) => string>).alone = (said) => { try { return JSON.stringify({ care: dangerAlone((JSON.parse(said) as { words: string }).words) }); } catch { return '{"care":false}'; } };      // the app looks once more when it has the words, with everything it knows
