// How long a day of work may become. A file of its own, because the page of the hours of work shows it and needs none of the reckoning.
import type { Store } from './store.ts';

/** The longest day of work that somebody wants, and the most on top of a usual one. What is here is only what everybody starts with: each is theirs to say (the owner, 27 December). */
export const LIMITS = { day: 720, extra: 240 };
export const LIMIT_IDS = { day: 'most-day', extra: 'most-extra' } as const;
export function limitsOf(s: Store): { day: number; extra: number } { const of = (k: 'day' | 'extra'): number => { const t = s.find(LIMIT_IDS[k]); return t && t.state !== 'dropped' && !t.gone && t.minutes !== undefined ? t.minutes : LIMITS[k]; }; return { day: of('day'), extra: of('extra') }; }
