import type { FileState } from '../files.ts';
import type { Id } from '@vidura/core';
import type { Go, Line, Row, Text } from '../api.ts';

/** A tag. `of`: whom or what it names, a goal, a project, a person or a note; `note` tells two of one name apart. `go`: where it leads, for one that is on. `fixed`: it says what the memory is about, and is not tapped off. */
export interface Tag { name: Text; on: boolean; goal?: true; project?: true; person?: true; of?: Id; note?: Text; fixed?: true; go?: Go }
/** What Vidura knows, in a list. `few`: so many are shown first, and `all` is the button for the rest. */
export interface Memories { rows: Row[]; few: number; all?: Text }
/** One way to delete it. With `ask` that is asked first. */
export interface DelWay { id: Id; label: Text; ask?: Text }
export interface NoteViews {
  notes: { in: { filter?: string }; out: { /** Nothing is here yet: one sentence to tap. */ example?: Text; filters: { key: string; name: Text }[]; items: { id: string; day: Text; title: Text; text?: Text; mark: Text; del?: DelWay[]; go: Go }[];
    /** Under "All": how many memories there are, one quiet line. */ kept?: Row;
    /** Under Memory, and under any other tag that one of them carries. */ memories?: Memories;
    /** Under Memory: what is not brought up, what is no longer used, the places, and the card that goes with every answer. */ more?: Row[]; places?: { id: Id; name: Text; ask: Text }[];
    /** In place of a list that is empty, or above one that needs a word. */ line?: Line } };
  note: { in: { id: string }; out: { title: Text; text: Text; when: Text;
    words?: Text;                 // the whole of it, title first, to be changed: `write`, and for a memory `edit` with `name`
    goal?: { name: Text; go: Go; kind: Text };
    links?: { title: Text; rows: Row[] };   // what became known from it
    files: { id: string; name: Text; type: string; where?: FileState }[]; 
    /** Written on two devices that had not seen each other. The keys go to `answer`, with the note's id. */
    tags?: Tag[];   // what it has, and what it could have. `tag` puts one on or takes it off
    del?: DelWay[];               // it can be deleted, with `delete`
    /** It is something Vidura knows. `from`: what it stands on. `judge`: Vidura concluded it, so "Right" and "Wrong" are offered. `quiet`: it is not brought up; left out where that cannot be chosen. `card`: it goes with every answer; left out where it cannot be chosen. */
    memory?: { source: Text; from: Row[]; judge?: true; quiet?: boolean; card?: boolean; foot: Text; ended?: Text; before: Row[]; usedIn: Row[] };
    other?: { text: Text; from: Text; buttons: { key: string; label: Text }[] } } };
  /** Everything that carries the tag of one person. */
  person: { in: { id: string }; out: { title: Text; note: Text; /** Who this is in each group, and what I call them. */ called?: { group: string; who: string; title: Text; name: Text; as: Text }[]; memories?: Memories; notes: Row[]; coming: Row[]; more: Row[] } };
  find: { in: { words: string; within?: 'known' }; out: { line: Line; groups: { title: Text; rows: Row[] }[] } };
}
