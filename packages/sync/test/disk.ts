// What a phone's disk does for the tests: sync's own rows and the core's records move in one step, and all of it survives the app being closed.
import { type Change, type Gap, type Id, type Joining, type Rec, type Reg, type Stamp, Store as Core, mergeOf } from '@vidura/core';
import { MemoryStore, type Write } from '../src/store.ts';

/** Everything as text, so that nothing on the "disk" is by accident still the same object as in memory. */
export class Disk extends MemoryStore {
  recs = new Map<Id, string>(); log = new Map<string, string>(); rest = ''; live: { core: Core; merge: ReturnType<typeof mergeOf> } | null = null; full = false;
  /** Open what is here. `size` 1: every record in a part of its own. */
  open(tag: string, now: () => number, size?: number) {
    const core = new Core(tag, now), all = [...this.recs.values()].map((x) => JSON.parse(x) as { id: Id; rec?: Rec; regs?: Record<string, Reg> });
    const rest = this.rest ? JSON.parse(this.rest) as { forgotten: Id[]; seen: [string, Stamp][]; floor: [string, Stamp][]; gaps?: Gap[]; joining?: Joining } : { forgotten: [], seen: [], floor: [] };
    core.restore({ recs: all.flatMap((x) => x.rec ?? []), regs: all.flatMap((x) => (x.regs ? [[x.id, x.regs]] : [])), ...rest }, [...this.log.values()].map((x) => JSON.parse(x) as Change));
    this.live = { core, merge: mergeOf(core, { size, joining: rest.joining }) };
    return this.live;
  }
  override write(w: Write): void {
    if (this.full) throw new Error('the disk is full');
    super.write(w);
    if (!this.live) return;
    const { core, merge } = this.live, d = core.drain();
    for (const id of d.recs) { const rec = core.recs.get(id), regs = core.regs.get(id); if (rec || regs) this.recs.set(id, JSON.stringify({ id, rec, regs })); else this.recs.delete(id); }
    for (const k of d.log) { const c = core.log.get(k); if (c) this.log.set(k, JSON.stringify(c)); else this.log.delete(k); }
    this.rest = JSON.stringify({ forgotten: [...core.forgotten], seen: [...core.seen], floor: [...core.floor], gaps: core.gaps, joining: merge.joining() });
  }
  /** A backup of this device. */
  copy(): Disk {
    const c = new Disk(this); c.recs = new Map(this.recs); c.log = new Map(this.log); c.rest = this.rest;
    return c;
  }
}
