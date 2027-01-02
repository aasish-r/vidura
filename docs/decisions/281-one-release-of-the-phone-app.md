# 281: One release of the phone app, with two clicks

2 January 2027 · the App release team · the owner: "Change the app release pipeline accordingly". It changes how an app gets out in [239](239-one-place-to-get-the-phone-app.md); where it lies and who signs it stays.

**The choice.** One run of Android on `main` goes from the build to vidura.day. The owner clicks twice: `signing`, and after trying that very file on a phone `production`. Then the run puts the page that is online there once more, with the app in it, and only afterwards writes it down: the file at GitHub, and one line on `main` by a small commit of its own. How: [phone-app.md](../phone-app.md).

**The website never changes by accident.** The run builds the commit that is online, and not the newest `main`, and holds every file against the address, before the click and after it. It works because a build gives the same bytes on every machine; seen on 2 January on two. And a Deploy stops when it would take away an app that `main` does not know of yet.

| Weighed | Why not |
| --- | --- |
| The second click starts a whole Deploy | It puts the newest `main` online, servers too, because of an app |
| First the line on `main`, then online | `main` would name an app that nobody can get when the second half fails. And it would write before the click, or need a third one |
| A workflow of its own for the second half | The number of the app is the number of the run of Android. Two places for one thing |
| One lock for Deploy and the offer | Whether a job that waits for a click holds the lock is not written down. It could stand for days before every Deploy. So each asks GitHub, after its click, whether another one is at work, and stops |
| An app that is taken away leaves the website first and `main` afterwards | A Deploy in between would bring it back, and after the website went back to an older version nothing could go online any more. So `main` comes first here, without a click: it is the careful direction |
| The app put at Google | Its console holds names and keys, not apps |

## The four questions

- **What new can be read, by whom?** Nothing new.
- **Who could misuse it?** Somebody who may start runs, or who changes a file between the two clicks. The token for the website now stands in a second job.
- **What stops them?** Both environments let in `main` alone and ask the owner, and each job looks itself whether the environment asks somebody and a yes was given in this run. The file is held against its SHA-256 from signing to the site and to GitHub. Beside the token no build and no test runs. Name and certificate have to be the ones that Google knows (`registered.json`).
- **When that fails?** The run is red and what was online stays. When only the writing down fails, Deploys stop until it is done.

**What would change our mind:** builds that no longer give the same bytes, or an offer that waits often because the website went on.

Held by: `apps/android/test/offer.test.ts` "nobody was asked", "only an app that Android on main has signed", "the version that is online", "once it is online the file is published", "never another file", "an app that is taken away", "two that put something online at once", "cannot be read at all"
Held by: `workers/shared/test/online.unit.test.ts` "an app is offered with the website that is online", "before an app is offered", "an offer that fails half-way", "stays: the page is not put over it"
Held by: `apps/android/test/shell.test.ts` "Google knows one name and one key"
