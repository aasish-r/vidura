# 063 What is said again after "Forget"

**Decision.** A forgotten id never comes back, on any device. What a person says or taps again takes the next id: `address`, then `address~2`. The store does this by itself, in `commit`. Whoever asks for `address` gets the one that is there now.

**Why.** Many records have a name of their own instead of a random id: how somebody is addressed, a source that is read, the sleep line, a tick on a day. After "Forget" such a record could never be written again, and the app still said ok.

**The rules**

- Said, sent by a person, or planned for them: it is new, and it is kept.
- Brought again by a source (a mail, a statement, the phone) or worked out about them: it stays forgotten. The change has no `ops`, and no page may call that ok.
- A new record that names a forgotten one means the one that stands there now. What was written before keeps what it named, so an old payment does not move to a new account.
- Code that compares an id with a fixed name uses `goesBy(id, 'sleep')`, and never `id === 'sleep'`.

**What it leaves.** A sentence said on one device, about a record that another device has forgotten in the meantime, goes with that record when the two meet.
