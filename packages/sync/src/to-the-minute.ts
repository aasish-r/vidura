// A file of its own, because the engine asks it in its first moment and the protocol is not fetched by then.
/** Reminders in a closed browser ring at their own minute (docs/decisions/187): our server keeps the minute of each hour that waits, and not five minutes as before. The page about privacy and the question say so. The server goes online before the app: it takes both.
 *  Off again, everything rings at the last five minutes, as before. A test can ask for that: `globalThis.TO_THE_MINUTE = false`. */
export const TO_THE_MINUTE: boolean = (globalThis as { TO_THE_MINUTE?: boolean }).TO_THE_MINUTE !== false;
