// The relay's own way in, and all there is behind it. First: how many people used Vidura in a month that is over, and how many came. It needs the totals to hold back answers
// that more people gave than there were. Second: whether whoever a ticket belongs to may still ask today. It hands over the locked way back that stands in the ticket, and a price, and
// hears yes or no and nothing else. It cannot open that way, and reaches no box, invite or mailbox from here.
import { WorkerEntrypoint } from 'cloudflare:workers';
import { type People as Month, today } from '@vidura/server';
import { type Env, doorOf } from './env.ts';
import { UNIT, amount, openWay } from './share.ts';
import type { Vault } from './vault.ts';

/** Here and not in the class: whatever stands in the class can be called by the relay, `private` or not. */
async function behind(env: Env, way: Uint8Array): Promise<DurableObjectStub<Vault> | null> { const id = await openWay(env, way); return id ? env.VAULT.get(env.VAULT.idFromString(id)) : null; }

export class People extends WorkerEntrypoint<Env> {
  async months(): Promise<Month[]> {
    return (await doorOf(this.env).sums()).months.map((m) => ({ month: m.month, people: m.people, came: Object.values(m.came).reduce((n, x) => n + x, 0) }));
  }
  /** `yes`: so much is held back for this call, at its vault, and for a new one also among all new ones. The relay does not hear which it was. */
  async mayAsk(way: Uint8Array, worst: number): Promise<'yes' | 'no'> {
    if (!Number.isSafeInteger(worst) || worst < 0) return 'no';
    const vault = await behind(this.env, way), said = vault ? await vault.mayAsk(worst) : 'no'; if (said !== 'new') return said;
    if (await doorOf(this.env).newTake(worst, amount(this.env.NEW_DOLLARS) * UNIT)) return 'yes';
    await vault!.back(today(Date.now()), worst); return 'no';
  }
  /** What the call did not cost after all. */
  async back(way: Uint8Array, day: number, units: number): Promise<void> {
    if (!Number.isSafeInteger(units) || units <= 0) return;
    const vault = await behind(this.env, way); if (vault && await vault.back(day, units)) await doorOf(this.env).newBack(day, units);
  }
}
