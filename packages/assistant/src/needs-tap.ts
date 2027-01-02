// Loaded with the app itself, where which.ts comes only with a sentence.
import type { Option } from './hands.ts';

/** Does something that has no Undo stand behind it? That takes a tap, and no sentence presses it. */
export const needsTap = (o: Option): boolean => !!o.deeds?.some((d) => d.do === 'forget');
