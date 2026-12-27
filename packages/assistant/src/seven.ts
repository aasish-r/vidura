import type { Voice } from './lines.ts';

const CODES = ['en', 'hi', 'es', 'pt', 'fr', 'de', 'it'];
/** One of seven lines, in the order en, hi, es, pt, fr, de, it, for a file that is fetched when it is needed and brings its own words. */
export const seven = (all: string[], v: Voice, slots: Record<string, string> = {}): string => all[Math.max(0, CODES.indexOf(v.other ?? (v.lang === 'hi' ? 'hi' : 'en')))].replace(/\{(\w+)\}/g, (_, k: string) => slots[k] ?? '').replace(/^./u, (c) => c.toUpperCase());
