import type { Clock, Day, Wall } from '@vidura/core';

/** How this person reads numbers, days and hours. Built once from their locale, country pack and zone. */
export interface Format {
  money(minor: number, currency: string, o?: { sign?: boolean; paise?: boolean; short?: boolean }): string;   // 184000, INR -> ₹1,840
  minutes(n: number): string;                                    // 440 -> 7h 20m
  amount(n: number, unit: string): string;                       // 64100, g -> 64.1 kg
  day(d: Day, o?: { long?: boolean; from?: Day }): string;       // Thursday 17 December · Mon 21 · today
  clock(c: Clock | Wall): string;                                // 19:30
  count(n: number, one: string, many: string): string;
}
