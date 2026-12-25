# 073 "BP ki goli" rings as a tablet for somebody else

**When: now, before the next version goes online. Size: an hour.** It is on `main` d078e1af and not online: 28761d12 says "Tablet, 22:00". For V1 or U3.

**What is wrong.** "bp ki goli yaad dila dena 10 baje" is asked "10:00 or 22:00?". Until somebody answers, the phone rings at both hours, and that is right. But the notice, locked or open, now says **"A tablet for somebody else, 22:00"**. It is their own. The same for "sugar ki goli", "neend ki goli", "asthma ki dawai", "iron ki goli": whatever stands before "ki" is taken for a person.

**Proof.** 2,832 sentences under 28761d12 and `main` (071): nine that name their own tablet ring as somebody else's, among them "subah ki BP ki goli le li". Once the question is answered the same tablet rings as "Tablet": filing it goes by another rule.

**The cause: whose a tablet is, is decided in two places.** `whoseIs` in `whose.ts` knows who can be an owner, and files by it. `WHOSE` in `agenda.ts` is a shorter copy for what is not filed yet, and takes any word before "ki", "ka", "ke" or "'s". Its comment says that the better rule is not fetched there. That is so: importing it makes the engine's opening 21,937 bytes too large. I tried.

**What it costs to leave it.** Somebody reads "for somebody else" and leaves their own tablet. It is the first ring that a new medicine makes.

**The smallest change,** tried: [`073/whose.patch`](073/whose.patch), two files. The question is written down **with** the owner on each button, by the rule that files it, in `replyFor`, which every question passes. `agenda.ts` reads that field, and its copy goes. The field `who` is known to the version online, and filing puts the same person there. A question from an older version has no owner, and then the notice says "Tablet", as it does online.

**With it in:** of the same 2,832 sentences exactly those nine change. "Amma ki BP ki goli" and "Kiran's tablet" stay somebody else's. 345 tests about medicines, rings, two devices and the version online: none red. Types, `npm run lines` and the sizes hold.

**To bring along:** the nine as a test, word for word, with Amma's beside them; a planted fault.

**Left open.** "Kiran ki goli" rings as "Tablet", before the answer and after it: without a model `whoseIs` knows relatives before "ki" and no names. It was like that before. "Remind me of today's tablet at 8" is filed under the name "'s tablet".

**The four questions:** nothing new is read or sent. A locked phone names nobody, as before.
