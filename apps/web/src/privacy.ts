/** Where the page about privacy is. It is a file of its own and needs no script, so a plain link leads there: `<a href={PRIVACY}>`.
 *  A site finds it without its ending; the files packed in the phone app do not. */
export const PRIVACY = 'Capacitor' in globalThis ? './privacy.html' : './privacy';
