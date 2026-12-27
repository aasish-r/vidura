import type { Go, Line, Text } from '../api.ts';

/** What only the device can tell about itself, so that nothing is offered that it cannot do. */
export interface Device {
  ring?: 'ask' | 'cannot';   // ask: the phone was never asked for leave. cannot: a page in a browser, which cannot ring when it is closed
  tile?: true;               // three sentences were spoken here, and "Say it" is not among the phone's quick settings yet
  finger?: true;             // a passkey can be made here, and it can open the records
  home?: true;               // Safari on an iPhone, not opened from an icon: it can be put on the Home Screen
}
/** One thing worth doing, said once under an answer or on the day. A screen draws one at most. */
export interface Offer {
  key: 'ring' | 'home' | 'lock' | 'keep' | 'calendar' | 'health' | 'statement' | 'mail' | 'place' | 'tile' | 'counts' | 'wish';
  line: Line; button: Text;
  no?: Text;                 // a second button beside the first, and as near: for a question where a no is an answer
  words?: Text;              // for `wish`: what would go to the people who make Vidura. It can be changed, and goes only with `tell`
  max?: number;              // how long it may be
  about?: Text[];            // what a person must know before they say yes
  more?: Text;               // what the button uncovers, when the person has to do it themselves
  go?: Go;                   // where the button leads
}
export interface FirstViews {
  /** The first page of all. A way without `as` waits for the name to be said. */
  hello: { in: Record<string, never>; out: { line: Line; about: Text; leaves: Text; ask: Text; ways: { label: Text; as?: string }[] } };
  /** After the question is answered: what people say. A tap puts it in the bar and files nothing. */
  begin: { in: Record<string, never>; out: { line: Line; title: Text; could: Text[]; foot: Text } };
  /** The one thing worth offering now. `turn`: under this answer. Left out: on the day. */
  offer: { in: { turn?: string; device: Device }; out: { offer?: Offer } };
}
