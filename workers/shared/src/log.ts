// The only place on the server that writes a log line, and the whole list of what a line may hold.
// No ids of any kind, not even random ones. No address, no body, no error message: a message can carry content.
export interface Line {
  event: string;            // 'ok', 'no-gap', 'error', 'sent', 'half'
  route: string;            // the pattern, '/v1/file/:id/:i', never the path that was asked for
  code: number | string;    // a status, or for an error its class and its place in the code
  ms: number;
  version: number;          // the protocol version the caller spoke, 0 when it named none
}

export function log(l: Line): void {
  // Picked field by field, so that an object with more in it cannot leak the rest.
  const line: Line = { event: l.event, route: l.route, code: l.code, ms: Math.round(l.ms), version: l.version };
  // biome-ignore lint/suspicious/noConsole: this is the one door to the log
  console.log(JSON.stringify(line));
}

/** An error as its class and the place it was thrown, `TypeError vault.ts:120`. Never its message. */
export function where(e: unknown): string {
  if (!(e instanceof Error)) return 'thrown value';
  const kind = /^[A-Za-z]{1,40}$/.test(e.name) ? e.name : 'Error';
  const place = /([\w.-]+\.(?:ts|js|mjs)):(\d+)/.exec((e.stack ?? '').split('\n').find((s) => /^\s+at /.test(s)) ?? '');
  return place ? `${kind} ${place[1]}:${place[2]}` : kind;
}
