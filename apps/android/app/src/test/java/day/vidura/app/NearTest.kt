package day.vidura.app

import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/** A place only brings the hour forward (docs/decisions/171). The days come from the made-up phone of the engine's tests, and both have to ring the same. */
class NearTest {
    private val min = 60_000L
    private val file = JSONObject(checkNotNull(javaClass.getResource("/near.json")).readText())
    private val agendas = file.getJSONArray("agendas").objects()

    /** What `Bell` and `Places` do between them, without Android. Every state goes through its text, as it does on disk. */
    private class Phone {
        var rings = Rings(); var near = Near(); var may = true; val rang = ArrayList<List<Any>>()
        private fun show(due: List<Ring>, now: Long, by: String) { for (r in due) rang += listOf(r.id, now, by, r.title, r.body ?: ""); rings = Rings.of(rings.shown(due).json()) }
        private fun take(s: Near.Step, now: Long) { show(rings.early(s.call, now), now, "place"); near = Near.of(s.near.tidy(rings, now).json()) }
        fun set(a: JSONObject, now: Long) { rings = rings.replaced(Rings.entries(a.getJSONArray("entries")), now); val p = a.getJSONObject("places"); near = near.replaced(Near.circles(p), Near.early(p), rings, now); look(now) }
        fun look(now: Long) { show(rings.due(now), now, "hour"); take(if (may) near.settled(rings, now) else Near.Step(near), now) }
        fun sign(inside: Boolean, now: Long) { if (may) take(near.sign(near.circles.single().id, inside, rings, now), now) }
        fun next(now: Long) = listOfNotNull(rings.next(now, true), rings.next(now, false), near.next(rings, now)).minOrNull()
    }

    @Test fun `every made-up day rings here as it does in the engine's tests`() {
        for ((n, day) in file.getJSONArray("days").objects().withIndex()) {
            val agenda = agendas[day.getInt("of")]; val p = Phone(); val steps = day.getJSONArray("steps")
            var now = START; p.set(agenda, now)
            for (i in 0 until steps.length()) {
                val at = steps.getJSONArray(i).getLong(0); while (true) { val x = p.next(now) ?: break; if (x > at) break; now = x; p.look(now) }; now = at
                when (val what = steps.getJSONArray(i).getString(1)) {
                    "in" -> p.sign(true, now); "out" -> p.sign(false, now); "look" -> p.look(now); "open" -> p.set(agenda, now)
                    "restart" -> { p.near = p.near.restarted(); p.look(now) }
                    "blind" -> { p.may = false; p.near = p.near.blind() }
                    else -> { val id = p.rang.last()[0] as String; p.rings = p.rings.pressed("f$i", p.rings.shown.getValue(id).key, false, what, now); p.near = p.near.tidy(p.rings, now) }
                }
            }
            val want = day.getJSONArray("rang").let { a -> List(a.length()) { a.getJSONArray(it).let { r -> listOf(r.getString(0), r.getLong(1), r.getString(2), r.getString(3), r.getString(4)) } } }
            assertEquals("day $n", want, p.rang.toList()); assertEquals("circles of day $n", day.getInt("circles"), if (p.may) p.near.needed(p.rings, now).size else 0)
        }
    }

    private fun home(): Phone = Phone().apply { set(agendas[1], START) }

    @Test fun `out and back rings once, and nothing is known afterwards`() {
        val p = home(); p.sign(true, START + min); p.sign(false, START + 60 * min); p.look(START + 65 * min); p.sign(true, START + 100 * min); p.look(START + 102 * min)
        assertEquals(listOf("place"), p.rang.map { it[2] }); assertEquals("For when you are back.", p.rang.single()[4])
        assertTrue(p.near.needed(p.rings, START + 102 * min).isEmpty()); assertTrue(p.near.seen.isEmpty() && p.near.handles.isEmpty())
        p.set(agendas[1], START + 103 * min); val hour = p.rings.entries.first { it.after == null }.at; p.look(hour); p.look(hour + min); assertEquals(1, p.rang.size)
    }
    @Test fun `a ring that a place called is remembered under its hour, so it does not come back when the list forgets`() {
        val p = home(); p.sign(false, START); p.sign(true, START + 10 * min); p.look(START + 12 * min); val ring = p.rings.entries.first { it.after == null }
        assertEquals(ring.at, p.rings.shown.getValue(ring.id).at)
    }
    @Test fun `a ring by the place has no button that waits for the place, and one by the hour has`() {
        val p = home(); val ring = p.rings.entries.first { it.after == null }; val call = p.near.early.first { it.entry == ring.id }
        assertFalse(p.rings.early(listOf(call), START).single().buttons.any { it.key == "still" }); assertTrue(ring.buttons.any { it.key == "still" })
        assertEquals("A locked phone is told no more than by the hour", ring.says(toLocked = true), p.rings.early(listOf(call), START).single().says(toLocked = true))
    }
    @Test fun `a place that lies elsewhere now is a place nobody was seen at`() {
        val p = home(); p.sign(true, START); val moved = p.near.circles.map { it.copy(lat = it.lat + 5000) }; assertEquals(true, p.near.seen.values.single().inside)
        val near = p.near.copy(handles = mapOf(moved.single().id to "h")).replaced(moved, p.near.early, p.rings, START + min); assertTrue(near.seen.isEmpty() && near.handles.isEmpty())
    }
    @Test fun `who was out when Google's service took no circle is still out, and coming home rings`() {
        val p = home(); p.sign(true, START); p.sign(false, START + 10 * min); p.look(START + 15 * min); p.near = Near.of(p.near.restarted().refused().json()); assertTrue(p.near.handles.isEmpty())
        p.look(START + 20 * min); p.sign(true, START + 30 * min); p.look(START + 32 * min); assertEquals(listOf("place"), p.rang.map { it[2] })
    }
    @Test fun `said while out, coming home rings although the first that Google's service says is that they are there`() {
        val c = home().near.circles.single(); assertTrue(Near.isOut(400f, c, 30f)); assertFalse("at the edge nobody can tell", Near.isOut(c.metres + 20f, c, 30f)); assertFalse(Near.isOut(0f, c, 30f))
        // Google's service may say "inside" for a new circle from a position minutes old, before the phone has looked or never.
        for (old in listOf(true, false)) for (looked in listOf(true, false)) {
            val p = home(); assertEquals(listOf(c), p.near.unknown(p.rings, START)); if (old) p.sign(true, START)
            if (looked) { p.near = p.near.isOut(listOf(c)).refused(); assertEquals(emptyList<Circle>(), p.near.unknown(p.rings, START)) }
            p.near = p.near.restarted(); val at = START + 61 * min; p.sign(true, at); p.look(at + 2 * min); assertEquals("an old word $old, looked $looked", if (looked) 1 else 0, p.rang.size)
        }
    }

    @Test fun `without its places an agenda leaves nothing behind`() {
        val p = home(); p.sign(true, START); val near = p.near.copy(handles = mapOf("x" to "y")).replaced(emptyList(), emptyList(), p.rings, START + min)
        assertEquals(Near(), near); assertNull(near.next(p.rings, START + min))
    }
    private companion object { const val START = 1_798_021_800_000L }   // 23 December 2026, 16:00 in India
}
