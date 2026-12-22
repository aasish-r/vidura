import type { Bytes } from './index.ts';

/** In pieces, because one call cannot take a hundred thousand arguments. */
function letters(b: Uint8Array): string { let s = ''; for (let at = 0; at < b.length; at += 8192) s += String.fromCharCode(...b.subarray(at, at + 8192)); return s; }
export const b64url = (b: Uint8Array): string => btoa(letters(b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
/** Reads both alphabets. Large values are read in one pass, without a call for each byte. */
export function unb64(s: string): Bytes {
  const raw = atob(s.replace(/-/g, '+').replace(/_/g, '/')), out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}
