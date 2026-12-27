import { createEngine } from '../../packages/engine/src/host.ts';
// A model words the answer. Its line holds a word of the warning and not the warning.
const B = { do: '', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' };
for (const [warn, q, line] of [['peanuts', 'What does Kiran like?', 'P1 loves peanut chikki and tea.'], ['peanuts', 'What did Kiran bring last time?', 'P1 brought peanut laddoos.'], ['milk', 'What do you know about Kiran?', 'P1 likes milk tea and lives in Pune.'], ['peanuts', 'What does Kiran like?', 'P1 likes tea.']] as const) {
  let now = Date.parse('2026-12-17T04:30:00Z'), acts: object[] = [], jobs: string[] = [];
  const e: any = createEngine({ rules: true, clock: () => (now += 1000), random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: async (job: string, input: any) => { jobs.push(job); const saw = JSON.stringify(input); if (job === 'recall') console.log('   the model saw the warning:', saw.toLowerCase().includes(`allergic to ${warn}`)); return job === 'understand' ? { ok: true, out: { acts: acts.map((a) => ({ ...B, ...a })), unsure: 'none' } } : job === 'recall' ? { ok: true, out: { line, show: [], enough: 'yes', tongue: 'en' } } : { ok: false, why: 'late' }; } } as any);
  await e.run({ do: 'connect', source: 'model', on: true }); const as = async (s: string, ...a: object[]) => { acts = a; const t: any = await e.say(s); await e.idle(); return t; };
  await as(`Kiran is allergic to ${warn}`, { do: 'remember', what: `allergic to ${warn}`, who: 'Kiran' }); for (const x of ['likes tea', 'lives in Pune', 'brought laddoos to Diwali']) await as(`Kiran ${x}`, { do: 'remember', what: x, who: 'P1' });
  const t: any = await as(q, { do: 'ask_known', what: q.replace('Kiran', 'P1'), who: 'P1' }); console.log(`allergic to ${warn} > ${q}\n     ${t.line ?? t.question?.text}\n     below: ${(t.lists ?? []).flatMap((x: any) => x.rows.map((r: any) => r.name)).join(' ; ')}`);
}
process.exit(0);
