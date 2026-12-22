// How much of today's free limits, and of this month's for R2, the whole Cloudflare account has used. The limits are shared with the account's other
// projects, so this counts everything, and fails at half: a failed workflow is a mail to whoever watches the repository.
//   CLOUDFLARE_ACCOUNT_ID=... CLOUDFLARE_API_TOKEN=... node workers/usage.ts [--before]     (--before: only whether there is room to put a new version online.
//   The token needs Account Analytics: Read and Cloudflare Pages: Read)
import { pathToFileURL } from 'node:url';

interface Sums { requests?: number; errors?: number; rowsWritten?: number; storedBytes?: number; payloadSize?: number; metadataSize?: number }
interface Workers { workersInvocationsAdaptive: { sum: Sums; dimensions: { scriptName: string } }[] }
interface Account extends Workers { pagesFunctionsInvocationsAdaptiveGroups: { sum: Sums }[]; durableObjectsInvocationsAdaptiveGroups: { sum: Sums }[]; durableObjectsPeriodicGroups: { sum: Sums }[]; durableObjectsSqlStorageGroups: { max: Sums }[]; r2StorageAdaptiveGroups: { max: Sums; dimensions: { bucketName: string } }[]; r2OperationsAdaptiveGroups: { sum: Sums; dimensions: { actionType: string } }[] }

/** R2 counts reading apart and deleting not at all. What is on neither list counts as writing, which is the smaller allowance: a new name must not go unseen. */
const READING = new Set(['HeadBucket', 'HeadObject', 'GetObject', 'UsageSummary', 'GetBucketEncryption', 'GetBucketLocation', 'GetBucketCors', 'GetBucketLifecycleConfiguration']), FREE = new Set(['DeleteObject', 'DeleteObjects', 'DeleteBucket', 'AbortMultipartUpload']);
/** Free limits: https://developers.cloudflare.com/workers/platform/pricing/, /durable-objects/platform/pricing/ and /r2/pricing/. Those of R2 are for a month. */
export function usage(a: Account): { name: string; used: number; of: number }[] {
  const add = (rows: { sum: Sums }[], k: keyof Sums) => rows.reduce((n, r) => n + (r.sum[k] ?? 0), 0);
  // The most that each bucket held, added up: a month's bill goes by the average, so this is never too little.
  const held = new Map<string, number>(); for (const { max, dimensions: { bucketName: b } } of a.r2StorageAdaptiveGroups) held.set(b, Math.max(held.get(b) ?? 0, (max.payloadSize ?? 0) + (max.metadataSize ?? 0)));
  const r2 = (is: (name: string) => boolean) => add(a.r2OperationsAdaptiveGroups.filter((r) => is(r.dimensions.actionType)), 'requests');
  return [
    { name: 'requests', used: add(a.workersInvocationsAdaptive, 'requests') + add(a.pagesFunctionsInvocationsAdaptiveGroups, 'requests'), of: 100_000 },
    { name: 'object requests', used: add(a.durableObjectsInvocationsAdaptiveGroups, 'requests'), of: 100_000 },
    { name: 'rows written', used: add(a.durableObjectsPeriodicGroups, 'rowsWritten'), of: 100_000 },
    { name: 'bytes stored', used: Math.max(0, ...a.durableObjectsSqlStorageGroups.map((r) => r.max.storedBytes ?? 0)), of: 5_000_000_000 },
    { name: 'R2 bytes', used: [...held.values()].reduce((n, x) => n + x, 0), of: 10_000_000_000 },
    { name: 'R2 writes, month', used: r2((x) => !READING.has(x) && !FREE.has(x)), of: 1_000_000 },
    { name: 'R2 reads, month', used: r2((x) => READING.has(x)), of: 10_000_000 },
  ];
}
/** The relay catches every error of a request, so one that is counted here comes from its clock: the fixed instructions went cold three times running (decision 121). */
export const faults = (a: Workers): number => a.workersInvocationsAdaptive.reduce((n, r) => n + (r.dimensions.scriptName === 'vidura-relay' ? r.sum.errors ?? 0 : 0), 0);
/** Our own Workers and the page's function: requests that the runtime ended. They catch every error of their own, so what is counted here ran out of processor time, or was broken from the start. */
export interface Ended { sum: Sums; dimensions: { scriptName: string; status: string }; quantiles?: { cpuTimeP50: number; cpuTimeP99: number } }
export function ended(rows: Ended[]): string[] {
  return rows.filter((r) => /^vidura-(vault|app)$/.test(r.dimensions.scriptName) && !['success', 'clientDisconnected', 'responseStreamDisconnected'].includes(r.dimensions.status) && (r.sum.requests ?? 0) > 0).map((r) => `${r.dimensions.scriptName}: ${r.sum.requests} times "${r.dimensions.status}"`);
}
const ENDED = `query($account: string!, $from: Time!) { viewer { accounts(filter: { accountTag: $account }) {
  workersInvocationsAdaptive(limit: 1000, filter: { datetime_geq: $from }) { sum { requests } dimensions { scriptName status } quantiles { cpuTimeP50 cpuTimeP99 } }
} } }`;
/** How many preview deployments there are. A preview lives below the real address, so its code could ask for a real person's passkey. An answer that says nothing is not a none. */
export function previews(answer: { success?: boolean; result?: unknown }): number {
  if (!answer.success || !Array.isArray(answer.result)) throw new Error('Cloudflare did not say whether there is a preview');
  return answer.result.length;
}
const QUERY = `query($account: string!, $day: Date!, $from: Time!, $month: Time!) { viewer { accounts(filter: { accountTag: $account }) {
  workersInvocationsAdaptive(limit: 1000, filter: { datetime_geq: $from }) { sum { requests errors } dimensions { scriptName } }
  pagesFunctionsInvocationsAdaptiveGroups(limit: 1000, filter: { datetime_geq: $from }) { sum { requests } }
  durableObjectsInvocationsAdaptiveGroups(limit: 1000, filter: { date_geq: $day }) { sum { requests } }
  durableObjectsPeriodicGroups(limit: 1000, filter: { date_geq: $day }) { sum { rowsWritten } }
  durableObjectsSqlStorageGroups(limit: 1000, filter: { date_geq: $day }) { max { storedBytes } }
  r2StorageAdaptiveGroups(limit: 10000, filter: { datetime_geq: $from }) { max { payloadSize metadataSize } dimensions { bucketName } }
  r2OperationsAdaptiveGroups(limit: 10000, filter: { datetime_geq: $month }) { sum { requests } dimensions { actionType } }
} } }`;

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const day = new Date().toISOString().slice(0, 10), { CLOUDFLARE_ACCOUNT_ID: account, CLOUDFLARE_API_TOKEN: token } = process.env;
  const before = process.argv.includes('--before');
  if (before && (!account || !token)) { process.stdout.write('CLOUDFLARE_ACCOUNT_ID or CLOUDFLARE_READ_TOKEN is not here, so nobody knows whether there is room.\n'); process.exit(1); }
  if (!account || !token) { process.stdout.write('There is no token here, so nothing was looked at.\n'); process.exit(0); }
  const API = 'https://api.cloudflare.com/client/v4', authorization = `Bearer ${token}`;
  const r = await fetch(`${API}/graphql`, { method: 'POST', headers: { authorization, 'content-type': 'application/json' }, body: JSON.stringify({ query: QUERY, variables: { account, day, from: `${day}T00:00:00Z`, month: `${day.slice(0, 7)}-01T00:00:00Z` } }) });
  const { data, errors } = await r.json() as { data?: { viewer: { accounts: Account[] } }; errors?: { message: string }[] | null };
  if (!data || errors?.length) throw new Error(errors?.map((e) => e.message).join('; ') ?? `status ${r.status}`);
  const all = usage(data.viewer.accounts[0]);
  for (const u of all) process.stdout.write(`${u.name.padEnd(16)} ${String(u.used).padStart(12)} of ${u.of}  ${Math.round((100 * u.used) / u.of)}%\n`);
  if (all.some((u) => u.used >= u.of / 2)) { process.stdout.write('Half of a free limit is gone. docs/server.md says what to do.\n'); process.exitCode = 1; }
  if (before) process.exit();
  const cold = faults(data.viewer.accounts[0]); if (cold) { process.stdout.write(`The relay's clock ended in an error ${cold} times: the instructions do not stay warm. Decision 121 says what that means.\n`); process.exitCode = 1; }
  const p = await fetch(`${API}/accounts/${account}/pages/projects/vidura-app/deployments?env=preview`, { headers: { authorization } });
  const n = previews(await p.json() as { success?: boolean });
  if (n) { process.stdout.write('There is a preview deployment. docs/server.md says how to delete it, at once.\n'); process.exitCode = 1; }
  // Asked by itself, so that a name that Cloudflare changes takes only this away and not the limits above.
  const e = await fetch(`${API}/graphql`, { method: 'POST', headers: { authorization, 'content-type': 'application/json' }, body: JSON.stringify({ query: ENDED, variables: { account, from: `${day}T00:00:00Z` } }) }).then((x) => x.json() as Promise<{ data?: { viewer: { accounts: { workersInvocationsAdaptive: Ended[] }[] } } }>).catch(() => ({ data: undefined }));
  const rows = e.data?.viewer.accounts[0].workersInvocationsAdaptive;
  if (!rows) { process.stdout.write('Cloudflare did not say how our Workers ended. Look at the dashboard: docs/going-online.md, "One look a day".\n'); process.exitCode = 1; }
  for (const w of (rows ?? []).filter((x) => x.dimensions.scriptName === 'vidura-vault' && x.dimensions.status === 'success')) process.stdout.write(`vault, processor time ${((w.quantiles?.cpuTimeP50 ?? 0) / 1000).toFixed(1)} ms in the middle, ${((w.quantiles?.cpuTimeP99 ?? 0) / 1000).toFixed(1)} ms for one in a hundred. The free plan ends a request at 10\n`);
  for (const line of ended(rows ?? [])) { process.stdout.write(`Ended by the runtime. ${line}. docs/going-online.md says what that means.\n`); process.exitCode = 1; }
}
