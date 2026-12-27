// Vidura works in English for now (#183). A file of tests that brings this in at its top holds what is said in other languages as well, and plays with the switch off.
// What holds with the switch on stands in packages/engine/test/english-only.test.ts and packages/assistant/test/other-tongue.test.ts. When the other languages leave `main`, these lines and their tests leave with them.
import { english } from '../src/tongues.ts';

english.only = false;
