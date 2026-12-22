// The way to the model. A device sends a job's name, masked words and one ticket. The prompt, the model and the price are
// ours, so nobody can use this as a free general model. It does not know who is asking, and it keeps no word of either side.
import Anthropic, { APIConnectionError, APIConnectionTimeoutError, InternalServerError, RateLimitError } from '@anthropic-ai/sdk';
import { type Input, type JobName, jobs } from '@vidura/assistant/jobs';
import { body, by, check, KEPT, keep, keepWorst, reply, units } from '@vidura/assistant/relay';
import { log, marked, readTicket, today, where } from '@vidura/server';
import { COLD, type Till } from './till.ts';

export { Till } from './till.ts';

export interface Env {
  TILL: DurableObjectNamespace<Till>;
  DAY_DOLLARS: string;
  TICKET_KEY: string;           // secret, shared with the vault
  MODEL_KEY?: string;           // secret. Without it the relay rests
  VERSION?: string;             // which commit runs, set by the script that puts it online
}

/** What the device can be told. Only `garbled` is worth one more try, with a new ticket. */
export type No =
  | 'early' | 'version' | 'input' // not something this relay does. `early`: the app is newer than the relay, and waits for it. `version`: the app is the older one
  | 'ticket' | 'stale' | 'spent' // not ours or for another kind of job; from another day; used before
  | 'resting'                    // the day's money is gone, or there is no model to ask. Work without one until tomorrow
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

async function said(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const started = Date.now();
  if (req.method !== 'POST' || new URL(req.url).pathname !== '/v1/ask') return new Response(null, { status: 404 });
  if (NOT_FOR_US.some((h) => req.headers.has(h))) { log({ event: 'error', route: 'ask', code: 'header', ms: 0, version: 1 }); return new Response(null, { status: 400 }); }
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
      await till.settle(id, units(name, m.usage)); const warm = !!m.usage.cache_read_input_tokens;
      // `cold`: it was not there any more. Now and then is nothing. Three times running means that it warms what nobody reads.
      if (await till.kept(name, warm) >= 3) cold = true;
      log({ event: warm ? 'ok' : 'cold', route: `keep/${name}`, code: 200, ms: Date.now() - started, version: 1 });
    } catch (e) {
      // No answer in time: it may have been read, and it may be charged. So it counts as done, or every ten minutes would take the worst price from the people's day.
      if (e instanceof APIConnectionTimeoutError) await till.kept(name); else await till.settle(id, 0);
      log({ event: 'error', route: `keep/${name}`, code: where(e), ms: Date.now() - started, version: 1 });
    }
  }
  // Nobody reads the log each day. An invocation that ends in an error is counted by Cloudflare, and the Usage workflow fails on one of these.
  if (cold) throw new Error(COLD);
}

interface Asked { job: string; version: unknown; input: unknown; ticket: string }
/** Exactly these four parts, or null. */
async function read(req: Request): Promise<Asked | null> {
  if (Number(req.headers.get('content-length') ?? MAX + 1) > MAX) return null;
  let v: unknown;
  try { v = await req.json(); } catch { return null; }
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
  const till = env.TILL.getByName('till'), taken = await till.take(ticket.id, job.units, Number(env.DAY_DOLLARS) * UNIT);
  if (taken !== 'ok') return { no: taken };

  // One try only: the phone decides whether waiting longer is worth it. The library must not write logs of its own.
  const model = new Anthropic({ apiKey: env.MODEL_KEY, maxRetries: 0, timeout: job.timeoutMs, logLevel: 'off' });
  try {
    const message = await model.messages.create(body(name, input));
    ctx.waitUntil(till.settle(ticket.id, units(name, message.usage), KEPT.includes(name) ? name : undefined));
    return { ...reply(message), by: by(name) };
  } catch (e) {
    // Too long: it may still be charged, so the worst price stands.
    if (e instanceof APIConnectionTimeoutError) return { no: 'late' };
    ctx.waitUntil(till.settle(ticket.id, 0));
    // The account's monthly limit is a 429 too, and it lasts until the month ends.
    if (e instanceof Anthropic.EnforcedSpendLimitReachedError) return { no: 'resting' };
    if (e instanceof RateLimitError || e instanceof InternalServerError || e instanceof APIConnectionError) return { no: 'busy' };
    throw e;                     // a wrong key, an unpaid bill, a request the model's side does not accept: logged by class, and we rest
  }
}
