// Days of the calendar, as they stand in an address. Pure: no clock and no zone.
export const plus = (day: string, n: number): string => { const d = new Date(`${day}T00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
/** The Monday of its week. A week is asked for by it, so choosing another day of the same week asks for nothing. */
export const mondayOf = (day: string): string => plus(day, -((new Date(`${day}T00:00Z`).getUTCDay() + 6) % 7));
