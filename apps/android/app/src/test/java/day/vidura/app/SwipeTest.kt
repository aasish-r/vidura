package day.vidura.app

import java.io.File
import org.junit.Assert.assertEquals
import org.junit.Test

/**
 * Every notice can be swiped away, but for the focus that runs, and a swipe is no answer (the owner, 1 January 2027). What the phone does then is tried on the emulator (`aTabletThatWasSwipedAway...`).
 * This reads the code, so that a new notice that cannot be swiped away is seen without a phone.
 */
class SwipeTest {
    private val code = File("src/main/java/day/vidura/app").listFiles { f -> f.name.endsWith(".kt") }!!.associate { it.name to it.readText() }

    @Test fun `nothing but the running focus is kept from being swiped away`() {
        assertEquals("the files were read", true, code.size > 30)
        assertEquals(listOf("Focus.kt"), code.flatMap { (name, text) -> Regex("""setOngoing\(true\)|FLAG_NO_CLEAR|FLAG_ONGOING""").findAll(text).map { name } })
        assertEquals("and that is the one that runs", true, "setOngoing(true)" in code.getValue("Focus.kt").substringAfter("fun running(").substringBefore("fun notice("))
    }
    @Test fun `a swipe makes it quiet and answers nothing`() {
        assertEquals(listOf("""return Bell.swiped(ctx, intent.getStringExtra("key") ?: return, intent.getLongExtra("at", 0).takeIf { it > 0 })"""), code.getValue("Bell.kt").lines().filter { "== Bell.AWAY" in it }.map { it.substringAfter("== Bell.AWAY) ") })
        assertEquals("nor does being quiet", false, Regex("""Inbox|answer\(|pressed""").containsMatchIn(code.getValue("Bell.kt").substringAfter("fun hush(").substringBefore("private fun silent(")))
        assertEquals("one that was put back goes with its own swipe, and a new ring does not", true, "stilled.remove(key)) notes(ctx).cancel(key" in code.getValue("Bell.kt") && "stilled -= r.key; notes(ctx).notify(" in code.getValue("Bell.kt"))
    }
}
