import { addDays, dayNo, digitsOf, dow, isMoney, type Clock, type Day, type Wall, nightOf } from '@vidura/core';

/** How this person reads numbers, days and hours. Built once from their locale. */
export interface Format {
  /** 184000, INR -> ₹1,840. Smaller units show only when there are some; `paise` true always shows them, false never. `short`: ₹1.2L */
  money(minor: number, currency: string, o?: { sign?: boolean; paise?: boolean; short?: boolean }): string;
  minutes(n: number): string;                                    // 440 -> 7h 20m
  number(n: number, digits?: number): string;                    // 120000 -> 1,20,000
  /** Any whole number of any unit a line can have: 64100 g -> 64.1 kg, 6200 m -> 6.2 km, minutes, money, a count. */
  /** `decimals`: how many of its digits stand behind the point, for the value of a lab. The line says it (`decimals` in the core's schema), and so whoever writes such a figure hands it over. */
  amount(n: number, unit: string, o?: { short?: boolean; decimals?: number }): string;
  /** Thursday 17 December (long) · Mon 21 · Sat 2 Jan when it is another month than `from` · today. */
  day(d: Day, o?: { long?: boolean; from?: Day }): string;
  month(d: Day, o?: { long?: boolean }): string;                 // Dec, December
  clock(c: Clock | Wall): string;                                // 19:30
  count(n: number, one: string, many: string): string;           // 1 entry, 3 entries
}

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** How a country writes its own figures: "en-BR" would group as Americans do, and "pt-BR" writes R$ 2.400.000. Where the script is not Latin, English as it is written there: ₹24,00,000. */
const figuresOf = (locale: string): string => { const l = new Intl.Locale(locale); if (!l.region) return locale; const m = new Intl.Locale(`und-${l.region}`).maximize(); return m.script === 'Latn' ? `${m.language}-${l.region}` : `en-${l.region}`; };
/** Words are English because Vidura's sentences are. Digits, their grouping and the order of day and month follow the locale. */
export function createFormat(locale: string): Format {
  const made = new Map<string, Intl.NumberFormat>(), own = figuresOf(locale);
  // "2.4M" is a short word, and stays in English. "2.400.000" is only digits, and those are written as at home.
  const intl = (key: string, o: Intl.NumberFormatOptions) => made.get(key) ?? made.set(key, new Intl.NumberFormat(o.notation === 'compact' ? locale : own, o)).get(key)!;
  const monthFirst = /-(US|PH)\b/.test(locale);
  const dated = (n: number, month: string) => monthFirst ? `${month} ${n}` : `${n} ${month}`;
  const monthOf = (d: Day) => MONTHS[+d.slice(5, 7) - 1];

  const f: Format = {
    money(minor, currency, o = {}) {
      const digits = digitsOf(currency), whole = 10 ** digits, value = minor / whole;      // the only fraction in the engine, and it goes straight to the screen
      const sign = o.sign ? 'exceptZero' as const : 'auto' as const, base = { style: 'currency' as const, currency, currencyDisplay: 'symbol' as const, signDisplay: sign };
      if (o.short && Math.abs(value) >= 1000) return intl(`s${currency}${sign}`, { ...base, notation: 'compact', minimumFractionDigits: 0, maximumFractionDigits: 1 }).format(value);
      const show = o.paise ?? minor % whole !== 0 ? digits : 0;
      return intl(`${currency}${show}${sign}`, { ...base, minimumFractionDigits: show, maximumFractionDigits: show }).format(value);
    },
    minutes(n) {
      const h = Math.floor(n / 60), m = n % 60;
      return !h ? `${m}m` : m ? `${h}h ${String(m).padStart(2, '0')}m` : `${h}h`;
    },
    number: (n, digits = 0) => intl(`n${digits}`, { maximumFractionDigits: digits }).format(n),
    amount(n, unit, o = {}) {
      if (o.decimals !== undefined) return [f.number(n / 10 ** o.decimals, o.decimals), unit].filter(Boolean).join(' ');
      if (isMoney(unit)) return f.money(n, unit, o);
      if (unit === 'min') return f.minutes(n);
      if (unit === 'g') return n < 1000 ? `${f.number(n)} g` : `${f.number(n / 1000, 1)} kg`;
      if (unit === 'm') return n < 1000 ? `${f.number(n)} m` : `${f.number(n / 1000, 1)} km`;
      if (unit === 'count') return f.number(n);
      return `${f.number(n)} ${unit}${n === 1 ? '' : 's'}`;
    },
    day(d, o = {}) {
      if (o.from === d) return 'today';
      const n = +d.slice(8), year = o.from && Math.abs(dayNo(d) - dayNo(o.from)) > 300 ? ` ${d.slice(0, 4)}` : '';
      if (o.long) return `${DAYS[dow(d)]}${monthFirst ? ',' : ''} ${dated(n, monthOf(d))}${year}`;
      const near = !!o.from && d.slice(0, 7) === o.from.slice(0, 7);
      if (near) return `${DAYS[dow(d)].slice(0, 3)} ${n}`;
      const short = dated(n, monthOf(d).slice(0, 3));
      return year ? `${short}${year}` : `${DAYS[dow(d)].slice(0, 3)} ${short}`;
    },
    month: (d, o = {}) => o.long ? monthOf(d) : monthOf(d).slice(0, 3),
    clock: (c) => c.slice(-5),
    count: (n, one, many) => `${f.number(n)} ${n === 1 ? one : many}`,
  };
  return f;
}

/** "tomorrow at nine" needs only the weekday; "3 December" needs the date. */
export const weekday = (d: Day): string => DAYS[dow(d)];
/** Still to come after midnight, in the night that this day ends with. It is on the calendar's next day, and nobody calls it tomorrow. */
export const tonight = (start: string | undefined, today: Day): boolean => !!start && start.slice(0, 10) > today && nightOf(start) === today;
/** Today, tomorrow and yesterday by name, a weekday inside a week, a date beyond it. */
/** The day beside an hour that has been. The day as lived goes on until four, and "Saturday, 00:50" names a moment a day earlier than Sunday's 00:50: so beside an hour stands the day of the calendar, for now as well (issue 175). */
export const spokenAt = (f: Format, at: string, now: string): string => spoken(f, at.slice(0, 10), now.slice(0, 10));
export function spoken(f: Format, d: Day, today: Day, start?: string): string {
  if (tonight(start, today)) return 'tonight'; if (tonight(start, addDays(today, 1))) return 'tomorrow night';
  if (d === today) return 'today';
  if (d === addDays(today, 1)) return 'tomorrow';
  if (d === addDays(today, -1)) return 'yesterday';
  const ahead = dayNo(d) - dayNo(today);
  return ahead > 0 && ahead < 7 ? weekday(d) : f.day(d, { from: today });
}
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
/** Small numbers are words in a sentence. */
export const inWords = (n: number): string => WORDS[n] ?? String(n);
const TEENS = ['thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
/** One that a sentence begins with: a word for longer, as it is drawn on the page of tasks. */
export const firstWord = (n: number): string => upper(TEENS[n - 13] ?? inWords(n));
export const upper = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
