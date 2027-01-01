# 252: One click for the website, and the live check holds no key

1 January 2027 · the Fast feedback team · the owner: "Yes, change the web release to one click, with the live check running without the owner key."

**The choice.** The click stands before the publishing, where the Cloudflare token is. The look at the live site follows by itself, as a job without a secret and without an environment: its made-up people begin without an invite, as anybody new does since decision 244, and are forgotten at the end. Both addresses are walked side by side.

| Weighed | Why not |
| --- | --- |
| One job for both, with both keys | Whoever gets into it has the token and the owner's key. They were kept apart on purpose |
| An environment of its own without a click, for the owner's key | The key would be there for every run of `main` that nobody has said yes to |
| A word that marks our made-up people, so that nobody counts them | Anybody could send it and not be counted. The door would need a second way in |

**What it costs.** Each Deploy adds four to the number of people who came without an invite, and counts for its machine's address in the limit of a day. With an invite they were counted nowhere.

**While the door is closed** (`JOIN`) the walk looks at the page and its files, says in words that no person was looked at, and is red. By hand, with `OWNER_KEY`, it goes the whole way.

**The four questions.** What new can be read: nothing. Who could misuse it: nobody gets anything from this job; it can do what every visitor can. What stops a version that nobody said yes to: the environment `production`, as before, and a green check of exactly that commit ([250](250-answers-in-minutes.md)). When the walk fails: the version is online already, as before, and the run is red.

**What would change our mind:** the door being closed for good.

Held by: `workers/shared/test/online.unit.test.ts` "the script puts the vault, the relay and the page online in this order"
Held by: `tools/safe/test/workflows.test.ts` "it is found"
