/** Where the page about privacy is. It is a file of its own and needs no script, so a plain link leads there: `<a href={PRIVACY}>`.
 *  A site finds it without its ending; the files packed in the phone app do not. */
export const PRIVACY = 'Capacitor' in globalThis ? './privacy.html' : './privacy';
/** What an early version cannot do yet, and the terms. Built like the page about privacy: a file of its own, without a script. */
export const EARLY = 'Capacitor' in globalThis ? './early.html' : './early';
/** The terms on that page, for a link that says "Terms". */
export const TERMS = `${EARLY}#terms`;
