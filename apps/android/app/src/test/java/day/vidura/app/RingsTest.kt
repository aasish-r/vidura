package day.vidura.app

import org.json.JSONArray
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test
import kotlin.random.Random

class RingsTest {
    private val min = 60_000L
    private fun ring(id: String, at: Long, about: String? = null, exact: Boolean = true, until: Long = at + 240 * min) =
        Ring(id, at, until, exact, about, "Vidura", "Metformin", "Tablet, 08:00", listOf(Ring.Button("taken", "Taken", true), Ring.Button("later", "Later", true, closes = true)), "today")
    private val morning = listOf(ring("m1", 480 * min, "m"), ring("m2", 510 * min, "m"), ring("e1", 1200 * min, "e"), ring("call", 600 * min, exact = false))
    private fun ids(r: List<Ring>) = r.map { it.id }

    @Test fun `a ring is shown once, however often it is looked at`() {
        val r = Rings(morning)
        assertEquals(listOf("m1"), ids(r.due(481 * min)))
        assertEquals(emptyList<String>(), ids(r.shown(r.due(481 * min)).due(482 * min)))
    }

    @Test fun `one answer ends the second ring, and moves the alarm to the next thing`() {
        val r = Rings(morning).let { it.shown(it.due(481 * min)) }
        assertEquals(510 * min, r.next(481 * min, true))
        val a = r.answered("fact", "m")
        assertEquals(1200 * min, a.next(481 * min, true))
        assertEquals(emptyList<String>(), ids(a.due(511 * min)))
        assertEquals("the evening is another tablet", listOf("e1"), ids(a.due(1201 * min)))
    }

    @Test fun `a button that only closes the notice leaves the second ring to come, and "Taken" does not`() {
        val r = Rings(morning).let { it.shown(it.due(481 * min)) }
        assertEquals(listOf("m2"), ids(r.pressed("fact", "m", closes = true).due(511 * min)))
        assertEquals(emptyList<String>(), ids(r.pressed("fact", "m", closes = false).due(511 * min)))
    }

    @Test fun `an answer the core has not filed outlives a new agenda, and one it has filed does not`() {
        val a = Rings(morning).answered("fact", "m")
        assertEquals(emptyList<String>(), ids(a.replaced(morning, 0).due(511 * min)))
        assertEquals("a tablet that was unmarked in the app rings again", listOf("m1", "m2"), ids(a.filed(listOf("fact")).replaced(morning, 0).due(511 * min)))
        assertEquals("filed alone changes nothing until the core has written", emptyList<String>(), ids(a.filed(listOf("fact")).due(511 * min)))
    }

    @Test fun `late is shown and too late is not`() {
        val r = Rings(listOf(ring("x", 480 * min, until = 500 * min)))
        assertEquals(1, r.due(500 * min - 1).size); assertEquals(0, r.due(500 * min).size); assertEquals(0, r.due(480 * min - 1).size)
    }

    @Test fun `exact and the rest have an alarm each`() {
        val r = Rings(morning)
        assertEquals(480 * min, r.next(0, true)); assertEquals(600 * min, r.next(0, false)); assertNull(r.next(600 * min, false))
    }

    @Test fun `what is written is read back, with every gap in it`() {
        val r = Rings(morning + Ring("bare", 1, 2, false, null, "Vidura", null, "One thing", emptyList(), null)).let { it.shown(it.due(481 * min)) }.answered("f", "#call").filed(listOf("f")).answered("g", "m")
        assertEquals(r, Rings.of(r.json()))
        assertNull(Rings.entries(JSONArray(listOf(r.entries.last().json()))).single().about)
    }

    @Test fun `whatever the order of alarms, answers and new agendas, nothing rings twice and nothing rings after its answer`() {
        repeat(400) { seed ->
            val rnd = Random(seed); var now = 0L; var agenda = emptyList<Ring>(); var r = Rings(); val rung = ArrayList<String>(); val answered = HashSet<String>()
            repeat(60) {
                when (rnd.nextInt(4)) {
                    0 -> { agenda = List(rnd.nextInt(6)) { n -> val dose = rnd.nextInt(5); ring("$dose/$n", (dose * 100L + n * 30) * min, "$dose") }; r = r.replaced(agenda, now) }
                    1 -> { now += rnd.nextInt(60) * min }
                    2 -> r.shown.values.map { it.key }.randomOrNull(rnd)?.let { r = r.answered("f$it", it); answered += it }
                    else -> { val due = r.due(now); for (d in due) { assert(d.id !in rung) { "seed $seed: ${d.id} rang twice" }; assert(d.key !in answered) { "seed $seed: ${d.key} rang after its answer" } }; rung += ids(due); r = Rings.of(r.shown(due).json()) }
                }
                val next = r.next(now, true); assert(next == null || next > now)
            }
        }
    }
}
