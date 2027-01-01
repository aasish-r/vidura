# 275: Whose account a bank's mail is about

1 January 2027 · the Money question team · the owner: "The question is not making sense", and: "if I'm getting mailed about something it would be my account right. Why do we need to ask the user if the account is theirs?"

**What happened.** The page of money asked "HDFC wrote to you. Which account is this?" It showed no payment, no sum and no day, and it offered an account of another bank. The mail had named no number, and every account was offered then, whatever its bank.

**Choice.**

1. **An account that a bank writes about to the person's own address is theirs.** It is added by itself, named by its bank and the end of its number, and the card of bank mail names it for three days, with the way to its page. What protects stays: the bank's signature, and the address.
2. **"Not mine" stands on the page of the account,** which opens from each of its payments and from "Have and owe". It takes out what only its mails told. The account stays in the records as dropped, so its later mails stay out on every device. An Undo brings all of it back, and "What Vidura reads" names it and can take it in again.
3. **A mail that names no number goes to the one account of that kind at that bank,** and nobody is asked. It is not marked "please check": the payment is certain, and that mark asks whether the payment is right.
4. **Asked is what is open:** several accounts at that bank; a mail that means the card or the account and does not say which; an account that the person told of without its bank or its number. An account of another bank is never offered. Three payments that are written on one account already answer it, as with a statement.
5. **The question shows what it is about:** to whom, how much and which day, three of them and the others behind a tap, and each answer says what it does.
6. **One answer holds for all later mails of that bank without a number,** and the question says so. The page of the account has "Choose again": the payments stay until the new answer, and then they move.
7. **While a reading goes on nothing is asked** that a later mail may answer.

**Weighed.**

- *Ask for every new account.* Safe against an address that somebody gave away by mistake. It asked what people know and take for granted, and held back hundreds of payments.
- *Ask for each payment.* Exact, and nobody answers forty questions.
- *File it and mark it "please check".* It would put a question on a payment that is right.

**The four questions.** Nothing new can be read, and nothing leaves the device. Who could misuse it: somebody who gives this address to their own bank puts their payments here. Each of them names its account, and one tap takes them out. On this device alone are kept: which bank an account is at, and the numbers of the mails that were filed without an account number, so that an answer can be changed.

**Not built.** An answer is kept on the device that was asked. What it moved stands in the records and so on every device, but a second device that reads the mailbox by itself asks once for itself.

**What would change our mind.** Somebody else's payments in a real person's sums.

Held by: `packages/engine/test/whose-account.test.ts` "one account at the bank", "an account of another bank is never offered", "the question shows the payments", "an answer can be changed", "while the reading goes on"
Held by: `packages/engine/test/bank-mail.test.ts` "a bank writes about is theirs", "stands on the page of the account"
Held by: `packages/money/test/mail.test.ts` "each tell of is one payment"
Held by: `apps/web/e2e/mail-question.spec.ts` "nothing is asked", "only accounts of that bank"
