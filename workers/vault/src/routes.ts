// Every address the vault answers at. A log line names the pattern, never the path.
export type Who = 'open' | 'signed';
const LIST = [
  ['GET', '/v1/about', 'open'],
  ['POST', '/v1/vaults', 'open'],
  ['POST', '/v1/challenge', 'open'],
  ['POST', '/v1/session', 'open'],
  ['POST', '/v1/find', 'open'],
  ['POST', '/v1/box', 'open'],
  ['POST', '/v1/invites', 'open'],
  ['DELETE', '/v1/session', 'signed'],
  ['GET', '/v1/devices', 'signed'],
  ['GET', '/v1/ring/:id', 'signed'],
  ['POST', '/v1/ring/:id', 'signed'],
  ['POST', '/v1/push', 'signed'],
  ['POST', '/v1/pull', 'signed'],
  ['GET', '/v1/socket', 'signed'],
  ['POST', '/v1/snap', 'signed'],
  ['POST', '/v1/snap/:id/live', 'signed'],
  ['PUT', '/v1/snap/:id/:i', 'signed'],
  ['GET', '/v1/snap/:id/:i', 'signed'],
  ['POST', '/v1/file', 'signed'],
  ['GET', '/v1/file/:id', 'signed'],
  ['DELETE', '/v1/file/:id', 'signed'],
  ['PUT', '/v1/file/:id/:i', 'signed'],
  ['GET', '/v1/file/:id/:i', 'signed'],
  ['POST', '/v1/remind', 'signed'],
  ['POST', '/v1/endpoint', 'signed'],
  ['POST', '/v1/tickets', 'signed'],
  ['POST', '/v1/forget', 'signed'],
] as const satisfies readonly (readonly [string, string, Who])[];

type Row = (typeof LIST)[number];
export type Name<W extends Who = Who> = { [R in Row as R[2] extends W ? `${R[0]} ${R[1]}` : never]: 1 } extends infer O ? keyof O : never;
export interface Found { name: Name; route: string; who: Who; id: number; i: number }

const TABLE = LIST.map(([method, route, who]) => ({ method, route, who, name: `${method} ${route}` as Name,
  re: new RegExp(`^${route.replace(':id', '(?<id>\\d{1,16})').replace(':i', '(?<i>\\d{1,3})')}$`) }));

export function find(method: string, path: string): Found | null {
  for (const r of TABLE) {
    const m = r.method === method ? r.re.exec(path) : null;
    if (m) return { name: r.name, route: r.route, who: r.who, id: Number(m.groups?.id ?? 0), i: Number(m.groups?.i ?? 0) };
  }
  return null;
}
