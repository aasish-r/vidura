// The guess of a model, for a question that was not answered often enough to have a habit. Nothing calls it yet: what goes to a model stays as it is (the lead, 27 December).
import { ask } from './background.ts';
import { type Asked, family, fromHabit } from './habit.ts';
import type { Hands } from './hands.ts';
import { Mask } from './mask.ts';
import { lines } from './tender.ts';

/** The guess, from habit or from the `guess` job. Null: none, and the question is asked without a seal. */
export async function guess(q: { text: string; kind: string; options: { key: string; label: string }[] }, all: Asked[], known: string[], h: Hands): Promise<string | null> {
  const like = family(q.kind, all), habit = fromHabit(like, q.options.map((o) => o.key)); if (habit !== null) return habit;
  const mask = new Mask(h.me), label = (key: string) => q.options.find((o) => o.key === key)?.label ?? key, clean = (s: string) => mask.hide(s.replace(/\s+/g, ' ')).slice(0, 180);
  const r = await ask(h, 'guess', { question: clean(q.text), answers: lines(q.options.map((o, i) => `A${i + 1} ${clean(o.label)}`), 400), like: lines(like.slice(-5).map((a) => `${a.kind}: ${clean(label(a.answer))}`), 1000), known: lines(known.slice(0, 2).map(clean), 400) });
  const pick = (r as { pick?: unknown } | null)?.pick; return typeof pick === 'string' && /^A\d$/.test(pick) ? q.options[+pick.slice(1) - 1]?.key ?? null : null;
}
