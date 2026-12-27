// Kept and not read, and one number in it could well be money: the one question about it. Fetched only for that.
import { addDays, type Day } from '@vidura/core';
import { plainVoice } from './confirm.ts';
import type { Answer, Hands, Why } from './hands.ts';
import { say, type Voice } from './lines.ts';
import type { maybeSpent } from './spent.ts';

/** "340: did you spend it?" A no leaves the words as they are. */
export function wasSpent(s: NonNullable<ReturnType<typeof maybeSpent>>, why: Why, h: Hands, v: Voice, on?: { day: Day } | { could: Day[] }): { state: 'asking'; question: NonNullable<Answer['question']> } {
  const money = { minor: s.minor, currency: h.me.currency }, days = !on ? [s.yesterday ? addDays(h.me.today, -1) : h.me.today] : 'day' in on ? [on.day] : on.could;
  return { state: 'asking', question: { text: say('spentIt', { sum: s.said }, plainVoice(v)), options: [
    ...days.map((day, k) => ({ key: k ? `yes${k + 1}` : 'yes', label: [say('yesSpent', { money: h.f.money(money.minor, money.currency) }, v), days.length > 1 ? h.f.day(day, { from: h.me.today }) : ''].filter(Boolean).join(', '), deeds: [{ do: 'spend' as const, what: s.what, money, when: { day } }] })), { key: 'no', label: say('noMedicine', {}, v), unread: why }] } };
}
