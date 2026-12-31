// A file of its own, because the engine asks it in its first moment and the protocol is not fetched by then.
/** THE SWITCH for reminders in a closed browser at their own minute (docs/decisions/187). Off until the owner has said yes, because our server then keeps the minute of each hour that waits, and not five minutes as today.
 *  Whoever turns it on also changes what is said about it: privacy.test.ts is red until the page and the question say the same as this. Before the app, the server gets it: it takes both. Tests and the walk in a real Chrome turn it on for themselves. */
export const TO_THE_MINUTE: boolean = (globalThis as { TO_THE_MINUTE?: true }).TO_THE_MINUTE === true;
