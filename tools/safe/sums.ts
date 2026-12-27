// What Vidura costs us stays outside this repository (docs/handbook/README.md). This finds a file that says it all the same. Public list prices of a provider ("$1 per M") and limits may stay.
const SUM = /(?<![A-Za-z])(?:US)?\$ ?\d[\d.,]*|\b\d[\d.,]* ?(?:US )?(?:dollars?|cents?|USD)\b/i;
/** Whose sum it is: ours, when it is said of a sentence, a person, a month or a run. */
const OURS = /\bcosts?\b|\bspent\b|\bledger\b|\b(?:a|an|per|each|every|one|whole|this) (?:\w+ )?(?:sentence|answer|question|person|user|tester|day|month|year|run|round)\b|\bfor \d+ (?:days|people|testers|users)\b/i;
/** A price list, a limit that somebody set, or money inside a sentence that an invented person says. */
const NOT_OURS = /\bper (?:M|GB|million)\b|\bFree \| Paid\b|\b(?:tier|limit|cap|at most|stops? (?:by itself )?at|sets aside|max-dollars)\b|["“*][^"”*]*\$ ?\d[^"”*]*["”*]/i;

/** In a test somebody invented speaks between single quotes: 'Spent $40 on lunch'. Such words are left out, but for those that speak of what is ours alone. Everything beside them, a remark above all, is looked at as everywhere. */
const SAID = /(?<=[([,=:?] ?)'(?:[^'\\\n]|\\.)*'/g, ABOUT_US = /\bledger\b|\b(?:a|an|per|each|every|one|whole) (?:\w+ )?(?:sentence|answer|question|person|user|tester|run|round)\b/i;
/** The lines, by their number, that seem to say what Vidura costs. Each is one sentence or one cell's row. `test`: the file is a test. */
export const sums = (text: string, test = false): number[] => text.split('\n').map((l) => (test ? l.replace(SAID, (q) => (ABOUT_US.test(q) ? q : "''")) : l)).flatMap((l, i) => (l.split(/(?<=[.!?]) /).some((s) => SUM.test(s) && OURS.test(s) && !NOT_OURS.test(s)) ? [i + 1] : []));
