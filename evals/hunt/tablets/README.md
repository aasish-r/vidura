# Tablets, side by side (V1, half done)

Plays every sentence of the sets, the tests and the readers that names a tablet on two versions, and says which one rings, is filed, asks or answers differently. Without a model, and with readings made by hand (a task, done, leave out, put right, money beside it).

Half done: the scripts expect one folder that holds two checkouts with their packages, `m7` (before) and `mine7` (after), and a folder `side` with these files in it. If a folder `hunt` stands beside them, its sentences are read as well.

1. `node side/collect.mjs <the folder>` writes `side/rows.json`
2. in `side`, for each version and for both parts: `node play.mjs <the folder>/m7 rows.json m7 0 2`, then `m7 1 2`, and the same with `mine7`. About a quarter of an hour on four cores
3. `node cmp.mjs m7 mine7 2 rings,doses,asks,says,fails`; `node alone.mjs` lays a tablet beside money next to the same tablet alone

What it does not say: a reading by hand is not a model's. Some case numbers stand in two sets, so part of the recorded readings of a model go to the wrong sentence. That has to be mended before they count.
