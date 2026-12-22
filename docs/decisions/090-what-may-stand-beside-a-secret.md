# 090 · What may stand beside a secret, and what may ship

Decided by S1, 22 December 2026.

**The question.** We build with some hundred packages that others write, and with actions that others can change. Which of them may run where a key is, and how do we notice that a new one is about to reach people?

**Options for the signing key.**
1. *Sign in the build*, as Gradle does it. One step less. The key then lies in a job that runs every package and plugin we build with.
2. **Chosen:** *sign apart.* The build uses a stand-in. A job that installs nothing puts the signature on. The same script signs with the test key on every branch, so the way of the real key is tried each time.
3. *Google signs for us.* Good against loss. It is open to us later, and nothing here stands in its way.

**The same for deploying:** build and tests without a secret, then wrangler alone beside the token, then the live check with the owner's key alone. The usage check installs nothing.

**What ships is a list.** The web build reads it off the finished files (`apps/web/shipped.txt`), Gradle from what it resolved for the release (`apps/android/shipped.txt`). New, changed or gone: the build stops until the list is changed on purpose. npm's packages are also held by the checksums in `package-lock.json`.

**Not chosen:** checksums for every library Gradle uses. There are many hundred, they differ between systems, and each update would need them made anew; the versions are exact, and Google's and Maven's stores do not replace a version once it is out.

**What it costs.** Each update of a package changes a list too. Each new workflow has to keep the rules in `tools/safe/workflows.ts`.

**What would change our mind.** A store that did replace a version: then checksums for Gradle as well.
