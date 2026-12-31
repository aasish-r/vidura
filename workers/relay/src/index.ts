// The way to the model. A device sends a job's name, masked words and one ticket. The prompt, the model and the price are
// ours, so nobody can use this as a free general model. It does not know who is asking, and it keeps no word of either side.
import Anthropic, { APIConnectionError, APIConnectionTimeoutError, InternalServerError, RateLimitError } from '@anthropic-ai/sdk';
import { type Input, type JobName, jobs } from '@vidura/assistant/jobs';
import { type Usage, body, by, check, KEPT, keep, keepWorst, nanos, reply, units } from '@vidura/assistant/relay';
import { message as listed, picked, words as toldBy } from '@vidura/assistant/counting';
import { type People, log, mac, marked, monthOf, readTicket, same, today, where } from '@vidura/server';
import type { Tally } from './tally.ts';
import { COLD, type Call, type How, type Till } from './till.ts';

export { Tally } from './tally.ts';
export { Till } from './till.ts';

export interface Env {
  TILL: DurableObjectNamespace<Till>;
  TALLY: DurableObjectNamespace<Tally>;
  /** The vault's Worker, by a way in of its own: the totals of a month, and whether whoever a ticket belongs to may still ask today. `way` is locked, and only the vault's Worker opens it: this one hears yes or no, and not who. */
  PEOPLE: { months(): Promise<People[]>; mayAsk(way: Uint8Array, worst: number): Promise<'yes' | 'no'>; back(way: Uint8Array, day: number, units: number): Promise<void> };
  DAY_DOLLARS: string;
  TICKET_KEY: string;           // secret, shared with the vault
  MODEL_KEY?: string;           // secret. Without it the relay rests
  COUNT_KEY?: string;           // secret. Reads the sums and what people told us, and opens nothing else. Without it nobody can
  VERSION?: string;             // which commit runs, set by the script that puts it online
}

/** What the device can be told. Only `garbled` is worth one more try, with a new ticket. */
export type No =
  | 'early' | 'version' | 'input' // not something this relay does. `early`: the app is newer than the relay, and waits for it. `version`: the app is the older one
  | 'ticket' | 'stale' | 'spent' // not ours or for another kind of job; from another day; used before
  | 'resting'                    // the day's money is gone, this person's share of it or all of it, or there is no model to ask. Work without one until tomorrow
  | 'busy' | 'late'              // the model's side is too busy, or took too long
  | 'refused' | 'garbled';       // the model declined; its answer was cut short or not in the agreed shape
type Said = ({ out: unknown } | { no: No }) & { by?: string };

const MAX = 64_000;              // bytes. The largest job is 8,000 characters, and a character is at most 4
const UNIT = 10_000;             // units in a dollar
/** The front takes these off. If one arrives, the front is broken, and the relay could know who is asking. */
const NOT_FOR_US = ['authorization', 'cookie', 'cf-connecting-ip', 'x-forwarded-for', 'x-real-ip'];

export default {
  async fetch(req, env, ctx): Promise<Response> { return marked(await said(req, env, ctx), env.VERSION); },
  /** Every ten minutes. Mostly it finds nothing to do. It carries nothing of anybody: there is nobody's request behind it. */
  async scheduled(_event, env): Promise<void> { await keepWarm(env); },
} satisfies ExportedHandler<Env>;

/** One call as it goes into the sum of its hour. Without `use` nobody said what it cost, and `cost` stands. */
const callOf = (job: JobName, how: How, ms: number, use?: Usage, cost = 0): Call => ({ job, version: jobs[job].version, model: jobs[job].model, how, ms, nanos: use ? nanos(job, use) : cost * 100_000,
  input: use?.input_tokens ?? 0, written: use?.cache_creation_input_tokens ?? 0, cached: use?.cache_read_input_tokens ?? 0, output: use?.output_tokens ?? 0 });
async function said(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const started = Date.now(), path = new URL(req.url).pathname, other = req.method === 'POST' && Object.hasOwn(others, path) ? others[path] : undefined;
  if (req.method !== 'POST' || (path !== '/v1/ask' && !other)) return new Response(null, { status: 404 });
  if (NOT_FOR_US.some((h) => req.headers.has(h))) { log({ event: 'error', route: 'ask', code: 'header', ms: 0, version: 1 }); return new Response(null, { status: 400 }); }
  // An answer or a wish leaves no line in the log, only a fault of ours does: a line has its time, and the vault's lines stand beside it.
  if (other) try { return await other(req, env); } catch (e) { log({ event: 'error', route: path.slice(4), code: where(e), ms: 0, version: 1 }); return new Response(null, { status: 500 }); }
  let answer: Said, route = 'ask';
  try {
    const m = await read(req);
    // Only a name from our own list reaches the log.
    if (m && Object.hasOwn(jobs, m.job)) route = `ask/${m.job}`;
    answer = m ? await ask(m, env, ctx) : { no: 'input' };
  } catch (e) {
    log({ event: 'error', route, code: where(e), ms: Date.now() - started, version: 1 });
    answer = { no: 'resting' };  // something on our side is wrong, and trying again at once will not mend it
  }
  log({ event: 'no' in answer ? `no-${answer.no}` : 'ok', route, code: 200, ms: Date.now() - started, version: 1 });
  return Response.json(answer, { headers: { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
}

/** The fixed instructions are kept in the maker's cache for the whole service, so that a person who asks once an hour does not pay for writing them. It counts towards the day like any other call, and stops with it. */
async function keepWarm(env: Env): Promise<void> {
  if (!env.MODEL_KEY) return;                              // no key: the clock finds nothing to do, and asks nothing
  const till = env.TILL.getByName('till'); let cold = false;
  for (const name of await till.cooling([...KEPT]) as JobName[]) {
    const started = Date.now(), id = -started - KEPT.indexOf(name);       // no ticket: a number that no ticket can have
    if (await till.take(id, keepWorst(name), Number(env.DAY_DOLLARS) * UNIT) !== 'ok') break;
    try {
      const m = await new Anthropic({ apiKey: env.MODEL_KEY, maxRetries: 0, timeout: jobs[name].timeoutMs, logLevel: 'off' }).messages.create(keep(name));
      await till.settle(id, units(name, m.usage), callOf(name, 'kept', Date.now() - started, m.usage)); const warm = !!m.usage.cache_read_input_tokens;
      // `cold`: it was not there any more. Now and then is nothing. Three times running means that it warms what nobody reads.
      if (await till.kept(name, warm) >= 3) cold = true;
      log({ event: warm ? 'ok' : 'cold', route: `keep/${name}`, code: 200, ms: Date.now() - started, version: 1 });
    } catch (e) {
      // No answer in time: it may have been read, and it may be charged. So it counts as done, or every ten minutes would take the worst price from the people's day.
      if (e instanceof APIConnectionTimeoutError) { await till.settle(id, keepWorst(name), callOf(name, 'kept', Date.now() - started, undefined, keepWorst(name))); await till.kept(name); } else await till.settle(id, 0);
      log({ event: 'error', route: `keep/${name}`, code: where(e), ms: Date.now() - started, version: 1 });
    }
  }
  // Nobody reads the log each day. An invocation that ends in an error is counted by Cloudflare, and the Usage workflow fails on one of these.
  if (cold) throw new Error(COLD);
}
const json = (v: unknown): Response => Response.json(v, { headers: { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
const others: Record<string, (req: Request, env: Env) => Promise<Response>> = {
  /** One answer of a device that said yes. Only what is on the public list is added; nothing about the request is. */
  async '/v1/count'(req, env) {
    const m = listed(await parsed(req, 200), monthOf(Date.now()));
    return json(m ? { ok: await env.TALLY.getByName('tally').add(m) } : { no: 'input' });
  },
  /** What somebody chose to tell us, in their words or by a tap on one of a few answers. It costs one of the day's reading tickets, so a stranger cannot fill the box or answer many times. */
  async '/v1/words'(req, env) {
    const v = await parsed(req, 4000) as { ticket?: unknown } | null; if (typeof v !== 'object' || v === null || typeof v.ticket !== 'string') return json({ no: 'input' });
    const { ticket: shown, ...rest } = v, tapped = picked(rest), m = tapped ? null : toldBy(rest); if (!m && !tapped) return json({ no: 'input' });
    const ticket = await readTicket(env.TICKET_KEY, shown); if (ticket?.kind !== 'read') return json({ no: 'ticket' }); if (ticket.day !== today(Date.now())) return json({ no: 'stale' });
    if (await env.TILL.getByName('till').take(ticket.id, 0, Infinity) !== 'ok') return json({ no: 'spent' });
    const tally = env.TALLY.getByName('tally'); return json((tapped ? await tally.pick(tapped) : await tally.tell(m!)) ? { ok: true } : { no: 'full' });
  },
  /** For the owner's page: the sums, or with `words` what people told us. Without the key, or with a wrong one, there is no such address. */
  async '/v1/sums'(req, env) {
    if (!await owner(req, env)) return new Response(null, { status: 404 });
    const tally = env.TALLY.getByName('tally');
    return json((await parsed(req, 100) as { words?: unknown } | null)?.words === true ? { words: await tally.words() } : { cost: await env.TILL.getByName('till').sums(), ...await tally.sums(await peopleOf(env)) });
  },
};
/** Without the door's totals nobody can say how many can have answered, so then there were none, and no answer is shown. The rest of the sums is. */
async function peopleOf(env: Env): Promise<People[]> {
  try { return await env.PEOPLE.months(); } catch (e) { log({ event: 'error', route: 'sums', code: where(e), ms: 0, version: 1 }); return []; }
}
async function owner(req: Request, env: Env): Promise<boolean> {
  if (!((env.COUNT_KEY?.length ?? 0) >= 32)) return false;
  // Compared as signatures, which takes the same time whatever was sent.
  const sign = (s: string) => mac(env.TICKET_KEY, 'vidura/1/count', new TextEncoder().encode(s));
  return same(await sign(req.headers.get('x-count') ?? ''), await sign(env.COUNT_KEY!));
}
async function parsed(req: Request, max: number): Promise<unknown> {
  if (Number(req.headers.get('content-length') ?? max + 1) > max) return null;
  try { return await req.json(); } catch { return null; }
}

interface Asked { job: string; version: unknown; input: unknown; ticket: string }
/** Exactly these four parts, or null. */
async function read(req: Request): Promise<Asked | null> {
  const v = await parsed(req, MAX);
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return null;
  const m = v as Record<string, unknown>;
  return Object.keys(m).sort().join() === 'input,job,ticket,version' && typeof m.job === 'string' && typeof m.ticket === 'string' ? m as unknown as Asked : null;
}

async function ask(m: Asked, env: Env, ctx: ExecutionContext): Promise<Said> {
  const no = check(m.job, m.version, m.input);
  if (no) return { no };
  const name = m.job as JobName, input = m.input as Input, job = jobs[name];
  const ticket = await readTicket(env.TICKET_KEY, m.ticket);
  if (!ticket || ticket.kind !== job.kind) return { no: 'ticket' };
  if (ticket.day !== today(Date.now())) return { no: 'stale' };
  if (!env.MODEL_KEY) return { no: 'resting' };
  // First this person's own share of the day (docs/decisions/237), then everybody's. When the vault does not answer nobody can say whether there is any left, so nothing is asked.
  let mine: 'yes' | 'no'; try { mine = await env.PEOPLE.mayAsk(ticket.way, job.units); } catch (e) { log({ event: 'error', route: 'share', code: where(e), ms: 0, version: 1 }); return { no: 'busy' }; }
  if (mine !== 'yes') return { no: 'resting' };
  /** What was held back there and not needed. If it does not arrive, that person has a little less today, and nobody more. */
  const back = (left: number): Promise<void> => env.PEOPLE.back(ticket.way, ticket.day, left).catch((e: unknown) => { log({ event: 'error', route: 'share', code: where(e), ms: 0, version: 1 }); });
  const till = env.TILL.getByName('till'), taken = await till.take(ticket.id, job.units, Number(env.DAY_DOLLARS) * UNIT);
  if (taken !== 'ok') { ctx.waitUntil(back(job.units)); return { no: taken }; }

  // One try only: the phone decides whether waiting longer is worth it. The library must not write logs of its own.
  const model = new Anthropic({ apiKey: env.MODEL_KEY, maxRetries: 0, timeout: job.timeoutMs, logLevel: 'off' }), from = Date.now();
  /** The real price, and one more in the sum of this hour. What was said is not here, and neither is the ticket. */
  const settle = (how: How, cost: number, use?: Usage) => { ctx.waitUntil(back(job.units - cost)); ctx.waitUntil(till.settle(ticket.id, cost, callOf(name, how, Date.now() - from, use, cost), use && KEPT.includes(name) ? name : undefined)); };
  try {
    const message = await model.messages.create(body(name, input));
    const said = reply(message);
    settle('no' in said ? said.no : 'ok', units(name, message.usage), message.usage);
    return { ...said, by: by(name) };
  } catch (e) {
    // Too long: it may still be charged, so the worst price stands.
    if (e instanceof APIConnectionTimeoutError) { settle('late', job.units); return { no: 'late' }; }
    settle(e instanceof RateLimitError || e instanceof InternalServerError || e instanceof APIConnectionError ? 'busy' : 'broken', 0);
    // The account's monthly limit is a 429 too, and it lasts until the month ends.
    if (e instanceof Anthropic.EnforcedSpendLimitReachedError) return { no: 'resting' };
    if (e instanceof RateLimitError || e instanceof InternalServerError || e instanceof APIConnectionError) return { no: 'busy' };
    throw e;                     // a wrong key, an unpaid bill, a request the model's side does not accept: logged by class, and we rest
  }
}
