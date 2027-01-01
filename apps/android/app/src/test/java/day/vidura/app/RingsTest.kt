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

    @Test fun `the rings of an answer are silent until its button was pressed, and then they come while the app stays closed`() {
        val held = { id: String, at: Long, about: String, after: String -> ring(id, at, about).copy(after = after) }
        val r = Rings(listOf(ring("h1", 1080 * min, "h"), ring("h2", 1800 * min, "h"), held("e0", 1080 * min, "d0", "h/h18"), held("e1", 2520 * min, "d1", "h/h18"), held("e2", 2550 * min, "d1", "h/h18"), held("m1", 1800 * min, "d2", "h/h06")))
        assertEquals("nobody has answered", listOf("h1", "h2"), ids(r.due(1100 * min)) + ids(r.shown(r.due(1100 * min)).due(1801 * min)))
        assertEquals(1800 * min, r.next(1080 * min, true))
        val a = Rings.of(r.shown(r.due(1081 * min)).pressed("fact", "h", false, "h18", 1081 * min).json())
        assertEquals("the hour that was just answered is over, and the other question is gone", emptyList<String>(), ids(a.due(1801 * min)))
        assertEquals(2520 * min, a.next(1081 * min, true))
        assertEquals(listOf("e1"), ids(a.due(2521 * min)))
        assertEquals("taken, it is as quiet as any other", emptyList<String>(), ids(a.shown(a.due(2521 * min)).answered("t", "d1").due(2551 * min)))
        assertEquals("an agenda that does not know of the answer yet does not silence it", listOf("e1"), ids(a.replaced(r.entries, 1090 * min).due(2521 * min)))
        assertEquals("no reminder is no reminder", emptyList<String>(), ids(r.pressed("fact", "h", false, "none", 1081 * min).due(2521 * min)))
    }

    @Test fun `a locked phone is told only the words for a locked phone, whatever kind of ring it is`() {
        val at = 960 * min; fun of(title: String, body: String?, locked: String) = Ring(title, at, at + min, false, "t", title, body, locked, listOf(Ring.Button("done", "Done", false)), null)
        val kinds = listOf(
            "a tablet" to of("Tablet, 08:00", null, "Tablet, 08:00"), "a reminder" to of("Call Asha about the loan", "16:00", "A reminder, 16:00"),
            "a last day" to of("Pay Kiran 2,400", "Today is the last day.", "One thing has its last day today"), "a question" to of("Keep the clinic card?", null, "One thing needs an answer"),
            "an open hour" to of("One thing needs an answer", null, "You asked me to remind you at 6. Morning or evening?"), "the end of the list" to of("Open Vidura once.", null, "Open Vidura once."),
        )
        fun words(s: String?) = Regex("[\\p{L}\\p{N}]+").findAll(s.orEmpty().lowercase()).map { it.value }.toSet()
        for ((kind, r) in kinds) {
            val says = r.says(toLocked = true)
            assertEquals(kind, r.locked, says.title); assertNull(kind, says.text)
            assertEquals(kind, emptySet<String>(), (words(says.title) + words(says.text)) - words(r.locked))
            assertEquals("$kind, on an open phone", r.title, r.says(toLocked = false).title)
        }
        assertEquals("the open phone says nothing twice", null, kinds[0].second.says(toLocked = false).text)
        assertEquals("16:00", kinds[1].second.says(toLocked = false).text)
    }

    @Test fun `what rang and stands no more is taken from the screen, and what still stands is not`() {
        val r = Rings(morning).let { it.shown(it.due(481 * min)) }.let { it.shown(it.due(511 * min)) }.let { it.shown(it.due(601 * min)) }
        assertEquals("all of it stands", emptySet<String>(), r.withdrawn(morning, emptyList(), 0))
        assertEquals("undone: no word of it is left", setOf("#call"), r.withdrawn(morning.filter { it.id != "call" }, emptyList(), 0))
        assertEquals("its time to ring is over, and it is still open", emptySet<String>(), r.withdrawn(emptyList(), listOf("m2", "call"), 0))
        assertEquals("the ring of an answer is the same ring under a longer name", emptySet<String>(), Rings(shown = mapOf("d/0/h/h18" to Shown(5, "d", null))).withdrawn(emptyList(), listOf("d/0"), 0))
        assertEquals("a name that only begins alike is another ring", setOf("d"), Rings(shown = mapOf("d/10" to Shown(5, "d", null))).withdrawn(emptyList(), listOf("d/1"), 0))
        assertEquals("the second ring lies in the place of the first, whose hour is gone", emptySet<String>(), r.withdrawn(morning.filter { it.id != "m1" }, emptyList(), 0))
        assertEquals("moved: the old hour goes, and the new one is still to come", setOf("#call"), r.withdrawn(morning.filter { it.id != "call" } + ring("call2", 700 * min), emptyList(), 0))
        assertEquals("what rang before the core remembers is left alone", emptySet<String>(), r.withdrawn(emptyList(), emptyList(), 602 * min))
    }

    @Test fun `every hour that the person gave rings like an alarm, and what is no reminder has the short sound`() {
        val r = ring("x", 1); val kinds = listOf(r, r.copy(soft = true), r.copy(exact = false), r.copy(exact = false, soft = true), r.copy(quiet = true), r.copy(soft = true, quiet = true))
        assertEquals(listOf(Channel.TABLETS, Channel.TASKS, Channel.REST, Channel.REST, Channel.REST, Channel.REST), kinds.map { it.channel })
        assertEquals("written down and read again", kinds, kinds.map { Ring.of(it.json()) })
        assertEquals("quiet, and on the minute", 480 * min, Rings(listOf(ring("s", 480 * min).copy(quiet = true))).next(0, true))
        assertEquals("a list of the version before, with a thing on it: the new way", Channel.TASKS, Ring.of(r.copy(soft = true).json().apply { remove("quiet") }).channel)
        assertEquals("and one of long before", Channel.TABLETS, Ring.of(r.json().apply { remove("soft"); remove("quiet") }).channel)
    }

    @Test fun `what rings comes before a note of the same minute, because Android keeps the second sound of a second silent`() {
        val note = ring("note", 1, exact = false); val task = ring("task", 2).copy(soft = true); val pill = ring("pill", 3)
        assertEquals(listOf("task", "pill", "note"), ids(Rings.loudFirst(listOf(note, task, pill))))
    }

    @Test fun `whoever had turned the old sound down is not rung at, and whoever had not hears the new one`() {
        for (c in listOf(Channel.TABLETS, Channel.TASKS)) { assertEquals("nothing was there before", 4, c.importance(null)); assertEquals("switched off stays off", 0, c.importance(0)); assertEquals("silent stays silent", 2, c.importance(2)); assertEquals("turned up is no reason for less", 4, c.importance(5)) }
        assertEquals("untouched: a tablet was loud", 4, Channel.TABLETS.importance(4)); assertEquals("a tablet that was made smaller", 3, Channel.TABLETS.importance(3)); assertEquals("untouched: a thing on the list had the middle one", 4, Channel.TASKS.importance(3))
        assertEquals("no name of before is used again, or Android would bring its old sound back", emptyList<String>(), listOf(Channel.TABLETS, Channel.TASKS).map { it.id }.filter { it == Channel.OLD || it == Channel.REST.id })
    }

    @Test fun `the old channel goes, and not while a notice stands in it`() {
        val there = listOf("rest", "exact", "groups", "ring-tablets", "ring-tasks")
        assertEquals(listOf("exact"), Channel.over(there, listOf("rest", "ring-tasks"))); assertEquals(emptyList<String>(), Channel.over(there, listOf("exact"))); assertEquals(emptyList<String>(), Channel.over(there - "exact", emptyList()))
    }

    @Test fun `it vibrates as long as the tone lasts, and not without end`() {
        assertEquals(58_000L, Channel.TOUCH.sum() + 2000 - Channel.TOUCH.last()); assert(Channel.TOUCH.all { it in 0..2000 }); assertEquals(0L, Channel.TOUCH.first()); assert(Channel.TOUCH[1] < Channel.TOUCH.last())
    }

    @Test fun `a button names somebody only on an open phone, and what may not be pressed on a locked one is not there`() {
        val amma = ring("a", 1).copy(buttons = listOf(Ring.Button("taken", "Taken", true, open = "Taken: Amma"), Ring.Button("later", "Later", true, closes = true)))
        val r = Ring.of(amma.json()); assertEquals(amma, r)
        assertEquals(listOf("Taken: Amma", "Later"), r.buttons(toLocked = false).map { it.second }); assertEquals(listOf("Taken", "Later"), r.buttons(toLocked = true).map { it.second })
        val oneOfTwo = r.copy(buttons = r.buttons.map { if (it.closes) it else it.copy(whileLocked = false) }); assertEquals(listOf("Later"), oneOfTwo.buttons(toLocked = true).map { it.second })
    }

    @Test fun `two tablets at one minute are two rings, and one answer leaves the other as it is`() {
        val r = Rings(listOf(ring("a1", 480 * min, "d#a"), ring("b1", 480 * min, "d#b"), ring("a2", 510 * min, "d#a"), ring("b2", 510 * min, "d#b"))); assertEquals(listOf("a1", "b1"), ids(r.due(481 * min)))
        val a = r.shown(r.due(481 * min)).pressed("fact", "d#a", closes = false); assertEquals(510 * min, a.next(481 * min, true)); assertEquals(listOf("b2"), ids(a.due(511 * min)))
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
