// Whoever reads a sentence where there is no AI to ask: the example life, and the page tests. What each sentence means is written down beside it, in the form that the AI answers in (#192). Nothing here understands anything.
import type { Done } from '@vidura/assistant/acting';
import type { Relay } from '@vidura/engine/relay';

type Day = NonNullable<Done['day']>;
const addDays = (day: Day, n: number): Day => new Date(Date.parse(`${day}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10) as Day;

/** An act. `in`, `to`: so many days from the one on which it is said. `on`: the next such weekday, 0 for Sunday. `of`: the name of what it is about, as it stands on record. `who: '@'`: whoever is named. */
export type Told = Partial<Omit<Done, 'id' | 'day' | 'until'>> & Pick<Done, 'do'> & { of?: string; in?: number; to?: number; next?: number; till?: number };
export type Ear = readonly (readonly [said: RegExp, acts: Told[], more?: { sure?: boolean; ask?: string; options?: string[]; hard?: boolean; answers?: boolean }])[];

/** What the AI would answer, or nothing: then it is out of reach, as in a tunnel. */
export function answerOf(ear: Ear, input: Parameters<Relay>[1]): { ok: true; out: unknown } | undefined {
  const i = input as Record<string, string | undefined>, said = i.said ?? '', hit = ear.find(([re]) => re.test(said)); if (!hit) return undefined;
  const today = /\d{4}-\d\d-\d\d/.exec(i.now ?? '')![0] as Day, dow = new Date(`${today}T00:00:00Z`).getUTCDay(), rows = [i.medicines, i.open, i.goals].flatMap((x) => (x ?? '').split('\n')), weekday = (n: number): Day => addDays(today, (n - dow + 7) % 7 || 7);
  const acts = hit[1].map(({ of, in: from, to, next, till, ...a }) => {
    const id = of && rows.find((r) => `${r.slice(r.indexOf(' ') + 1)},`.startsWith(`${of},`))?.split(' ')[0], day = from !== undefined ? addDays(today, from) : next !== undefined ? weekday(next) : undefined, until = to !== undefined ? addDays(today, to) : till !== undefined ? weekday(till) : undefined;
    return { medicine: 'no', ...(a.do === 'choice' ? { weight: 'everyday' } : {}), ...a, ...(a.who === '@' ? { who: /\bP\d+\b/.exec(said)?.[0] ?? '' } : {}), ...(id ? { id } : {}), ...(day ? { day } : {}), ...(until ? { until } : {}) };
  });
  return { ok: true, out: { acts, sure: true, ...hit[2] } };
}
