// Someone opened the app at the address of an invite or of a second device. Both carry a secret after the `#`, which a browser never sends.
// It is read before anything else runs and taken out of the address at once, so it is in no history, no bookmark and no picture of the page.
/** `google`, `mail`: what Google answered about the calendar or the mail of banks, behind the `#` of /g or /m. */
export const arrived: { invite?: string; link?: string; google?: string; mail?: string } = {};

const at = /\/(i|link|g|m)\/?$/.exec(location.pathname), secret = location.hash.slice(1);
if (at) {
  if (at[1] === 'g') arrived.google = secret;
  else if (at[1] === 'm') arrived.mail = secret;
  else if (secret) arrived[at[1] === 'i' ? 'invite' : 'link'] = decodeURIComponent(secret);
  history.replaceState(null, '', `${location.pathname.slice(0, at.index)}/${location.search}${at[1] === 'link' && secret ? '#/link' : ''}`);
}
