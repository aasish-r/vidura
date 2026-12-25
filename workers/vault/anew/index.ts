// Says "later" to everybody, for the minute in which the vaults from before the opening are deleted. See wrangler.jsonc beside it.
import { DurableObject } from 'cloudflare:workers';

export class Door extends DurableObject {}
export default { fetch: () => new Response(null, { status: 503, headers: { 'retry-after': '60', 'cache-control': 'no-store' } }) } satisfies ExportedHandler;
