# 015 What the device worked out and stored is made again when the rule changes

**When: the alarm before the first testers, the repair with the first change after them. Size: an hour, then half a day. For V2.**

**What is wrong.** Two things on the disk are not records. They are worked out from records by code: the folded words of the search index, and the day a record is found under at the first look. When that code changes, the old ones stay as they were. `STEPS` cannot help, because a step is SQL and these rules are TypeScript.

It has happened already: E1 made `fold` read every script of India, which is right, and nothing noticed that the index on the disk had to follow.

**Proof.** Both on `trial/next` 5e1a388.

1. Six notes about Kiran, in Telugu, Tamil, Bengali, Gujarati, Hindi and English, saved by `build/first` 3b03cc5 and opened by `trial/next`. Search for "kiran":

   | Saved by | Found |
   | --- | --- |
   | `build/first` | 2 of 6 |
   | `trial/next` | 6 of 6 |

   Both files say step 2. Nothing is lost, and nothing says that four are missing.

2. A record marked for a newer Vidura (064) is left out of the index, rightly. Then the app is updated and can read it. Search for "zebra" finds **1 of 3**, for good, or until each record is changed. So the way that 064 opens for later versions ends in records that cannot be found.

**What it costs to leave.** Before the testers nothing: nobody has records. Afterwards, "Vidura has forgotten it" is what a person thinks, and only on the older device.

**The smallest change.**
- **Now, an alarm:** one test holds what `fold`, `searchable` and `dayOf` give for some thirty fixed records in several scripts, and is red when it changes. Its message says what to do. Issue 9 can carry it: the saved life then needs one search in Telugu letters, and not in English only.
- **With the first change:** a number `rules` in `kept`, together with `FORMAT`. When it differs at the start, the index is dropped and filled again from the records, and the days are set. A file without the number counts as old, so nothing has to be put into the first release for it.

I tried the second in nine lines: 6 of 6 and 3 of 3. With 50,000 records, on this machine:

| Way | Start |
| --- | --- |
| nothing to do | 0.3 to 0.5 s |
| drop the index and fill it again | 2.8 s, once |
| empty the same table and fill it | **31 s**, because each word is wiped one by one |

One engine test of 462 was red with it: it allows 300 rows in one write, and this was 5,943. So it goes in pieces after the first page, as the old values do that leave the history (`TIDY` in `host.ts`), or that test gets a reason for an exception. A phone is slower than this machine; I did not measure one.

**Touches.** `saved.ts`, one test. No change to records or to the sync format.
