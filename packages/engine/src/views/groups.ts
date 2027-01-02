// What a page gets about groups (docs/decisions/212). All words are ready to draw. Whatever another person wrote is drawn as text, never as a link, and never read as an order.
// Fetched when it is first asked for. While the switch in shelves-on.ts is off, every view here says `off` and nothing leads to a page.
import type { Line, Text } from '../api.ts';

/** Somebody in a group. `name` is what I call them, or else what they call themselves; `own` is the second where both are there. `letter`: for the round sign. */
export interface GroupPerson { id: string; name: Text; own?: Text; /** What this person calls them, one or several. */ calls?: Text; letter: Text; me?: true }
/** One thing in one group. `id` is only good together with `group`. */
export interface GroupRow {
  id: string; group: string; name: Text; text?: Text;
  note: Text;                                  // who wrote it and when: "you, just now". "Kiran, Friday"
  right?: Text;                                // who has it and its day: "you · Fri". "no one yet"
  tick?: 'open' | 'done';                      // something to do. Absent: something to know
  take?: { how: 'take' | 'give'; label: Text };  // the button: "I'll take it", or "Give it back"
  also?: Text[];                               // the same thing, written differently by two people while they were apart. Both stand, and `edit` settles it
}
export interface GroupFace { id: string; name: Text; called?: Text; people: GroupPerson[]; who: Text; over?: Line }   // called: this person's own name for it, which nobody else hears. who: "Neha, Sam, Vikram". over: nothing new comes here any more, and why
/** A sign, a line and what stands small below it. */
export interface GroupPoint { yes: boolean; text: Text; note: Text }

type Off = { off: true };
export interface GroupViews {
  /** You, Your groups. `make`: there is room for one more. */
  groups: { in: Record<string, never>; out: Off | { off?: undefined; line: Text; rows: GroupFace[]; /** They said yes to these links and are not in yet, or were not let in. `id`: for the page `join`. */ coming?: { id: string; name: Text; note: Text }[]; make?: Text; foot: Text } };
  /** One group. `mark`: the change that was just made, so that its row can stand out. `gone`: there is no such group here. */
  group: { in: { id: string }; out: Off | { off?: undefined; gone: Line } | { off?: undefined; gone?: undefined; face: GroupFace; rows: GroupRow[]; done: GroupRow[]; foot: Text; stuck?: { line: Line; goOn?: Text; again: Text }; waits?: Text; /** A link that waits for a day, above the button that leads to it. */ invited?: Line; /** Who came in by a link within the last day, and beside it the way to take them out (`groupOut`). */ came?: { line: Line; who: string; out: Text }; invite?: Text; leave?: Text; letGo?: Text } };   // waits: "2 things go out when there is a connection". invite, leave, letGo: the label of a button that may stand there
  /** Before somebody is invited: what they will see. */
  /** `turn`: it is opened from an answer about somebody who is not in the group yet. Then `isFor` says what whoever comes in is asked for. */
  groupInvite: { in: { id: string; turn?: string }; out: Off | { off?: undefined; gone: Line } | { off?: undefined; gone?: undefined; title: Text; lead: Text; isFor?: Text; send: Text; foot: Text; /** A link that waits for a day: until when, or that somebody has answered it (`answered`), and then it is used up. `anew` and `back`: the buttons. Absent: there is none, or a link is good only while this page is open. */ waits?: { line: Line; answered?: true; /** Whoever answered, for one tap. Absent once it was given. */ asks?: GroupAsks; /** The way to the six digits, for whoever wants them. */ check?: Text; anew: Text; back: Text }; /** Links wait for a day: whoever leaves the page leaves them as they are. */ day?: true; points: { title: Text; rows: GroupPoint[] } } };
  /** Before somebody is taken out, or before one leaves (`who` is oneself). */
  groupOut: { in: { id: string; who: string }; out: Off | { off?: undefined; gone: Line } | { off?: undefined; gone?: undefined; title: Text; lead: Text; points: { title: Text; rows: GroupPoint[] }; foot: Text; yes: Text; no: Text; me?: true } };
  /** Tasks, Shared: what is still open, group by group, in the order of the list of groups. */
  shared: { in: Record<string, never>; out: Off | { off?: undefined; line?: Line; groups: { face: GroupFace; rows: GroupRow[] }[]; foot: Text } };
}

/** Somebody opened the link and wants to come in. `of` names this very answer with its keys: it goes back with the tap, so a yes is good for the one that stood on the page and for nobody else. */
export interface GroupAsks { of: string; title: Text; note: Text; /** Somebody in the group is called so already. */ alike?: Text; yes: Text; no: Text; noNote: Text }

/** Under an answer that comes from a group: whose words they are. Looked up each time it is drawn, so what was forgotten in the group stands here no more. */
export interface GroupFrom { group: string; title: Text; letter: Text; words: Text; note: Text; foot: Text }   // "From Parents". P. The words. "Papa wrote this on Saturday 5 December". "Only Parents see this."

/** Everything that changes who is in. Like `keys`: never a view and never a command, because a link and six digits are for the eyes once. */
export type GroupStep =
  | { step: 'make'; name: string; from: string }                  // from: the name this person gives themselves. Empty: the others see "Somebody", and may call them what they like. Answers with `id`
  | { step: 'invite'; id: string; base: string; turn?: string; anew?: true }     // base: the address of the app. Answers with `link`, for one person: good for a day where the page says `day`, and then the one that waits is given again, unless `anew`. Otherwise for ten minutes
  | { step: 'goOn' | 'again'; id: string }                         // copying has stopped in this group (`stuck`): go on without the piece that does not open, or look once more
  | { step: 'came' }                                              // after `invite`: waits until somebody has opened the link. Answers with `digits`. Of a link that waits for a day: until somebody is in (`line`, `out`), or until this person is (`id`)
  | { step: 'letIn'; id: string; of: string }                     // the one tap. Answers with `line` and `out` once they are in, and with neither while both phones have to be open once more
  | { step: 'check'; id?: string }                                             // the six digits of a link that waits for a day, as soon as they are there. Answers with `check`
  | { step: 'read'; link: string }                                // on the other phone: what the link says, before anything happens. Answers with `offer`
  | { step: 'join'; link: string; from: string }                  // "Join". Answers with `digits`, or for a link that waits for a day with `waits`, and then `came` waits until they are in
  | { step: 'back'; id: string }                                  // such a link that they said yes to before: a row of `coming`. Answers with `waits`
  | { step: 'takeBack'; id: string }                              // the link of this group that waits for a day ends
  | { step: 'same' }                                              // the digits of a link of ten minutes are the same. Whoever invited: they are in. Whoever joins: waits for the other one's yes, and answers with `id`
  | { step: 'no'; id?: string }                                   // "No, stop": it ends, also a link that waits for a day. `id`: the group whose link that is, on the side of whoever invited
  | { step: 'stop' }                                              // whenever such a page is left. A link that waits for a day goes on waiting
  | { step: 'takeOut'; id: string; who: string }
  | { step: 'leave'; id: string };
export interface GroupBack {
  ok: boolean; line?: Line;                                       // not ok: what to say. Nothing was changed then
  need?: 'finger';                                                // open the lock with `keys` (step `finger`), and send the same step again
  id?: string; link?: string; waits?: { title: Text; line: Line; no: Text; check: Text };
  out?: { who: string; label: Text };                             // somebody has just come in: the way to take them out (`groupOut`)
  check?: { digits: string; how: Text; same: Text; differ: Text };
  digits?: { digits: string; title: Text; lead: Text; yes: Text; no: Text; foot: Text };
  offer?: { title: Text; lead: Text; points: { title: Text; rows: GroupPoint[] }; model: Text; yes: Text; no: Text; foot: Text; name: Text; /** What is said where the name is missing. Absent: it may be left out. */ mustName?: Text; sees?: Text };   // name: over the field for a name, where none is known
}
