// What came of a reading of mail, or of its end: said on the row of "What Vidura reads". In a file of its own, because the phone's side says it too and needs nothing else of mail.ts.
import { signal } from '@preact/signals';

export const came = signal<{ line: string; change?: string; revoke?: true } | undefined>(undefined);
