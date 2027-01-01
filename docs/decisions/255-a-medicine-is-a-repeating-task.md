# 255: A medicine is a repeating task with the tag Medicine

**1 January 2027. The owner asked:** "Why is a new parallel system built for medicines. They can be simple tasks with reminders right", and to the lead's proposal: "Plan and go ahead with changes. Overall idea of your's looks good".

Held by: `packages/engine/test/comes-again.test.ts` "one row under its tag", "of two people is two", "missed yesterday", "open ones first"; `apps/web/e2e/comes-again.spec.ts` "a tick marks the turn of today"

## What repeats stands on the page of tasks

The owner: "We would be able to see these new medicine tasks on the tasks page too right?"

- **One row for each, and never one for every day,** with its tags and the next time: "Metformin, today 20:00". All hours of one medicine of one person are one row.
- **They stand below the tasks,** under "Comes again", those that can be marked today first. So what comes every day pushes no task out of sight.
- **A tick marks the very turn that the row names,** and for a medicine that one dose. The row stays in its place, shows the next time, and has Undo beside it. Before its hour a dose has no box to tick here.
- **The tag Medicine is what the record says already** (`isDose`). Nobody has to put it on, and nobody can lose it.
- **Not listed:** a class, a visit, a meal, hours of work and sleep, what a calendar brought, and a payment that only goes out. They are nothing to do, or have their place in the day.
