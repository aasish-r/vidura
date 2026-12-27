import type { FileState } from '../files.ts';
import type { Go, Line, Row, Text } from '../api.ts';

export interface NoteViews {
  notes: { in: { filter?: string }; out: { filters: { key: string; name: Text }[]; items: { id: string; day: Text; title: Text; text?: Text; mark: Text; own: boolean; go: Go }[] } };
  note: { in: { id: string }; out: { title: Text; text: Text; when: Text;
    words?: Text;                 // the whole of it, title first, to be changed: `write`
    goal?: { name: Text; go: Go; kind: Text };
    links?: { title: Text; rows: Row[] };   // what became known from it
    files: { id: string; name: Text; type: string; where?: FileState }[]; 
    /** Written on two devices that had not seen each other. The keys go to `answer`, with the note's id. */
    tags?: { id: string; name: Text; on: boolean }[];   // what it may hang on. `write` with `goal`, or null for nothing
    ask?: Text;                   // before it is forgotten
    other?: { text: Text; from: Text; buttons: { key: string; label: Text }[] } } };
  find: { in: { words: string; within?: 'known' }; out: { line: Line; groups: { title: Text; rows: Row[] }[] } };
}
