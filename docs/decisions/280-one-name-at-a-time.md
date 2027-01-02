# 280: One question about one name, and one answer for all its payments

2 January 2027 · the Sort names team · the owner, asked "Should Vidura ask you about one unsorted shop or person at a time, largest amount first?": "Yes, ask about one name at a time"

**What happened.** A payment to somebody Vidura does not know stood under "Not sorted yet". An answer about one of them sorted later payments to a like name, and none of the earlier ones.

**Choice.**

1. **On the page of money stands one question at a time,** under the bars that show how much is not sorted: the name with the largest sum, how many payments, the sum and the last day. It offers every kind of spending there is, in one order. Another order needs a reason: what somebody put other payments to this name under comes first, and rent where the same sum goes there once a month.
2. **One answer sorts all payments to the name, earlier and later ones.** It says how many, how much and where, and its Undo takes back exactly that. The page of each payment says which answer it follows, and it can be changed there, or "Only this payment" sorted by itself: two readers who knew nothing of Vidura missed that for a person, who gets rent once and a gift the next time. Two more read it: with the sum of all payments still beside the tick, “this” was not surely the one on the page, so the tick names its sum, and what is said of all of them gives way to what happens to the others.
3. **Skip is always there.** The name stays unsorted, and is not asked about by itself for 90 days. After a Skip no other name follows until somebody asks for it or opens the page again. Nothing reaches the bell, nothing rings, and nobody is told how much is left.
4. **Worth a question** is a name with 500 rupees or more together (20 where money is counted in dollars, euros or pounds), paid within the last 90 days. Any payment can be sorted on its own page, however small.
5. **The same name only where that is certain:** the same address of payment and the same first word, or the very same words. Two people with one name and two addresses are two, and the question says at which address. A hidden address, or none, goes with a whole one only where there is a single one it can be.
6. **What was sorted by hand is never moved by an answer,** also when the other device had not heard of it yet. Two devices that answer differently end with the later answer, for all payments.
7. **What others ask about comes first** and is never asked here: one's own name and a card's bill ([276](276-ones-own-pockets.md)), an open question about an account ([275](275-whose-account-a-mail-is-about.md)), and a payment that waits for "Is this right?". Nothing is asked while mail is being read, and nothing where the bank named nobody.
8. **"Lent to" and "Paid back to" are offered only for somebody who is on record already,** and hold for the payments there are, not for later ones. Everybody on record goes along with what the AI is asked, so a stranger's name from a bank's mail is not put there by a question.

**How it is kept.** No new kind of record. The answer is a thing like a shop that was taught, one for each way in which the name is known, and each payment it sorted leans on it (`uses`).

**Weighed.**

- *Use the memory of shops that was there.* It goes by likeness, one word in common, so "Sharma Stores" would have sorted "Sharma Medicals". It stays for what is sorted by hand.
- *Show shops and people differently by guessing.* A guess about who somebody is can be wrong in a way that hurts. Only a word such as "Stores" in the name changes how the question is put.
- *A list of all unsorted names.* Quicker for whoever likes lists, and a pile of work for everybody else.

**The four questions.** Nothing new can be read, and nothing more leaves the device. Who could misuse it: somebody who pays or is paid can write any name into a bank's mail; it is only shown and compared, and it sorts nothing by itself. When that fails, a payment stands under a wrong kind, and a tap puts it right.

**Not built.** "Sharma Stores is groceries", said in words, sorts one payment whose page is open and not the name: the AI is given no names of payees, and its instructions were not changed. Help for family has no kind of its own, unless somebody made one. An investment that is not under one's own name cannot be told apart from a shop, so it may be asked about here.

**What would change our mind.** Names that people call the same and that are asked about twice, often.

Held by: `packages/engine/test/names.test.ts` "the name with the largest sum", "one answer sorts the earlier payments", "the same address under another spelling", "a name that looks the same and is not", "a skipped name stays unsorted", "what somebody sorted by hand stays", "one payment alone can be sorted", "never asked about here", "while mail is being read", "can have been lent it", "two devices that answer differently", "is not changed by the other"
Held by: `apps/web/e2e/name-ask.spec.ts` "one name at a time"
