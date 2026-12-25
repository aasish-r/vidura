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
  const place = /([\w.-]{1,80}\.(?:ts|js|mjs)):(\d{1,7}):\d{1,7}\)?$/.exec(firstPlace(e));
  return place ? `${kind} ${place[1]}:${place[2]}` : kind;
}
/** The first line of the stack that is a place. A stack begins with the message, which may look like such a line itself, so the message is taken off the front first.
 *  When it does not stand there word for word, nobody can say where it ends, and there is no place to tell. */
function firstPlace(e: Error): string {
  const { stack, message } = e; if (typeof stack !== 'string' || typeof message !== 'string') return '';
  // In front of the message stands the error's name, or its class with a code of Node's behind it.
  const name = typeof e.name === 'string' && stack.startsWith(e.name) ? e.name : /^[\w$]{1,80}(?: \[\w{1,80}\])?/.exec(stack)?.[0] ?? '', head = message ? `${name}: ` : name;
  if (!stack.startsWith(head + message)) return '';
  const from = head.length + message.length, line = stack.slice(from, from + 300).split('\n')[1] ?? '';      // a stack has short lines. A longer one is cut, and then ends in no place
  return stack[from] === '\n' && /^\s+at /.test(line) ? line : '';
}
