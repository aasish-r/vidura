# 238: Each person has a key of their own in a group

**The Mending team, 31 December 2026.** Devices of a group are told apart more strictly than [212](212-sharing-between-people.md) did it.

**The choice.** For each group a person has a key of their own. It lies in their own vault, so each of their devices has it from the start, and in the group they are called by its public half.

- **Whose a device is** is said twice: with the person's key, and by the device itself. Both words stand in the group, and everybody checks them.
- **What was once known about a device is kept** in one's own vault, and nothing that is written later changes it. The same holds for a name.
- **A device that nobody has spoken for** stands in the list by itself. When somebody is taken out or leaves, it goes too, unless a person beside them had let it in.
- **The group's key on paper brings somebody's next device, and nobody new.** A person begins with a device that was let in with the six digits.
- **A device counts as mine** only if my own vault lists it.
- **Leaving** is said with the key too.

**Groups from before.** The next version gives each person their key when it opens. Two devices of one person that do so in the same moment make the same key, because it is made from what only the devices of that vault know. What somebody had taken, and what they were asked for, goes over to the new name. Versions before this one read all of it as they did. Until 15 January 2027 a device whose person has no newer version yet stays in the group, in a line of its own. That holds for groups from before alone. A group that this version makes says so in the id of its first device, which is signed and never changes, and follows the strict rule from its first minute.

| Weighed | Why not |
| --- | --- |
| An earlier device of the person confirms each new one | Whoever replaces a lost phone has no earlier one, and would stay unconfirmed for good. A new device would wait while the other is switched off |
| The list of who holds a key says whose each is | A new kind of change there, which the server and every version online would have to know first |
| Every line signed | Much larger, and what 212 keeps for later |

**What it asks of the server:** nothing. No new field, and nothing it can read.

**What it costs:** a check takes some three milliseconds on a laptop core. It is done once for each device, and then it is known. What somebody calls another one, "sister", is lost in one case: the other had the new version before one's own device did.

**Security, the four questions.** What can be read anew: nothing. The new secret, a person's key for one group, lies in their own vault beside the group's key on paper. When a word does not fit, the device stands alone and is named by nobody.

**What would change our mind:** names that can be changed later (a kept name would have to give way to a newer word), or groups of people who do not know each other: then each line needs a signature.

Held by: `packages/engine/test/shelf-whose.test.ts` "devices of a group are told apart", "a new device is its person", "that the version online made goes on", "at the same moment stay one person", "comes in again with the next key", "has no time of changing over"; `packages/engine/test/shelf-engines.test.ts` "opens with the next one"; `packages/sync/test/account.test.ts` "make alike is the same on each".
