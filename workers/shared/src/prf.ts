// The value a passkey gives for unlocking opens the whole vault, and `toJSON()` on a passkey reply includes it.
// The device strips it. This is the second lock on that door: a body that still carries one is refused, unread and unlogged.
const NAMES = new Set(['prf', 'clientExtensionResults', 'hmacCreateSecret', 'hmacGetSecret']);

export function carriesPrf(v: unknown): boolean {
  if (typeof v === 'string') return /["'](?:prf|clientExtensionResults)["']\s*:/.test(v);   // a reply sent on as JSON text
  if (!v || typeof v !== 'object' || ArrayBuffer.isView(v)) return false;
  if (Array.isArray(v)) return v.some(carriesPrf);
  return Object.entries(v).some(([k, x]) => NAMES.has(k) || carriesPrf(x));
}
