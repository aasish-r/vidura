import type { Go, Line, Row, Text } from '../api.ts';

export interface NoteViews {
  notes: { in: { filter?: string }; out: { filters: { key: string; name: Text }[]; items: { id: string; day: Text; title: Text; text?: Text; mark: Text; own: boolean; go: Go }[] } };
  note: { in: { id: string }; out: { title: Text; text: Text; when: Text; goal?: { name: Text; go: Go }; files: { id: string; name: Text; type: string }[]; 
    /** Written on two devices that had not seen each other. The keys go to `answer`, with the note's id. */
    other?: { text: Text; from: Text; buttons: { key: string; label: Text }[] } } };
  find: { in: { words: string; within?: 'known' }; out: { line: Line; groups: { title: Text; rows: Row[] }[] } };
}
