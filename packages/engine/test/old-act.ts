// An act in the form of the reader from before the one road (#192): every field is there, and empty where nothing was said. Many tests still write what the AI gives back in this form, and it is understood.
import { WRITES } from '@vidura/assistant';

export const VERBS = [...WRITES, 'undo', 'plan_now', 'plan_day', 'plan_week', 'choice', 'ask_records', 'ask_words', 'ask_known', 'help', 'cannot', 'care'] as const;
export interface Act { do: (typeof VERBS)[number]; what: string; gloss: string; who: string; amount: string; day: string; time: string; until: string; repeat: string }
