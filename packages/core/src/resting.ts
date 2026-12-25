// What rests. The owner put these parts to rest on 25 December 2026 (#142): Vidura keeps to one thing, your plan and how it changes, and whatever is not needed for that rests.
// The code and its tests stay. Only the connections are cut, and each cut has a line that points here. Nothing that somebody has saved is deleted or changed.
// Every entry is a constant, so that the bundler leaves out what only a resting part needs. The tests of the resting parts run with `tools/resting/awake.mjs`, which wakes them while Node loads this file.
// What does NOT rest, also where its rules stand beside a part that does: medicines as reminders with every question that keeps somebody from a wrong dose; the hiding of card numbers, PINs and other secrets;
// no advice on doses or illnesses, and never a word that something is harmless; and the help page for somebody who speaks of ending their life or hurting themselves, which stays as it is until the owner has answered a question about it.

/** Money: the page, Have and owe, every entry, categories, totals, funds, bills with sums, the packs of the banks. A sum that is said is a note, and a promise with a sum is a task with the sum in its words.
 *  Stays connected: a sum that somebody SAYS for something they plan ("spent 200 dollars on the website for my project"). It is an entry that hangs on that thing, and the page of the thing shows what was told so far. No category, no total of a month, and two currencies are never added up.
 *  To bring it back: this constant; the picture of Money and its sentences in the hello; then the tests in `tools/resting/tests.json` go back to `npm test`. */
export const MONEY_RESTS = true;
/** Mail: connecting a mailbox, the mail of the banks, and the way back from Google at `/m`. It was never switched on.
 *  The work stands on the branch `build/mail`, last whole state a03a0ed8, and not in `main`; #142 says how to join it.
 *  To bring it back: this constant, and money, which it writes to. */
export const MAIL_RESTS = true;
/** Health: the page of the body, the health record, reports of labs, the curve of a weight, what Health Connect tells, and "I want to track my health". A number that is said of a body may be a line of one's own, without a page and without a word about it.
 *  To bring it back: this constant, and the six rights to health data in the manifest of `apps/android`. */
export const HEALTH_RESTS = true;
/** The reading of files, of every kind: a PDF, a statement, a photo of a paper or of a calendar, by the phone or by a model. Vidura keeps files and reads none (the owner, said twice that day).
 *  A file is kept under the words that were said with it, found by them, opened and downloaded. pdf.js is neither loaded nor delivered. Asked what is in one, Vidura says that it keeps files and does not read them, and opens it.
 *  To bring it back: this constant, pdf.js in the build of `apps/web`, and money, which statements write to. */
export const PAPERS_REST = true;
/** Help in danger: the page, the question and the quiet line with an emergency number, for danger to a body or from other people. Such a sentence is kept as a note, like any other.
 *  Words about ending one's life or hurting oneself do NOT rest: they never ask this constant, and a test holds that.
 *  To bring it back: this constant, and what `build/resting-danger` (C2) lists in #142. */
export const DANGER_RESTS = true;
/** Time: the page of the 168 hours of a week (Track, Time), with screen time and what was worked in all.
 *  Stays connected: hours that belong to a project. They stand on the page of that project, and #144 builds on them.
 *  To bring it back: this constant, and the picture of Time in the hello. */
export const TIME_RESTS = true;
