# How it is measured

By O1, 22 December 2026. What has to be answered is O2's ; what was decided beforehand is the lead's. This page says how a number comes into being, what each way gives away, and which way was taken.

## In one minute

- **The servers keep sums and no events.** The relay adds each model call to the sum of its hour. The vault tells one shared place only that somebody has moved from one step of use to the next.
- **A device that said yes sends one tiny answer a week.** It is either "still here after so many days" or the yes or no to one question from a public list.
- **What touches a life is turned round one time in four, by chance, on the device.** So one answer proves little about the person who sent it, even to us. Over many answers the chance can be taken out again. What is about the product, such as whether a task was ticked, goes as it is.
- **Words go only by the person's own tap,** after they have seen exactly those words. They go with the third month after they came, and stand in no vault.
- **Small groups are not given out.** The server holds them back; the page does not have to.

## What there is already, and what is missing

| | There | Missing |
| --- | --- | --- |
| Model calls | One log line each: kind, result, time taken. Cloudflare keeps it for up to 7 days | Tokens and dollars. The till knows the day's total and forgets it at midnight |
| Per person | How many tickets of each kind were given out today, in the person's own vault | The month, and a spread over everybody that names nobody |
| People | Nothing. Nobody can count the vaults | How many use it in a month, how many came, how many left |
| Load | The Usage workflow: requests, rows, bytes for the whole account | Nothing |
| On the device | The records themselves. Nearly every question about use can be answered from them | A way to say it to us |
| What people wish | "I have written down that you asked", on the device | A way to pass it on |

## Where the servers' sums are kept

| | What it costs | What it gives away | |
| --- | --- | --- | --- |
| **Workers Analytics Engine** | [100,000 points a day free; 10 million a month on the paid plan.](https://developers.cloudflare.com/analytics/analytics-engine/pricing/) | One row for **each event, with its time**, kept for [three months](https://developers.cloudflare.com/analytics/analytics-engine/limits/). It cannot be shortened by us. Busy data is [sampled](https://developers.cloudflare.com/analytics/analytics-engine/sampling/). Reading it needs an account token | No |
| **Workers Logs**, counted afterwards | [0.5 GB a day free](https://developers.cloudflare.com/workers/observability/logs/workers-logs/) | Also one line for each event with its time | No. It stays what it is, a way to find faults |
| **Sums in the small databases we have** | One more row written for a model call, of [100,000 a day free, 50 million a month on the paid plan](https://developers.cloudflare.com/durable-objects/platform/pricing/) | Only the sum. The event is gone when it has been added | **Yes** |

A sum in our own database is exact, needs no new service and no account token, and holds the least. Its weakness: Cloudflare can put such a database [back to any moment of the last 30 days](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/), so whoever owns the account could step through them and see when a sum grew. That is one more reason for the coin below.

No cron job is needed. A sum is made when something happens, and old hours are folded into days by the first call of a new day.

## 1. What it costs

**By request.** In the relay's till, for each hour, job, version and model: calls; tokens in, written to the cache, read from it, and out; dollars; how it ended (answered, late, busy, refused, garbled, broken); and how long it took, as counts in eleven steps, from which the middle can be read, with the slowest. Never a word, a ticket or an address. After eight days the hours become days, by the first call or look after that, because with a few people "one `recall` at three at night" is somebody. Days are kept for 400 days. A call turned away before it reaches the model by a ticket that is not ours writes nothing, or a stranger could fill the database. Limits reached ("the day's money is gone") are counted in memory and written with the next call, for the same reason.

**By person.** The vault counts tickets **given**, and a device takes them in handfuls: 50 for reading, 5 for a worded answer, 20 for papers. So the vault does not know what a person used, only the most it can have been. Three ways:

| | Gives | Costs in privacy |
| --- | --- | --- |
| Smaller handfuls | Nearly the true number | More requests, each one a moment that can be matched with a question. Worse |
| The relay counts by person | The true number | The relay would know who asks. Never |
| **Handfuls, each kind with a weight** | The right average, and a spread that is a little too wide | Nothing new about any moment | 

Taken: the third. Each vault keeps **one number for the current month**, the weight of its tickets, and forgets it when a new month begins. When that number passes a step, it tells the shared place "one person moved from step 2 to step 3". It says no id, and the shared place keeps only how many stand on each step. So nobody is missing from the spread because they left, which a report at the month's end would get wrong. The same table is the number of people who used Vidura with a vault in that month.

Which weights and which steps these are is the owner's business and not public. They are a setting (`USE_STEPS`) and change nothing about what is kept: one number, and which step.

**What this cannot say:** what one named person cost; what somebody costs who said no to a model (nothing, except storage).

## 2. What only the device knows

Three ways to send it:

| | What we learn | What the server could learn about one person |
| --- | --- | --- |
| One summary a week with everything in it | Most. Also what goes with what: do people with a health record stay longer? | Eight or ten coarse answers together are nearly a fingerprint. One person's weeks can be laid side by side, and "uses the health part" stands beside "joined in week 51". With ten people each row is a person |
| Everything, each answer by itself | The same, without what goes with what | Ten messages in a row from one address are one summary again |
| **One answer a week, and about a life turned round one time in four** | Each question separately, more slowly | About a life: three to one that an answer is true, and never more. About the product: the answer |

The third is taken. The rules, all on the device:

- **One message in seven days at most**, and nothing before the yes or in the day after it.
- What it says is drawn beforehand and stands on the page "What leaves this phone" for a day at least before it goes.
- Two kinds:
  - **Still here:** `0`, `28`, `90`, `180` or `365` days after the first day, each once in a life, with the month the person began, where they use it, and whether they rely on it: something given to Vidura on an earlier day was of use in three of the last four weeks. The first, `0`, only says that somebody said yes.
  - **A question:** one drawn at random from those that are due. The answer is a yes or a no. No question is asked before the 28th day.
- **There are two kinds of questions** ([the list](../../packages/assistant/src/counting.ts), decided by the lead):

| | Which | How it goes |
| --- | --- | --- |
| **About the product** | Did something come back, was a task ticked, was a sentence taken back, was a choice weighed | The plain answer, once in 91 days at most, shown from 50 answers |
| **About a life** | Money, statements, goals, the body | The truth three times in four, the opposite one time in four. Once a year at most, shown from 100 answers |

  When in doubt it is about a life. A question may move to that kind and never back.
- **The coin** is thrown once, when the message is drawn, and nobody can ask for it to be thrown again. If the same question came every week, somebody who could follow a device would wait until the coin has averaged itself out.
- Both kinds say **where**: the Android app, an iPhone, or another browser. Nothing finer.
- A message holds nothing else: no id, no version, no language, no country, no time. But for the month, there are 93 different messages in all, and everybody's come from that short list.
- Answers are **worked out from the records** when they are drawn. There is no second diary of what was tapped. What the records do not hold, such as spoken against typed, is not asked.
- The yes belongs to **the device on which it was said**. A second device sends nothing, so nobody counts twice. A no holds for all of a person's devices and is not asked again.

**What a yes is worth without the coin, and with it.** The true share is worked out as `(share of yes − ¼) ÷ ½`. At 95 of 100, the share is right to within about 2 ÷ √n:

| Answers to one question | 25 | 100 | 400 | 1,000 | 2,500 |
| --- | --- | --- | --- | --- | --- |
| With the coin | ± 40 | ± 20 | ± 10 | ± 6 | ± 4 |
| Without it | ± 20 | ± 10 | ± 5 | ± 3 | ± 2 |

**The coin costs us four times as many people for the same certainty.** That is the price of being able to say that nobody can know, and with fewer than some hundred people it means asking them instead.

### Why not better known ways

- **Two servers that each see half** (Prio, the IETF's work on aggregation) hide each answer completely. It needs a second owner who does not work with us. There is only one here, so it would be a claim and not a protection. What would change my mind: a second party runs the other half.
- **A ticket for each answer**, so that strangers cannot send made-up ones. The vault would then know who said yes, and could note which ticket it gave to whom. Blind tickets solve that and are a good deal of new cryptography. For now anybody can send a false answer, as with any survey, and a quarter with more answers to a question than people is not shown.
- **Noise added on the server.** It protects against readers of the page and not against us.

## 3. What people tell us

One form with one box, on the page that says what leaves. It shows the words with names and numbers swapped out, in a field that can be changed. What stands there when "Send" is tapped is what goes, with the kind (a wish, or a word about Vidura) and where it is used.

- **A wish is offered** under an answer that said "I cannot do that", and only for these kinds: sharing, sending a message, paying, booking, a forecast, and a language that Vidura reads and does not speak (then only the name of the language stands in the box). Everything else that was declined, and any sentence that is tender, doubtful or about a medicine, gets no offer: the list says what may be offered and not what may not. Once a week for a kind. Nobody is offered it who said no to the weekly answer. A kind of file it cannot read is not offered yet.
- An answer by tap from a fixed list ("how much would it matter", "who told you") goes the same way, by itself and without words. The server takes them; the app does not ask yet.
- **It uses one of the day's reading tickets**, as any question does. So a stranger without an invite cannot fill the box, and nobody can send more than a few.
- 400 characters, none of them invisible. 200 a day from everybody together. When it is full, the device says so and keeps the words.
- The device refuses to send a sentence with a sealed number in it, one that the care page answers, or one about a medicine, and says so. After a sentence of that kind Vidura does not offer to pass anything on.
- A device sends five lines a month at most, and says with each whether it is its first of the month, so that one loud person is not taken for many. With two lines in a month, one first and one not, that word would name one writer for both. So the server gives it out only for a month in which ten lines or more are not the first.
- On the server: random number, month, kind, where, first or not, words. **Deleted with the third month after they came**, after 92 days at most, by an alarm and not only when somebody looks. Cloudflare's recovery copy lasts 30 days more.
- **The words are data.** They leave the server as JSON strings without control characters, in a file apart from the numbers. Whoever groups them, a person or a model, gets them as something to sort and never as something to obey, and nothing they say may start an act. A group is counted only from five.

## 4. The sums, and one file

`node workers/sums.ts <address>` asks both Workers and writes one JSON file for the owner's private page. `workers/sums.example.json` shows it with invented numbers. The rules are kept by the server, so that a mistake on the page cannot undo them:

| | |
| --- | --- |
| **Split numbers of people** (by step of use, by month of joining, by where) | Only groups of 20 or more, rounded down to tens |
| **Answers about the product** | From 50 on. Where fewer than ten stand on one side, only which side that is |
| **Answers about a life** | From 100 on, with the coin taken out and the margin beside it |
| **More answers to a question than people** | Nothing of that quarter is shown. The relay asks the vault's Worker how many people there were: the most of any one month. In the same way nobody is "still here" where more say so than came. If the number of people cannot be had, no answer is shown |
| **By kind of phone** | Only when every kind has enough. Otherwise the small one could be worked out from the others |
| **The number of people in a month** | As it is. It is a total and says nothing about anyone |
| **When** | People by month, answers by quarter, and only when it is over. Nothing finer is written down about an answer, so no sum can be taken from another |
| **A day or an hour with nothing** | Is left out of the file, and the file says from when to when it was counting. The page draws a gap: unknown, never zero |

**Why 20 and 100.** With 20, one person is at most a twentieth of what is shown, and rounding to tens hides who came or went. With 100 an answer is right to within 20 in 100. Below that the number would be read as if it meant something.

## The four questions

| | What new can be read, by whom | Who could misuse it | What stops them | When that fails |
| --- | --- | --- | --- | --- |
| **Cost by request** | How many calls of each kind in an hour, by the owner of the server | The owner, at three at night with ten people | Hours become days after eight days. The log has said more for seven days already | Somebody learns that somebody asked something |
| **Cost by person** | One number for a month in each vault; by everybody who reads the page: how many people stand on a step | The owner, who can open the vault's database | It says less than the tickets of the day, which are there already. It goes with the month | It is known how much a vault used, and not for what |
| **The weekly answer** | One yes or no, by our own server | Our server, by noting address and time beside the answer | The front takes the address off. About a life also the coin, once a year | About a life: three to one that one thing is true. About the product: that it is true |
| **Words** | What somebody chose to send | Whoever breaks into the box; a sender who writes orders for a model | Masked, seen, sent by hand, three months, read only with a key of its own | The words of three months are out, without names we know of |
| **The export** | The table above | Whoever has the key `COUNT_KEY` | It opens sums and words and nothing else: no invites, no vaults | The same as the private page being read |

## Attacking it

**Who could learn that one person uses the health part?**

- *With ten people, somebody who reads the page:* nothing. There is no number about health at all before 100 answers.
- *With ten people, somebody who reads the database:* "health: 2 yes, 1 no", each turned round one time in four. Even if they know that only Meera said yes that week, it is three to one, and she can say that it was the coin.
- *With ten thousand, somebody who reads the page or the database:* the share. Nothing about anyone.
- *Our own server turned against its people:* it can note the internet address and the moment of an answer, and the vault that was opened from the same address in the same minute. So it can tie an answer to a vault. **No design of messages alone prevents that while one owner runs all of it.** The coin does not hide who sent it. About a life it takes away most of the worth of knowing: three to one, once a year, whatever is noted and for however long. About the product a tied answer is simply true. So nothing about a life may ever stand among those.
- *All answers of one person together:* if somebody ties them all, they have four answers a year about a life, each three to one. Where two questions go together (money and papers), two answers say more than one. That is the real limit of the promise, and why the list is short.
- *"Still here" messages* are tied more easily: with one person who joined in January, "joined in January, still here after 90 days" is that person. It says that they are still here, which their vault says as well.
- *A changed app* could ask anything and send the truth. That holds for everything in Vidura, and stands in `docs/architecture.md`.

**Who could spoil the numbers?** Anybody can send made-up answers. The shared place takes 2,000 a day and then no more, and a quarter with more answers to a question than people is not shown at all. So somebody can also make a quarter disappear. Nothing should be decided on one quarter's answers.

**Is a small group always hidden?** Not from somebody who can read the sums and also sends answers. From fifty people on they can send 49 answers of their own, and if only one other person answered that question, they see what it was. It has no name beside it, and about a life it stays three to one because of the coin. With fewer than fifty people nothing is shown. The limits protect people from whoever reads the page, and not from whoever holds the key to the sums and wants to know: that person owns the servers, and could look into the database as well.

**Who could use it to hurt the service?** A flood of answers costs at most 2,000 of the day's 100,000 rows. Words need a ticket.

## What cannot be known honestly

| Question | Why not | Instead |
| --- | --- | --- |
| Do people who use the health part stay longer? | It would need two answers of one person side by side | Ask people. Or, later, one question that asks for both at once, with the coin |
| Who left in the first days, and why | They were never asked for a yes | How many invites became vaults, how many vaults were opened the month after, and asking the person who gave the invite |
| How many said no | A no sends nothing, not even that it was said | People in the month against the answers "somebody said yes" |
| How many of those who said no use what | The same. They may differ from the others | Say so beside each share |
| What one tester does | By design | Talk to them. With ten people that is better than any number |
| Anything about a sealed fact, a medicine or the care page | It is not counted at all | Nothing |
| How long a visit lasts, what is tapped | Not counted: it would reward us for taking people's time | The usability test |
| Whether people speak or type | No record says it | Ask |
| Speed as people feel it, on their phones | The relay sees only its own part of the wait | The speed tests, and one question to testers |

## How we know that it is so

Each of these is a test, and each has a break that must be noticed: nothing leaves before a yes; nothing leaves that is not on the public list; the list in the app is the list in the code; a no is not asked again; two answers of one device could as well be from two devices; small groups are left out by the server; a day without data is a gap.
