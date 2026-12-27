// What is said while a lab's report is handed over, and when somebody tells a value. The pages have their own few lines of it (further-lines.ts). Only the lab's own range, named as the lab's. No "normal", no "high", and never what it means.
import { inWords, upper } from './format.ts';

export const LAB = {
    paper: 'Lab report', here: (day?: string) => day ? `Your lab report of ${day} is here.` : 'A lab report is here.', count: 'count',
    read: (n: number, day: string, reported: boolean) => `I have read ${n} ${n === 1 ? 'result' : 'results'} of ${day}${reported ? ', the day of the report' : ''}.`,
    outside: (n: number, some: string[], more: number) => `${upper(inWords(n))} ${n === 1 ? 'lies' : 'lie'} outside the lab’s own range: ${some.join(', ')}${more ? ` and ${inWords(more)} more` : ''}.`,
    meaning: 'What they mean is for your doctor.', marks: (what: string, mark: string, page?: number) => `${what}, “${mark}”${page ? `, on page ${page} of the paper` : ''}`, critical: (some: string[]) => `${some.join(', ')}. The lab marked this. Please call the lab or your doctor today.`, 
    lost: (n: number, some: string[]) => `${upper(inWords(n))} ${n === 1 ? 'row' : 'rows'} I could not prove, so I left ${n === 1 ? 'it' : 'them'} out${some.length ? `: ${some.map((r) => `“${r.length > 60 ? `${r.slice(0, 60).trimEnd()}…` : r}”`).join(' and ')}` : ''}.`,
    range: (r: string) => `the lab’s range: ${r}`, leftOut: 'left out', 
    keep: (n: number) => n === 1 ? 'Keep it' : `Keep these ${n}`, onlyFile: 'Keep only the file', whichDay: 'On which day was this taken?', whoseUnread: 'A name stands on this report, and I could not read it. Whose is it?', whose: (name: string) => `This report is made out to ${name}. Whose is it?`, mine: 'Mine', theirs: (name: string) => `${name}’s`,
    kept: (n: number) => `${n === 1 ? 'It is' : `${upper(inWords(n))} values are`} on Track, under Body. I show ${n === 1 ? 'it' : 'them'} beside the next ones.`, justFile: 'Then I keep only the file.', undated: (name: string) => `I have kept ${name}. It is a lab’s report, and I found no day on it that I can rely on, so I took no value from it.`,
    unread: (name: string) => `I have kept ${name}. It is a lab’s report, and I could not prove a single row of it, so I took no value from it.`, say: 'You can tell me a value yourself, for example “haemoglobin 11.2”.', notPossible: (name: string, unit: string) => `That cannot be ${name}${unit ? ` in ${unit}` : ''}. Nothing was changed.`,
};
