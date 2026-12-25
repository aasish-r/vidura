# 189: A lab's report proves itself, or it is not read

**H1, 23 December 2026.** Built on [the research](../research/health-reports.md) and on [050](050-a-paper-proves-itself.md).

## What we read, and what we do not

| Read | Not read, and why |
| --- | --- |
| PDFs with text in them, on the device, with the thread and the limits of a statement | Scans and photos: there is no text to check. That is said, and a value can be told: "haemoglobin 11.2" |
| About 120 tests, by the names labs print in seven languages | Any other name. What nobody here knows cannot be checked, and a stranger's words would become the name of a line |
| The day the sample was taken. Only if none is printed the day of the report, and then it is called that | A report with no day, with two days, or with a day to come |
| The lab's own range, as printed | Ranges in steps, by age or by sex are shown and held against nothing |

## The choice

A statement adds up, and a report does not. So a row is proven by five things that have to agree:

1. Name, figure and range (and the unit, where the test has one) stand under their own headings, found by their words and never by their order. A figure that lies between two headings belongs to neither.
2. Every word of the name is known, and together they name one test. "Non-HDL" is not HDL. Where the line above or below could belong to the name, the name has to be the same test with it.
3. The unit is one in which this is measured.
4. The figure and the range are possible in that unit. The bounds are wide and judge nobody: they catch a lost point and a wrong column.
5. A mark that the lab set (H, L) agrees with both.

**What fails is left out, counted and shown.** The same test twice with two results is left out. A comma or a point that could be read two ways is settled by the rest of the paper, or the row is left out. Whether 05/12 is in May or in December is asked.

**The person sees every row before it counts**, puts one right with a tap, and a figure that cannot be is refused. If the report names somebody else, it is asked whose it is.

## Weighed

- *A model that reads the page.* Any layout, but every value would leave the device, and a wrong digit looks like a right one. Not taken.
- *File at once, with an Undo, as with a statement.* No sum would notice a wrong value. So this is the one paper that shows its rows first.
- *A template for each lab.* No samples, and nobody to keep them. Not taken.
- *LOINC codes and names.* The licence allows a small part. We send results to no other system, so our own short names are enough, and none of that list is copied into the code.
- *Changing millimoles into milligrams.* The rounded figure is none that the lab printed. Only powers of ten are changed, exactly; anything else is a line of its own.

## The exam

Sixteen invented reports, 461 results, laid out as labs in India print them by somebody who had not seen the reader (`packages/money/test/make/unseen.json`).

| | Layouts read | Results read | Wrong |
| --- | --- | --- | --- |
| At first sight | 7 of 16 | 172 | 0 |
| After general mends, none of them for one lab | 13 of 16 | 311 | 0 |

- **The second line is no exam any more,** because the reader has seen these layouts. How it does on the next lab is closer to the first line.
- **Of the 150 that are not read, 27 stand in a layout that is read and under a name we know.** The others stand in the three layouts below, or are tests that are not in our list, or answers in words of their own ("Straw", "O positive"). In the 13 layouts each result is read, or shown as one that was not.
- **Three layouts are not read:** values in cards, dots between name and value without headings, and a page whose font shows "<" and "-" without naming them in the file.
- **That last one showed a fault:** such a sign vanished in silence, and "<0.01" would have been 0.01. A cell that lost a sign now proves nothing, and neither does a day.

## A second pair of eyes

Before it joins, somebody who had not written the reader tried to break it, and found 17 ways. Each is mended and has a test. What changed in the rules:

- **Whose report it is** is asked whenever the name is not wholly theirs. A family name is nobody's, a name that cannot be read is asked about, and a file with two people in it is not read.
- **Where a sample came from** is read in its own column and under the name of a test as well.
- **Results of another day** (a title such as "Previous results", a date over the column) are left out and said.
- **A star says nothing.** At some labs it means "abnormal", at others "not accredited".
- **Forgetting** a paper takes what was taken back before, and forgetting a person takes what was measured in them.

## The four questions

1. **What new can be read, by whom?** On the device: the values. Outside it: nothing. No value, name of a lab or word of a report is in any request, log or error.
2. **Who could misuse it?** Whoever makes the PDF, and somebody who holds the phone.
3. **What stops them?** The limits of [050](050-a-paper-proves-itself.md), at most 4,000 rows, a file with a wrong checksum is not read, and only names of our list, figures and ranges made of known words come out.
4. **When that fails?** A forged report can hold false figures that look right, as on paper. The person sees them first, and one Undo takes all of them back.

The name of the person is compared and not kept, unless they choose it for somebody whose report it is. The doctor's name and the patient's number are not looked for.

Held by: `packages/money/test/lab.test.ts` "dice: whatever a report looks like"
Held by: `packages/money/test/unseen.test.ts` "unseen: "
Held by: `packages/money/test/lab.test.ts` "a sign that the file does not name"
Held by: `packages/money/test/hostile.test.ts` "whatever a stranger writes in a report"
Held by: `packages/engine/test/lab.test.ts` "nothing counts before they say so"

## What would change our mind

A single wrong value on somebody's record. Then nothing is read until the cause is mended.
