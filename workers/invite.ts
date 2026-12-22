// Makes invites. Each code makes one vault.
//   OWNER_KEY=... node workers/invite.ts https://vidura-app.pages.dev [how many] [good for how many days] [a word for this batch, such as friends]
import { decode, encode } from '@vidura/sync/cbor';

const [base, count = '1', days = '14', how = ''] = process.argv.slice(2);
const r = await fetch(`${base}/v1/invites`, { method: 'POST', headers: { 'x-owner': process.env.OWNER_KEY ?? '' }, body: encode({ count: Number(count), days: Number(days), how }) as Uint8Array<ArrayBuffer> });
const said = r.ok ? decode(new Uint8Array(await r.arrayBuffer())) as { codes?: string[] } : {};
if (!said.codes) throw new Error(r.status === 404 ? 'the owner key is wrong' : `not made (${r.status}): at most 50 at once, for at most 60 days, and a word of small letters only`);
// The code is after the #, so no server sees it when the link is opened.
for (const c of said.codes) process.stdout.write(`${base}/i#${c}\n`);
