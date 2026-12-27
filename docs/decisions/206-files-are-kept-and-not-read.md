# 206. A file is kept and not read

26 December 2026, V1, on the owner's word in issue 142.

**The choice.** Whatever is handed over or shared, a statement, a photo, a scan, is kept as it came. Nothing is asked about it and nothing is read out of it. It is found by its name and by what was said with it, and has a page of its own: when it came, those words, "Open the file" and "Forget it". This takes the place of [050](050-a-paper-proves-itself.md) and of what other records say about statements.

**Weighed**

1. *Keep the reader and switch it off.* The largest package we delivered, half a megabyte that takes in files of strangers, would lie on every device for nothing.
2. *Read a file only when somebody asks what is in it.* The same reader, the same risk, and an answer that is right only for some banks.
3. **Take it out.** Chosen. What reads a file stands on a `kept` branch ([kept.md](../kept.md)).

**What follows**

- `pdfjs-dist` and its thread are not delivered. The list of packages stops a build that has them. Held by: `apps/web/test/shipped.test.ts` "nothing that could read a file is delivered"
- Handing over a statement makes one record, the file. Held by: `packages/engine/test/kept-files.test.ts` "a kept file and nothing else"
- What an older version had read out of a file stays on record, opens and can be forgotten. Held by: `packages/engine/test/kept-files.test.ts` "entries that an older version had read"

**Security.** Less can be read than before, by nobody new. A file of a stranger is no longer taken apart anywhere in the app. The bytes stay on the device they were given to, as before.

**What would change our mind.** The owner, when a person's plan needs what stands in a paper.
