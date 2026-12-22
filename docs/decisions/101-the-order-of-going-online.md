# 101 · Going online is a script, and every answer names its version

Decided by V3 with the lead, 22 December 2026.

**The question.** Three parts go online one after the other, over the records of people. How does the owner know that each is there and right, before the next one goes?

**Options.**
1. *Three commands and a check at the end,* as it was. When the check fails, all three are online, and nobody knows which one it was.
2. *Two services side by side,* and people are moved over. Cloudflare binds the vaults to one Worker, so there would be two sets of vaults.
3. **Chosen:** *a script that looks first, puts one part online, asks the real address, and only then goes on.* It stops at the first thing that is not right.

**How it knows that the new version answers.** Each Worker is told its commit when it is put online, and says it in the header `x-vidura-version`. The commit is public, stands at the foot of "What leaves" already, and is the same for everybody, so it says nothing about anyone. Asking for something that only the new version can do was the other way. It would have to be thought of anew each time, and one that changes nothing visible could not be asked.

**Tables.** A step that has run for a person is never changed. The script compares the steps with those of the commit that is online, and stops when one differs. Before the opening one was changed. Nobody had an account, so there is no bridge for it.

**Starting anew.** For vaults from before the opening there is a way to delete them all. It wants the number that the script counted, and it refuses as soon as the vault that answers names its version, which is from the first opening on.

**What it costs.** A header on each answer, some 35 bytes. Going online takes a few minutes more.

**What would change our mind.** Gradual deployments of Cloudflare's, once they also cover the page: then one in ten people could get a new version first.
