package day.vidura.app

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class NotesTest {
    private val min = 60_000L
    private val now = 30_000_000 * min
    private fun ring(id: String, at: Long, about: String? = id) = Ring(id, at, at + 240 * min, true, about, "Vidura", "Metformin", "Tablet, 08:00", listOf(Ring.Button("taken", "Taken", true)), "today")

    @Test fun `what rang is noted with its minute and its name, and no word of it`() {
        val n = Notes().rang(now, listOf(ring("dose@2026-12-17T08:00#a", now), ring("open/x", now, null)))
        assertEquals("""[{"at":30000000,"is":"rang","id":"dose@2026-12-17T08:00#a"}]""", n.json())
        for (word in listOf("Metformin", "Tablet", "Vidura", "Taken", "today")) assertFalse(word, n.json().contains(word))
        assertEquals(n, Notes.of(n.json()))
    }

    @Test fun `one that could not be shown is noted once, however often it is looked at, and again for its next hour`() {
        val due = listOf(ring("a", now)); val n = Notes().shut(now, due).shut(now + min, due)
        assertEquals(1, n.all.size)
        assertEquals(2, n.shut(now + 60 * min, listOf(ring("a", now + 60 * min))).all.size)
    }

    @Test fun `fourteen days, and never more than its room`() {
        val old = Notes().with(now, "started").with(now + 15 * 1440 * min, "started")
        assertEquals(1, old.all.size)
        val many = (1..Notes.MOST + 50).fold(Notes()) { n, i -> n.with(now + i * min, "started") }
        assertEquals(Notes.MOST, many.all.size); assertTrue(many.all.last().at > many.all.first().at)
    }
}
