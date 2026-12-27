// The door for Android's small engine (docs/decisions/218). One plain script comes of it, and Kotlin calls the two functions with text and gets text.
import './news-helpers.ts';
import { askedIn, openBoxes, type Row, type Watched } from './news.ts';

const g = globalThis as unknown as Record<'openBoxes' | 'askedIn', (said: string) => string>;
g.openBoxes = (said) => { const { of, rows } = JSON.parse(said) as { of: Watched; rows: Row[] }; return JSON.stringify(openBoxes(of, rows)); };
g.askedIn = (said) => { const { who, boxes, was } = JSON.parse(said) as { who: string; boxes: string[]; was: string[] }; return JSON.stringify(askedIn(who, boxes, was)); };
