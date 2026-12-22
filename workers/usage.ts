// How much of today's free limits the whole Cloudflare account has used. The limits are shared with the account's other
// projects, so this counts everything, and fails at half: a failed workflow is a mail to whoever watches the repository.
//   CLOUDFLARE_ACCOUNT_ID=... CLOUDFLARE_API_TOKEN=... node workers/usage.ts     (the token needs Account Analytics: Read)
import { pathToFileURL } from 'node:url';

interface Sums { requests?: number; errors?: number; rowsWritten?: number; storedBytes?: number }
interface Workers { workersInvocationsAdaptive: { sum: Sums; dimensions: { scriptName: string } }[] }
interface Account extends Workers { pagesFunctionsInvocationsAdaptiveGroups: { sum: Sums }[]; durableObjectsInvocationsAdaptiveGroups: { sum: Sums }[]; durableObjectsPeriodicGroups: { sum: Sums }[]; durableObjectsSqlStorageGroups: { max: Sums }[] }

/** Free limits: https://developers.cloudflare.com/workers/platform/pricing/ and /durable-objects/platform/pricing/ */
export function usage(a: Account): { name: string; used: number; of: number }[] {
  const add = (rows: { sum: Sums }[], k: keyof Sums) => rows.reduce((n, r) => n + (r.sum[k] ?? 0), 0);
  return [
    { name: 'requests', used: add(a.workersInvocationsAdaptive, 'requests') + add(a.pagesFunctionsInvocationsAdaptiveGroups, 'requests'), of: 100_000 },
    { name: 'object requests', used: add(a.durableObjectsInvocationsAdaptiveGroups, 'requests'), of: 100_000 },
    { name: 'rows written', used: add(a.durableObjectsPeriodicGroups, 'rowsWritten'), of: 100_000 },
    { name: 'bytes stored', used: Math.max(0, ...a.durableObjectsSqlStorageGroups.map((r) => r.max.storedBytes ?? 0)), of: 5_000_000_000 },
  ];
}
/** The relay catches every error of a request, so one that is counted here comes from its clock: the fixed instructions went cold three times running (decision 121). */
export const faults = (a: Workers): number => a.workersInvocationsAdaptive.reduce((n, r) => n + (r.dimensions.scriptName === 'vidura-relay' ? r.sum.errors ?? 0 : 0), 0);
const QUERY = `query($account: string!, $day: Date!, $from: Time!) { viewer { accounts(filter: { accountTag: $account }) {
  workersInvocationsAdaptive(limit: 1000, filter: { datetime_geq: $from }) { sum { requests errors } dimensions { scriptName } }
  pagesFunctionsInvocationsAdaptiveGroups(limit: 1000, filter: { datetime_geq: $from }) { sum { requests } }
  durableObjectsInvocationsAdaptiveGroups(limit: 1000, filter: { date_geq: $day }) { sum { requests } }
  durableObjectsPeriodicGroups(limit: 1000, filter: { date_geq: $day }) { sum { rowsWritten } }
  durableObjectsSqlStorageGroups(limit: 1000, filter: { date_geq: $day }) { max { storedBytes } }
} } }`;

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const day = new Date().toISOString().slice(0, 10), { CLOUDFLARE_ACCOUNT_ID: account, CLOUDFLARE_API_TOKEN: token } = process.env;
  const r = await fetch('https://api.cloudflare.com/client/v4/graphql', { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify({ query: QUERY, variables: { account, day, from: `${day}T00:00:00Z` } }) });
  const { data, errors } = await r.json() as { data?: { viewer: { accounts: Account[] } }; errors?: { message: string }[] | null };
  if (!data || errors?.length) throw new Error(errors?.map((e) => e.message).join('; ') ?? `status ${r.status}`);
  const all = usage(data.viewer.accounts[0]);
  for (const u of all) process.stdout.write(`${u.name.padEnd(16)} ${String(u.used).padStart(12)} of ${u.of}  ${Math.round((100 * u.used) / u.of)}%\n`);
  if (all.some((u) => u.used >= u.of / 2)) { process.stdout.write('Half of a free limit is gone. docs/server.md says what to do.\n'); process.exitCode = 1; }
  const cold = faults(data.viewer.accounts[0]); if (cold) { process.stdout.write(`The relay's clock ended in an error ${cold} times: the instructions do not stay warm. Decision 121 says what that means.\n`); process.exitCode = 1; }
}
