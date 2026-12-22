/** The header that says which commit answered: the first seven letters, as at the foot of "What leaves". It says nothing of who asked. */
export const VERSION_HEADER = 'x-vidura-version';
/** An open socket is handed on untouched, and a Worker that nobody named says nothing. */
export function marked(r: Response, version?: string): Response {
  if (!version || r.status === 101) return r;
  const out = new Response(r.body, r); out.headers.set(VERSION_HEADER, version); return out;
}
