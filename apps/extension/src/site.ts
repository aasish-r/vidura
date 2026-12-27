// The name of a site, and nothing more of an address. What this gives back is all that is ever written down: no path, no question, no name of a person's own page.

/** Second parts that belong to the country's ending: bbc.co.uk is a site, and co.uk is none. A short list of our own and not the long public one: where it does not know an ending the name gets shorter, never longer. */
const PARTS = new Set('ac co com edu gob gov go gen ind mil ne net nic nom or org res firm'.split(' '));
/** At Google one address is a letter box and the next a table, so these few keep their first part. */
const APART = new Set('calendar classroom docs drive mail meet news photos maps gemini scholar'.split(' '));

/** Undefined: a page of the browser itself, a file, a machine in the house, a number for a name. None of them is a site. */
export function siteOf(address: string | undefined): string | undefined {
  let url: URL; try { url = new URL(address ?? ''); } catch { return undefined; }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return undefined;
  const parts = url.hostname.toLowerCase().replace(/^www\.|\.$/g, '').split('.'), end = parts.at(-1)!;
  if (parts.length < 2 || url.hostname.startsWith('[') || /^\d+$/.test(end) || ['local', 'localhost', 'internal', 'lan', 'home', 'test', 'arpa', 'onion'].includes(end)) return undefined;
  const n = end.length === 2 && parts.length > 2 && PARTS.has(parts.at(-2)!) ? 3 : 2, site = parts.slice(-n).join('.');
  if (parts.length < n || site.length > 80) return undefined;
  return site === 'google.com' && APART.has(parts.at(-3) ?? '') ? `${parts.at(-3)}.${site}` : site;
}
