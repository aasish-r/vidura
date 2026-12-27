// The relay's own way in, and all there is behind it: how many people used Vidura in a month that is over, and how many came. It cannot reach a vault, an
// invite or a mailbox from here. It needs the totals to hold back answers that more people gave than there were.
import { WorkerEntrypoint } from 'cloudflare:workers';
import type { People as Month } from '@vidura/server';
import { type Env, doorOf } from './env.ts';

export class People extends WorkerEntrypoint<Env> {
  async months(): Promise<Month[]> {
    return (await doorOf(this.env).sums()).months.map((m) => ({ month: m.month, people: m.people, came: Object.values(m.came).reduce((n, x) => n + x, 0) }));
  }
}
