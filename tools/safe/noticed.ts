// Has a test noticed a planted fault, or has it only fallen over? For the lists that play their tests with Playwright, Vitest or Node and read what was said.
// On a busy machine a test that is blind to its fault runs out of time, and for that it was written down as having noticed it. Three faults about a split second were "caught" in exactly the loaded runs, and missed in the others (1 January 2027).
// A wait that has a limit of its own and ends is an honest notice: what it waited for never came. That is why the two Playwright configs give every click one.

/** The end of the whole test's time, a crash, or a browser or a server of the test that no longer answers ("fetch failed" is Node's word, and no browser's). They say nothing about the app. */
const FELL = /Test timeout of \d+ms exceeded|Test timed out in \d+ms|Hook timed out in \d+ms|exceeded the test timeout|ran out of time|Protocol error|\b(?:Page|Target|Browser|Worker)\b.{0,20}\bcrashed|has been closed|worker process exited|test timed out after|heap out of memory|fetch failed|ECONNREFUSED|ECONNRESET/i;
/** The first words of an error, at the beginning of a line. A line of code in the answer begins with its number. */
const ERROR = /^[ \t]*(?:[✖×] )?((?:\w*(?:Error|Exception)(?: \[\w+\])?:|Test timeout of|Test timed out|Test finished within|Tearing down|Fixture "|Worker )[^\n]*)/gm;
// In Actions the answer may be coloured.
// biome-ignore lint/suspicious/noControlCharactersInRegex: that is what a colour begins with
const COLOURS = /\x1b\[[0-9;]*m/g;

export interface Said { is: 'noticed' | 'fell' | 'passed'; /** The first reason that counts, for whoever reads the list. */ why: string }
/** `failed`: how this kind of run says that a test has failed. A run that ended without that is no notice. */
export function noticed(ok: boolean, out: string, failed: RegExp): Said {
  const text = out.replace(COLOURS, ''); if (ok || !failed.test(text)) return { is: 'passed', why: '' };
  // What the app or a server says while the tests run may hold errors too. The reasons stand behind the first failed test.
  const from = text.search(/^ +1\) |Failed Tests|^✖ failing tests/m), all = [...text.slice(Math.max(0, from)).matchAll(ERROR)].map((m) => m[1].trim()), why = all.find((l) => l.startsWith('AssertionError') || !FELL.test(l));
  return why === undefined ? { is: 'fell', why: (all[0] ?? 'no reason is given').slice(0, 200) } : { is: 'noticed', why: why.slice(0, 200) };
}
