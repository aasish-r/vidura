// Someone opened the app at the address of an invite or a group. Each carries a secret after the `#`, which a browser never sends.
// It is read before anything else runs and taken out of the address at once, so it is in no history, no bookmark and no picture of the page.
/** `phone`: an answer of Google's that was meant for the app on this phone and came to a browser, at /ga. What stood in it is dropped here and goes nowhere. `google`: what Google answered about the calendar, behind the `#` of /calendar. `way`: what it answered to the way in (issue 171), behind the `#` of /g, under other rules. `mail`: about the mail of banks, behind the `#` of /m. No two of them share an address. */
export const arrived: { invite?: string; google?: string; way?: string; phone?: true; mail?: string; /** The link to a group (issue 169): all that stands behind the `#` of /with. */ group?: string } = {};

/** An address that was cut in the middle of a sign cannot be read. It is taken as it is, and goes out of the address all the same. */
const plain = (x: string): string => { try { return decodeURIComponent(x); } catch { return x; } };
const at = /\/(i|link|calendar|ga|g|m|with)\/?$/.exec(location.pathname), secret = location.hash.slice(1);
if (at) {
  if (at[1] === 'calendar') arrived.google = secret;
  else if (at[1] === 'ga') arrived.phone = true;
  else if (at[1] === 'g') arrived.way = secret;
  else if (at[1] === 'm') arrived.mail = secret;
  else if (at[1] === 'with') { if (secret) arrived.group = `#${secret}`; }
  else if (secret && at[1] === 'i') arrived.invite = plain(secret);      // the code of a second device, from before Google, opens nothing any more and is dropped
  history.replaceState(null, '', `${location.pathname.slice(0, at.index)}/${location.search}${at[1] === 'link' ? '#/older' : secret && at[1] === 'with' ? '#/join' : ''}`);
}
