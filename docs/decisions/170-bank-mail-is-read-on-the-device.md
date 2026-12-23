# 170 · Bank mail is read on the device, and counts only when it is plain

23 December 2026 · team P1 · [issue 78](https://github.com/aasish-r/vidura/issues/78) · the code is in `packages/money/src/{signed,posts,alert,gmail,mail,mail-file,plain-words}.ts`, `packages/engine/src/bank-mail.ts`, `apps/web/src/mail.ts` and `apps/android/.../Mail.kt`

**Choice.** With `gmail.readonly`, and off until there is a client id. The rules are written once, in TypeScript, and say what to ask Gmail next. The page or Kotlin fetches it. On the phone the rules run in Android's background engine, without network and files. In a browser the whole page goes to Google and comes back to `/m`, the one address that may speak to Gmail; afterwards the app is loaded afresh.

1. **Who sent it:** the domain whose signature Google checked, on our own list (`posts.ts`), and written to this mailbox. The name and the address a mail shows count for nothing. `google.com` and `amazon.in` are not on the list, because there strangers have words of their own signed.
2. **What is opened:** first the sender, the recipient and the subject. Only a mail that passes 1, and whose subject does not speak of a code, a password or signing in, is opened.
3. **What it says:** one sum that nothing else in the mail explains away, a word for how money moved on the person's own side, one day. **A mail that is not plain is unread:** money that went and came again, a correction, a cheque that is not cleared, two sums, two days. Unread ones are counted and said. Two things make it strict: **every word must be known** (`plain-words.ts`), so one word nobody foresaw leaves the mail unread; and **the direction must stand beside the person's own account** ("debited from your account", "you spent"), so "credited to the account of your beneficiary" is not income.
4. **What it writes:** one reading is one change. An account nobody has confirmed is asked about first. What a payment app tells never makes an entry; it is one more witness to the bank's.
5. **What is kept:** the entry, the id of the mail and one sentence, in the records. On the device also the ids of the mails looked at.

**No mail goes to a model.** The research (R5) planned that for wordings nobody has seen. The rules read by meaning and not by a form for each bank, so for now an unknown wording is unread.

## Weighed

- *A pattern for each bank and wording* (as it was built before). Exact for what is known, blind for the rest, and all of it hearsay until a real mail matched.
- *A model that points at words in the mail.* Reads more. But text of mails would leave the device.
- *Reading by what must be proved (chosen).* Works for a bank nobody has looked at. The price is mails left unread.
- *Google's own script in our page*, or *a secret on our server*, for the leave in a browser. The first can read what stands in our page, the second sees every token. Google advises against the way we take ([google.md](../google.md)).

## Counted

Invented mails, one set to practise on and the others written by somebody who had not seen the rules. The first look at each is the clean figure; after that the rules were mended because of it, and the set is practice.

| First look at | Mails | Right | Unread | Wrong |
| --- | --- | --- | --- | --- |
| `unseen`: alerts as banks word them | 129 | 100 | 24 | **5** |
| `unseen2`: made to mislead | 129 | 51 | 58 | **20** |
| `unseen3`, an ordinary month with the small print of real mails | 89 | 23 | 66 | 0 |
| `unseen3`, new ways to mislead | 70 | 29 | 38 | **3** |
| `unseen4`: plain, misleading, and in the simplest words | 149 | 34 | 106 | **9** |
| `unseen5`: the same three kinds again | 159 | 41 | 115 | **3** |

The twenty turned rule 3 round, from "what is known to be wrong is left out" to "only what is plain counts". The nine brought "every word must be known": a list of what is suspicious is never finished, a list of what is understood can be. The three were cents set small beside the dollars, a second telling of an old payment, and money between two own accounts; each is closed as a kind and not as a mail.

**The price is reading less.** All sets now, tuned on: practice 127 of 186, `unseen` 86 of 129, `unseen2` 41 of 129, `unseen3` 76 of 159, `unseen4` 20 of 159, `unseen5` 42 of 159, and none wrong. Of the plain payments in `unseen5`, 26 of 44 are read; of the misleading ones nearly none, which is intended. `node evals/mail/count.mjs <set> --show` counts again, and a test holds that none is wrong on the sets we know. **No real mail has ever been read.**

Held by: `packages/money/test/mail-sets.test.ts` "no payment, sum, sign, currency or day that a mail does not say"
Held by: `packages/money/test/mail.test.ts` "money goes the way the sentence says or it is left unread"
Held by: `packages/money/test/mail.test.ts` "only the signature Google checked is believed"
Held by: `packages/engine/test/bank-mail.test.ts` "one reading is one change that one undo takes back"
Held by: `apps/android/test/mail.test.ts` "the leave goes to Google"
Held by: `apps/front/test/front.test.ts` "one address may speak to Gmail"

## The four questions

- **What new can be read, by whom?** By the device: the person's Gmail, after a yes. Google's leave is for the whole mailbox and we use less; both pages say so. By our server: nothing. By Google: that this app asked. Another device of the person gets the entries and their sentences, locked, like every record.
- **Who could misuse it?** A sender who imitates a bank; a bank's real mail to somebody else, sent on; somebody who has the leave for its one hour; somebody holding the phone, who sees entries as before.
- **What stops them?** Points 1 to 3. The leave is in no file, log, record or message, and Kotlin sends it only to addresses that fit a short pattern. Nothing in a mail is followed, loaded or run. `/m` has every other rule of the site.
- **When that fails?** One Undo takes back one reading. Stopping gives the leave back and can take out all that only mails told. If Google changes how it writes its check, nobody is believed and nothing is read.

## What would change our mind

- More than one mail in four of a real mailbox's bank mails unread, after a month. Then a masked model job that may only point at words.
- One wrong sum. Then the rule it came through is closed first and mended second.
- Google ends the way back behind the `#`.
