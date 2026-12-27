package day.vidura.app

import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/** When "What pulled you here?" is asked during a focus, and when it is quiet (issue 191). */
class PullTest {
    private val min = 60_000L
    private val end = START + 90 * min
    private fun focus(id: String = "deck", until: Long? = end, last: Long = until ?: (START + 600 * min)) = Focusing(
        id, START, until, last, listOf("x" to "X", "photos" to "Photos").map { (a, n) -> Focusing.App(a, n, "What pulled you here?", "Open $n for 5 min", "Open $n") }, "Meridian deck", "{n} minutes to go",
        listOf(Focusing.Why("stuck", "I got stuck"), Focusing.Why("habit", "Just habit"), Focusing.Why("needed", "I need it for this", needs = true)), "Or in your own words", "Back to the deck", "Focus until 11:30", "Focus", "I am done",
    )
    private fun at(app: String?, p: Pull = Pull(focus()), now: Long = START) = p.heard(listOf(Sign(now, app)))
    private fun again(p: Pull) = Pull.of(p.json()).copy(front = p.front)

    @Test fun `an app that takes their time is asked about, and no other`() {
        assertEquals("x", at("x").asks(START)?.id); assertNull(at("slides").asks(START)); assertNull(Pull(focus()).asks(START)); assertNull(at(null, at("x")).asks(START))
    }

    @Test fun `only the newest sign counts, in whatever order they come, and none is no news`() {
        val p = Pull(focus()).heard(listOf(Sign(START + 3, "x"), Sign(START + 5, "home"), Sign(START + 4, "slides"))); assertEquals("home", p.front); assertEquals("home", p.heard(emptyList()).front)
    }

    @Test fun `open for five minutes is asked again after five, and not before`() {
        val p = again(at("x").answered("x", Pull.OPEN, "habit", START)); assertNull(p.asks(START)); assertNull(p.asks(START + 5 * min - 1)); assertEquals("x", p.asks(START + 5 * min)?.id)
        assertEquals("another app is asked about all the same", "photos", at("photos", p, START + min).asks(START + min)?.id)
    }

    @Test fun `what is needed for this is not asked about until the focus ends, also when the end moves`() {
        val p = again(at("x").answered("x", Pull.OPEN, "needed", START)); assertNull(p.asks(end - 1))
        val longer = p.replaced(focus(until = end + 15 * min)); assertNull(longer.asks(end + 14 * min)); assertNull(longer.asks(end + 15 * min))
        assertEquals("the next focus begins afresh", "x", p.replaced(focus("pitch")).asks(START)?.id)
    }

    @Test fun `five minutes stay five when the end moves`() { assertEquals("x", at("x").answered("x", Pull.OPEN, null, START).replaced(focus(until = end + 15 * min)).asks(START + 5 * min)?.id) }

    @Test fun `going back asks nothing while the app goes away, and asks when they come again`() {
        val p = at("x").answered("x", Pull.BACK, "needed", START); assertNull(p.asks(START + 1000)); assertEquals("x", at("x", at("home", p), START + min).asks(START + min)?.id)
    }

    @Test fun `leaving without a word keeps nothing quiet`() { assertEquals("x", at("x").answered("x", null, null, START).asks(START)?.id) }

    @Test fun `nothing is asked from the second it ends, also when nobody said so to the phone`() {
        val p = at("x"); assertEquals("x", p.asks(end - 1)?.id); assertNull(p.asks(end)); assertNull(p.asks(end + 1000)); assertTrue(p.over(end)); assertFalse(p.over(end - 1))
        val open = at("x", Pull(focus(until = null))); assertEquals("x", open.asks(end + min)?.id); assertNull(open.asks(START + 600 * min))
    }

    @Test fun `the minutes to go are whole ones, and none are shown without an end`() {
        assertEquals("Meridian deck, 52 minutes to go", focus().head(end - 52 * min)); assertEquals("Meridian deck, 52 minutes to go", focus().head(end - 51 * min - 1)); assertEquals("Meridian deck, 1 minutes to go", focus().head(end - 1)); assertEquals("Meridian deck", focus(until = null).head(START))
    }

    @Test fun `a restart of the phone keeps the focus and what was answered, and does not guess what is in front`() {
        val p = at("x").answered("x", Pull.OPEN, "needed", START); val b = Pull.of(p.json()); assertEquals(p.focus, b.focus); assertEquals(p.quiet, b.quiet); assertNull(b.front); assertNull(Pull.of(Pull(focus(until = null)).json()).focus.until)
    }

    @Test fun `the minutes away are those in the apps they marked, up to its end, and none that were needed for this`() {
        val signs = listOf(Sign(START - 5 * min, "x"), Sign(START + 10 * min, "x"), Sign(START + 14 * min, "x"), Sign(START + 16 * min, "home"), Sign(START + 20 * min, "photos"), Sign(START + 23 * min, null), Sign(end - 2 * min, "x"))
        val p = Pull(focus()); assertEquals(6 + 3 + 2L, p.away(signs.reversed(), end + 60 * min)); assertEquals(6L, p.away(signs, START + 18 * min)); assertEquals(0L, p.away(emptyList(), end))
        assertEquals(3L, p.answered("x", Pull.OPEN, "needed", START).away(signs, end)); assertEquals("five minutes are away all the same", 11L, p.answered("x", Pull.OPEN, "habit", START).away(signs, end))
    }

    @Test fun `own words stay as they were written, and what nobody said is absent`() {
        val f = JSONObject(Pull.fact("deck", "x", null, " Waiting for Neha 🙃\n", Pull.OPEN).toString()); assertEquals("Waiting for Neha 🙃", f.getString("own")); assertFalse(f.has("why"))
        val none = Pull.fact("deck", "x", null, "  ", null); assertEquals(setOf("focus", "app"), none.keys().asSequence().toSet())
    }

    private companion object { const val START = 1_798_000_000_000L }
}
