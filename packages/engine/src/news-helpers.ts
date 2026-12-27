// Android's small engine has neither a page nor its helpers (docs/decisions/218), so the four that our code needs stand here. Loaded before everything else.
type Any = Record<string, unknown>;
const g = globalThis as unknown as Any, ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
g.TextEncoder ??= class { encode(s: string): Uint8Array { return Uint8Array.from(unescape(encodeURIComponent(s)), (c) => c.charCodeAt(0)); } };
g.TextDecoder ??= class { decode(b: Uint8Array): string { let s = ''; for (const x of b) s += String.fromCharCode(x); return decodeURIComponent(escape(s)); } };
g.btoa ??= (s: string): string => { let out = ''; for (let i = 0; i < s.length; i += 3) { const n = (s.charCodeAt(i) << 16) | ((s.charCodeAt(i + 1) || 0) << 8) | (s.charCodeAt(i + 2) || 0); out += ABC[n >> 18] + ABC[(n >> 12) & 63] + (i + 1 < s.length ? ABC[(n >> 6) & 63] : '=') + (i + 2 < s.length ? ABC[n & 63] : '='); } return out; };
g.atob ??= (s: string): string => { let out = '', n = 0, bits = 0; for (const c of s.replace(/=+$/, '')) { const v = ABC.indexOf(c); if (v < 0) throw new Error('no base64'); n = ((n << 6) | v) & 0xffffff; bits += 6; if (bits >= 8) { bits -= 8; out += String.fromCharCode((n >> bits) & 255); } } return out; };
export {};
