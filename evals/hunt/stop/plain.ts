// The first minutes of a stop: a plain stop on the phone alone and by a right reading, and "I forgot it" in the morning.
import { A, life, ONE, TWO } from './lab.ts';
for (const [at, s, by] of [['10:00', 'I forgot Metformin', [A('log')]], ['07:00', 'I forgot Metformin yesterday', [A('log')]], ['07:00', 'I forgot my Metformin last night', [A('log')]], ['10:00', 'I took Metformin', [A('log')]], ['10:00', 'I missed Metformin', [A('log')]], ['19:00', 'I missed Metformin', [A('log')]], ['22:00', 'I missed Metformin', [A('log')]]] as any[]) { const t: any = await life(at, ...ONE()).say(s, by); console.log(at, s, '|', t.eff, t.how, '|', t.line ?? t.question?.text); }
process.exit(0);
