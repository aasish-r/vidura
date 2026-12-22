import { jobs } from './jobs.ts';

/** A request is a few sentences. What is longer is a page: it is kept whole, looked through whole for danger and for numbers that belong sealed, and not read as a request. */
export const LONGEST = jobs.understand.fields.said.max;
/** Whether the patterns for a request may look at it. Each of them asks this first, whoever calls it: the bar, a title from a calendar, a name from another app. */
export const isRequest = (text: string): boolean => text.length <= LONGEST;
