// pdf.js asks for the pages of a tree ahead of their turn. Where the tree breaks off before one of them is waited for, that one fails with nobody listening (Catalog.getPageDict, 6.5.438).
// In the app that happens in the other thread, where it is a line in a log and the file is answered as always. In a test both halves share one thread, and the runner takes it for a failed test (E8).
const PDFJS = new Set(['XRefEntryException', 'XRefParseException', 'FormatError', 'ParserEOFException', 'MissingDataException']);
/** From here on such a failure ends no test. Every other one does, as before. Gives back how many there were. */
export function quietPdf(): () => number {
  const before = process.listeners('unhandledRejection'); let n = 0; process.removeAllListeners('unhandledRejection');
  process.on('unhandledRejection', (e, p) => { if (PDFJS.has((e as Error | null)?.name ?? '')) n++; else for (const f of before) f(e, p); }); return () => n;
}
