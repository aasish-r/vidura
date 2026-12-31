// pdf.js looks up which letters a font's codes stand for in a table that the file brings along. It limits how many codes there are, and not how long the words are that one code stands for,
// so a file of a kilobyte could ask for more memory than a phone has. What the table may hold is limited here, while the app is built. The package in node_modules stays as its makers published it.
/** `codes`: a table of a font has two bytes for each. `target`: bytes for one code. `all`: bytes for all of them together. `one`: letters in one hexadecimal string, anywhere in the file. */
export const MOST = { codes: 65_536, target: 512, all: 2_000_000, one: 4_000_000 };
const PLACES: [string, string][] = [
  ['const MAX_MAP_RANGE = 2 ** 24 - 1;', `const MAX_MAP_RANGE = ${MOST.codes};`],
  ['  #consumeBudget(count, name) {', `  #bytes = 0;\n  #target(count, target) {\n    if (typeof target !== "string" || count <= 0) return;\n    this.#bytes += count * target.length;\n    if (target.length > ${MOST.target} || this.#bytes > ${MOST.all}) throw new Error("A target is too long.");\n  }\n  #consumeBudget(count, name) {`],
  ['    this.#consumeBudget(high - low + 1, "mapBfRange");', '    this.#consumeBudget(high - low + 1, "mapBfRange");\n    this.#target(high - low + 1, dstLow);'],
  ['      this.#map.set(low++, array[i++]);', '      this.#target(1, array[i]);\n      this.#map.set(low++, array[i++]);'],
  ['  mapOne(src, dst) {\n    this.#map.set(src, dst);', '  mapOne(src, dst) {\n    this.#consumeBudget(1, "mapOne");\n    this.#target(1, dst);\n    this.#map.set(src, dst);'],
  ['          strBuf.push(String.fromCharCode(firstDigit << 4 | digit));\n          firstDigit = -1;', `          strBuf.push(String.fromCharCode(firstDigit << 4 | digit));\n          if (strBuf.length > ${MOST.one}) throw new FormatError("Hex string too long.");\n          firstDigit = -1;`],
];
/** Its worker with these limits. It throws where a place is not there exactly once: then the library is a new one, and somebody has to look. */
export function limited(code: string): string {
  return PLACES.reduce((s, [from, to]) => { if (s.split(from).length !== 2) throw new Error(`pdf.js: this is there ${s.split(from).length - 1} times: ${from.trim().split('\n')[0]}`); return s.replace(from, () => to); }, code);
}
export const isWorker = (id: string): boolean => id.split('?')[0].replaceAll('\\', '/').endsWith('/pdfjs-dist/legacy/build/pdf.worker.mjs');
