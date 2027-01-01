# 198: The first page, the terms and the page of an invite stand behind one switch

**C4, 25 December 2026.** For issue 145. The owner wrote the line and the story and said yes to the first page, to the eleven terms and to the page of an invite, each as drawn. The lead settled: all of it goes online together with issue 143, because the line promises what that does.

Held by: `apps/web/e2e/one-way.spec.ts` "who this is, one button"; `apps/web/e2e/first.spec.ts` "the first page with the line", "in a window that keeps nothing the first page", "for whom Vidura is, and that it asks an AI", "an invite is not used before the yes", "a sentence said while an invite waits"; `apps/web/e2e/world/world.spec.ts` "an invite is used by the yes on its page"; `apps/web/test/early.test.ts` "the terms are the ten"; `apps/web/test/story.test.ts` "stand as the owner wrote them", "the page of an invite says what the owner said yes to", "the paragraph on privacy is the one the owner said yes to", "what the first page no longer says"; `apps/web/e2e/one-way.spec.ts` "the button is in sight without scrolling"

**The switch** is `ON` in `apps/web/src/first-page.ts`, on since 27 December 2026 by the owner's word. With it come the first page, the text beside a shared link, the page of an invite and every way to the terms. **Where Google is the way in, its one button stands in place of this first page,** and an invite waits for that. The owner's line stands above that button too, in the same look (the owner, 31 December 2026).

**Since 31 December 2026 nobody needs an invite** ([244](244-the-door-is-open.md)): the first page has the owner's line, what Vidura is, one button, and the ways to the terms and to privacy. The fourth of the eleven terms, not to pass an invite on, is gone; the other ten stand. What follows is for the invites there still are.

**Since 1 January 2027 the first page has no warnings.** The owner: "First page remove the disclaimers from the front page. People know app is alpha and it is AI. I do need a short and compelling para on privacy which makes users trust us." So "This is an early version", "software that uses AI", "18 and over" and the way to "what it cannot do yet" left the page with the one button, the page of an invite, the text beside a shared link and the first answer. In their place stand three things people say, one paragraph on privacy, and two small links, Privacy and Terms. That Vidura uses AI and is for adults stands in the terms, on the page about privacy, at the question before the first sentence goes to the AI, and behind the initial. The button of an invite still says "I am 18 or over".

**The paragraph, held against the code.** The owner said yes to its words, with "records and files".

| Sentence | What makes it true |
| --- | --- |
| Your records and files are locked on your device before they are copied | `packages/sync/src/sync.ts`: `#seal` for records, `at: 'file'` for files. Both before they are sent |
| and we don't have the key | It is made on the device and lies there and in the person's own Google Drive. The server stores no key |
| the AI gets your sentence and what it needs to understand it | The open things, medicines and last sentences that go along stand on the page about privacy and at the question. Names are not promised to be hidden, because one that Vidura does not know goes as it was typed |
| but not your account | `workers/relay/src/index.ts` refuses a request that carries who is asking, and hands on the job and its words alone |
| No ads, and nothing is sold | There is no advertising or tracking code, and the page about privacy says both |
| Our code is public | This repository |

Whoever changes one of these things changes the sentence, with a new yes of the owner. Weighed: the paragraph above the button, where it is read first, but on a small phone the button is then out of sight. It stands right under it.

**An invite waits for a yes.** Before this it was used up the moment its link was opened. Now its page is read first. The secret leaves the address at once, as before, and lies in the locked drawer of the page (`keep.ts`), not among the records: they do not hold what is not used. "Not now" leaves it there, and it is offered behind the initial until it is used or nobody can use it any more. A sentence in the bar goes before it, and so a hard moment does too.

**Whoever has a vault already is not asked.** A code may open something more for them ([190](190-one-switch-in-the-vault.md)), and they read the page when they came.

**Weighed**
- A place of its own in the address, as every other page has: then Back leads to a page about an invite that is used. It stands in place of what is open instead, and goes when somebody goes on.
- Asking after the invite is used: the vault would be there before anybody read for whom Vidura is.
- Asking for a date of birth: it would be one more thing to hold, and proves nothing.

**What would change our mind:** people who tap "Not now" by mistake and do not find the invite again.
