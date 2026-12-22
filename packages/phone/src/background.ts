// What Android runs with no screen. It is bundled into one plain script, and Kotlin calls `read` with the text it gathered.
// There is no page here, no network and no database: only the readers.
import { facts, type Raw } from './readers.ts';

(globalThis as { read?: (raw: string) => string }).read = (raw) => JSON.stringify(facts(JSON.parse(raw) as Raw));
