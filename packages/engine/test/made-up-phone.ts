// A phone that is made up: what `Rings.kt` does with the hours, and what the same file is to do with the places. It knows nothing about meaning. It is handed the agenda, and
// then only a clock and the signs of a place. The Kotlin of part E has to pass the same cases, so whatever is decided here is written so that it can be read across.
import type { Agenda, Early, Entry } from '../src/phone.ts';

export const MIN = 60_000;
/** Inside for so long before it counts, so that passing by is not coming home. Outside for so long, so that a position that jumps is not leaving. The Wi-Fi gone for so long, so that a router that restarts is not an evening out. */
export const STAY = 2 * MIN, AWAY = 5 * MIN, GONE = 30 * MIN;
/** in, out: the circle. joined, lost: the Wi-Fi of that place. `near`: one look at the position when it is joined says that this is not a namesake in another town. */
export type Sign = { circle: string; is: 'in' | 'out' | 'lost' } | { circle: string; is: 'joined'; near: boolean };
/** All that is kept about a place: is somebody there, as far as the phone knows, and what is not settled yet. No list and no history. It goes with the circle. */
interface Seen { in?: boolean; turning?: { to: boolean; at: number }; lost?: number }

export class MadeUpPhone {
  entries: Entry[] = []; places: Agenda['places']; shown = new Map<string, { at: number; body?: string; key: string }>(); private answers = new Map<string, { button: string; at: number }>(); private seen = new Map<string, Seen>();
  /** Everything that made a sound, in its order. */
  rang: { id: string; at: number; title: string; body?: string; by: 'place' | 'hour' }[] = [];
  /** What goes to the core, and from there to every other device. A button does. A ring does not, and least of all one by a place: each change carries its minute, and that would be the trail. */
  facts: { button: string; at: number }[] = [];
  /** The leave for the place. The phone's own, and it can go at any time. */
  may = true;
  private key(e: Entry) { return e.about ?? `#${e.id}`; }
  private waits(now: number) { return this.entries.filter((e) => !this.shown.has(e.id) && now < e.until && !this.answers.has(this.key(e)) && this.awake(e)); }
  private awake(e: Entry) { return !e.after || [...this.answers].some(([k, a]) => e.after === `${k}/${a.button}` && e.at > a.at); }
  /** The moment it last looked at the clock. */
  private now = 0;
  /** The circles that Android holds for us right now. One stays while a notice with "Still when I am back" is on the screen and unanswered, as long as that ring could be shown at all: whoever presses it is out, and that must not be forgotten. */
  get circles(): string[] {
    if (!this.may || !this.places) return []; const open = new Set(this.waits(this.now).map((e) => e.id)), asks = new Set(this.entries.filter((e) => this.shown.has(e.id) && !this.answers.has(this.key(e)) && this.now < e.until).flatMap((e) => e.buttons.map((b) => `${this.key(e)}/${b.key}`)));
    for (const e of this.entries) if (e.after && asks.has(e.after) && !this.shown.has(e.id) && this.rang.some((r) => r.by === 'hour' && e.after === `${this.key(this.entries.find((x) => x.id === r.id) ?? e)}/still`)) open.add(e.id);
    return this.places.circles.map((c) => c.id).filter((id) => this.places!.early.some((e) => e.circle === id && open.has(e.entry))); }
  /** What is known of somebody's whereabouts, whole. */
  get kept(): string { return JSON.stringify([...this.seen]); }

  set(a: Agenda, now: number): void { this.now = now; this.entries = a.entries; this.places = a.places; for (const id of a.over) this.answers.delete(id); this.tidy(); this.ring(now); }
  /** What no circle stands for any more is not known any more. */
  private tidy(): void { const on = new Set(this.circles); for (const id of [...this.seen.keys()]) if (!on.has(id)) this.seen.delete(id); }
  /** An alarm, or anything else that wakes us. The hours come first, and nothing about a place can stop them. */
  ring(now: number): void { this.now = now; for (const e of this.waits(now).filter((x) => x.at <= now).sort((a, b) => a.at - b.at)) this.show(e, now, 'hour'); this.settle(now); this.tidy(); }
  private show(e: Entry, now: number, by: 'place' | 'hour', as?: Early): void { this.shown.set(e.id, { at: now, body: as?.body ?? e.body, key: this.key(e) }); this.rang.push({ id: e.id, at: now, title: as?.title ?? e.title, body: as?.body ?? e.body, by }); }
  sign(s: Sign, now: number): void {
    this.now = now; this.tidy();
    if (!this.may || !this.circles.includes(s.circle)) return; const x = this.seen.get(s.circle) ?? {}; this.seen.set(s.circle, x); this.settle(now);
    if (s.is === 'lost') { if (x.in !== false) x.lost ??= now; return; }
    if (s.is === 'joined') { const away = x.lost !== undefined && now - x.lost >= GONE, since = x.lost; delete x.lost; if (!s.near) return;
      // Gone for an evening without leaving the circle: only for a reminder that says since when it counts, and only after that.
      if (away && x.in === true) { this.turned(s.circle, true, now, since); return; } delete x.turning; if (x.in !== true) { const was = x.in; x.in = true; this.turned(s.circle, was === false, now); } return; }
    const to = s.is === 'in'; if (x.in === undefined) { x.in = to; delete x.turning; if (to) this.turned(s.circle, false, now); return; }
    if (x.in === to) delete x.turning; else x.turning ??= { to, at: now };
  }
  private settle(now: number): void {
    for (const [id, x] of this.seen) { const t = x.turning; if (t && now - t.at >= (t.to ? STAY : AWAY)) { delete x.turning; x.in = t.to; this.turned(id, true, now); } if (x.in) this.there(id, now); }
  }
  /** `crossed`: it was elsewhere before. The first look after a circle was set only says where one is, and rings nothing that waits for a coming or a going. */
  private turned(circle: string, crossed: boolean, now: number, lost?: number): void {
    const is = this.seen.get(circle)!.in; if (is) this.there(circle, now); if (!crossed) return;
    for (const e of this.early(circle)) if (e.on === (is ? 'come' : 'go') && now >= e.from && (lost === undefined || (e.evening && lost + GONE >= e.from))) this.forward(e, now);
  }
  private there(circle: string, now: number): void { for (const e of this.early(circle)) if (e.on === 'there' && now >= e.from) this.forward(e, now); }
  private early(circle: string): Early[] { return (this.places?.early ?? []).filter((e) => e.circle === circle); }
  private forward(early: Early, now: number): void { const e = this.waits(now).find((x) => x.id === early.entry); if (e) this.show(e, now, 'place', early); }
  /** When Android has to wake us next: for an hour, for something that is not settled, or because somebody is there already and its time comes. */
  next(now: number): number | undefined {
    const all = [...this.waits(now).map((e) => e.at), ...[...this.seen.values()].flatMap((x) => (x.turning ? [x.turning.at + (x.turning.to ? STAY : AWAY)] : [])), ...[...this.seen].flatMap(([id, x]) => (x.in ? this.early(id).filter((e) => e.on === 'there').map((e) => e.from) : []))].filter((t) => t > now); return all.length ? Math.min(...all) : undefined;
  }
  /** The phone was off. Android has forgotten the alarms and the circles, and our file has not. */
  restart(now: number): void { for (const x of this.seen.values()) { delete x.turning; delete x.lost; } this.ring(now); }
  /** The leave is gone, or location is off. Nothing is known any more, and the hours stand. */
  blind(): void { this.may = false; this.seen.clear(); }
  /** The core has the answers on disk, and its next agenda knows of them. */
  filed(): void { this.answers.clear(); }
  press(id: string, button: string, now: number): void { this.now = now; const s = this.shown.get(id); if (s) { this.answers.set(s.key, { button, at: now }); this.facts.push({ button, at: now }); this.tidy(); } }
}
