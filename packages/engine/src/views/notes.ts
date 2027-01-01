import type { FileState } from '../files.ts';
import type { Go, Line, Row, Text } from '../api.ts';

/** A tag in the person's own words. `goal`: it is called like a goal or a project of theirs, and so it links to it; `project` says that it is the second. */
export interface Tag { name: Text; on: boolean; goal?: true; project?: true }
export interface NoteViews {
  notes: { in: { filter?: string }; out: { /** Nothing is here yet: one sentence to tap. */ example?: Text; filters: { key: string; name: Text }[]; items: { id: string; day: Text; title: Text; text?: Text; mark: Text; own: boolean; del?: true; go: Go }[] } };
  note: { in: { id: string }; out: { title: Text; text: Text; when: Text;
    words?: Text;                 // the whole of it, title first, to be changed: `write`
    goal?: { name: Text; go: Go; kind: Text };
    links?: { title: Text; rows: Row[] };   // what became known from it
    files: { id: string; name: Text; type: string; where?: FileState }[]; 
    /** Written on two devices that had not seen each other. The keys go to `answer`, with the note's id. */
    tags?: Tag[];   // what it has, and what it could have. `tag` puts one on or takes it off
    del?: true;                   // it can be deleted, with `delete`
    other?: { text: Text; from: Text; buttons: { key: string; label: Text }[] } } };
  find: { in: { words: string; within?: 'known' }; out: { line: Line; groups: { title: Text; rows: Row[] }[] } };
}
