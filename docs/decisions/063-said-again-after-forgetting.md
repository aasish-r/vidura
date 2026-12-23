# 063 What is said again after "Forget"

**Decision.** A forgotten id never comes back, on any device. What a person says or taps again takes the next id: `address`, then `address~2`. The store does this by itself, in `commit`. Whoever asks for `address` gets the one that is there now.

**Why.** Many records have a name of their own instead of a random id: how somebody is addressed, a source that is read, the sleep line, a tick on a day. After "Forget" such a record could never be written again, and the app still said ok.

**The rules**

- Said, sent by a person, or planned for them: it is new, and it is kept.
- Brought again by a source (a mail, a statement, the phone) or worked out about them: it stays forgotten. The change has no `ops`, and no page may call that ok.
- A new record that names a forgotten one means the one that stands there now. What was written before keeps what it named, so an old payment does not move to a new account.
- Code that compares an id with a fixed name uses `goesBy(id, 'sleep')`, and never `id === 'sleep'`.

**What it leaves.** A sentence said on one device, about a record that another device has forgotten in the meantime, goes with that record when the two meet.

## What a forgotten sentence had made (23 December 2026, K2)

**What can be seen stays.** A payment is not gone because its sentence is, and is forgotten by itself, as before.

**What cannot be seen goes with it:** a record that the sentence had made and that was taken back, by Undo or because another device's reading did not stand. An Undo keeps the words, because it can be undone itself; with the sentence that ends. Each device does this for what it holds, so also for what the one that forgot never heard of. Where one device took something back before it had heard that the sentence was forgotten elsewhere, it says so itself, because nobody else can know. What such a sentence had changed in other records, and was taken back, leaves the history too.

**After thirty days** what was taken back leaves its id alone, whether the sentence is forgotten or not. Until then an Undo of the Undo brings everything back.

**What stays gone and keeps its words:** a record that something in sight hangs on, such as an account that another payment uses; and, by its age alone, what a source had brought (a statement, a calendar), because the same paper could otherwise never be read again. It goes when its paper is forgotten.

**Records that an older version left behind** are found at the first opening of a day: what stands behind them is forgotten, and they had been taken back before that.

**What it costs.** Words that somebody writes, on a device that has been away for thirty days, into something that another device had taken back a month ago go with it. What a question to a model had taken along from such a record is no longer shown word for word, as after any forgetting.

**Weighed:** *to empty the record and keep it.* Then its field names still say what it was, and a device linked later gets the old changes until the log is folded. *To forget what can be seen as well.* Then an account would not add up any more, and nobody had asked for that.
