// From what Android hands over to facts. The same code runs in the page and, with no screen, in Android's JavaScript engine,
// so there is one reading of a calendar and not two. No clock, no page, no network: text in, facts out.
import type { CalendarEvent, Fact, MailBody, What } from './index.ts';

/** What the Kotlin side read, untouched. A part is missing when it was not asked for or not allowed. */
export interface Raw {
  now: number;
  /** The days it covers, in the phone's own zone: worked out by Android, because a day may have 23 or 25 hours. */
  days: { day: string; from: number; to: number }[];
  calendar?: { from: number; to: number; rows: { id: string; from: number; to: number; allDay: boolean; title: string; place: string; calendar: string; gone: boolean; open?: boolean }[] };
  sleep?: { from: number; to: number; awake: { from: number; to: number }[] }[];
  steps?: { day: string; steps: number | null }[];
  weight?: { at: number; grams: number }[];
  cycle?: { from: string; to: string }[];
  exercise?: { from: number; to: number; type: number; title: string }[];
  /** One reading of the mailbox, made by the rules in packages/money. */
  mail?: MailBody;
  /** The phone's service said no to these. */
  refused?: string[];
  screen?: { home: string[]; names: Record<string, string>; /** ApplicationInfo.category, where the app gives one. */ kinds?: Record<string, number>; events: { at: number; app: string; kind: number }[] };
}

const MINUTE = 60_000, DAY = 86_400_000;
const dayOf = (utc: number) => new Date(utc).toISOString().slice(0, 10);
const minutes = (ms: number) => Math.round(ms / MINUTE);
const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n) : s);

function events(rows: NonNullable<Raw['calendar']>['rows']): CalendarEvent[] {
  return rows.filter((r) => !r.gone && r.title.trim()).map((r) => {
    const base = { id: r.id, title: clip(r.title.trim(), 300), calendar: clip(r.calendar, 100), ...(r.place.trim() ? { place: clip(r.place.trim(), 300) } : {}), ...(r.open ? { open: true as const } : {}) };
    // Android keeps an event for whole days from midnight to midnight in UTC, wherever the phone is.
    return r.allDay ? { ...base, day: dayOf(r.from), last: dayOf(Math.max(r.from, r.to - 1)) } : { ...base, from: r.from, to: r.to };
  });
}

/** Two apps may both have recorded one night. The longer record stands; they are never added together. */
function nights(rows: NonNullable<Raw['sleep']>) {
  const kept: typeof rows = [];
  for (const s of [...rows].filter((r) => r.to > r.from).sort((a, b) => a.from - b.from)) {
    const last = kept.at(-1);
    if (!last || s.from >= last.to) kept.push(s);
    else if (s.to - s.from > last.to - last.from) kept[kept.length - 1] = s;
  }
  return kept.map((s) => {
    const awake = joined(s.awake.map((a) => ({ from: Math.max(a.from, s.from), to: Math.min(a.to, s.to) })));
    return { from: s.from, to: s.to, asleep: minutes(s.to - s.from - awake) };
  });
}
/** The time that any of these cover, counted once. */
function joined(spans: { from: number; to: number }[]): number {
  let total = 0, end = Number.NEGATIVE_INFINITY;
  for (const s of spans.filter((x) => x.to > x.from).sort((a, b) => a.from - b.from)) { total += Math.max(0, s.to - Math.max(s.from, end)); end = Math.max(end, s.to); }
  return total;
}

function cycleDays(rows: NonNullable<Raw['cycle']>): string[] {
  const all = new Set<string>();
  for (const r of rows) for (let t = Date.parse(r.from), n = 0; t <= Date.parse(r.to) && n < 60; t += DAY, n++) all.add(dayOf(t));
  return [...all].sort();
}

/** Health Connect's numbers for the kinds of exercise that have an everyday name. Anything else is "exercise". */
const EXERCISE: Record<number, string> = {
  2: 'badminton', 4: 'baseball', 5: 'basketball', 8: 'cycling', 9: 'cycling', 11: 'boxing', 13: 'calisthenics', 14: 'cricket', 16: 'dancing', 25: 'elliptical', 27: 'fencing', 31: 'frisbee', 32: 'golf',
  34: 'gymnastics', 35: 'handball', 36: 'intervals', 37: 'hiking', 38: 'ice hockey', 39: 'ice skating', 44: 'martial arts', 46: 'paddling', 48: 'pilates', 51: 'climbing', 53: 'rowing', 54: 'rowing', 55: 'rugby',
  56: 'running', 57: 'running', 58: 'sailing', 60: 'skating', 61: 'skiing', 62: 'snowboarding', 64: 'football', 66: 'squash', 68: 'stairs', 69: 'stairs', 70: 'strength', 71: 'stretching', 72: 'surfing',
  73: 'swimming', 74: 'swimming', 75: 'table tennis', 76: 'tennis', 78: 'volleyball', 79: 'walking', 81: 'weights', 83: 'yoga',
};

/** Android's own numbers for what an app is. */
const KIND: Record<number, string> = { 0: 'game', 1: 'audio', 2: 'video', 3: 'image', 4: 'social', 5: 'news', 6: 'maps', 7: 'productivity', 8: 'accessibility' };
const RESUMED = 1, PAUSED = 2, SCREEN_OFF = 16, STOPPED = 23, SHUTDOWN = 26;
/** Which app was in front, and for how long. The home screen is not an app someone was using. */
function screen(raw: Raw): What[] {
  const { home, names, kinds = {}, events: all } = raw.screen!, away = new Set(home);
  const sorted = [...all].sort((a, b) => a.at - b.at), first = sorted[0]?.at;
  if (first === undefined) return [];
  const spans: { app: string; from: number; to: number }[] = [];
  let front: { app: string; from: number } | undefined;
  const close = (to: number) => { if (front && to > front.from) spans.push({ ...front, to }); front = undefined; };
  for (const e of sorted) {
    if (e.kind === RESUMED) { if (front?.app !== e.app) { close(e.at); front = { app: e.app, from: e.at }; } }
    else if ((e.kind === PAUSED || e.kind === STOPPED) && front?.app === e.app) close(e.at);
    else if (e.kind === SCREEN_OFF || e.kind === SHUTDOWN) close(e.at);
  }
  close(raw.now);
  return raw.days.filter((d) => d.to > first && d.from < raw.now).map((d) => {
    const apps = new Map<string, number>(), at = new Map<string, [number, number][]>();
    for (const s of spans) { const a = Math.max(s.from, d.from), b = Math.min(s.to, d.to); if (b <= a || away.has(s.app)) continue; apps.set(s.app, (apps.get(s.app) ?? 0) + b - a); at.set(s.app, [...at.get(s.app) ?? [], [a, b]]); }
    const list = [...apps].map(([app, ms]) => ({ id: app, name: names[app] ?? app, ...(KIND[kinds[app]] ? { kind: KIND[kinds[app]] } : {}), minutes: minutes(ms), at: at.get(app)! })).filter((a) => a.minutes > 0).sort((a, b) => b.minutes - a.minutes);
    return { source: 'screen', kind: 'day', body: { day: d.day, minutes: minutes([...apps.values()].reduce((a, b) => a + b, 0)), whole: first <= d.from && d.to <= raw.now, apps: list } };
  });
}

/** One fact for each source that was read. An empty list says "nothing there"; a source that was not read gives no fact. */
export function facts(raw: Raw): Fact[] {
  const out: What[] = [], from = raw.days[0]?.from ?? raw.now, to = raw.now, over = { from, to };
  if (raw.calendar) out.push({ source: 'calendar', kind: 'events', body: { from: raw.calendar.from, to: raw.calendar.to, events: events(raw.calendar.rows) } });
  if (raw.sleep) out.push({ source: 'sleep', kind: 'nights', body: { ...over, nights: nights(raw.sleep) } });
  if (raw.steps) out.push({ source: 'steps', kind: 'days', body: { ...over, days: raw.steps.filter((d): d is { day: string; steps: number } => d.steps !== null) } });
  if (raw.weight) out.push({ source: 'weight', kind: 'readings', body: { ...over, readings: raw.weight.filter((w) => w.grams > 0).map((w) => ({ at: w.at, grams: Math.round(w.grams) })) } });
  if (raw.cycle) out.push({ source: 'cycle', kind: 'days', body: { ...over, days: cycleDays(raw.cycle) } });
  if (raw.exercise) out.push({ source: 'exercise', kind: 'sessions', body: { ...over, sessions: raw.exercise.filter((e) => e.to > e.from).map((e) => ({ from: e.from, to: e.to, what: EXERCISE[e.type] ?? 'exercise', ...(e.title.trim() ? { title: clip(e.title.trim(), 200) } : {}) })) } });
  if (raw.screen) out.push(...screen(raw));
  if (raw.mail) out.push({ source: 'mail', kind: 'read', body: raw.mail });
  // Each day of screen time has a place of its own in the inbox, because Android forgets the old ones.
  // One reading of mails says what the one before did not, so none may take the other's place.
  return out.map((w) => ({ id: w.source === 'mail' ? `mail:${raw.now}` : `${w.source}${w.source === 'screen' ? `:${w.body.day}` : ''}@${raw.now}`, at: raw.now, ...w }) as Fact);
}
