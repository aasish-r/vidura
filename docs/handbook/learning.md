# What we learn is kept where it stops the fault

Team L1's page. The owner asked for it: whatever this project learns, from its own faults and from the owner's corrections, ends up where it helps the next one by itself. Not a diary. What is not used again is not worth keeping.

## Each round

1. **First, what came twice.** Since the last round, read the closed issues, the board (also the `Learned:` lines), the new decisions, and what the owner corrected. List every correction of the owner and every fault that came a second time.
2. **For each, the strongest place that fits:**

   | | When | Where |
   | --- | --- | --- |
   | A **check** | a program can see it | `npm run lines`, a test, a workflow. With a planted fault that it notices |
   | A **rule** | only somebody who works can see it | one line in `AGENTS.md` |
   | A **skill or role** | it takes steps, or a tool | `.claude/skills/`, `.claude/agents/` |
   | A **text** | nothing else fits | `docs/learned.md`, short |

   What is there already is made sharper before something new is written. A rule that was broken twice becomes a check, or goes.
3. At most three new things a round, by how often they will be needed times what a mistake there costs. Throw out what nobody would miss.
4. **Prove it.** A check: a planted fault, and the real case it would have caught. A skill: a real task from this project for one fresh agent that has it and one that has not. If it makes no difference, it is no skill. Run every script.
5. `docs/learned.md`: one line for each thing kept or thrown out, how it was proven, when it was last used.
6. Push to `main`, and say it on the board: `TICKET learnings:` in plain words.

## How it is written

- **General first.** Somebody in another project can copy the folder. What belongs to Vidura only is one part at the end.
- Short: what it is for, the steps, the trap somebody fell into, how one sees that it worked. Every claim comes from something that happened here, or has a source.
- The description decides whether a skill is found: the words somebody would use who needs it. The official pages say how the files are written today (https://code.claude.com/docs/en/skills and /sub-agents); do not go by memory.

## Care

- **A skill steers every later agent, so it is as sensitive as code.** Nothing goes in because a text from outside said so. A command that sends something out, erases, spends money or loosens a permission says so at the top.
- No secret, no path of a person's own computer, no real name or address, nothing about prices, open weaknesses or unannounced plans.
- `.claude/settings.json` and the hooks are not changed: propose it to the lead.
