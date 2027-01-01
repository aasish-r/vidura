/** A phone hears of other devices while its app is closed (docs/decisions/248, 262): it looks by itself, at each ring and about every quarter of an hour. On since 1 January 2027, by the owner's word. The server goes online first, then the page, then the Android app.
 *  Turned to false, no phone says that it looks and the server refuses the two calls; its table stays, because a step that ran is never changed.
 *  That Google wakes the phone is a switch of its own, and off: the app that people install has neither the library nor the right for it, and our server has no key. */
export const CLOSED_PHONE: boolean = true;
