# 290: What is done stays on the page of tasks for a while

2 January 2027 · the team Done tasks · the owner: "Marking tasks as done should still show them for a couple of days on the tasks page", and of what repeats: "makes sense to keep for 1 day. Else I will not be able to mark items I reverted by mistake. Also won't be able to see the things done today and feel good right".

## The choice

1. **A part "Done", last on the page and under every word.** A task stands there on the day on which it was marked and the two after it, the newest first. Each turn of what repeats is a row of its own with its hour, until the end of its day. One of yesterday that is marked only today stands there today. Nothing is written for it: it is read from what is on record, so it is the same on every device.
2. **The tick is the way back, in both directions.** What is tapped there keeps its place, open or done, until nobody has touched the page for four seconds. The same holds for a tick among the open ones. Then each row goes to where it belongs. By keyboard it waits until the focus has left the rows.
3. **Quiet, and not struck through.** The tick is filled in the colour of second words and the name is dimmed. There is no count at the heading, because a figure there would be a score.
4. **Of the days before today five stand there,** and the others behind "Show all".
5. **To the AI they go last,** each with the word "done". A sentence that names a done one and changes nothing about it opens it again.

A task that had no day before its tick has none after it is taken back. Before, it came back as planned for that day.

**Not built.** What was done and then stopped for good does not stand there, and a tablet that is taken only when it is needed is not on this page at all.

**What would change our mind.** People who find the page long, or who look for what they did a week ago here.

Held by: `packages/engine/test/done-stays.test.ts` "a finished task stands at the bottom", "a task without a day has none again", "each hour of a medicine", "a daily habit stands there", "many at once", "what goes along with a sentence"
Held by: `apps/web/test/ticked.test.ts` "what was ticked is not said twice", "what was taken back under"
Held by: `apps/web/e2e/done-stays.spec.ts` "go calmly under"
