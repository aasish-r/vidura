// How fast Gmail may be asked, and what its refusals mean. The limits are Google's own words, looked at on 31 December 2026: https://developers.google.com/workspace/gmail/api/reference/quota
// One person has 6,000 units a minute in one project, whichever device or window asks. The page does not say how a minute is counted, so every 60 seconds are taken for one.

/** What one question costs. */
export const COST = { me: 1, probe: 1, list: 5, top: 20, mail: 60 } as const;
/** We take at most 5,000 of the 6,000, and 4,500 over a long reading. Another device may read at the same time: then Google refuses, and each goes at half of it. */
const WINDOW = 61_000, MOST = 5000, FIRST = 1000, RATE = 75 / 1000, SLOWEST = 15 / 1000;

/** One for everything that is read with one leave: the stretches of a year share it. The time comes from outside, in milliseconds, and never goes back. */
export function pace() {
  let rate = RATE, most = MOST, level = FIRST, last = -Infinity; const spent: [at: number, n: number][] = [];
  return {
    /** When may this be asked? `after`: not before that moment. It counts as asked then. A timer that came late loses nothing: what was not used meanwhile is there, up to one minute of it. */
    at(cost: number, now: number, after = -Infinity): number {
      const from = Math.max(now, last); if (last === -Infinity) last = from; level = Math.min(most, level + (from - last) * rate);
      const start = Math.max(from, after); let t = start + Math.max(0, cost - level - (start - from) * rate) / rate;
      while (spent.length && spent[0][0] <= from - WINDOW) spent.shift();
      const old = t - WINDOW; let sum = spent.reduce((s, [x, n]) => (x > old ? s + n : s), 0); for (const [x, n] of spent) { if (sum + cost <= most) break; if (x > old) { t = Math.max(t, x + WINDOW); sum -= n; } }
      level = Math.min(most, level + (t - from) * rate) - cost; last = t; spent.push([t, cost]); return t;
    },
    /** It was asked by now, and not at the moment that was meant: a browser lets the timers of a hidden page wait up to a minute. */
    asked(now: number): void { const l = spent.at(-1); if (l) l[0] = Math.max(l[0], now); },
    /** Google said that it was too much. */
    slower(): void { rate = Math.max(SLOWEST, rate / 2); most = Math.max(1000, most / 2); level = Math.min(level, 0); },
  };
}
export type Pace = ReturnType<typeof pace>;

/** Google's words for "too fast", for "no more today", and for a real no. Only these are ever written down: any other is "other", whatever it says. */
const FAST = ['rateLimitExceeded', 'userRateLimitExceeded', 'RATE_LIMIT_EXCEEDED', 'RESOURCE_EXHAUSTED'], TODAY = ['dailyLimitExceeded', 'quotaExceeded'], NO = ['authError', 'domainPolicy', 'insufficientPermissions', 'forbidden', 'accessNotConfigured', 'SERVICE_DISABLED', 'ACCESS_TOKEN_SCOPE_INSUFFICIENT', 'PERMISSION_DENIED', 'UNAUTHENTICATED'], ELSE = ['backendError', 'internalError', 'notFound', 'badRequest', 'failedPrecondition', 'invalidArgument'];
const KNOWN = new Set([...FAST, ...TODAY, ...NO, ...ELSE]);
/** The word in Google's answer that says why. Its sentence is not looked at, because it may name somebody. */
export function reasonOf(body: unknown): string | undefined {
  const e = (body as { error?: unknown } | null | undefined)?.error as { errors?: unknown; details?: unknown; status?: unknown } | null | undefined, list = (x: unknown) => (Array.isArray(x) ? x : []).map((y) => (y as { reason?: unknown } | null)?.reason);
  const all = [...list(e?.errors), ...list(e?.details), e?.status].filter((x): x is string => typeof x === 'string' && x !== ''); return all.find((x) => KNOWN.has(x)) ?? (all.length ? 'other' : undefined);
}
/** fast: wait a minute and go on. today: Google gives no more before tomorrow. no: the leave is gone, or was never enough. again: the line broke, or Google stumbled. lost: this one question is wrong, and no other. */
export type Refusal = 'fast' | 'today' | 'no' | 'unsaid' | 'again' | 'lost';
export function refusal(status: number, reason: string | undefined): Refusal {
  if (status === 429) return reason && TODAY.includes(reason) ? 'today' : 'fast'; if (status === 401) return 'no';
  if (status === 403) return !reason ? 'unsaid' : FAST.includes(reason) ? 'fast' : TODAY.includes(reason) ? 'today' : 'no';
  return status <= 0 || status === 408 || status >= 500 ? 'again' : 'lost';
}
/** A line for the log on this device. Kinds, counts, statuses and Google's own word, and nothing else, whoever hands it over. */
export function mailLog(r: { end: string; why?: string; left?: unknown; read?: number; of?: number; said?: Record<string, number> }): string | undefined {
  const count = (n: unknown): n is number => Number.isSafeInteger(n) && (n as number) >= 0, said = Object.entries(r.said ?? {}).filter(([k, n]) => { const [status, word, ...more] = k.split('.'); return /^\d{1,3}$/.test(status) && !more.length && (word === undefined || word === 'other' || KNOWN.has(word)) && count(n); }).slice(0, 8);
  const part = r.end === 'all' && !!r.left; if (r.end === 'all' && !part && !said.length) return undefined;
  return ['Mail', part ? 'search' : r.end === 'all' ? 'all' : r.end === 'ended' && r.why !== 'no' ? 'leave' : r.why && WHYS.includes(r.why as Why) ? r.why : 'later', ...(count(r.read) ? [`${r.read}${count(r.of) ? `/${r.of}` : ''}`] : []), ...said.map(([k, n]) => `${k}:${n}`)].join(' ');
}
/** Why a reading stopped before the end. some: a few mails did not come. search: Google answered no search at all. */
const WHYS = ['limit', 'line', 'time', 'leave', 'no', 'some', 'search'] as const;
export type Why = (typeof WHYS)[number];
