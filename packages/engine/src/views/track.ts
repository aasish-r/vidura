import type { Go, Line, Row, Text } from '../api.ts';

export type Page = 'goals' | 'money' | 'body' | 'time';
/** Points for one line. x is time, from 0 (past edge) to 1 (future edge); y is the value, 0 to 1. A gap starts a new stroke. */
export interface Drawing { lived: { x: number; y: number; at: Text; value: Text }[][]; path?: { x: number; y: number }[]; now: number; target?: { x: number; y: number; text: Text }; months: { x: number; text: Text }[]; marks: { x: number; text: Text }[] }
export interface Card { id: string; name: Text; value: Text; note?: Text; drawing?: Drawing; bars?: { label: Text; share: number; text: Text }[]; go: Go; tooFew?: Text }

export interface TrackViews {
  track: { in: { page: Page }; out: { line?: Line; groups: { name?: Text; go?: Go; cards: Card[] }[]; rows: Row[]; coming: Row[]; examples: Text[] } };
  goal: { in: { id: string }; out: { title: Text; line?: Line; cards: Card[]; todo: Row[]; given: Row[]; notes: Row[] } };
  line: { in: { id: string }; out: { title: Text; parent?: { name: Text; go: Go }; text: Text; drawing?: Drawing; list: { when: Text; value: Text }[];
    step?: { text: Text; before: Text; since: Text; line: Line; id: string; buttons: { key: string; label: Text }[] }; broke?: { title: Text; rows: Row[] }; kinds?: Card['bars'] } };
  entries: { in: { line?: string; month?: string }; out: { title: Text; line?: Line; groups: { title: Text; rows: Row[] }[]; months: { key: string; label: Text }[]; foot?: Text } };
  haveOwe: { in: Record<string, never>; out: { have: Row[]; owe: Row[]; free?: { text: Text; note: Text }; foot?: Text } };
  health: { in: Record<string, never>; out: { about: Row[]; medicines: Row[]; papers: Row[]; coming: Row[]; line?: Line } };
}
