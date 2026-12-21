# Spike: money (team R5)

Throwaway code that settles questions in `docs/research/r5-money.md`. Not product code. Everything in it is invented: people, numbers, mails, statements.

```
cd spikes/r5-money
npm install --ignore-scripts
npm test          # makes the sample statements, then runs 30 tests
npm run bench     # how fast password candidates can be tried
```

| File | Question it settles |
| --- | --- |
| `src/money.mjs` | Can money stay in integers from text to screen, for currencies with 0, 2 and 3 decimals? |
| `src/mail.mjs`, `fixtures/mails.mjs` | Can patterns read alert mails and refuse look-alikes, codes, failures and new wordings? |
| `src/passwords.mjs`, `src/bench-passwords.mjs` | Is it cheap enough to try every likely statement password, so we need not know each bank's rule? |
| `src/pdf.mjs`, `src/statement.mjs` | Can pdf.js open locked statements and give rows, and can a statement prove itself by adding up? |
| `src/match.mjs` | Can mail, statement and speech about one payment become one entry without losing two equal ones? |

Simplifications the product must not copy: the sender check uses the From domain plus a "DMARC passed" flag (the report says to use the signing domain); one statement layout only; the wordings come from public descriptions, not from banks.
