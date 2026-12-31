import { env, exports } from 'cloudflare:workers';
import { type Kind, makeTicket, today } from '@vidura/server';
import type { Env } from '../src/index.ts';

export const E = env as unknown as Env;
export const main = (exports as unknown as { default: { fetch(r: Request): Promise<Response> } }).default;
export const ticket = (kind: Kind = 'read', day = today(Date.now()), key = E.TICKET_KEY) => makeTicket(key, day, kind, crypto.getRandomValues(new Uint8Array(60)));
export const post = (body: unknown, headers: Record<string, string> = {}) => {
  const text = typeof body === 'string' ? body : JSON.stringify(body);
  return main.fetch(new Request('https://vidura-app.pages.dev/v1/ask', { method: 'POST', body: text, headers: { 'content-type': 'application/json', 'content-length': String(new TextEncoder().encode(text).length), ...headers } }));
};
/** One question that is right in every part, with anything changed that a test wants wrong. */
export async function ask(o: { job?: string; version?: unknown; input?: unknown; ticket?: string } = {}): Promise<{ out?: unknown; no?: string }> {
  return (await post({ job: 'widen_search', version: 1, input: { question: 'did I ever fix that tap' }, ticket: o.ticket ?? await ticket(), ...o })).json();
}
export const till = () => E.TILL.getByName('till');
/** Any other address of the relay. */
export const send = async (path: string, body: unknown, headers: Record<string, string> = {}): Promise<Response> => {
  const text = typeof body === 'string' ? body : JSON.stringify(body);
  return main.fetch(new Request(`https://vidura-app.pages.dev/v1/${path}`, { method: 'POST', body: text, headers: { 'content-type': 'application/json', 'content-length': String(new TextEncoder().encode(text).length), ...headers } }));
};
export const tally = () => E.TALLY.getByName('tally');
export const KEY = { 'x-count': 'a counting key that only the tests use' };
