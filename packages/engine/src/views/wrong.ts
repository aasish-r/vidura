import type { Go, Line, Text } from '../api.ts';

/** What may have gone wrong. reminder: it did not come, or came late. device: something is missing on another device. mail: reading it stopped before the end. told: something that was said is not where it is expected. */
export type Wrong = 'reminder' | 'device' | 'mail' | 'told';
/** The one tap that mends it. ring: ask for leave to ring. settings: the phone's page for notifications. again: copy and read what waits, now. mail: read on. go: a place in the app. */
export interface Fix { label: Text; do: 'ring' | 'settings' | 'again' | 'mail' | 'go'; go?: Go }
/** "Tell us what went wrong": what happened, from the diary and the records of this device and from nothing else (docs/decisions/239). */
export interface WrongViews {
  /** Without `what`: the kinds. With one that is about a thing: which. With `of`: the explanation. `marks`: what the phone or the browser noted while the app was closed. */
  wrong: { in: { what?: Wrong; of?: string; marks?: unknown[] }; out: { ask?: Text; note?: Text; kinds?: { key: Wrong; label: Text }[]; which?: { key: string; label: Text; note?: Text }[]; line?: Line; more?: Text[]; fix?: Fix } };
}
