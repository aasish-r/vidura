# R5: money, mail and statements

22 December 2026 · team R5 · spike code in [`spikes/r5-money`](https://github.com/aasish-r/vidura/tree/2f27c3a7a55ce6d1ca12c8a75bc9f10f318ffd79/spikes/r5-money)

## 1. The recommendation

1. **Mail first, statements as the proof.** On Android the phone reads bank mail itself with `gmail.readonly`. A statement (mail attachment or shared file) settles what the mails said. No SMS.
2. **For 5 to 10 friends, publish the Google project "In production" and leave it unverified.** Google allows that under 100 users, and access does not expire after seven days as it does in "Testing".
3. **For the public release, plan on Google's yearly security assessment.** "It stays on the device" does not cover our design: locked entries go to our vault and masked mail text passes through our relay.
4. **Patterns, then a pattern learned on the phone, then a model that may only point at words in the mail. Code checks every figure.** A statement is accepted only if its running balance adds up.
5. **Do not wait for a table of bank passwords.** The phone builds every likely password from the sealed facts and tries them all: about 1 ms each, and 29 to 79 tries in all. Only sealed facts are asked for, never a password rule.

How sure each fact is: **[D]** documented at the source linked · **[M]** measured by me · **[S]** second-hand source · **[I]** my inference.

## 2. What beat the starting assumption, and what nearly did

| Assumption | Verdict |
| --- | --- |
| The device signs in to Gmail and reads bank mail | Survives on Android. **Changed for the web app:** a browser gets no lasting access without a server holding a secret, so there it is "tap to read new mail" |
| Patterns first, a masked model second | Survives with two changes: the model returns *words copied from the mail*, not values, and a shape it has read once becomes a local pattern |
| The mailbox is never copied to our server | Survives. This is why forwarding is a fallback and not the default |
| The device works out the password from sealed facts | Survives, and gets simpler: try all, look up nothing |
| SMS is not read | Survives. **It nearly lost**, see below |
| Mail alerts are the main source | **Changed:** the statement is the authority, mail is the early notice |

**What nearly beat it.** Until this year SMS was the better source in India: every bank sends it, while some banks do not mail UPI payments. A Reserve Bank rule reverses this for payments made on or after 1 January 2027 ([RBI, 24 June 2026](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=13543), paras 76C to 76F) **[D]**:

- a bank **shall send an email alert for every electronic transaction**, at any value, where the customer has given an address;
- SMS is compulsory only above ₹500;
- each alert carries the account or card number, amount, date, time, channel and payee.

HDFC and ICICI have reportedly told customers that small-value SMS stops in January while mail continues ([HDFC](https://www.freepressjournal.in/business/hdfc-bank-to-stop-sms-alerts-for-upi-payments-up-to-500-new-rules-effective-from-january-1), [ICICI](https://www.gizbot.com/news/hdfc-icici-canara-bank-stop-sms-alerts-upi-payments-rs-500-january-2027-130341.html)) **[S]**. So mail is about to be the more complete source as well as the more private one. How well each bank follows the rule must be watched in January.

**The strongest argument against "patterns first"** is the owner's earlier product. It began with patterns, moved to "AI reads, code verifies", and removed its phone and SMS capture ([ADR 0055](https://github.com/aasish-r/jarvis/blob/next/docs/adr/0055-money-capture-is-evidence-first-and-human-reviewed.md)). We keep its verification rules. We keep patterns in front because each one is a mail whose text never leaves the phone.

## 3. Options weighed

### Ways for money to arrive

Rank = what to build, in order.

| # | Way | Effort for the person | Privacy | When | What decided it |
| --- | --- | --- | --- | --- | --- |
| 1 | **Gmail, read by the Android app** | 3 or 4 taps and one alarming Google page | Best that is automatic. The grant covers the whole mailbox, so our narrow search is a promise and not a limit Google enforces | Now, under 100 people | Automatic, brings history and statements together |
| 2 | **Statement file**, by share sheet or file picker | About 1 minute per account per month | Best of all. No grant | Now | Works for every bank and country. Complete and self-proving |
| 3 | **Saying it** | A sentence | Masked model call | Now | The only way for cash |
| 4 | **Gmail in the browser** | One tap per session | As 1 | Now | For people without Android. No reading in the background |
| 5 | **UPI app statement** (Google Pay, PhonePe, Paytm) | About 1 minute per app | As 2 | After first release | Each covers only its own payments. Useful for payee names |
| 6 | **Forward bank mail to a Vidura address** | 10 minutes on a computer: add address, confirm, build a filter | **Weaker.** Our server sees the text for a moment before it locks it | Later, if testers need it | The best answer for mail that is not Gmail, and for iPhone. It changes a promise in the philosophy, so it needs its own yes |
| 7 | Notification listener | A special access page; extra steps for an app from outside a store | Poor. The app can see every notification | No | No history, gaps when the phone stops the app, one-time codes hidden from Android 15 on [D](https://developer.android.com/about/versions/15/behavior-changes-all) |
| 8 | IMAP with an app password | 2-step sign-in, then a 16-digit code | Poor. The code opens the whole mailbox | No | Google advises against it [D](https://support.google.com/mail/answer/185833). A browser cannot open an IMAP connection, so the web app would need our server in the middle |
| 9 | SMS | One permission | Poor. Codes and private messages sit beside bank messages | No | Google Play does allow it for budgeting apps, by declaration [D](https://support.google.com/googleplay/android-developer/answer/10208820). The RBI rule above removes the need |
| 10 | Account Aggregator | Good | Good | **Closed to us** | Only an entity "registered with and regulated by" a financial regulator may receive the data [D](https://rbi.org.in/Scripts/BS_ViewMasDirections.aspx?id=12936) |

### Which Google arrangement

| Arrangement | People | Lasts | Cost | Use |
| --- | --- | --- | --- | --- |
| Personal mode | The one account that made the project | Normal | None | The owner alone. Cannot later be converted [D](https://support.google.com/cloud/answer/15549945) |
| "Testing" | 100 listed testers | **7 days**, then sign in again [D](https://support.google.com/cloud/answer/15549945) | None | Development only |
| **"In production", unverified** | 100 in the project's whole life; never resets [D](https://support.google.com/cloud/answer/15549945) | Normal | None. People click through a warning, which Google allows for a limited audience [D](https://support.google.com/cloud/answer/13464323) | **Friends** |
| Verified, restricted scope | No limit | Normal, reviewed every 12 months [D](https://developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification) | Google charges nothing; a lab does | Public release |

## 4. Google's rules, as they stand today

### Gmail

- `gmail.readonly` and even `gmail.metadata` are **restricted** [D](https://developers.google.com/workspace/gmail/api/auth/scopes). The metadata scope would not help: it has no bodies, and its search is switched off [D](https://developers.google.com/workspace/gmail/api/reference/rest/v1/users.messages/list).
- IMAP through Google sign-in is restricted as well [D](https://support.google.com/cloud/answer/13464325).
- Verification: Google estimates **6 weeks** for a restricted scope, not guaranteed [D](https://support.google.com/cloud/answer/13463817). The assessment is the last step.
- Price of the assessment: agreed with the lab, not Google [D](https://support.google.com/cloud/answer/13463817). Two labs' printed prices, as reported by a competitor on 13 December 2026: **$675 to $3,000** for the lower level (AL1) and **$3,000 to $9,000** for the higher (AL2), every year [S](https://www.stingrai.io/blog/google-casa-assessment-2026). Google picks the level. One lab's price page refused my request, so I could not confirm these.

### Is an on-device app exempt?

Google's pages disagree:

- "If you store restricted scope data on servers (or transmit), then you must go through a security assessment" ([Gmail scopes](https://developers.google.com/workspace/gmail/api/auth/scopes)). This suggests that a device-only app is exempt.
- "Applications requesting access to restricted scopes must undergo an annual security assessment" ([Help Center](https://support.google.com/cloud/answer/13465431)), with no exception.
- A developer of a local-only app says Google refused the exemption in 2026 ([forum](https://security.googlecloudcommunity.com/google-security-operations-2/what-happened-to-local-app-gmail-api-access-7138)) **[S]**. Another forum answer says provenance is what counts: a merchant and amount taken from mail are still restricted data when stored on a server ([forum](https://discuss.google.dev/t/x/398372)) **[S]**, not an official ruling.

**For Vidura [I]:** we store entries derived from mail in the vault, and masked mail text passes through the relay. Encryption makes both safer, but both are "stored or transmitted on servers". Assume the assessment applies. Say exactly this in the application, and treat an exemption as good luck.

Three more conditions for the public application ([Workspace data policy](https://developers.google.com/workspace/workspace-api-user-data-developer-policy)) **[D]**:

- **An approved use.** The nearest is "reporting or monitoring services for the benefit of users that improve the email experience". It is a real risk that a reviewer finds money entries too far from that. Lead with "bills, renewals and receipts from your mail".
- **Limited use.** No training of any general model on this data, no person reading it without documented consent, and a public statement saying so. "Share this turn" must leave mail out, or ask for that one message.
- **Prompt-injection protection** is a listed requirement.

### Practical consequences

- Use **three Google projects**: development, friends, public. The friends project spends its 100 for good.
- Moving friends to the public project means connecting mail again [I]. An Android client is tied to the package name and signing key, so R3 should plan the test build's id and key with this in mind.
- Someone enrolled in Google's Advanced Protection cannot connect an unverified app [D](https://support.google.com/accounts/answer/7539956). Work accounts may be blocked by their administrator. Both use statements.
- Access ends when the person changes their Google password, or after six months unused [D](https://developers.google.com/identity/protocols/oauth2). Show it once, on the Reads card, as "Mail stopped on 3 March. Connect again." Do not buzz.

### Calendar

- Calendar is not on the restricted list [D](https://support.google.com/cloud/answer/13464325); Google names reading events as a *sensitive* scope [D](https://developers.google.com/identity/protocols/oauth2/production-readiness/sensitive-scope-verification). It needs verification (about 10 business days by the FAQ) but no assessment.
- **On Android use the phone's own calendar store** (`CalendarContract`, permission `READ_CALENDAR`). No Google project, no warning page, and it includes any calendar the phone already syncs. Read about 30 days back and 90 ahead [I].
- **In the browser** use `calendar.events.readonly` with the tap-to-read token, in the friends project and separate from the mail request.
- The calendar's secret iCal address gives read access to anyone holding it [D](https://support.google.com/calendar/answer/37648). I would not ask for it.

## 5. What a tester does in the first week

1. **Check that the bank has your email address** and that alerts are on. Without this nothing arrives.
2. **Day 1, about five minutes.** On "What can you read?" tap Mail, then Connect. Before Google's page opens, Vidura says what it will look like: "Google will say it has not checked this app. That is true: fewer than a hundred people use it."
3. Vidura reads the last 90 days, newest first, and reports: "212 entries, from two accounts and one card. All yours?" New accounts are asked about **once, together**. Nothing from an account counts until then.
4. It finds locked statements and asks only for the facts they need: "Two statements are locked. Your date of birth should open them." Typed straight into the lock.
5. **If the person says no to mail, or the bank sends none:** share the last three statements instead.
6. **Days 2 to 7.** Say cash as it is spent. Tap a wrong category to fix it. At most one question a day.
7. **Month end.** The new statement arrives and quietly settles the month: "Your card statement agrees with 41 of 42 entries. One was ₹640, not ₹600. I have used the statement."

## 6. Reading Gmail from the device

**Android.** `AuthorizationClient.authorize()` from `com.google.android.gms:play-services-auth:22.0.0` returns an access token to the app with no server involved; do not call `getServerAuthCode()` [D](https://developer.android.com/identity/authorization). Google caches and renews it. Whether a background worker can always renew without a screen is **to be measured**.

**Browser.** Google's token model gives a short-lived token, needs the person present for each new one, and gives no refresh token. The other flow needs a backend [D](https://developers.google.com/identity/oauth2/web/guides/choose-authorization-model). A backend holding mail tokens is exactly what we promise not to have. So the browser reads mail on a tap, and otherwise shows what the phone has already filed.

**Search.** The phone composes the query. Nobody makes a label.

```
from:(bank.in OR hdfcbank.net OR icicibank.com OR sbicard.com ...) newer_than:90d
```

- `from:` matches whole words, so sub-brands need their own entries (found by the earlier project).
- First 90 days for a quick start, then bank domains only, back to 24 months. A yearly renewal cannot be seen in less than a year of history.
- After that, `history.list` from the last seen id. History lasts "at least one week" and then returns 404; do a dated search instead [D](https://developers.google.com/workspace/gmail/api/guides/sync).

**Quota [D](https://developers.google.com/workspace/gmail/api/guides/quotas).** 6,000 units a minute per person; a full message costs 60, a list 5, an attachment 20. That is **about 100 mails a minute**, so 1,000 mails take ten minutes. Show progress as entries appearing, not a bar. New usage tiers begin on 1 April 2027 and the standard one is free; check our numbers then.

**Whom to believe.**

- Gmail adds an `Authentication-Results` header. Read only the first one, and only if it comes from Google.
- Believe the **domain that signed the mail** (DKIM `d=`), matched exactly or as a parent domain, against the pack's list. Not the From name, and not strict agreement between the two: the earlier project met a bank whose From domain and signing domain differ.
- Keep old and new domains for each bank. RBI moved banks to `.bank.in` by 31 October 2025 ([Business Today](https://www.businesstoday.in/personal-finance/banking/story/banks-go-bankin-from-today-rbis-new-directive-takes-effect-to-secure-digital-transactions-500425-2025-10-31)) **[S]**; Axis confirms its alert sender moved [D](https://application.axis.bank.in/WebForms/axis-support/assets_rd/pdf/BannerPDF.pdf).
- Seven bank domains I looked up all tell receivers to reject forgeries (DMARC `p=reject`): HDFC (old and new), ICICI, Axis, SBI, SBI Card, Kotak **[M, 22 December]**.

**What is kept.** The entry, the message id, and the one sentence it was read from, all locked. Not the mail. "Why do you think this?" shows the sentence, and opens the mail in Gmail on a tap.

### If we ever need a mail door

Cloudflare Email Routing hands a mail to a Worker of up to 25 MiB [D](https://developers.cloudflare.com/email-service/platform/limits/). There are 200 routing rules per domain, so use the catch-all, which exists **only on the apex domain** and not a subdomain [D](https://developers.cloudflare.com/email-service/configuration/subdomains/).

```
email(message, env):
  box = lookup(random part of message.to)        // unknown: setReject
  sealed = hpkeSeal(box.publicKey, raw bytes)    // includes the first Authentication-Results
  append sealed to that person's vault           // never log subject, sender or size
```

Gmail first sends a confirmation link to the new address [D](https://support.google.com/mail/answer/10957); the phone unlocks it and shows it. The honest sentence is: "This mail passes through Vidura's server, which locks it on arrival and keeps no copy it can read." That breaks today's rule that mail is read only on the device, so it needs the owner's decision.

## 7. From a mail to an entry

```
mail -> known signer? -> code, failed, offer? -> pattern -> learned pattern -> masked model -> checks -> join -> effects
          no: skip         skip, keep nothing                                  fail: "unread", counted, never guessed
```

1. **Clean.** HTML to one line of text. Drop styles and invisible characters.
2. **Refuse first.** One-time codes, failed or declined payments, offers, payment *requests*.
3. **Patterns.** One per bank and wording, shipped as data in a country pack, so a new bank is not a code change.
4. **Learned pattern.** When the model reads a new shape and code confirms it, the phone keeps the shape with its variable words blanked out. The next mail like it needs no model. This makes the model cost per *wording*, not per mail.
5. **Model job: `read_paper`** (R4's name). It gets the masked text and nothing else: no card, no records, no tools. It returns words copied from the text for amount, currency, date, payee, last four digits and reference. It does not say whether money went out or came in; code decides that from the verb nearest the amount.
6. **Code checks.** Every returned piece must occur in the text. The amount must sit beside a currency sign and next to a verb such as "debited" or "spent". If the mail holds several figures, each of the others must be explained as a limit, balance or minimum due. A reference has 8 or more digits.
7. **Anything that fails is "unread".** It is counted and shown on request: "Three mails from your bank I could not read."

### Three states, no scores

| State | When | What the person sees |
| --- | --- | --- |
| **Proven** | On a statement that adds up, or two sources share a reference | A plain row |
| **Read** | Known signer, one pattern, every field present, known account | A plain row |
| **Not sure** | Read by the model, unknown account, or two possible matches | "Vidura is not sure" |

An unsure **category** still counts in the total. An unsure **amount or direction** does not, and the total says so: "₹31,600, and one I could not read."

### Proof beats memory

One payment can have several witnesses. The answer is chosen **field by field**, not by picking one winner.

| Field | Order of belief |
| --- | --- |
| Amount, currency, date, account, payee, reference | Statement, then bank mail, then shop mail, then what was said |
| What it was for, for whom, category, shared with whom, that it was cash | What she said, then her past corrections, then a guess |

- When proof changes a figure she gave, Vidura says so once, keeps her sentence as said, and offers Undo.
- Undo keeps her figure for that entry, marked "you said".
- A shop's mail explains a payment ("three items from Zara") but is never a second payment.

### Joining

Tested in `src/match.mjs` **[M]**.

1. **Same reference and amount:** one entry. **Different references:** never one entry.
2. **Bank with bank:** same account, amount and direction, within 5 days, similar payee.
3. **Speech with bank:** within a day, same direction, and the figure fits how people round ("600" matches 612.40, not 700). If exactly one entry fits, join it. If two fit, keep it apart and mark it.
4. **One witness per source.** Two ₹20 teas on one statement stay two teas.
5. **Anything said to be cash** never joins a bank entry.

### Kinds that are not spending

| Kind | Rule |
| --- | --- |
| **Refund** | Its own happening on the day it came. A negative effect on the same category line, linked to the purchase when the payee and amount fit. Never income |
| **Cashback** | As a refund, with no category |
| **Between own accounts** | Two effects, zero on spending. Needs proof: a known account number at the other end, or both halves seen. Her own name as payee is not enough; equal amounts are not enough |
| **Card bill paid** | From the account to what is owed on the card. The purchases were already counted on their own days |
| **Loan EMI** | On the loan line, not on Spending. The amount left comes from the loan statement. Do not subtract the whole EMI: part of it is interest |
| **Purchase turned into EMIs** | The purchase counts once, on its day. Instalments only pay down the card. Interest and tax are spending |
| **Cash withdrawn** | From the account to "cash". Said cash comes out of it. The cash left is **unknown**, never shown as a balance |
| **Monthly investment** | On "put away" |
| **Shared cost** | "Asha owes me half": two effects, ₹300 on spending and ₹300 owed by Asha |
| **Foreign currency** | Keep the original amount. Show an estimate marked "about" until the bank's rupee figure arrives, then use that |

## 8. An entry in the three kinds of record

No fourth kind is needed.

- **Things:** an account, a card, a loan, a fund, a category line, a shop, a mandate.
- **Happening:** the payment, done or planned.
- **Effects:** what it did to each thing.

```jsonc
{ "kind": "happening", "at": "2026-12-17T20:10+05:30", "state": "done", "with": "thing:sample-bistro",
  "effects": [ { "on": "thing:card-4321", "minor": -61240, "cur": "INR" },
               { "on": "thing:food",      "minor":  61240, "cur": "INR" },
               { "on": "thing:goa-trip",  "minor":  61240, "cur": "INR" } ],
  "from": [ { "source": "statement", "id": "...", "words": "SAMPLE BISTRO" },
            { "source": "said", "id": "...", "minor": -60000 } ] }
```

- An effect on a goal means "given to it", as on the Goa trip page. It is a second view of the same money. **A total is taken over one kind of line at a time**, so nothing is counted twice.
- A balance on a statement is a *reading* on the account: true at that moment. Do not compute today's balance across a gap. "Have and owe" shows the reading with its date.
- "Free to spend" appears only when every account has a reading less than a few days old. Otherwise say what is missing.

### Categories without a settings page

- Start with the words on the screens: Food, Travel, Shopping, Bills, Gift, Saved. A category is a line, so "put the gym under Health" makes a new one.
- Order of choice: her correction for that shop, then what that shop was last time, then the pack's list of well-known shops, then the model job "File a money entry" with the shop's name only.
- **A person as payee** is not sent to a model by name. It is "Paid to a person" until she says more.
- One correction changes that entry and later ones from that shop, and says so: "Blue Tokai is Food from now on." A gift is about one entry and teaches nothing about the shop.

### The one question worth asking

"For you, or a gift?" is asked only if all four hold:

1. the answers land on **different lines**;
2. the best guess is not clearly ahead;
3. the amount is large for her: above four in five of her entries in the last 90 days, or ₹2,000 before there is history;
4. nothing was asked today.

It sits on the entry, not in the bell, and never buzzes. Unanswered for seven days, it takes the best guess and stays easy to change. The numbers are first guesses, to tune with testers.

## 9. Renewals and bills ahead

Nothing below "now" is a forecast, so a mark needs a commitment behind it.

| Evidence | Mark |
| --- | --- |
| **The bank's notice before an automatic debit.** Compulsory at least 24 hours ahead, with merchant, amount, date and mandate reference. The person may choose mail for it [D](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=13374) | Yes, exact |
| A bill or card statement with a due date | Yes, exact |
| A shop's mail stating a renewal date ("valid until 18 December") | Yes |
| She said it ("rent is 25,000 on the 1st") | Yes |
| **Only a pattern:** three of the last four months, or 335 to 395 days apart, within 25% | **No mark.** Ask once: "Airtel has taken about ₹799 four months running. A monthly bill?" Yes makes it a commitment |

- The question "Hotstar renews tomorrow" can rest on the bank's 24-hour notice alone. Earlier warning needs the shop's own mail or last year's entry, which is why 24 months are read.
- A planned payment is joined to the real one when it arrives, and the bill's task ticks itself. If the day passes with no payment seen, say "not seen yet", never "missed": the bank may simply not have mailed.
- Payments under a mandate need no extra approval up to ₹15,000, or ₹1,00,000 for insurance, mutual funds and card bills [D](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=13374). So these really do go through unless stopped. Vidura points to the bank's own opt-out and does not cancel.

## 10. Statements

### Passwords: try them all

Banks' published rules are few, dated and contradictory, but nearly all are built from the same handful of facts. So the phone builds every shape from the sealed facts and lets the file decide.

Measured on this laptop with pdf.js 6.5.438 under Node 24 **[M]**:

| Facts held | Candidates | Per try |
| --- | --- | --- |
| One name, one customer number, one card | 29 | about 1 ms |
| Three spellings of the name, three banks, three cards | 79 | about 0.5 ms |

RC4-128, AES-128 and AES-256 files all opened. On a phone it should still be well under a second: **to be measured**.

- Remember which **shape** opened a bank's file (such as "4 letters, then day and month"). Never store, log or send the password.
- If nothing fits, name the missing fact: "This one may need your registered mobile number." Only last, offer a box for the password itself, saved as a sealed fact for that account.
- **Do not guess at random.** SBI's on-request statement uses a 4-digit code the person chose. Ask for it.
- Shapes are not secret and can ship in the pack. A shape that works for a tester may be shared if they agree.

**The Sealed page needs three more facts** than the screen shows: registered mobile number, name as each bank prints it, and account number.

### What each bank is known to use

"Yes" means I read it on the bank's own site today, unless noted.

| Issuer and document | Shape | On the bank's own site? |
| --- | --- | --- |
| HDFC account, downloaded | Customer ID | **Yes** [link](https://www.hdfc.bank.in/need-help/net-banking-faqs) |
| HDFC credit card | 4 letters + DDMM, or 4 letters + last 4 of card | No. Guides disagree |
| ICICI credit card | 4 letters in lower case + DDMM | **Yes** [link](https://www.icici.bank.in/personal-banking/cards/credit-card/faqs) |
| ICICI account | Same | Partly. The bank's help page appeared in search but did not load for me |
| Axis credit card | 4 letters in capitals + "four digits of your date of birth", or 4 letters + 9-digit customer ID | **Yes** [link](https://application.axis.bank.in/webforms/axis-support/sub-issues/Cards-Credit-statement-5.aspx). It does not say which four digits |
| Federal account | 4 letters in capitals + DDMM | **Yes** [link](https://www.federal.bank.in/how-to-download-federal-bank-account-statement) |
| IndusInd travel card; personal loan | 4 letters in capitals + DDMM; the card page also allows the 8-digit customer ID | **Yes** [card](https://www.indusind.bank.in/in/en/other/indus-zoom-statement.html) |
| IndusInd account and credit card | Probably the same | No |
| Kotak credit card | MMYYYY, "usually" | **Yes**, on a Hindi page [link](https://www.kotak.bank.in/hi/stories-in-focus/cards/credit-cards/what-is-credit-card-statement.html). Guides say 4 letters + DDMM |
| RBL credit card | 4 letters + DDMMYY (capitals in its example) | **Yes**, in a 2020 file [link](https://online.rbl.bank.in/corp/FAQs.pdf) |
| BOBCARD | 4 letters in capitals + DDMM | Partly. Seen in search; the site's certificate failed for me |
| SBI account, on request by SMS | A 4-digit code the person chooses | **Yes** [link](https://sbi.bank.in/web/personal-banking/information-services/kyc-guidelines/sbi-quick-missed-call-banking) |
| SBI account, monthly mail | Last 5 of mobile + DDMMYY | No |
| SBI Card | DDMMYYYY + last 4 of card | No. Its [FAQ](https://www.sbicard.com/en/faq/statement-billing-related.page) gives no rule |
| Yes, IDFC FIRST, PNB | Reports conflict | No |
| Union | 4 letters in capitals + DDMM | No |
| Bank of Baroda account, Canara, AU, HSBC, Amex, Standard Chartered | Nothing reliable found for India | No |
| Paytm UPI statement | DDMMYYYY, or name + date, "typically" | Its [own blog](https://paytm.com/blog/payments/upi/how-to-download-upi-statement-from-paytm/), vaguely |
| Google Pay, PhonePe | No password mentioned | Google Pay's [page](https://support.google.com/pay/india/answer/7430307?hl=en-IN) is silent |
| NSDL holdings statement | PAN in capitals | No. A [broker](https://support.geojit.com/support/solutions/articles/89000007569-what-is-the-password-to-open-my-cas-) says so |

This closes the philosophy's open question in practice: a wrong row costs a millisecond.

### Reading the text

- **pdf.js, in the app's web layer, on both platforms** if R3 and R1 choose a web-based Android app. One reader means one set of bugs. `pdfjs-dist` 6.5.438, Apache-2.0; the two files needed are about 515 KB compressed **[M]**, so load them on first use.
- If the Android app is not web-based: `PdfRendererPreV` (Android 15, or Android 12 and later with S extension 13 [D](https://developer.android.com/reference/android/graphics/pdf/PdfRendererPreV)) accepts load parameters; `androidx.pdf` is at 1.0.0-beta01 [D](https://developer.android.com/jetpack/androidx/releases/pdf). Whether they give positions good enough for tables is not tested. Avoid `mupdf`: its AGPL licence conflicts with ours [I].
- Group text by height on the page into rows. Find columns from the header words, not from fixed positions. Join a wrapped description to the row above.
- Run it in a worker, with scripting off and no network. A statement is a stranger's file.
- Read it in memory and drop it. Keep a hash, so a file handed over twice is not read twice.

### A statement proves itself

Accept an account statement only if **every running balance equals the one before it plus credits minus debits**, and the last equals the closing balance. In the spike one altered figure out of ten rows was caught, with its row **[M]**. No model is needed to trust it, and none sees it.

A credit card statement has no running balance. Check instead that previous due + purchases + charges - payments - refunds = total due. If a layout does not add up, use only its total, minimum and due date, and only if those are stated plainly. The rest is "unread".

### Scanned statements

Rare: a bank's own file has text. If a file has almost none, say "This is a picture of a statement" and suggest the bank's PDF. Later, on Android, read it with ML Kit on the phone (bundled Latin and Devanagari models, 16.0.1 [D](https://developers.google.com/ml-kit/vision/text-recognition/v2/android)) and accept it **only** if it adds up. Do not send the picture to a model: it cannot be masked.

## 11. How alert mails are worded

From public descriptions, mainly an MIT-licensed, maintained [parser](https://github.com/akhilnarang/bank-email-parser) and another project's [notes](https://github.com/Yolo-cell-hash/budgetify-email-engine/blob/main/notes/email-alert-formats.md). **I found none on a bank's own site**, so every pattern starts as "not confirmed" until a tester's real mail matches.

| Issuer | Shape (invented values) |
| --- | --- |
| HDFC, UPI | `Rs.420.00 has been debited from account **1234 to VPA <id> SHOP on 17-12-26. Your UPI transaction reference number is <12 digits>.` Newer: `is debited from your account ending 1234 towards VPA <id> (SHOP)` |
| HDFC, card | `Rs.3,499.00 is debited from your HDFC Bank Credit Card ending 4321 towards SHOP on 16 Dec, 2026 at 18:42:10.` |
| ICICI, card | `Your ICICI Bank Credit Card XX8765 has been used for a transaction of INR 127.00 on Dec 5, 2026 at 12:40:41. Info: SHOP. The Available Credit Limit ... is INR 1,50,321.18` (the second figure is a trap) |
| Axis, account | A table: `Amount Debited`, `Account Number`, `Date & Time`, `Transaction Info: UPI/P2M/<12 digits>/SHOP` |
| SBI Card | `Rs.1,250.00 spent on your SBI Credit Card ending 0009 at SHOP on 09/11/26` |
| Yes, account | `An amount of INR 12,345.00 has been debited to your A/C. No. XX0000 on 21-AUG-2026 10:20:30 on account of ...` |
| Kotak, IDFC FIRST, IndusInd, HSBC, AU, OneCard, BOBCARD | Published in the parser above |
| SBI and Bank of Baroda, UPI | Reported as **not mailed** in 2026. The new rule should change that in January |
| PNB, Canara, Union (UPI), Federal, RBL | Nothing found |

The mail for a coming mandate debit has compulsory contents (section 9), but I found no published wording. The fixture's wording is assumed.

**Fixtures.** `fixtures/mails.mjs` holds 17 invented mails, each with the expected answer. `src/make-statements.mjs` makes six statements: open, broken, three kinds of lock, and one with a self-chosen code. All 30 tests pass **[M]**. They were written by the person who wrote the code, so they show that the approach works, not how it does on real mail.

## 12. Money arithmetic

- **An amount is a whole number of the currency's smallest unit, plus its code.** `{ minor: 61240, cur: "INR" }`. Read it from the text's digits; never pass through a decimal number.
- **Take the number of decimals from a pinned ISO 4217 table, not from the browser.** In Node 24 `Intl` says 0 for HUF, IDR and IQD, where ISO says 2, 2 and 3 **[M]**, checked against the [ISO list](https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml) of 17 September 2026. A browser update could otherwise change what a stored number means.
- JavaScript integers are exact to about 9 × 10^15, or ₹90 lakh crore in paise. Use `BigInt` only inside conversion.
- **Convert once, at the end,** rounding half away from zero. Store the rate as text with its date and source.
- **Split without losing a paisa:** whole shares first, then the leftover one at a time. ₹100 in three is 33.34, 33.33, 33.33.
- **Never add currencies together.** Convert first, and say "about".
- **Rates.** [Frankfurter](https://frankfurter.dev/) needs no key, covers 219 currencies and can be self-hosted. It allowed calls from a browser and returned USD to INR for 17 December **[M]**. Fetch the whole day's table and not one pair, so the request does not reveal where someone travelled. A card's real rate includes a markup, so this is only ever an estimate.
- **Refuse what is ambiguous.** `1.234,56` is refused unless the pack says decimal comma. `$` alone needs the account's currency.

**What to show.** Whole rupees on lines and totals; paise only on one entry, and only when not zero. Round after adding, never before. Group digits by the person's locale (₹1,20,000). Short forms such as ₹2.1L only in small labels, with the full figure one tap away.

## 13. Not only India

Everything local lives in a **country pack**, which is data: bank domains, patterns, password shapes, well-known shops, date order, decimal mark, words for "debited", cash and loans. The code knows none of it. The pack ships inside the app and is updated with it; a pack fetched separately would decide who is believed about money, so it would have to be signed.

Outside India, statements work from day one with a header-word list. Alerts need a pack. Many countries' banks mail much less, so there the statement leads.

## 14. Risks and how we would notice

| Risk | How we would notice | What we do |
| --- | --- | --- |
| Google refuses the use, or the assessment costs more than expected | The answer to the application. Apply about 3 months before a public release | Statements and forwarding do not need Google |
| Google tightens the rule for unverified apps under 100 users | Friends cannot connect | As above |
| Banks do not follow the January rule | Statement entries with no matching mail, counted per bank **on the phone** | Say so: "Your bank does not mail UPI payments. The statement fills them in." |
| A bank changes its wording | "Unread" mails from a known bank rise. Show the count on the Reads card | The model reads it, then the phone learns it. Ship a pack update |
| A wrong amount is filed | A statement disagrees with a mail. Any case where the statement corrects a *mail* is a bug | Turn that pattern off in the pack |
| Two payments joined as one, or one filed twice | The statement's count differs from ours | Undo on the entry splits it |
| Forged mail | Signer not on the list | Skipped. Never an entry |
| Instructions hidden in a mail | The model's answer contains words not in the mail | Thrown away. The job has no tools |
| A person's name reaches the model | R4's last check. New names are a known gap in the earlier masking work | Greeting names and payees who are people are masked before the call |
| The person's trust is lost at Google's warning page | Testers stop there. Ask them | Explain first. Offer statements beside it |

## 15. Not verified

- **No real bank mail or statement was used.** All accuracy on real data is unknown.
- Whether the assessment is needed for our exact design. Only Google's review can say.
- The lab prices, seen second-hand.
- Silent token renewal in an Android background worker.
- Password tries, and pdf.js speed and memory, on a phone.
- Real statement layouts. The spike has one invented layout; card statements were not built.
- Which banks will mail every payment from January, and the wording of notices before a debit.
- Every "No" and "Partly" in the password table.
- That a second Google project needs a new package name or signing key.
- The question's four thresholds and the joining windows (5 days, 1 day, 10%). They are starting points.

## 16. Needed from other teams

- **R1 (platform):** nothing beyond the relay. Mails and files are read in memory and dropped, so no file storage is needed.
- **R2 (keys):** sealed facts need a store that unlocks for a background read without a fingerprint each time, or we read locked statements only when the app is open. Which? Also: do sealed facts sync between a person's devices?
- **R3 (phone):** web-based or not decides the PDF reader. We need a share-sheet target for PDFs, `AuthorizationClient`, `READ_CALENDAR` and a daily background run. Please time pdf.js and 79 password tries on a real phone.
- **R4 (assistant):** keep `read_paper` free of the card, and let filing an entry be a separate job that sees the shop and its past entries. Use the pinned decimals table in place of two digits everywhere. Mail text in these jobs reaches a provider that, by R4's finding, keeps requests for up to 30 days unless zero retention is granted. The public application to Google must say so.
- **R6 (records):** `from` as a list of sources on one happening, joined and split with one Undo; an effect that can be seen on a goal without being counted twice; balances as dated readings; planned payments that a real one replaces.
- **R7 (screens):** the Sealed page needs mobile number, printed name and account number; "All yours?" for new accounts; "unread" and "not seen yet"; the sentence shown before Google's warning; the browser's "Read new mail".
- **Whoever tests:** in the first week of January, ask testers which banks mail small UPI payments. Collect counts, not mails.

**Only the owner can do these:** create the friends' Google project and accept its terms; decide whether a mail door is acceptable; and, before a public release, choose and pay a lab.
