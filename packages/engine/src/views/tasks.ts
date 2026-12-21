import type { FutureCard, Go, Line, Row, Text } from '../api.ts';

export interface TaskViews {
  tasks: { in: { side: 'work' | 'personal' }; out: { counts: { work: number; personal: number }; line?: Line; groups: { id: string; name: Text; kind?: Text; go?: Go; rows: Row[] }[] } };
  task: { in: { id: string }; out: {
    title: Text; done: boolean; notes: { text: Text; tone?: 'attention' }[]; line?: Line;
    facts: { label: Text; value: Text; field?: string; raw?: unknown }[];         // field: may be edited with `edit`
    source?: { text: Text; go?: Go }; thread: { who: Text; when: Text; text: Text }[];
    buttons: { key: 'done' | 'not-today' | 'place' | 'reopen'; label: Text }[];
  } };
  /** Waiting on you: what needs an answer, and nothing else. */
  bell: { in: Record<string, never>; out: { line: Line; questions: { id: string; title: Text; futures: FutureCard[]; guess?: Text }[]; tasks: Row[] } };
}
