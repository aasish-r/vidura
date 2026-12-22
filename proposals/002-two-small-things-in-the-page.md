# 002 · Two small things in the page and in the readable file

For C2, when it is there anyway. Hardening only: no way to misuse either was found.

1. **Say that figures are no telephone numbers.** `<meta name="format-detection" content="telephone=no">` in `apps/web/index.html`. Safari on an iPhone turns figures that look like a number into something to tap. The care page writes its own `tel:` links and keeps them.
2. **Escape each line of the readable file as a whole** (`packages/engine/src/book.ts`). Names and words are escaped one by one today, and amounts are left as our own code writes them. Escaped at the end, nobody has to remember it for a new part.

Proposal 001 is done: both of its points stand in `apps/front/policy.ts`.
