# 087 · Locked files lie in a bucket, and the list of them in the vault

22 December 2026 · team V3 · issue 16 · the code is in `workers/vault/src/files.ts`

**Choice.** With `FILES = "r2"` the locked parts of files go to an R2 bucket that only the vault reaches. The list of parts stays in the person's own object. An unfinished file is noted before its first byte goes out, all that one vault asks of the bucket stands in one line, and "Forget everything" asks the bucket itself what is there.

**Options weighed**
- *Leave files in the objects.* One step writes both the bytes and the list, so nothing can come apart. But a few people with photos would fill the 5 GB that all vaults share.
- *Let devices write to the bucket themselves*, with signed addresses. Faster for large files. It gives the bucket an address, and whoever holds a link needs no key of the ring.
- *Let the bucket delete by age.* It cannot tell an unfinished file from an old one.

**What it costs.** Two or three rows more for each file, and one line of waiting for each vault: a device sends a file part by part anyway.

**Security**
- *New to read:* R2 notes when each part came. Whoever runs the service can read that, beside the size, and which vault object it belongs to. **The page about privacy has to say so when files are first offered in the app.** Nothing else changes: the parts are locked on the device.
- *Who could misuse it:* somebody from outside who guesses names; one person asking for the files of another; whoever runs the account.
- *What stops them:* the bucket has no address; a vault only ever asks under its own id; nobody but the devices has a key.
- *When that fails:* a bucket that was made public by mistake shows locked parts and random names. Checking that is a step of the switch.

**What would change our mind.** Files so large that one line for each vault is too slow.
