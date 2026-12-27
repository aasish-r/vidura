// The other thread. pdf.js's worker half starts listening by itself as soon as it is imported. What is done with the words afterwards is ours, and listens beside it.
import 'pdfjs-dist/legacy/build/pdf.worker.mjs';
import { listen, work } from './work.ts';

// Tests import this file into their own thread, where nobody asks for anything through a port.
if (typeof (globalThis as { importScripts?: unknown }).importScripts === 'function') listen(globalThis as never);
else Object.assign(globalThis, { vidura_work: work });
