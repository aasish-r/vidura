# 063 The version that is online writes the saved life

**When: before testers, and best before the next version goes online. Size: an hour.** Tests only. It takes the place of most of #9 (proposal 001), which waits until last because a frozen folder must not be made too early.

**What has changed since 001.** `packages/engine/test/version.ts` can now run the version that is online beside ours. So nothing has to be frozen: the older code writes a life at each run, and ours opens it. When another version goes online, the one line in `docs/going-online.md` moves on and the test with it.

**What is missing.** `beside-online.test.ts` uses this for two devices and for a disk that changes hands, and it looks at what a person sees. It does not compare everything on the disk, and its life is a few days long. The log is written in a shorter form after 30 days, and no test lets one version read that form from another.

**Proof.** The five changes of storage from 001, writer and reader together, each put into 0636cfac:

| Changed | Today's tests | The new test |
| --- | --- | --- |
| value before name in a packed change | noticed | noticed |
| commas between field names on disk | noticed | noticed |
| another name for `wrote` in the short log | by luck: `adrift.test.ts` looks for that word on the disk | noticed |
| another name for `seen` on disk | **not noticed** | noticed |
| a box squeezed another way | noticed | noticed |

Today's tests are all of `core`, `engine` and `sync` for `wrote` and `seen`, and for the other three `core` with three files of `engine`. When 001 was written, all five passed.

**What it costs to leave it.** The next step takes some 450 commits online at once, to people whose records were written by b28c0db2. The one that slips through gives no error: a device forgets what it has taken in. The next one like it would not be noticed either, because no test asks whether **everything** on an older disk is read.

**The smallest change,** written and tried here, 25 lines, 1.3 seconds: the older version takes five sentences on five days, one thing is forgotten, six weeks pass, a dose is ticked, and something from a second device is joined. Then ours loads the same disk and everything in the store has to be equal. It also opens the older one's packed changes, its boxes, and its snapshot, whose checksum has to be the same.

**What stays of #9:** the versions **before** the one online, for somebody who opens Vidura after months. That is one more commit in a list, as long as its code can be fetched. Also a kept ring and an export, which I did not try, and the search in Telugu letters.

**Found good by the way,** 0636cfac beside b28c0db2: the next step can be taken as far as the records go.

- 60 sentences, up to four ways to answer, said on one version and answered on the other, both directions: 960 plays, no record changed by opening it, no page failed. One ended as neither version alone would, and that is the lost Yes of 061, on the version online.
- 629 random lives that change version again and again, 874 times: nothing was lost or doubled. In 27 cases a mark, a day or a length changed, all by the two fields known since 029.

**One line for `when-it-goes-wrong.md`,** because of those 27: after going back and then forward again, a dose whose mark was taken off meanwhile counts as taken again. Whoever goes back tells people so.

**The four questions:** nothing new is read, kept or sent. Invented sentences only.
