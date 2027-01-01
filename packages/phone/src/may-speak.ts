// When an open page may ring by itself (187).

/** How it stands with the records, in the words of the engine's `Status`. */
export type Stands = { sync: string; trouble?: string | undefined; only?: true | undefined } | undefined;
/** A page that another tab has taken over from says nothing any more. And a tablet may be marked elsewhere while this page is out of touch, unless there is no other device. */
export const maySpeak = (s: Stands, medicine: boolean): boolean => !!s && !s.trouble && (!medicine || !!s.only || s.sync === 'synced');
