// A made-up phone for what is put off (docs/decisions/254). It does what Rings.kt does and no more, and RingsTest.kt plays the same cases in Kotlin. It has an inbox: what is pressed while the app is closed waits there.
import { type Agenda, type Entry, type Fact } from '../src/phone.ts';
import { againAt } from '../src/snooze.ts';
import { wallAt } from '@vidura/core';
import type { Host } from '../src/host.ts';

type Ring = Entry & { rang?: number[] };
export class SnoozingPhone {
  entries: Ring[] = []; shown = new Map<string, { at: number; key: string }>(); answers = new Map<string, string>(); later = new Map<string, Ring>(); inbox: Fact[] = []; zone: string;
  /** What made a sound: the minute and the words, on an open phone. */
  heard: string[] = []; private n = 0; private id: string;
  constructor(id = 'p', zone = 'Asia/Kolkata') { this.id = id; this.zone = zone; }
  private key(e: Ring) { return e.about ?? `#${e.id}`; }
  private waits(): Ring[] { const done = new Set(this.answers.values()); return [...this.entries.filter((e) => !this.shown.has(e.id) && !done.has(this.key(e)) && !e.after && !this.later.has(this.key(e))), ...[...this.later.values()].filter((e) => !this.shown.has(e.id))]; }
  /** Time goes on to this minute, and whatever is due rings at its own. */
  to(now: number): this { for (const e of this.waits().filter((x) => x.at <= now && now < x.until).sort((a, b) => a.at - b.at)) { this.shown.set(e.id, { at: e.at, key: this.key(e) }); this.heard.push(`${wallAt(Math.floor(e.at / 60_000), this.zone).slice(5).replace('T', ' ')} ${e.title}`); this.up = e; } return this; }
  /** The last notice. */
  up?: Ring;
  labels(): string[] { return this.up!.buttons.map((b) => b.label); }
  press(key: string, now: number): boolean {
    const e = this.up!, b = e.buttons.find((x) => x.key === key)!, about = this.key(e); if (!b) throw new Error(`no ${key} on it`); const id = `${this.id}${++this.n}`, fact = (more: object): void => { this.inbox.push({ id, at: now, source: 'reminder', kind: 'answered', body: { entry: e.id, about, button: key, ...more } }); this.answers.set(id, about); };
    if (!b.again) { if (b.closes) return true; this.later.delete(about); fact({}); return true; }
    const then = againAt(b.again, now, this.zone); if (then === undefined) return false;
    const next: Ring = { ...e, id: b.again.stays ? `${about}/again@${then}` : `${about}/${wallAt(then / 60_000, this.zone)}`, at: then, until: then + Math.max(e.until - e.at, 5_400_000), exact: true, locked: b.again.locked ?? e.locked, rang: [...e.rang ?? [], e.at] }; if (b.again.bare) delete next.body;
    if (!b.again.stays) fact({ then, rang: next.rang }); this.later.set(about, next); return true;
  }
  set(a: Agenda): void {
    const unfiled = new Set(this.answers.values()), open = new Set(a.rang.open), over = new Set(a.over);
    for (const [k, r] of [...this.later]) { const same = a.entries.find((e) => this.key(e) === k && e.at === r.at); if (same && this.shown.has(r.id)) this.shown.set(same.id, { at: r.at, key: k }); if (over.has(k) || !(unfiled.has(k) || (r.id.startsWith(`${k}/again@`) && open.has(k)))) this.later.delete(k); else if (a.rang.last?.[k] !== undefined && r.at > a.rang.last[k]) this.later.set(k, { ...r, at: a.rang.last[k] }); }
    this.entries = a.entries;
  }
  /** The app is opened: what waits is filed, and then the new list comes. */
  async open(e: Host): Promise<void> { const ids = await e.take(this.inbox, async () => null); this.inbox = this.inbox.filter((f) => !ids.includes(f.id)); for (const id of ids) this.answers.delete(id); let a: Agenda | undefined; const stop = e.agenda((x) => { a = x; }); await new Promise((r) => setTimeout(r, 2)); stop(); this.set(a!); }
}
