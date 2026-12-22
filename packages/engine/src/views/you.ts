import type { Go, Line, Row, Text } from '../api.ts';

export interface YouViews {
  you: { in: Record<string, never>; out: { name: Text; address: Text; rows: Row[]; devices: { id: string; name: Text; note: Text; thisOne: boolean }[] } };
  known: { in: { about?: string }; out: { title: Text; note: Text; always: Row; groups: Row[]; rows: Row[]; before: Row[] } };
  card: { in: Record<string, never>; out: { rows: Row[]; free: number; line: Line } };
  fact: { in: { id: string }; out: { text: Text; about: Text; from: { text: Text; go?: Go }; since: Text; replaces: Row[]; usedIn: Row[]; always: boolean } };
  used: { in: { answer: string }; out: { title: Text; left: Text; card: Row[]; rows: Row[]; request?: Text } };   // request: word for word what left the phone
  sealed: { in: Record<string, never>; out: { note: Text; rows: { kind: string; name: Text; use: Text; set: boolean }[] } };
  reads: { in: Record<string, never>; out: { rows: { source: 'calendar' | 'health' | 'mail' | 'screen' | 'files'; name: Text; note: Text; on: boolean; can: boolean }[] } };
  leaves: { in: Record<string, never>; out: { promises: { title: Text; text: Text }[]; log: Row[] } };
  recovery: { in: Record<string, never>; out: { state: 'none' | 'kept'; about: Text; note: Text; can: boolean } };   // can: false before there is a vault to open
  /** Who can open these records. `link`: a second device can be let in now. */
  devices: { in: Record<string, never>; out: { line?: Line; copy: Text; devices: Row[]; ways: Row[]; link: boolean; passkey: boolean } };
  device: { in: { id: string }; out: { name: Text; note: Text; thisOne: boolean; is: 'device' | 'passkey' | 'paper' | 'gone'; lost: Text[] } };
}
