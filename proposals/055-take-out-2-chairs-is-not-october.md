# 055 "Take out 2 chairs" is not 2 October

**When: before the first testers. Size: an hour with its tests. For whoever holds `days-said.ts`.** It is so in the version that is online (b28c0db2) and on `build/issue-105` 11e39cf7.

**What is wrong.** The names of the months come from fourteen languages into one list. "Out" is October in Portuguese, and "set" is September in Portuguese and Italian. With a figure behind them, two of the commonest English words are a date.

**Proof.** The real engine, 23 December 15:26, a stand-in for the model:

| "Remind me to ..." | The model read | Vidura |
| --- | --- | --- |
| take out 2 chairs at 5 pm | today, **rightly** | asks "Which day?", **Sat 2 Oct** first, then today |
| set 4 plates at 7 pm | today, rightly | asks: **Sat 4 Sep**, or today |
| set 2 alarms tonight at 9 | today, rightly | asks: **Thu 2 Sep**, or today |
| print out 12 copies at 6 pm | today, rightly | asks: **Tue 12 Oct**, or today |
| take out 2 chairs at 5 pm | no day | **filed for 2 October 2027**, nothing asked |

It was found in a recorded answer of a real model: "federal quarterlies went **out, 1**,860" stands on 1 October 2027. Money is not touched: "Paid 900 for dinner out, 3 of us" stays today.

**What it costs to leave it.** An everyday sentence, read rightly, and Vidura asks about October. That is a tester's first bad minute. It is our own rule that spoils it (#23).

**The smallest change,** one condition in `oneDay`, tried and thrown away: "out" and "set" are a month only with a figure, "de" or "di" right **in front** of them. All rows are right then. "5 de out", "5 out", "12 de set" and "il 4 set" are read as before. All 418 tests of `assistant` and 140 of `engine` about days, money and turns are green, and **none had noticed the fault**.

**Left as it is:** "order 12 mar bars" offers 12 March. "12 Mar" is also how people write that date.

**The class of it.** Whoever adds a language adds its short names of months for everybody. A test that puts every short name in front of a figure in an English sentence, with a short list of those that may be a date there, would catch the next one.

**Not tried:** a real model, sentences in other languages where an English month is an everyday word.

**The four questions:** nothing new is read, kept or sent.
